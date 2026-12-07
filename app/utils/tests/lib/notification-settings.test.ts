import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

/**
 * Sumber notifikasi, setelah pengaturannya pindah ke halaman Akun.
 *
 * Riwayat yang membawa ke sini:
 *
 * 1. `catalogApps()` dulu memetakan seluruh `ALLOWED_PACKAGES`, jadi akun yang
 *    sudah dihapus tetap muncul sebagai "Belum tersambung" (BUG-HISTORY #55).
 * 2. Perbaikan #55 menyembunyikannya, sehingga menekan "Lepaskan" membuat
 *    barisnya hilang dan tidak bisa disambungkan lagi (#57).
 * 3. Sekarang daftarnya ada di halaman Akun, per rekening. Kontrak
 *    `catalogApps`/`unlinkedApps` tetap berlaku karena keduanya masih dipakai
 *    modal Tambah Akun dan logika pemetaan.
 */

const root = process.cwd() + '/'
const read = (p: string) => readFileSync(`${root}${p}`, 'utf8').replace(/\r\n/g, '\n')

const sources = read('app/composables/useNotificationSources.ts')

describe('Sumber notifikasi hanya yang punya akun', () => {
  it('catalogApps diturunkan dari pemetaan, bukan katalog package', () => {
    const block = sources.match(/const catalogApps = \(\)[\s\S]*?\n {2}\}/)?.[0] ?? ''
    expect(block, 'catalogApps tidak ditemukan').toBeTruthy()
    // Sumber datanya pemetaan; katalog package tidak lagi dipakai di sini.
    expect(block).toMatch(/mappings\.value\.map/)
    expect(block).not.toMatch(/ALLOWED_PACKAGES/)
  })

  it('setiap baris berasal dari pemetaan, jadi pasti punya akun', () => {
    const block = sources.match(/const catalogApps = \(\)[\s\S]*?\n {2}\}/)?.[0] ?? ''
    expect(block).toMatch(/hasAccount: true/)
    expect(block).toMatch(/mapping\.account/)
  })

  /**
   * Melepas sambungan tidak boleh membuat sumber mustahil disambungkan lagi.
   *
   * `unlinkedApps()` tetap ada dan tetap dipakai modal Tambah Akun.
   */
  it('menyediakan daftar sumber yang BELUM tersambung', () => {
    expect(sources).toMatch(/const unlinkedApps =/)
    const block = sources.match(/const unlinkedApps = \(\)[\s\S]*?\n {2}\}/)?.[0] ?? ''
    expect(block, 'unlinkedApps tidak ditemukan').toBeTruthy()
    // Yang sudah tersambung dikecualikan.
    expect(block).toMatch(/linked\.has\(pkg\)/)
  })

  it('daftar itu memuat katalog dan aplikasi terpasang', () => {
    const block = sources.match(/const unlinkedApps = \(\)[\s\S]*?\n {2}\}/)?.[0] ?? ''
    expect(block).toMatch(/ALLOWED_PACKAGES/)
    expect(block).toMatch(/installed\.value/)
  })
})

describe('Menyambungkan sumber notifikasi', () => {
  it('memilih akun untuk pemetaan tidak mengubah akun aktif', () => {
    const picker = read('app/components/drawer/DrawerAccountPicker.vue')
    const block = picker.match(/const choose = [\s\S]*?\n\}/)?.[0] ?? ''
    expect(block, 'choose tidak ditemukan').toBeTruthy()

    // Hanya 'set-active' (atau tanpa payload) yang boleh mengganti akun aktif.
    expect(block).toMatch(/pickerFor === 'set-active'/)
    expect(block).toMatch(/forActive/)
    expect(block).toMatch(/if \(forActive\)/)
  })

  it('callback onPick tidak disimpan di useState SSR', () => {
    // Fungsi tidak bisa diserialisasi; menyimpannya di useState membuat
    // pemilihan akun kadang tidak sampai ke handler.
    const ctx = read('app/composables/drawer/useDrawerContext.ts')
    expect(ctx).not.toMatch(/useState<\(\(value: string\) => void\) \| null>/)
    expect(ctx).toMatch(/let onPickCallback/)
  })
})
