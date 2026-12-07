import {
  notificationMappingService,
  type INotificationMapping,
} from '~/services/notification-mapping.service'
import {
  installedBankApps,
  isInstalledAppsAvailable,
  saveAllowedPackages,
  searchInstalledApps,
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
   * Menanya SEMUA aplikasi terpasang, bukan hanya daftar package yang kita
   * ketahui — jadi bank yang package aslinya belum pernah masuk kode tetap
   * bisa ditemukan. Pencocokan berdasar label, bukan package name.
   *
   * Berbeda dari `refresh()`: hasilnya tidak disimpan ke state, dan tidak
   * menunggu pemetaan.
   */
  const searchInstalled = async (query: string): Promise<IInstalledApp[]> =>
    searchInstalledApps(query)

  /**
   * Tulis daftar tautan ke storage perangkat.
   *
   * Sumbernya endpoint `/allowed-packages`, BUKAN `mappings` mentah.
   *
   * Kenapa penting: pemetaan bisa tersimpan sebagai kunci LAMA (nama bank,
   * mis. `telegram`) sementara listener native membandingkan dengan package
   * asli (`org.telegram.messenger`). Menulis kunci mentah berarti aplikasi itu
   * tidak pernah cocok dan notifikasinya dibuang — gejalanya "telegram tidak
   * masuk sama sekali".
   *
   * Server sudah menerjemahkan kunci lama ke package (lihat
   * `resolveSourcePackages` di backend), jadi klien cukup memakai hasilnya.
   *
   * Kegagalan tidak dilempar: pemetaan di server sudah tersimpan, dan daftar
   * ini disegarkan lagi saat aplikasi dibuka.
   */
  const syncAllowedToDevice = async () => {
    try {
      const packages = await notificationMappingService().allowedPackages()

      // Jangan menulis daftar kosong karena permintaan gagal: itu akan
      // MENGHAPUS izin yang sudah ada di perangkat.
      if (!packages.length && mappings.value.length) return

      await saveAllowedPackages(packages)
    } catch (e) {
      console.error('Gagal menyinkronkan daftar izin', e)
    }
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
   * Sumber yang SUDAH tersambung ke sebuah akun.
   *
   * Halaman Pengaturan memakai ini untuk bagian "tersambung": yang relevan di
   * sana adalah sumber mana yang aktif mengirim notifikasi.
   *
   * Sebelumnya fungsi ini memetakan `ALLOWED_PACKAGES` tanpa menyaring, jadi
   * aplikasi yang akunnya sudah dihapus (mis. Telegram) tetap tampil sebagai
   * "Belum tersambung" — seolah masih ada yang bisa disambungkan padahal
   * akunnya sudah tidak ada.
   */
  const catalogApps = (): IBankAppOption[] => {
    return mappings.value.map((mapping) => {
      const device = installed.value.find(
        (a) => a.packageName === mapping.sourcePkg,
      )

      return {
        packageName: mapping.sourcePkg,
        label: device?.label ?? sourceLabel(mapping.sourcePkg),
        installed: !!device,
        mappedTo: mapping.account?.name ?? null,
        conflict: false,
        bank: sourceBank(mapping.sourcePkg) ?? '',
        hasAccount: true,
        accountName: mapping.account?.name ?? null,
        connectedTo: mapping.account?.name ?? null,
      }
    })
  }

  /**
   * Sumber yang BELUM tersambung, untuk dipilih lagi setelah "Lepaskan".
   *
   * Tanpa daftar ini, melepas satu sumber membuat barisnya hilang dan tidak ada
   * jalan untuk menyambungkannya kembali dari halaman Pengaturan — pengguna
   * harus menebak bahwa jalurnya ada di modal Tambah Akun.
   *
   * Gabungan dua sumber, karena keduanya menjawab pertanyaan berbeda:
   *  - katalog package yang didukung server (bisa menerima notifikasi dari
   *    perangkat lain),
   *  - aplikasi yang benar-benar terpasang di HP ini (label aslinya dikenal).
   *
   * Daftar ini hanya DIPAKAI di bagian "Belum tersambung" — bagian
   * "Tersambung" tetap memakai `catalogApps()`, jadi sumber yang akunnya
   * dihapus tidak muncul sebagai baris aktif.
   */
  const unlinkedApps = (): IBankAppOption[] => {
    const linked = new Set(mappings.value.map((m) => m.sourcePkg))
    const seen = new Set<string>()
    const result: IBankAppOption[] = []

    const add = (pkg: string, label: string, installed: boolean) => {
      if (!pkg || seen.has(pkg) || linked.has(pkg)) return
      seen.add(pkg)

      result.push({
        packageName: pkg,
        label,
        installed,
        mappedTo: null,
        conflict: false,
        bank: sourceBank(pkg) ?? '',
        hasAccount: false,
        accountName: null,
        connectedTo: null,
      })
    }

    // Yang terpasang didahulukan: labelnya paling mungkin dikenali pengguna.
    for (const app of installed.value) add(app.packageName, app.label, true)
    for (const pkg of ALLOWED_PACKAGES) add(pkg, sourceLabel(pkg), false)

    return result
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
    unlinkedApps,
    accountFor,
    link,
    unlink,
    setMapping,
    setMappings,
    removeMapping,
  }
}
