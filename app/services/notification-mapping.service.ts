import { apiFetch, unwrap } from './http'

/**
 * Pemetaan sumber notifikasi -> akun Ledger (dokumen §6).
 *
 * Kunci pemetaan adalah PACKAGE APLIKASI (`com.bcadigital.blu`), bukan nama
 * bank. Satu bank bisa punya beberapa aplikasi (BCA mobile dan Blu by BCA
 * Digital), dan masing-masing rekeningnya berbeda — jadi pemetaan harus
 * per-aplikasi.
 */
export interface INotificationMapping {
  id: string
  userId: number
  sourcePkg: string
  accountId: string
  account: { id: string; name: string } | null
  createdAt: string
}

/** Aplikasi yang didukung, dikelompokkan per bank, dari server. */
export interface ISupportedSource {
  bank: string
  packages: string[]
  isTest: boolean
}

export const notificationMappingService = () => ({
  list(): Promise<INotificationMapping[]> {
    return unwrap(apiFetch('/notification-mappings', { method: 'GET' }))
  },

  /**
   * Daftar aplikasi yang dikenal server.
   *
   * Dipakai agar klien tidak menyimpan salinan daftar yang sama: kalau backend
   * menambah aplikasi BCA baru, UI ikut tahu tanpa rilis ulang.
   */
  supportedSources(): Promise<ISupportedSource[]> {
    return unwrap(
      apiFetch('/notification-mappings/supported-packages', { method: 'GET' }),
    )
  },

  /**
   * Package yang boleh ditangkap untuk user ini.
   *
   * Sumber kebenaran daftar izin. Klien menuliskannya ke perangkat supaya
   * listener native hanya menangkap aplikasi yang benar-benar ditautkan.
   */
  async allowedPackages(): Promise<string[]> {
    const res = await unwrap<{ packages: string[] }>(
      apiFetch('/notification-mappings/allowed-packages', { method: 'GET' }),
    )
    return Array.isArray(res?.packages) ? res.packages : []
  },

  // Upsert: satu sumber hanya menunjuk satu akun.
  set(sourcePkg: string, accountId: string): Promise<INotificationMapping> {
    return unwrap(
      apiFetch('/notification-mappings', {
        method: 'PUT',
        body: { sourcePkg, accountId },
      }),
    )
  },

  /**
   * Petakan beberapa aplikasi sekaligus ke satu akun.
   *
   * Dipakai saat menambah akun: satu rekening bisa menerima notifikasi dari
   * lebih dari satu aplikasi (mis. BCA mobile dan Blu untuk rekening yang sama).
   */
  setMany(sourcePkgs: string[], accountId: string): Promise<INotificationMapping[]> {
    return unwrap(
      apiFetch('/notification-mappings/batch', {
        method: 'PUT',
        body: { sourcePkgs, accountId },
      }),
    )
  },

  remove(sourcePkg: string) {
    return unwrap(
      apiFetch(`/notification-mappings/${encodeURIComponent(sourcePkg)}`, {
        method: 'DELETE',
      }),
    )
  },
})
