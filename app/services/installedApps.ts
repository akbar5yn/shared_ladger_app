import { Capacitor, registerPlugin } from '@capacitor/core'

/** Aplikasi bank yang terpasang di perangkat. */
export interface IInstalledApp {
  packageName: string
  label: string
  enabled: boolean
}

interface IInstalledAppsPlugin {
  getInstalledApps(options: { packages: string[] }): Promise<{ apps: IInstalledApp[] }>
  /**
   * Cari di SEMUA aplikasi terpasang, bukan hanya daftar package yang kita
   * ketahui.
   *
   * Inilah yang membuat bank baru bisa ditemukan tanpa menebak package
   * name-nya: pencocokan berdasar label, jadi "aladin" menemukan "Bank
   * Aladin" apa pun package aslinya. Butuh QUERY_ALL_PACKAGES di manifest.
   */
  searchInstalledApps(options: { query: string }): Promise<{ apps: IInstalledApp[] }>
  /**
   * Tulis daftar package yang boleh ditangkap ke storage perangkat.
   *
   * Listener notifikasi membacanya, jadi inilah yang membuat "tautkan aplikasi
   * apa pun" benar-benar berfungsi — tanpa ini, listener memakai daftar
   * hardcode dan aplikasi yang ditautkan tidak akan pernah tertangkap.
   */
  saveAllowedPackages(options: { packages: string[] }): Promise<{ count: number }>
  getAllowedPackages(): Promise<{ packages: string[] }>
}

/**
 * Daftar aplikasi bank yang terpasang.
 *
 * Hanya ada di build Android. Di web, pemanggilan harus dicek lewat
 * `isInstalledAppsAvailable()` — kalau tidak, console dipenuhi error
 * "not implemented on web" setiap halaman dimuat.
 */
export const isInstalledAppsAvailable = (): boolean => {
  try {
    return Capacitor.isNativePlatform()
  } catch {
    return false
  }
}

let plugin: IInstalledAppsPlugin | null = null

const installedAppsPlugin = (): IInstalledAppsPlugin => {
  if (!plugin) {
    plugin = registerPlugin<IInstalledAppsPlugin>('InstalledApps')
  }
  return plugin
}

/**
 * Tanya perangkat aplikasi mana (dari daftar kandidat) yang terpasang.
 *
 * `packages` WAJIB dikirim: plugin tidak menyimpan daftar bank sendiri, supaya
 * tidak ada dua sumber kebenaran. Android juga hanya bisa melihat package yang
 * dideklarasikan di `<queries>` manifest, jadi menanyakan yang lain hanya
 * membuang waktu.
 *
 * Mengembalikan array kosong di luar Android, bukan melempar — pemanggil
 * memperlakukannya sebagai "tidak ada yang terpasang", yang memang benar.
 */
export const installedBankApps = async (
  packages: string[],
): Promise<IInstalledApp[]> => {
  if (!isInstalledAppsAvailable()) return []
  if (!packages.length) return []

  try {
    const res = await installedAppsPlugin().getInstalledApps({ packages })
    return Array.isArray(res?.apps) ? res.apps : []
  } catch (e) {
    console.error('Gagal membaca daftar aplikasi terpasang', e)
    return []
  }
}

/**
 * Cari aplikasi terpasang berdasar kata kunci — SEMUA aplikasi, bukan hanya
 * yang ada di daftar package kita.
 *
 * Kenapa terpisah dari `installedBankApps`: fungsi itu hanya bisa menanyakan
 * package yang sudah kita ketahui, jadi mustahil menemukan bank yang package
 * aslinya belum pernah kita tebak (persis kasus Bank Aladin, yang package
 * aslinya `id.aladinbank.mobile` sementara kodenya menanyakan `com.aladin`).
 *
 * Mengembalikan array kosong di luar Android, bukan melempar.
 */
export const searchInstalledApps = async (query: string): Promise<IInstalledApp[]> => {
  const q = query.trim()
  if (!q) return []
  if (!isInstalledAppsAvailable()) return []

  try {
    const res = await installedAppsPlugin().searchInstalledApps({ query: q })
    return Array.isArray(res?.apps) ? res.apps : []
  } catch (e) {
    console.error('Gagal mencari aplikasi terpasang', e)
    return []
  }
}

/**
 * Tulis daftar tautan ke perangkat.
 *
 * Dipanggil setiap kali daftar tautan berubah (tautkan / lepas / muat ulang).
 * Kegagalan tidak boleh menggagalkan aksi user: pemetaan di server sudah
 * tersimpan, dan daftar ini akan disegarkan lagi saat aplikasi dibuka.
 */
export const saveAllowedPackages = async (packages: string[]): Promise<boolean> => {
  if (!isInstalledAppsAvailable()) return false

  try {
    const res = await installedAppsPlugin().saveAllowedPackages({ packages })
    return typeof res?.count === 'number'
  } catch (e) {
    console.error('Gagal menyimpan daftar izin ke perangkat', e)
    return false
  }
}

/** Baca kembali daftar yang tersimpan di perangkat (untuk verifikasi). */
export const readAllowedPackages = async (): Promise<string[]> => {
  if (!isInstalledAppsAvailable()) return []

  try {
    const res = await installedAppsPlugin().getAllowedPackages()
    return Array.isArray(res?.packages) ? res.packages : []
  } catch (e) {
    console.error('Gagal membaca daftar izin perangkat', e)
    return []
  }
}
