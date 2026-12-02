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
import type { IBankAppOption } from './bankAppOptions'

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
    try {
      mappings.value = await notificationMappingService().list()
      installed.value = await installedBankApps(ALLOWED_PACKAGES)

      // Segarkan daftar izin di perangkat setiap kali tautan dimuat.
      //
      // Ini yang membuat listener native mengikuti data server, bukan daftar
      // hardcode. Tanpa langkah ini, aplikasi yang ditautkan tetap tidak
      // tertangkap sampai user menutup-buka aplikasi.
      await syncAllowedToDevice()
    } catch (e) {
      console.error('Gagal memuat sumber notifikasi', e)
      error.value = 'Gagal memuat daftar aplikasi.'
    } finally {
      isLoading.value = false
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

  const accountFor = (sourcePkg: string) =>
    mappings.value.find((m) => m.sourcePkg === sourcePkg)?.account ?? null

  /**
   * Daftar aplikasi bank untuk dijadikan akun.
   *
   * Satu daftar, bukan dua: aplikasi terpasang dan aplikasi yang didukung
   * tetapi tidak terpasang digabung, dengan label dari perangkat bila ada.
   *
   * `linked` dihitung dari PEMETAAN, bukan kemiripan nama. Sebelumnya status
   * "Sudah ada" ditebak dari nama akun, sehingga akun "BNI" tidak cocok dengan
   * label "BNI (Wondr)" dan tetap tampil "Buat" padahal sudah tertaut.
   */
  const appOptions = (accounts: { id: string; name: string }[]): IBankAppOption[] => {
    const installedMap = new Map(installed.value.map((a) => [a.packageName, a]))
    const accountById = new Map(accounts.map((a) => [a.id, a]))

    return ALLOWED_PACKAGES.map((pkg) => {
      const device = installedMap.get(pkg)
      const label = device?.label ?? sourceLabel(pkg)
      const mapping = mappings.value.find((m) => m.sourcePkg === pkg)
      const linkedAccount = mapping ? accountById.get(mapping.accountId) ?? null : null

      return {
        packageName: pkg,
        label,
        installed: !!device,
        mappedTo: mapping?.account?.name ?? null,
        // Aplikasi yang menunjuk akun LAIN tidak bisa ditautkan ulang di sini;
        // memindahkannya diam-diam akan membajak akun yang sudah benar.
        conflict: !!linkedAccount,
        bank: sourceBank(pkg) ?? '',
        linked: !!linkedAccount,
        accountName: linkedAccount?.name ?? null,
        installedOnDevice: !!device,
      }
    })
  }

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
    optionsFor,
    appOptions,
    accountFor,
    link,
    unlink,
    setMapping,
    setMappings,
    removeMapping,
  }
}
