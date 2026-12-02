import {
  notificationMappingService,
  type INotificationMapping,
} from '~/services/notification-mapping.service'
import {
  installedBankApps,
  isInstalledAppsAvailable,
  saveAllowedPackages,
  type IInstalledApp,
} from '~/services/installedApps'
import {
  ALLOWED_PACKAGES,
  sourceBank,
  sourceLabel,
} from '../../constant/package.helper'
import { mapInstalledApps, type IBankAppOption } from './bankAppOptions'

/** Satu baris pilihan aplikasi di form tambah akun. */
export interface ISourceOption {
  packageName: string
  /** Label dari perangkat bila terpasang, kalau tidak dari daftar kita. */
  label: string
  /** Terpasang di perangkat ini. */
  installed: boolean
  /** Sudah dipetakan ke akun ini / akun lain. */
  mappedTo: string | null
  /** Tidak bisa dipakai: sudah menunjuk akun lain. */
  conflict: boolean
  /** Nama bank untuk pengelompokan; hanya diisi daftar aplikasi terpasang. */
  bank?: string
}


/**
 * Pemilihan aplikasi sumber notifikasi untuk sebuah akun.
 *
 * Sumbernya dua:
 *  1. daftar package yang didukung (dari backend),
 *  2. daftar aplikasi yang benar-benar TERPASANG di perangkat (plugin native).
 *
 * Yang kedua penting: user tidak perlu menghafal package mana yang mengirim
 * notifikasi rekeningnya. Kalau aplikasinya terpasang, ia muncul dengan nama
 * yang dikenali; kalau tidak, tetap ditampilkan sebagai pilihan (notifikasi
 * bisa datang dari perangkat lain) dengan label dari daftar kita.
 */
