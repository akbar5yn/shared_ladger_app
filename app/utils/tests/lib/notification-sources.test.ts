import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import {
  ALLOWED_PACKAGES,
  ALLOWED_SOURCES,
  isAllowedPackage,
  sourceBank,
  sourceLabel,
} from '../../../../constant/package.helper'

/**
 * Daftar sumber notifikasi harus sama di klien dan backend.
 *
 * Sejarah bug-nya penting:
 *
 *  #2 (lama): klien menyaring per kata kunci pendek (`bca`) sementara perangkat
 *     mengirim package (`com.bca`). Notifikasi lolos di native lalu dibuang
 *     diam-diam di JS.
 *
 *  #3 (2026-12-02): penyaringan per NAMA BANK membuat dua aplikasi BCA
 *     (`com.bca` dan `com.bcadigital.blu`) tidak bisa dibedakan, sehingga satu
 *     pemetaan membajak rekening yang lain.
 *
 * Aturan sekarang: daftar menyebut PACKAGE APLIKASI, dan pencocokan harus
 * PERSIS (`includes` akan meloloskan `com.contoh.bca`).
 */

const root = process.cwd() + '/'
const read = (p: string) => readFileSync(`${root}${p}`, 'utf8').replace(/\r\n/g, '\n')

/**
 * Buang komentar HTML dan JS.
 *
 * Komentar di berkas ini sengaja menyebut hal yang sudah dihapus untuk
 * menjelaskan alasannya; memeriksa teks mentah akan menandai dokumentasi
 * sebagai pelanggaran.
 */
const stripComments = (source: string): string =>
  source
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')

const backendBanks = read('../shared-ledger-api/src/common/constants/banks.constant.ts')

/**
 * Semua tangkapan grup pertama. `m[1]` bertipe `string | undefined` di bawah
 * `noUncheckedIndexedAccess`, dan test ini ikut di-typecheck saat build.
 */
const captureAll = (source: string, pattern: RegExp): string[] =>
  [...source.matchAll(pattern)]
    .map((m) => m[1])
    .filter((v): v is string => typeof v === 'string')

/** Package yang didaftarkan backend, dari `packages: [...]`. */
const backendPackages = [...backendBanks.matchAll(/packages:\s*\[([^\]]+)\]/g)]
  .flatMap((m) => captureAll(m[1] ?? '', /'([^']+)'/g))

describe('Daftar sumber — klien', () => {
  it('mengenali package BCA mobile dan Blu sebagai dua sumber berbeda', () => {
    expect(ALLOWED_PACKAGES).toContain('com.bca')
    expect(ALLOWED_PACKAGES).toContain('com.bcadigital.blu')
  })

  it('mengenali paket Blu BCA dari perangkat', () => {
    // Inilah paket yang dilaporkan user: com.bcadigital.blu.
    expect(isAllowedPackage('com.bcadigital.blu')).toBe(true)
  })

  it('mengenali paket BNI Wondr', () => {
    expect(isAllowedPackage('id.co.bni.wondr')).toBe(true)
  })

  it('TIDAK meloloskan package yang hanya mirip', () => {
    // `includes('bca')` akan meloloskan ini — itu bug yang harus dicegah.
    expect(isAllowedPackage('com.contoh.bca')).toBe(false)
  })

  it('mengenali varian flavor dengan akhiran titik', () => {
    expect(isAllowedPackage('com.bca.staging')).toBe(true)
  })

  it('memberi label yang membedakan dua aplikasi BCA', () => {
    expect(sourceLabel('com.bca')).not.toBe(sourceLabel('com.bcadigital.blu'))
  })

  it('mengetahui bank pemilik package', () => {
    expect(sourceBank('com.bcadigital.blu')).toBe('bca')
    expect(sourceBank('com.bca')).toBe('bca')
  })

  it('paket tak dikenal memakai namanya sendiri sebagai label', () => {
    expect(sourceLabel('com.tidak.dikenal')).toBe('com.tidak.dikenal')
  })
})

describe('Daftar sumber — klien vs backend', () => {
  it('setiap package klien juga didaftarkan backend', () => {
    for (const pkg of ALLOWED_PACKAGES) {
      expect(backendPackages).toContain(pkg)
    }
  })

  it('klien tidak ketinggalan package yang didukung backend', () => {
    // Kalau backend menambah aplikasi dan klien tidak, notifikasinya dibuang
    // diam-diam sebelum pernah dikirim (bug #2).
    const nonTest = ALLOWED_SOURCES.filter((s) => !s.isTest).map((s) => s.pkg)
    const backendNonTest = backendPackages.filter((p) => p !== 'org.telegram.messenger')

    for (const pkg of backendNonTest) {
      expect(nonTest).toContain(pkg)
    }
  })
})

