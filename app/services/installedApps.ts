import { Capacitor, registerPlugin } from '@capacitor/core'

/** Aplikasi bank yang terpasang di perangkat. */
export interface IInstalledApp {
  packageName: string
  label: string
  enabled: boolean
}

interface IInstalledAppsPlugin {
  getInstalledApps(options: { packages: string[] }): Promise<{ apps: IInstalledApp[] }>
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
