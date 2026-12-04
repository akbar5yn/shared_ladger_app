import type { ISourceOption } from '~/composables/useNotificationSources'

/**
 * Satu aplikasi bank yang terpasang di perangkat.
 *
 * PENTING: modal Tambah Akun adalah CERMIN APLIKASI TERPASANG. Kalau BCA
 * dihapus dari HP, barisnya hilang dari daftar. Pemetaan notifikasi tidak
 * ikut menentukan isi daftar ini.
 */
export interface IBankAppOption extends ISourceOption {
  /** Ada akun Ledger untuk aplikasi ini. */
  hasAccount: boolean
  /** Nama akun tersebut, bila ada. */
  accountName: string | null
  /** Akun yang menerima notifikasi aplikasi ini (hasil "Sambungkan"). */
  connectedTo: string | null
}

/**
 * Nama akun yang wajar untuk sebuah aplikasi.
 *
 * Label perangkat bisa panjang ("BCA digital by BCA", "BNI (Wondr)"). Nama akun
 * dipakai sebagai kunci pencocokan, jadi dipangkas ke bentuk yang stabil:
 * buang bagian "by ..." dan isi tanda kurung.
 */
export const suggestedAccountName = (label: string): string =>
  label
    .replace(/\s+by\s+.*$/i, '')
    .replace(/\s*\(.*?\)\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

/**
 * Apakah sebuah nama akun mewakili aplikasi ini.
 *
 * Dicocokkan setelah dinormalkan, karena user bebas menamai akunnya. Dipakai
 * HANYA untuk menampilkan "akun sudah ada" di modal — bukan untuk notifikasi.
 */
export const accountMatchesApp = (accountName: string, label: string): boolean => {
  const a = accountName.trim().toLowerCase()
  const b = suggestedAccountName(label).toLowerCase()

  if (!a || !b) return false
  if (a === b) return true

  // Cocok sebagian hanya bila potongannya cukup panjang: "bc" tidak boleh
  // dianggap cocok dengan "bca" maupun "bni".
  const shortest = Math.min(a.length, b.length)
  if (shortest < 3) return false

  return a.includes(b) || b.includes(a)
}

type TAccount = { id: string; name: string }
type TInstalledApp = { packageName: string; label: string }
type TMapping = { sourcePkg: string; account?: { name: string } | null }

/**
 * Petakan aplikasi terpasang menjadi baris modal Tambah Akun.
 *
 * Fungsi murni supaya bisa diuji tanpa perangkat maupun DOM. Aturan intinya:
 * isi daftar = aplikasi yang DILAPORKAN PERANGKAT. Aplikasi yang dihapus dari HP
 * tidak muncul, dan penyambungan notifikasi tidak memengaruhi isi daftar ini.
 */
export const mapInstalledApps = (
  installed: TInstalledApp[],
  mappings: TMapping[],
  accounts: TAccount[],
  labelFor: (pkg: string) => string,
  bankFor: (pkg: string) => string | null,
): IBankAppOption[] =>
  installed.map((device) => {
    const label = device.label || labelFor(device.packageName)
    const mapping = mappings.find((m) => m.sourcePkg === device.packageName)
    const match = accounts.find((a) => accountMatchesApp(a.name, label))

    return {
      packageName: device.packageName,
      label,
      installed: true,
      mappedTo: mapping?.account?.name ?? null,
      conflict: false,
      bank: bankFor(device.packageName) ?? '',
      hasAccount: !!match,
      accountName: match?.name ?? null,
      connectedTo: mapping?.account?.name ?? null,
    }
  })
