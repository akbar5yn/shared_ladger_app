import { apiFetch, unwrap } from './http'

/**
 * Notifikasi masuk (dokumen §6-§7).
 *
 * Notifikasi BUKAN transaksi: ia harus ditinjau, akunnya boleh dikoreksi,
 * kategorinya wajib dipilih, dan baru setelah itu menjadi satu transaksi.
 */
export type TNotificationState =
  | 'captured'
  | 'parsed'
  | 'needs_account_match'
  | 'needs_review'
  | 'possible_duplicate'
  | 'non_expense'
  | 'ignored'
  | 'failed'
  | 'confirmed'

export interface IPendingNotification {
  id: string
  userId: number
  notificationId: string
  sourcePkg: string
  sourceApp: string | null
  rawTitle: string
  rawText: string
  amount: number | null
  merchant: string | null
  direction: 'income' | 'expense' | null
  occurredAt: string | null
  state: TNotificationState
  accountId: string | null
  account: { id: string; name: string } | null
  category: string | null
  transactionId: string | null
  stateReason: string | null
  createdAt: string
  updatedAt: string
}

export interface IIngestNotificationPayload {
  notificationId: string
  sourcePkg: string
  sourceApp?: string
  title: string
  text: string
  occurredAt?: number
}

export const notificationService = () => ({
  // Dipakai aplikasi Android; idempoten lewat notificationId.
  ingest(payload: IIngestNotificationPayload): Promise<IPendingNotification> {
    return unwrap(apiFetch('/notifications/ingest', { method: 'POST', body: payload }))
  },

  list(): Promise<IPendingNotification[]> {
    return unwrap(apiFetch('/notifications', { method: 'GET' }))
  },

  one(id: string): Promise<IPendingNotification> {
    return unwrap(apiFetch(`/notifications/${id}`, { method: 'GET' }))
  },

  // Koreksi akun: sumber notifikasi tidak sama dengan akun Ledger.
  setAccount(id: string, accountId: string): Promise<IPendingNotification> {
    return unwrap(
      apiFetch(`/notifications/${id}/account`, {
        method: 'PATCH',
        body: { accountId },
      }),
    )
  },

  setCategory(id: string, category: string): Promise<IPendingNotification> {
    return unwrap(
      apiFetch(`/notifications/${id}/category`, {
        method: 'PATCH',
        body: { category },
      }),
    )
  },

  ignore(id: string): Promise<IPendingNotification> {
    return unwrap(apiFetch(`/notifications/${id}/ignore`, { method: 'PATCH' }))
  },

  // Satu-satunya jalan menjadi transaksi. Kategori wajib.
  confirm(
    id: string,
    payload: { category: string; title?: string; amount?: number },
  ): Promise<unknown> {
    return unwrap(
      apiFetch(`/notifications/${id}/confirm`, { method: 'POST', body: payload }),
    )
  },
})

// Label status dalam bahasa Indonesia (dokumen §8).
export const notificationStateLabel = (state: TNotificationState): string => {
  const map: Record<TNotificationState, string> = {
    captured: 'Baru ditangkap',
    parsed: 'Terbaca',
    needs_account_match: 'Perlu pilih akun',
    needs_review: 'Menunggu ditinjau',
    possible_duplicate: 'Kemungkinan duplikat',
    non_expense: 'Bukan pengeluaran',
    ignored: 'Diabaikan',
    failed: 'Gagal diproses',
    confirmed: 'Terkonfirmasi',
  }
  return map[state] ?? state
}
