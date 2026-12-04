import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

/**
 * Regression test: pemilihan akun di modal "Pindah Dana".
 *
 * Bug yang dikunci di sini (ditemukan 2026-12-02):
 *
 *   Daftar pilihan "Dari akun" dan "Ke akun" terlihat, tetapi tidak satu pun
 *   opsinya bisa diklik. Transfer jadi mustahil karena akun asal dan tujuan
 *   tidak bisa diubah.
 *
 * Penyebabnya bukan data dan bukan v-model. `USelect` merender daftar
 * pilihannya lewat portal ke <body> TANPA z-index, sedangkan overlay modal
 * dinaikkan ke z-[440]. Daftar digambar setelah overlay sehingga terlihat,
 * tetapi overlay tetap berada di atasnya dan menelan setiap klik.
 *
 * Perbaikannya satu hal: daftar pilihan harus punya z-index sendiri di atas
 * overlay modal (lihat `--z-popup` di main.css).
 *
 * Catatan: test ini statis (membaca sumber), bukan render komponen, karena
 * proyek ini belum punya @vue/test-utils / environment DOM. Yang dikunci adalah
 * kontrak yang mudah rusak diam-diam: kelas z-index pada slot `content`
 * USelect, dan hubungannya dengan overlay modal. Verifikasi perilaku penuh
 * (klik opsi benar-benar mengubah nilai) dijalankan di browser — lihat
 * komentar di akhir berkas.
 */

// Akar proyek dari cwd, bukan dari kedalaman folder test ini: rantai
// '../../' berubah setiap kali test dipindah, dan diam-diam menunjuk folder
// yang salah. Vitest selalu berjalan dari akar proyek.
const root = process.cwd() + '/'

// Line ending dinormalkan ke "\n": di Windows berkas di-checkout sebagai CRLF,
// dan pola yang berakhir `\)\n` tidak akan cocok dengan `)\r\n`.
const read = (relative: string) =>
  readFileSync(`${root}${relative}`, 'utf8').replace(/\r\n/g, '\n')

const transferModal = read('app/components/transactions/TransferModal.vue')
const mainCss = read('app/assets/css/main.css')

/** Semua nilai z-index yang dipakai di sebuah berkas, sebagai angka. */
const zIndexValues = (source: string): number[] =>
  [...source.matchAll(/z-\[(\d+)\]/g)].map((m) => Number(m[1]))

describe('TransferModal — overlay dan popup', () => {
  it('memasang overlay modal di z-440', () => {
    expect(zIndexValues(transferModal)).toContain(440)
  })

  it('memberi daftar pilihan USelect z-index di atas overlay', () => {
    // Kontrak inti: slot `content` USelect harus membawa kelas z-index.
    const selectTags = [...transferModal.matchAll(/<USelect[\s\S]*?\/>/g)].map((m) => m[0])

    expect(selectTags.length).toBe(2)

    for (const tag of selectTags) {
      expect(tag).toMatch(/content:\s*popupUi/)
    }

    // Dan `popupUi` itu sendiri harus benar-benar membawa z-index > 440.
    const popupBlock = transferModal.match(/const popupUi[\s\S]*?\)\n/)
    expect(popupBlock, 'popupUi tidak ditemukan').toBeTruthy()

    const popupZ = zIndexValues(popupBlock![0])
    expect(popupZ.length, 'popupUi tidak memuat kelas z-index').toBeGreaterThan(0)
    expect(Math.max(...popupZ)).toBeGreaterThan(440)
  })

  it('menjaga popup tetap di bawah toast (600)', () => {
    const popupBlock = transferModal.match(/const popupUi[\s\S]*?\)\n/)![0]
    expect(Math.max(...zIndexValues(popupBlock))).toBeLessThan(600)
  })

  it('mendokumentasikan --z-popup di skala z-index global', () => {
    expect(mainCss).toMatch(/--z-popup:\s*460/)
  })
})

describe('TransferModal — aturan transfer', () => {
  it('menonaktifkan simpan bila akun asal dan tujuan sama', () => {
    // Kontrak: canSave menolak akun yang sama.
    expect(transferModal).toMatch(/!sameAccount\.value/)
  })

  it('menonaktifkan simpan bila nominal kosong', () => {
    expect(transferModal).toMatch(/amount\.value\s*>\s*0/)
  })

  it('tidak mengirim nominal negatif atau nol', () => {
    expect(transferModal).toMatch(/if\s*\(amount\.value\s*<=\s*0\)/)
  })

  it('memuat ulang saldo dari server setelah transfer, bukan menghitung lokal', () => {
    expect(transferModal).toMatch(/await getAccount\(\)/)
  })
})

/**
 * Verifikasi perilaku (dijalankan manual di browser, bukan di CI):
 *
 *   1. Buka Beranda -> drawer -> "Pindah dana".
 *   2. Klik "Ke akun", pilih akun lain.
 *      Sebelum perbaikan: `elementFromPoint` di tengah opsi mengembalikan
 *      overlay `z-440`, bukan opsi — klik tidak pernah sampai.
 *      Sesudah: mengembalikan elemen di dalam `[role="option"]`, dan label
 *      combobox berubah.
 *   3. Isi nominal, tombol "Pindahkan" menjadi aktif.
 */
