import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

/**
 * Lonceng notifikasi di kartu rekening.
 *
 * Laporan (2026-12-05): "gua pengen revamp tempat notifikasi terhubung langsung
 * di halaman account aja, di samping Ubah alokasi pojok kanan ada button dengan
 * notif icon. Menyala berarti sedang listen ke aplikasi buat ditangkap
 * notifnya; ditekan lagi dan ada icon lonceng silang berarti tidak aktif.
 * Setting lebih simpel dan hanya menjelaskan aturan, privasi, dan preferensi."
 *
 * Sebelumnya sambungan notifikasi berupa daftar GLOBAL di halaman Pengaturan.
 * Itu memisahkan "aplikasi mana" dari "akun mana", padahal keduanya satu
 * keputusan — untuk mematikan satu aplikasi, pengguna harus mencari akunnya di
 * halaman lain.
 *
 * Kontrak yang dijaga di sini:
 *  - satu lonceng per kartu rekening, menyala hanya bila ADA sumber yang
 *    menunjuk akun itu;
 *  - menekan lonceng membuka pengaturan, bukan langsung mematikan (satu klik
 *    tidak boleh membuang sambungan tanpa niat);
 *  - aplikasi yang sudah menunjuk akun lain tidak bisa diambil alih diam-diam;
 *  - melepas hanya memanggil unlink, tidak pernah menyentuh akun.
 *
 * Test statis: repo ini tidak memakai @vue/test-utils, dan perilakunya hidup di
 * komponen Vue. Verifikasi perilaku dilakukan di browser.
 */

const root = process.cwd() + '/'
const read = (p: string) => readFileSync(`${root}${p}`, 'utf8').replace(/\r\n/g, '\n')

const bell = read('app/components/accounts/AccountNotificationBell.vue')
const accounts = read('app/pages/accounts/index.vue')
const settings = read('app/pages/settings/index.vue')

describe('Lonceng per rekening', () => {
  it('dipasang di kartu akun, bukan sebagai daftar global', () => {
    expect(accounts).toMatch(/<AccountNotificationBell/)
    expect(accounts).toMatch(/:account-id="acc\.id"/)
    expect(accounts).toMatch(/:account-name="acc\.name"/)
  })

  it('menyala hanya bila ada sumber yang menunjuk akun ini', () => {
    // `linked` = pemetaan yang accountId-nya sama dengan kartu ini.
    const block = bell.match(/const linked = computed\([\s\S]*?\n\)/)?.[0] ?? ''
    expect(block, 'computed linked tidak ditemukan').toBeTruthy()
    expect(block).toMatch(/m\.accountId === props\.accountId/)

    expect(bell).toMatch(/linked\.length \? 'i-heroicons-bell' : 'i-heroicons-bell-slash'/)
  })

  it('menekan lonceng membuka pengaturan, tidak langsung mematikan', () => {
    // Satu klik yang mematikan akan membuang sambungan tanpa niat.
    expect(bell).toMatch(/@click\.stop="open = true"/)
  })

  it('menyediakan aksi Nyalakan dan Matikan', () => {
    expect(bell).toMatch(/option\.on \? 'Matikan' : 'Nyalakan'/)
  })

  it('menyambungkan ke akun kartu ini, bukan akun lain', () => {
    expect(bell).toMatch(/link\(option\.packageName, props\.accountId\)/)
  })

  it('melepas hanya memanggil unlink, tidak pernah menghapus akun', () => {
    // Menyentuh akun di sini akan menghapus akun hanya karena sambungan dilepas.
    expect(bell).toMatch(/await unlink\(/)
    expect(bell).not.toMatch(/deleteAccount|removeAccount|updateAccount/)
  })

  /**
   * Laporan: "kenapa ada telegram dan ada Telegram".
   *
   * Server dulu meringkas `org.telegram.messenger` menjadi `telegram`, sehingga
   * perangkat melaporkan satu identitas dan pemetaan menyimpan identitas lain.
   * Daftar menampilkan keduanya.
   */
  it('satu aplikasi tidak muncul dua kali karena kunci nama bank lama', () => {
    // Kunci pemetaan diterjemahkan ke package sebelum dibandingkan, jadi baris
    // `telegram` bertemu baris `org.telegram.messenger`.
    const block = bell.match(/const packagesOf = \(key: string\)[\s\S]*?\n {2}\}/)?.[0] ?? ''
    expect(block, 'helper packagesOf tidak ditemukan').toBeTruthy()
    expect(block).toMatch(/ALLOWED_SOURCES\.filter/)
    expect(block).toMatch(/s\.bank\.toLowerCase\(\) === value/)
  })

  it('melepas ikut menghapus kunci nama bank lama', () => {
    // Tanpa ini, baris lama tetap menunjuk akun dan notifikasi terus
    // diteruskan walau tombolnya sudah dimatikan.
    const start = bell.indexOf('const toggle = async')
    expect(start, 'toggle tidak ditemukan').toBeGreaterThan(-1)

    // Ambil sampai `saving.value = null` — penanda akhir blok toggle.
    const end = bell.indexOf('saving.value = null', start)
    const block = bell.slice(start, end)

    expect(block).toMatch(/sourceBank\(option\.packageName\)/)
    expect(block).toMatch(/for \(const key of keys\)/)
    expect(block).toMatch(/await unlink\(key\)/)
  })

  it('aplikasi yang menunjuk akun lain tidak bisa diambil alih diam-diam', () => {
    expect(bell).toMatch(/conflictWith/)
    expect(bell).toMatch(/Dipakai \$\{option\.conflictWith\}/)
    // Tombolnya dinonaktifkan selama konflik.
    expect(bell).toMatch(/:disabled="[^"]*option\.conflictWith/)
  })

  it('mengubah sambungan menyegarkan pemetaan dan memberi tahu induk', () => {
    expect(bell).toMatch(/await refresh\(\)/)
    expect(bell).toMatch(/emit\('changed'\)/)
  })

  it('halaman Akun memuat pemetaan sekali, bukan per kartu', () => {
    // Satu permintaan untuk data yang sama; kalau per kartu, N akun = N request.
    expect(accounts).toMatch(/loadNotificationMappings\(\)/)
    expect(accounts).toMatch(/useNotificationSources\(\)/)
  })
})

describe('Pengaturan jadi lebih sederhana', () => {
  it('tidak lagi memuat daftar sumber notifikasi', () => {
    expect(settings).not.toMatch(/catalogApps\(/)
    expect(settings).not.toMatch(/unlinkedApps\(/)
    expect(settings).not.toMatch(/askConnect/)
    expect(settings).not.toMatch(/Sambungkan/)
  })

  it('hanya menjelaskan aturan dan privasi', () => {
    expect(settings).toMatch(/Yang ditangkap/)
    expect(settings).toMatch(/Tidak pernah disimpan/)
    expect(settings).toMatch(/Mengatur sumber notifikasi/)
  })

  it('mengarahkan ke halaman Akun untuk mengatur sumber', () => {
    expect(settings).toMatch(/goToAccounts/)
    expect(settings).toMatch(/navigateTo\('\/accounts'\)/)
  })

  it('masih punya preferensi tema dan keluar', () => {
    expect(settings).toMatch(/toggleTheme/)
    expect(settings).toMatch(/handleLogout/)
  })
})
