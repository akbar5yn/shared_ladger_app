import type { ISourceOption } from '~/composables/useNotificationSources'

/**
 * Satu aplikasi bank di modal Tambah Akun.
 *
 * Statusnya SATU sumbu: apakah aplikasi ini sudah punya akun tujuan di Ledger.
 * Sebelumnya ada tiga label bercampur (Terpasang / Sudah ada / Buat) yang
 * mencampur fakta perangkat dengan fakta data, sehingga developer sendiri
 * bingung membedakannya.
 */
export interface IBankAppOption extends ISourceOption {
  /** Ada akun Ledger yang menerima notifikasi aplikasi ini. */
  linked: boolean
  /** Nama akun yang tertaut, bila ada. */
  accountName: string | null
  /** Terpasang di perangkat. Ini keterangan, bukan status utama. */
  installedOnDevice: boolean
}

/** Nama akun yang wajar untuk sebuah aplikasi. */
export const suggestedAccountName = (label: string): string => {
  // Label perangkat bisa panjang ("BCA digital by BCA"), dan nama akun dipakai
  // sebagai kunci pencocokan di backend — jadi dipangkas ke bentuk yang stabil.
  return label
    .replace(/\s+by\s+.*$/i, '')
    .replace(/\s*\(.*?\)\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}
