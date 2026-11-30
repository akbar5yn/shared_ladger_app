import { apiFetch, unwrap } from './http'

/**
 * Pemetaan sumber notifikasi -> akun Ledger (dokumen §6).
 *
 * Satu paket bank bisa mewakili beberapa rekening, jadi kecocokan tidak
 * ditebak dari nama akun: user menetapkannya di sini.
 */
export interface INotificationMapping {
  id: string
  userId: number
  sourcePkg: string
  accountId: string
  account: { id: string; name: string } | null
  createdAt: string
}

export const notificationMappingService = () => ({
  list(): Promise<INotificationMapping[]> {
    return unwrap(apiFetch('/notification-mappings', { method: 'GET' }))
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

  remove(sourcePkg: string) {
    return unwrap(
      apiFetch(`/notification-mappings/${encodeURIComponent(sourcePkg)}`, {
        method: 'DELETE',
      }),
    )
  },
})
