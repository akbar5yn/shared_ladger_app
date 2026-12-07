import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

/**
 * Dua bug di halaman Pengaturan.
 *
 * 1. Menyambungkan Telegram tidak bisa. `askConnect` membuka picker lalu
 *    menyimpan pemetaan di callback `onPick`. Callback itu disimpan di
 *    `useState`, dan `useState` di Nuxt adalah state SSR yang di-hydrate:
 *    fungsi tidak bisa diserialisasi, jadi nilainya bisa hilang di antara
 *    "pilih akun" dan "panggil handler".
 *
 *    Selain itu `payload.pickerFor === 'settings-mapping'` TIDAK mengecualikan
 *    `setActiveById` di DrawerAccountPicker — memilih akun untuk pemetaan ikut
 *    mengubah akun aktif. Itu efek samping yang tidak diminta.
 *
 * 2. Sumber notifikasi menampilkan SEMUA aplikasi yang didukung, bukan hanya
 *    yang punya akun. Setelah akun Telegram dihapus, barisnya tetap ada karena
 *    `catalogApps()` memetakan `ALLOWED_PACKAGES` tanpa menyaring.
 */

const root = process.cwd() + '/'
const read = (p: string) => readFileSync(`${root}${p}`, 'utf8').replace(/\r\n/g, '\n')

const sources = read('app/composables/useNotificationSources.ts')
const settings = read('app/pages/settings/index.vue')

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

  it('halaman Pengaturan memakai daftar yang sudah tersaring', () => {
    expect(settings).toMatch(/catalogApps\(\)/)
  })

  /**
   * Melepas sambungan tidak boleh membuat sumber mustahil disambungkan lagi.
   *
   * Perbaikan sebelumnya menyembunyikan semua sumber tanpa akun, sehingga
   * setelah "Lepaskan" barisnya hilang dan tidak ada jalan kembali dari
   * halaman Pengaturan.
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

  it('halaman Pengaturan menampilkan bagian "Belum tersambung"', () => {
    expect(settings).toMatch(/Belum tersambung/)
    expect(settings).toMatch(/available/)
    expect(settings).toMatch(/askConnect\(app\)/)
  })

  it('dua daftar itu terpisah dan tidak tercampur', () => {
    expect(settings).toMatch(/const sources = computed\(\(\) => catalogApps\(\)\)/)
    expect(settings).toMatch(/const available = computed\(\(\) => unlinkedApps\(\)\)/)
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
