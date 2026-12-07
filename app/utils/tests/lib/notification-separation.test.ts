import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

/**
 * Guard untuk pemisahan dua urusan yang dulu tercampur.
 *
 * Keluhan aslinya:
 *   - "listing akun ... cerminan dari akun bank yang terinstall; contoh gua
 *     baru hapus bca, harusnya di listing modal gak ada."
 *   - "di setting cukup tampilkan sumber Notifikasi ... kasih status tersambung
 *     atau belum ... kalau di lepaskan, ngga bakal nyentuh state yang ada di
 *     modal."
 *
 * Jadi ada DUA urusan yang harus tidak saling mengubah:
 *
 *   1. Modal Tambah Akun  = cermin APLIKASI TERPASANG. Aplikasi dihapus dari
 *      HP → barisnya hilang. Melepas sambungan notifikasi TIDAK mengubahnya.
 *   2. Pengaturan         = status SAMBUNGAN notifikasi untuk semua aplikasi
 *      yang didukung. Menyambung/melepas hanya menulis pemetaan.
 *
 * Test statis: perilakunya hidup di komposabel + template, dan proyek ini belum
 * punya environment DOM. Verifikasi browser dicatat di bawah.
 */

const root = process.cwd() + '/'
const read = (p: string) => readFileSync(`${root}${p}`, 'utf8').replace(/\r\n/g, '\n')

const sources = read('app/composables/useNotificationSources.ts')
const modal = read('app/components/accounts/CreateAccountModal.vue')
const settings = read('app/pages/settings/index.vue')
const bankOptions = read('app/composables/bankAppOptions.ts')

/**
 * Buang komentar JS dan HTML sebelum memeriksa.
 *
 * Komentar di berkas ini sengaja menyebut nama bagian yang sudah dihapus untuk
 * menjelaskan alasannya. Memeriksa teks mentah akan menandai dokumentasi
 * sebagai pelanggaran.
 */
const stripComments = (source: string): string =>
  source
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')

const modalCode = stripComments(modal)
const settingsCode = stripComments(settings)

/** Bagian template saja, tanpa komentar: memeriksa teks mentah akan menandai
 *  dokumentasi yang justru menjelaskan kenapa bagian itu dihapus. */
const settingsTemplate = stripComments(settings.slice(0, settings.indexOf('<script')))

describe('Modal Tambah — cermin aplikasi terpasang', () => {
  it('daftarnya berasal dari aplikasi terpasang, bukan katalog', () => {
    // `installedApps` memetakan `installed.value`, yang hanya berisi aplikasi
    // yang dilaporkan perangkat. Menghapus aplikasi dari HP menghilangkan
    // barisnya.
    expect(modalCode).toMatch(/installedApps\(/)
    expect(modalCode).not.toMatch(/catalogApps\(/)
  })

  it('tidak memakai daftar katalog untuk isi modal', () => {
    // Kalau katalog dipakai, aplikasi yang sudah dihapus tetap muncul.
    expect(modalCode).not.toMatch(/ALLOWED_PACKAGES/)
  })

  it('membuat akun TIDAK menulis pemetaan notifikasi', () => {
    // Inilah yang membuat "lepas sambungan" tidak menyentuh modal: pembuatan
    // akun tidak pernah menyentuh pemetaan sama sekali.
    expect(modalCode).not.toMatch(/setMapping\(/)
    expect(modalCode).not.toMatch(/link\(/)
  })

  it('status per baris hanya soal akun, bukan sambungan', () => {
    expect(modalCode).toMatch(/app\.hasAccount/)
    expect(modalCode).not.toMatch(/app\.connectedTo/)
  })
})

describe('Pengaturan — status sambungan notifikasi', () => {
  it('menampilkan semua aplikasi yang didukung', () => {
    expect(settingsCode).toMatch(/catalogApps\(/)
  })

  it('punya aksi Sambungkan dan Lepaskan', () => {
    expect(settingsCode).toMatch(/askConnect/)
    expect(settingsCode).toMatch(/askDisconnect/)
    expect(settingsCode).toMatch(/Sambungkan/)
    expect(settingsCode).toMatch(/Lepaskan/)
  })

  it('Sambungkan membuka picker akun', () => {
    expect(settingsCode).toMatch(/openContext\('account-picker'/)
    expect(settingsCode).toMatch(/pickerFor:\s*'settings-mapping'/)
  })

  it('Lepaskan hanya memanggil unlink, bukan menghapus akun', () => {
    // Menyentuh akun di sini akan menghapus akun hanya karena sambungan dilepas.
    expect(settingsCode).toMatch(/await unlink\(/)
    expect(settingsCode).not.toMatch(/deleteAccount|removeAccount/)
  })

  it('tidak lagi punya bagian pemetaan/kelola tautan terpisah', () => {
    expect(settingsTemplate).not.toMatch(/Pemetaan ke Akun/)
    expect(settingsTemplate).not.toMatch(/Kelola tautan/)
  })
})

describe('Dua sumber data terpisah', () => {
  it('installedApps membaca dari perangkat', () => {
    expect(sources).toMatch(/const installedApps =/)
    expect(sources).toMatch(/installed\.value\.map/)
  })

  it('catalogApps hanya berisi sumber yang sudah tersambung', () => {
    // Berubah dari katalog statis: halaman Pengaturan hanya menampilkan sumber
    // yang punya akun. Aplikasi yang akunnya dihapus tidak boleh muncul lagi
    // sebagai "Belum tersambung".
    expect(sources).toMatch(/const catalogApps =/)
    const block = sources.match(/const catalogApps = \(\)[\s\S]*?\n {2}\}/)?.[0] ?? ''
    expect(block).toMatch(/mappings\.value\.map/)
    expect(block).not.toMatch(/ALLOWED_PACKAGES/)
  })

  it('installedApps tidak memakai katalog', () => {
    // Ambil isi fungsi installedApps saja, tanpa komentar sesudahnya.
    const start = sources.indexOf('const installedApps')
    const end = sources.indexOf('const catalogApps')
    const installedBody = sources
      .slice(start, end)
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^\s*\/\/.*$/gm, '')

    expect(installedBody).not.toMatch(/ALLOWED_PACKAGES/)
  })

  it('pencocokan nama akun tidak mencocokkan potongan terlalu pendek', () => {
    // "bc" tidak boleh dianggap cocok dengan "bca".
    expect(bankOptions).toMatch(/shortest < 3/)
  })
})

/**
 * Verifikasi browser (wajib setelah perubahan UI):
 *
 *  1. Modal Tambah Akun menampilkan HANYA aplikasi terpasang.
 *  2. Pengaturan menampilkan semua aplikasi dengan status Belum/Tersambung.
 *  3. "Sambungkan" membuka picker akun, lalu status berubah Tersambung.
 *  4. "Lepaskan" mengembalikan status ke Belum tersambung, dan akun di modal
 *     Tambah TETAP ada ("Sudah ada").
 */