export const useNotificationSources = () => {
  const mappings = useState<INotificationMapping[]>(
    'notification_mappings',
    () => [],
  )
  const installed = useState<IInstalledApp[]>('installed_bank_apps', () => [])
  const isLoading = useState<boolean>('notification_sources_loading', () => false)
  const error = useState<string | null>('notification_sources_error', () => null)

  const canDetectInstalled = computed(() => isInstalledAppsAvailable())

  const refresh = async () => {
    isLoading.value = true
    error.value = null

    // Dua sumber ini independen dan tidak boleh saling menunggu.
    //
    // Sebelumnya `installed` diambil SETELAH pemetaan berhasil, di dalam blok
    // `try` yang sama. Kalau permintaan pemetaan gagal (server sedang
    // di-deploy, jaringan putus), barisnya tidak pernah tercapai dan daftar
    // aplikasi terpasang tidak pernah disegarkan — aplikasi yang baru dipasang
    // tetap tidak muncul, dan satu-satunya jalan keluar tampaknya uninstall
    // lalu install ulang (yang kebetulan membuka aplikasi lagi dan membuat
    // permintaannya berhasil).
    const [mappingResult, installedResult] = await Promise.allSettled([
      notificationMappingService().list(),
      installedBankApps(ALLOWED_PACKAGES),
    ])

    if (mappingResult.status === 'fulfilled') {
      mappings.value = mappingResult.value
      // Hanya sinkron ke perangkat kalau pemetaannya benar-benar dimuat.
      // Menyimpan daftar kosong karena permintaan gagal akan menghapus izin
      // yang sudah ada di perangkat.
      await syncAllowedToDevice()
    } else {
      console.error('Gagal memuat pemetaan notifikasi', mappingResult.reason)
      error.value = 'Gagal memuat daftar aplikasi.'
    }

    if (installedResult.status === 'fulfilled') {
      installed.value = installedResult.value
    } else {
      console.error('Gagal membaca aplikasi terpasang', installedResult.reason)
    }

    isLoading.value = false
  }

  /**
   * Tanya perangkat SEKARANG untuk aplikasi yang cocok dengan kata kunci.
   *
   * Berbeda dari `refresh()`: hasilnya tidak disimpan ke state, dan tidak
   * menunggu pemetaan. Ini jalan keluar untuk deteksi yang kelihatan basi —
   * user mengetik nama aplikasi, dan perangkat ditanya ulang saat itu juga.
   */
  const searchInstalled = async (query: string): Promise<IInstalledApp[]> => {
    const q = query.trim().toLowerCase()
    if (!q) return []

    try {
      const all = await installedBankApps(ALLOWED_PACKAGES)
      return all.filter(
        (app) =>
          app.label.toLowerCase().includes(q) ||
          app.packageName.toLowerCase().includes(q),
      )
    } catch (e) {
      console.error('Gagal mencari aplikasi terpasang', e)
      return []
    }
  }

  /**
   * Tulis daftar tautan ke storage perangkat.
   *
   * Kegagalan tidak dilempar: pemetaan di server sudah tersimpan, dan daftar
   * ini akan disegarkan lagi saat aplikasi dibuka. Yang penting user tidak
   * melihat error hanya karena perangkat gagal menulis satu file.
   */
  const syncAllowedToDevice = async () => {
    const packages = mappings.value.map((m) => m.sourcePkg)
    await saveAllowedPackages(packages)
  }

  /**
   * Pilihan untuk sebuah akun.
   *
   * `accountId` menentukan mana yang dianggap "sudah dipetakan ke akun ini";
   * aplikasi yang menunjuk akun LAIN ditandai konflik, bukan disembunyikan —
   * user perlu tahu kenapa pilihannya tidak bisa dipakai.
   */
  const optionsFor = (accountId: string): ISourceOption[] => {
    const installedMap = new Map(installed.value.map((a) => [a.packageName, a]))

    return ALLOWED_PACKAGES.map((pkg) => {
      const device = installedMap.get(pkg)
      const mapping = mappings.value.find((m) => m.sourcePkg === pkg)
      const mappedTo = mapping?.account?.name ?? null
      const mappedAccountId = mapping?.accountId ?? null

      return {
        packageName: pkg,
        label: device?.label ?? pkg,
        installed: !!device,
        mappedTo,
        conflict: !!mappedAccountId && mappedAccountId !== accountId,
      }
    })
  }

  /**
   * Aplikasi bank yang TERPASANG di perangkat.
   *
   * Inilah isi modal Tambah Akun: daftarnya cermin aplikasi yang ada di HP.
   * Kalau BCA dihapus, barisnya hilang. Pemetaan notifikasi TIDAK menentukan
   * isi daftar ini — `hasAccount` hanya menandai apakah akunnya sudah dibuat.
   *
   * Sebelumnya daftar ini diambil dari katalog package, sehingga aplikasi yang
   * sudah dihapus tetap muncul.
   */
  const installedApps = (accounts: { id: string; name: string }[]): IBankAppOption[] =>
    mapInstalledApps(
      installed.value,
      mappings.value,
      accounts,
      sourceLabel,
      sourceBank,
    )

  /**
   * Semua aplikasi yang DIDUKUNG, dari katalog.
   *
   * Dipakai halaman Pengaturan: di sana yang relevan adalah aplikasi mana yang
   * tersambung ke notifikasi, bukan mana yang terpasang di HP ini. Notifikasi
   * bisa datang dari perangkat lain, jadi katalognya tetap lengkap.
   */
  const catalogApps = (): IBankAppOption[] => {
    return ALLOWED_PACKAGES.map((pkg) => {
      const mapping = mappings.value.find((m) => m.sourcePkg === pkg)
      const device = installed.value.find((a) => a.packageName === pkg)

      return {
        packageName: pkg,
        label: device?.label ?? sourceLabel(pkg),
        installed: !!device,
        mappedTo: mapping?.account?.name ?? null,
        conflict: false,
        bank: sourceBank(pkg) ?? '',
        hasAccount: !!mapping,
        accountName: mapping?.account?.name ?? null,
        connectedTo: mapping?.account?.name ?? null,
      }
    })
  }

  const accountFor = (sourcePkg: string) =>
    mappings.value.find((m) => m.sourcePkg === sourcePkg)?.account ?? null

  /**
   * Tautkan satu aplikasi ke satu akun.
   *
   * Menulis pemetaan di server, lalu menyegarkan daftar izin perangkat.
   * Keduanya harus terjadi bersamaan: pemetaan tanpa daftar izin berarti
   * notifikasi tetap dibuang di perangkat, dan daftar izin tanpa pemetaan
   * berarti notifikasi masuk tanpa akun tujuan.
   */
  const link = async (sourcePkg: string, accountId: string) => {
    await notificationMappingService().set(sourcePkg, accountId)
    await refresh()
  }

  /** Lepas tautan: aplikasi berhenti ditangkap untuk user ini. */
  const unlink = async (sourcePkg: string) => {
    await notificationMappingService().remove(sourcePkg)
    await refresh()
  }

  const setMapping = async (sourcePkg: string, accountId: string) => {
    await notificationMappingService().set(sourcePkg, accountId)
    await refresh()
  }

  /** Petakan beberapa aplikasi sekaligus ke satu akun (dipakai form tambah). */
  const setMappings = async (sourcePkgs: string[], accountId: string) => {
    await notificationMappingService().setMany(sourcePkgs, accountId)
    await refresh()
  }

  const removeMapping = async (sourcePkg: string) => {
    await notificationMappingService().remove(sourcePkg)
    await refresh()
  }

  return {
    mappings,
    installed,
    isLoading,
    error,
    canDetectInstalled,
    refresh,
    searchInstalled,
    optionsFor,
    installedApps,
    catalogApps,
    accountFor,
    link,
    unlink,
    setMapping,
    setMappings,
    removeMapping,
  }
}
