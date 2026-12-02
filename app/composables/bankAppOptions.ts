import type { ISourceOption } from '~/composables/useNotificationSources'

/**
 * Satu aplikasi bank yang bisa dijadikan akun.
 *
 * Daftar ini DIGABUNG dari dua sumber, bukan dua daftar terpisah:
 *  1. aplikasi bank yang terpasang di perangkat (plugin native),
 *  2. aplikasi yang didukung tetapi tidak terpasang (notifikasi bisa datang
 *     dari perangkat lain, jadi tetap ditawarkan).
 *
 * Menggabungkannya di sini menjawab keluhan "BCA aktif tapi Blu BCA tidak ada
 * di daftar": sebelumnya daftar bank dan daftar aplikasi adalah dua bagian
 * terpisah di modal yang sama, dengan dua tombol berbeda, sehingga user harus
 * menebak mana yang dipakai.
 */
export interface IBankAppOption extends ISourceOption {
  /** Nama bank pemilik aplikasi, untuk mengelompokkan. */
  bank: string
  /** Ada akun Ledger yang memakai aplikasi ini. */
  hasAccount: boolean
  /** Nama akun yang sudah memakai aplikasi ini, bila ada. */
  accountName: string | null
}

/** Nama akun yang wajar untuk sebuah aplikasi. */
export const suggestedAccountName = (label: string): string => {
  // Label perangkat bisa panjang ("BCA digital by BCA"), dan nama akun dipakai
  // sebagai kunci pencocokan di backend — jadi dipangkas ke bentuk yang stabil.
  return label
    .replace(/\s+by\s+.*$/i, '')
    .replace(/\s+/g, ' ')
    .trim()
}