describe('Deteksi aplikasi terpasang', () => {
  const sources = read('app/composables/useNotificationSources.ts')

  // Bug (2026-12-02): "gk muncul Aladin padahal aplikasinya udah ke install,
  // harus uninstall lalu install lagi baru ke deteksi".
  //
  // `installed` diambil SETELAH pemetaan, di dalam `try` yang sama. Kalau
  // permintaan pemetaan gagal, barisnya tidak tercapai dan daftar aplikasi
  // tidak pernah disegarkan — jadi yang tampak "basi" adalah state tersimpan,
  // bukan perangkatnya.
  it('aplikasi terpasang tidak menunggu pemetaan berhasil', () => {
    expect(sources).toMatch(/Promise\.allSettled\(\[/)
    expect(sources).toMatch(/installedBankApps\(ALLOWED_PACKAGES\)/)

    // Keduanya harus berada di dalam allSettled, bukan berurutan dalam satu
    // blok try.
    const settled = sources.slice(
      sources.indexOf('Promise.allSettled'),
      sources.indexOf('isLoading.value = false'),
    )
    expect(settled).toMatch(/notificationMappingService\(\)\.list\(\)/)
    expect(settled).toMatch(/installedBankApps\(ALLOWED_PACKAGES\)/)
  })

  it('izin perangkat tidak ditimpa saat pemetaan gagal', () => {
    // Menyimpan daftar kosong karena permintaan gagal akan menghapus izin
    // yang sudah ada di perangkat, dan listener berhenti menangkap apa pun.
    // Karena itu sinkronisasi harus berada di dalam cabang SUKSES.
    const refresh = sources.slice(
      sources.indexOf('const refresh = async'),
      sources.indexOf('const searchInstalled'),
    )

    const fulfilled = refresh.indexOf("mappingResult.status === 'fulfilled'")
    const sync = refresh.indexOf('await syncAllowedToDevice()')
    const elseBranch = refresh.indexOf('} else {', fulfilled)

    expect(fulfilled, 'cabang fulfilled tidak ditemukan').toBeGreaterThan(-1)
    expect(sync, 'sinkronisasi tidak ditemukan').toBeGreaterThan(fulfilled)
    expect(sync, 'sinkronisasi harus sebelum else (yaitu hanya saat sukses)')
      .toBeLessThan(elseBranch)
  })

  it('menyediakan pencarian ke SEMUA aplikasi terpasang', () => {
    // Pencarian tidak boleh dibatasi daftar package yang kita ketahui: itu
    // justru penyebab Bank Aladin tidak pernah bisa ditemukan (package aslinya
    // `id.aladinbank.mobile`, sementara kode menanyakan `com.aladin`).
    expect(sources).toMatch(/const searchInstalled = async/)
    expect(sources).toMatch(/searchInstalled,/)
    expect(sources).toMatch(/searchInstalledApps\(query\)/)

    // Sisi layanan: memakai plugin `searchInstalledApps`, bukan
    // `installedBankApps(ALLOWED_PACKAGES)` yang hanya menanya paket known.
    const service = read('app/services/installedApps.ts')
    expect(service).toMatch(/searchInstalledApps\(options: \{ query: string \}\)/)
    expect(service).toMatch(/installedAppsPlugin\(\)\.searchInstalledApps\(/)

    const body = service.slice(
      service.indexOf('export const searchInstalledApps'),
      service.indexOf('export const saveAllowedPackages'),
    )
    expect(body).not.toMatch(/ALLOWED_PACKAGES/)
  })

  it('manifest memakai QUERY_ALL_PACKAGES, bukan daftar <queries>', () => {
    // `<queries>` berarti kembali menebak package name — persis yang membuat
    // bug ini ada. Tanpa izin ini, `getInstalledApplications` hanya
    // mengembalikan aplikasi yang dideklarasikan.
    //
    // Komentar di manifest sengaja menyebut `<queries>` untuk menjelaskan
    // kenapa blok itu dihapus, jadi yang diperiksa hanya XML-nya.
    const manifest = stripComments(read('android/app/src/main/AndroidManifest.xml'))

    expect(manifest).toMatch(/android\.permission\.QUERY_ALL_PACKAGES/)
    expect(manifest).not.toMatch(/<queries>/)
  })

  it('plugin native punya metode pencarian', () => {
    const main = read('android/app/src/main/java/com/example/app/MainActivity.kt')

    expect(main).toMatch(/fun searchInstalledApps\(call: PluginCall\)/)
    // Enumerasi semua aplikasi, bukan iterasi daftar kandidat.
    expect(main).toMatch(/getInstalledApplications\(/)
    expect(main).toMatch(/getApplicationLabel\(/)
  })
})
