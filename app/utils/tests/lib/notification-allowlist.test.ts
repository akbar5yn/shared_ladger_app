import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

/**
 * Guard untuk bug "sudah ditautkan tapi notifikasi tidak masuk".
 *
 * Tiga lapis filter dulu memblokir notifikasi SEBELUM sampai ke server:
 *
 *  1. `AppNotificationListener.kt` — `listOf("bca","aladin","telegram")`
 *  2. `useBankObserver.ts` — `isAllowedPackage(pkg)` membuang package
 *  3. `constant/package.helper.ts` — `ALLOWED_SOURCES`
 *
 * Akibatnya aksi "tautkan aplikasi apa pun" tidak mungkin berfungsi: aplikasi
 * di luar ketiga daftar itu tidak akan pernah tertangkap, walau user sudah
 * menautkannya dan server menerimanya.
 *
 * Perbaikannya: daftar izin menjadi DATA per user (dari server), dibaca
 * perangkat dari storage. Test ini mengunci bahwa hardcode tidak kembali.
 *
 * Catatan: test statis, karena perilaku ini hidup di Kotlin + plugin native
 * yang tidak bisa dijalankan di Vitest. Langkah verifikasi manual ada di bawah.
 */

const root = process.cwd() + '/'
const read = (p: string) => readFileSync(`${root}${p}`, 'utf8').replace(/\r\n/g, '\n')

const listener = read('android/app/src/main/java/com/example/app/AppNotificationListener.kt')
const prefsKt = read('android/app/src/main/java/com/example/app/NotificationPrefs.kt')
const mainActivity = read('android/app/src/main/java/com/example/app/MainActivity.kt')
const observer = read('app/composables/useBankObserver.ts')
const sources = read('app/composables/useNotificationSources.ts')
const installedApps = read('app/services/installedApps.ts')

/**
 * Buang komentar sebelum memeriksa kode.
 *
 * Komentar di berkas ini sengaja menyebut `listOf("bca", ...)` untuk
 * menjelaskan bug yang diperbaiki. Memeriksa teks mentah akan menandai
 * dokumentasi sebagai pelanggaran.
 */
const stripComments = (source: string): string =>
  source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')

const listenerCode = stripComments(listener)

describe('Listener native — daftar izin dari storage, bukan hardcode', () => {
  it('tidak lagi memakai daftar bank hardcode', () => {
    // Ini baris yang menyebabkan semua aplikasi lain tidak pernah tertangkap.
    expect(listenerCode).not.toMatch(/listOf\(\s*"bca"/)
    expect(listenerCode).not.toMatch(/allowedAppKeywords/)
  })

  it('membaca daftar izin dari SharedPreferences', () => {
    expect(listenerCode).toMatch(/KEY_ALLOWED_PACKAGES/)
    expect(listenerCode).toMatch(/NotificationPrefs\.open/)
  })

  it('mencocokkan package secara PERSIS, bukan contains', () => {
    // `contains("bca")` menyatukan com.bca dan com.bcadigital.blu.
    expect(listenerCode).toMatch(/value == allowed/)
    expect(listenerCode).not.toMatch(/contains\(it,\s*ignoreCase\s*=\s*true\)/)
  })

  it('tidak menangkap apa pun bila belum ada tautan', () => {
    // Menangkap semua notifikasi HP tanpa izin user tidak boleh terjadi.
    expect(listenerCode).toMatch(/if \(raw\.isBlank\(\)\) return emptySet\(\)/)
  })
})

describe('Kunci storage — satu sumber, tidak ditulis ulang', () => {
  it('nama file dan kunci didefinisikan sekali di NotificationPrefs', () => {
    expect(prefsKt).toMatch(/const val FILE = "BankNotifications"/)
    expect(prefsKt).toMatch(/const val KEY_ALLOWED_PACKAGES/)
  })

  it('plugin memakai objek yang sama, bukan string lepas', () => {
    expect(mainActivity).toMatch(/NotificationPrefs\.open/)
    expect(mainActivity).toMatch(/NotificationPrefs\.KEY_ALLOWED_PACKAGES/)
  })
})

describe('Plugin native — bisa menulis dan membaca daftar izin', () => {
  it('mengekspos saveAllowedPackages dan getAllowedPackages', () => {
    expect(mainActivity).toMatch(/fun saveAllowedPackages/)
    expect(mainActivity).toMatch(/fun getAllowedPackages/)
  })

  it('menormalkan package (trim + lowercase) sebelum disimpan', () => {
    expect(mainActivity).toMatch(/\.trim\(\)/)
    expect(mainActivity).toMatch(/\.lowercase\(\)/)
  })

  it('klien punya jalur tulis dan baca yang sesuai', () => {
    expect(installedApps).toMatch(/saveAllowedPackages/)
    expect(installedApps).toMatch(/readAllowedPackages/)
    expect(installedApps).toMatch(/getAllowedPackages/)
  })
})

describe('Klien — berhenti membuang package yang ditautkan', () => {
  it('observer tidak lagi memakai daftar bank hardcode', () => {
    expect(observer).not.toMatch(/isAllowedPackage/)
    expect(observer).not.toMatch(/package\.helper/)
  })

  it('observer tetap mengirim package apa adanya ke server', () => {
    // Server yang menentukan dikenal atau tidak; klien tidak boleh memutuskan.
    expect(observer).toMatch(/sourcePkg:\s*item\.pkg/)
    expect(observer).toMatch(/if \(!item\.pkg\) return/)
  })
})

describe('Sinkronisasi — tautan ikut ditulis ke perangkat', () => {
  it('refresh menulis daftar tautan ke storage perangkat', () => {
    // Tanpa ini, aplikasi yang ditautkan tetap tidak tertangkap sampai user
    // menutup-buka aplikasi.
    expect(sources).toMatch(/syncAllowedToDevice/)
    expect(sources).toMatch(/saveAllowedPackages\(packages\)/)
  })

  it('daftar izin diambil dari pemetaan, bukan dari konstanta', () => {
    expect(sources).toMatch(/mappings\.value\.map\(\(m\) => m\.sourcePkg\)/)
  })

  it('menyediakan aksi tautkan dan lepas', () => {
    expect(sources).toMatch(/const link = async/)
    expect(sources).toMatch(/const unlink = async/)
  })
})

/**
 * Verifikasi manual (wajib setelah build APK):
 *
 *  1. Tautkan satu aplikasi bank di modal Tambah Akun.
 *  2. Kirim notifikasi dari aplikasi itu (mis. transfer kecil).
 *  3. Notifikasi harus masuk antrean /pending dengan akun yang benar.
 *  4. Lepas tautan, ulangi langkah 2: notifikasi TIDAK boleh masuk.
 *  5. Pasang aplikasi bank lain yang tidak ada di konstanta kode, tautkan,
 *     ulangi langkah 2: harus masuk. Ini yang membuktikan hardcode benar-benar
 *     hilang.
 */
