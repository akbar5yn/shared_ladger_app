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

/**
 * Sambungan notifikasi sekarang diatur dari HALAMAN AKUN, lewat lonceng pada
 * tiap kartu rekening — bukan dari daftar global di Pengaturan.
 *
 * Alasannya: "aplikasi mana" dan "akun mana" adalah satu keputusan. Daftar
 * global memisahkan keduanya, sehingga untuk mematikan satu aplikasi pengguna
 * harus mencari akunnya di tempat lain.
 *
 * Kontrak yang WAJIB tetap berlaku, di mana pun tempatnya:
 *  - menyambungkan hanya lewat `link()` yang menulis pemetaan;
 *  - melepas hanya memanggil `unlink()`, tidak pernah menghapus akun;
 *  - satu aplikasi hanya menunjuk satu akun.
 */
describe('Lonceng notifikasi di halaman Akun', () => {
  const bell = read('app/components/accounts/AccountNotificationBell.vue')
  const accountsPage = read('app/pages/accounts/index.vue')

  it('kartu akun punya tombol lonceng per rekening', () => {
    expect(accountsPage).toMatch(/AccountNotificationBell/)
    expect(accountsPage).toMatch(/:account-id="acc\.id"/)
  })

  it('lonceng menyala hanya bila ada sumber tersambung ke akun itu', () => {
    expect(bell).toMatch(/linked\.length/)
    expect(bell).toMatch(/i-heroicons-bell'|i-heroicons-bell"/)
    expect(bell).toMatch(/i-heroicons-bell-slash/)
  })

  it('menekan lonceng membuka pengaturan, bukan langsung mematikan', () => {
    // Mematikan satu klik akan menghapus sambungan tanpa niat.
    expect(bell).toMatch(/@click\.stop="open = true"/)
  })

  it('menyambungkan memakai link() ke akun kartu ini', () => {
    expect(bell).toMatch(/link\(option\.packageName, props\.accountId\)/)
  })

  it('melepas hanya memanggil unlink, tidak pernah menghapus akun', () => {
    // Menyentuh akun di sini akan menghapus akun hanya karena sambungan dilepas.
    expect(bell).toMatch(/await unlink\(/)
    expect(bell).not.toMatch(/deleteAccount|removeAccount/)
  })

  it('aplikasi yang menunjuk akun lain tidak bisa diambil alih diam-diam', () => {
    expect(bell).toMatch(/conflictWith/)
    expect(bell).toMatch(/Dipakai \$\{option\.conflictWith\}/)
  })

  it('mengubah sambungan menyegarkan pemetaan dan kartu', () => {
    expect(bell).toMatch(/await refresh\(\)/)
    expect(bell).toMatch(/emit\('changed'\)/)
  })
})

describe('Pengaturan hanya menjelaskan', () => {
  it('tidak lagi memuat daftar sumber notifikasi', () => {
    // Daftar global dipindah ke halaman Akun.
    expect(settingsCode).not.toMatch(/catalogApps\(/)
    expect(settingsCode).not.toMatch(/unlinkedApps\(/)
    expect(settingsCode).not.toMatch(/askConnect/)
  })

  it('tetap menjelaskan aturan privasi', () => {
    expect(settingsCode).toMatch(/Tidak pernah disimpan/)
    expect(settingsCode).toMatch(/OTP/)
  })

  it('mengarahkan ke halaman Akun untuk mengatur sumber', () => {
    expect(settingsCode).toMatch(/Mengatur sumber notifikasi/)
    expect(settingsCode).toMatch(/goToAccounts/)
  })

  it('masih punya preferensi tema dan keluar', () => {
    expect(settingsCode).toMatch(/toggleTheme/)
    expect(settingsCode).toMatch(/handleLogout/)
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
