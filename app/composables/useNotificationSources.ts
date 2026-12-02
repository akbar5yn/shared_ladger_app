import {
  notificationMappingService,
  type INotificationMapping,
} from '~/services/notification-mapping.service'
import {
  installedBankApps,
  isInstalledAppsAvailable,
  type IInstalledApp,
} from '~/services/installedApps'
import {
  ALLOWED_PACKAGES,
  sourceBank,
  sourceLabel,
} from '../../constant/package.helper'
import { suggestedAccountName, type IBankAppOption } from './bankAppOptions'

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
    } catch (e) {
      console.error('Gagal memuat sumber notifikasi', e)
      error.value = 'Gagal memuat daftar aplikasi.'
    } finally {
      isLoading.value = false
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

  const accountFor = (sourcePkg: string) =>
    mappings.value.find((m) => m.sourcePkg === sourcePkg)?.account ?? null

  /**
   * Daftar aplikasi bank untuk dijadikan akun.
   *
   * Satu daftar, bukan dua: aplikasi terpasang dan aplikasi yang didukung
   * tetapi tidak terpasang digabung, dengan label dari perangkat bila ada.
   *
   * `hasAccount` dihitung dari nama akun yang cocok dengan label aplikasi —
   * ini pendekatan yang sama dengan `isCreated` di useAccountManager, supaya
   * modal tidak punya dua definisi berbeda tentang "akun ini sudah ada".
   */
  const appOptions = (accounts: { id: string; name: string }[]): IBankAppOption[] => {
    const installedMap = new Map(installed.value.map((a) => [a.packageName, a]))
    const names = accounts.map((a) => a.name.toLowerCase())

    return ALLOWED_PACKAGES.map((pkg) => {
      const device = installedMap.get(pkg)
      const label = device?.label ?? sourceLabel(pkg)
      const mapping = mappings.value.find((m) => m.sourcePkg === pkg)
      const mappedAccountId = mapping?.accountId ?? null

      // Cocokkan akun berdasarkan nama: label aplikasi yang dipangkas.
      // Akun "Blu BCA" cocok untuk aplikasi berlabel "Blu BCA".
      const suggested = suggestedAccountName(label).toLowerCase()
      const match = names.findIndex(
        (n) => n === suggested || n.includes(suggested) || suggested.includes(n),
      )
      const matchedAccount = match >= 0 ? accounts[match] : null

      return {
        packageName: pkg,
        label,
        installed: !!device,
        mappedTo: mapping?.account?.name ?? null,
        conflict: !!mappedAccountId && mappedAccountId !== matchedAccount?.id,
        bank: sourceBank(pkg) ?? '',
        hasAccount: !!matchedAccount,
        accountName: matchedAccount?.name ?? null,
      }
    })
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
    setMapping,
    setMappings,
    removeMapping,
  }
}
