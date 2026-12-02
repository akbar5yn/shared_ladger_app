import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

/**
 * Regression test: modal Tambah Akun.
 *
 * Dua laporan (2026-12-02):
 *
 *  1. "ketika masukan nama akun terus klik buat akun lain gk bisa, harus
 *     masukan saldo awal padahal keterangannya opsional"
 *  2. "uinya membingungkan, ada form akun lain dan form buat akun dari daftar
 *     aplikasi terinstall"
 *
 * Penyebab #1 bukan validasi saldo — tombolnya aktif walau kolom saldo kosong.
 * Penyebabnya `createOne` menelan SEMUA error tanpa pesan lalu mengosongkan
 * kolom nama: form tampak terbersihkan sehingga terlihat "tidak bisa", dan
 * karena satu-satunya kolom yang diisi user adalah nama, ia menyimpulkan kolom
 * saldo itulah yang kurang.
 *
 * #2: dua form sejajar dengan field identik (nama lalu saldo awal). Sekarang
 * ada SATU form; "akun lain" hanya membuka form yang sama tanpa nama terisi.
 */

const root = process.cwd() + '/'
const read = (p: string) => readFileSync(`${root}${p}`, 'utf8').replace(/\r\n/g, '\n')

const modal = read('app/components/accounts/CreateAccountModal.vue')
const manager = read('app/composables/useAccountManager.ts')

const stripComments = (source: string): string =>
  source
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')

const template = stripComments(modal.slice(0, modal.indexOf('<script')))
const code = stripComments(modal.slice(modal.indexOf('<script')))

describe('Satu form untuk dua jalur', () => {
  it('hanya ada satu form', () => {
    // Dulu ada `.draft` (aplikasi terpilih) dan form "akun lain" yang berdiri
    // sejajar — dua set field identik di layar yang sama.
    expect(template.match(/class="draft"/g)?.length ?? 0).toBe(1)
    expect(template).not.toMatch(/customName/)
    expect(template).not.toMatch(/customOpeningBalance/)
  })

  it('jalur kedua hanya membuka form yang sama', () => {
    expect(code).toMatch(/const startCustom = /)
    expect(code).toMatch(/draft\.value = \{ app: null, name: '', openingBalance: '' \}/)
  })

  it('judul form menyebut jalurnya', () => {
    expect(template).toMatch(/draft\.app \? `Buat akun untuk \$\{draft\.app\.label\}` : 'Akun baru'/)
  })
})

describe('Kegagalan tidak ditelan', () => {
  it('createOne melaporkan kegagalannya', () => {
    // Sebelumnya: `catch { /* abaikan */ }` tanpa pesan apa pun.
    expect(manager).toMatch(/Gagal membuat akun/)
    expect(manager).toMatch(/return false/)
    expect(manager).not.toMatch(/catch \{\s*\n\s*\/\/ abaikan/)
  })

  it('createOne mengembalikan hasilnya', () => {
    expect(manager).toMatch(/Promise<boolean>/)
    expect(manager).toMatch(/return true/)
  })

  it('form tetap terbuka dan menampilkan galat saat gagal', () => {
    // Mengosongkan kolom saat gagal adalah yang membuat user mengira
    // pembuatannya berhasil.
    expect(code).toMatch(/if \(!ok\) \{/)
    expect(code).toMatch(/formError\.value = /)
    expect(code).not.toMatch(/customName\.value = ''/)
  })

  it('formError dikosongkan setiap kali form dibuka', () => {
    expect(code).toMatch(/formError\.value = ''/)
  })
})

describe('Pencarian aplikasi', () => {
  it('ada kolom pencarian', () => {
    expect(template).toMatch(/placeholder="Cari aplikasi"/)
  })

  it('menanya perangkat ulang, bukan hanya membaca daftar tersimpan', () => {
    // Ini jalan keluarnya untuk "aplikasi terpasang tapi tidak muncul":
    // pencarian memanggil plugin saat itu juga, tanpa menunggu `refresh()`.
    expect(code).toMatch(/searchInstalled\(q\)/)
    expect(code).toMatch(/watch\(query,/)
  })

  it('menampilkan hasil yang belum ada di daftar utama', () => {
    expect(code).toMatch(/extra\.value = found/)
    expect(code).toMatch(/\[\.\.\.base, \.\.\.found\]/)
  })

  it('menunda pencarian supaya tidak menembak plugin tiap karakter', () => {
    expect(code).toMatch(/setTimeout\(async/)
    expect(code).toMatch(/250/)
    expect(code).toMatch(/clearTimeout\(searchTimer\)/)
  })
})

describe('Daftar tetap cermin aplikasi terpasang', () => {
  it('berasal dari installedApps, bukan katalog', () => {
    expect(code).toMatch(/installedApps\(bankStore\.accounts/)
    expect(code).not.toMatch(/catalogApps\(/)
  })

  it('tidak menyambungkan notifikasi saat membuat akun', () => {
    expect(code).not.toMatch(/setMapping\(/)
    expect(code).not.toMatch(/link\(/)
  })
})

/**
 * Verifikasi browser (wajib):
 *
 *  1. Ketik nama di "Akun lain" tanpa saldo → Buat akun → akun terbuat.
 *  2. Ketik nama yang sudah ada → galat tampil, kolom nama TETAP terisi.
 *  3. Hanya satu form yang tampil kapan pun.
 *  4. Ketik "aladin" → saran muncul dari perangkat.
 */
