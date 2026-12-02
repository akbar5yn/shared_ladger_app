import type { TBankNotificationPayload } from '~/types/INotification';
import { apiFetch, unwrap } from './http'
import type { TAccountRole } from '~/services/fund.service'
import type { IConfirmTransaction, IConfirmTransactionResponse, ICreateAccountPayload, IDataAccountResponse, IDataTransactionResponse, IDeletePendingResponse, IHistoryResponse, IIngestTransactionResponse, IManualTransactionPayload, IMonthlyAdvisorResponse, IMonthlySummaryResponse, ITransferPayload } from '~/types/ITransaction'
export function transactionService() {
  return {
    ingest(payload: TBankNotificationPayload): Promise<IIngestTransactionResponse> {
      return apiFetch('/transactions/ingest', {
        method: 'POST',
        body: payload,
      })
    },

    getAccount(): Promise<IDataAccountResponse> {
      return apiFetch('/accounts', {
        method: 'GET',
      })
    },

    // Pembuatan akun kini menerima metadata (tipe, scope) dan saldo awal.
    createAccount(payload: ICreateAccountPayload): Promise<IDataAccountResponse> {
      return apiFetch('/accounts', {
        method: 'POST',
        body: payload,
      })
    },

    // Rekonsiliasi: samakan saldo dengan kenyataan; server mencatat selisih
    // sebagai transaksi adjustment. `delta` dikembalikan supaya UI bisa
    // menyebut apa yang berubah, bukan hanya "berhasil".
    reconcileAccount(accountId: string, actualBalance: number, note?: string) {
      return unwrap<{ delta: number }>(
        apiFetch(`/accounts/${accountId}/reconcile`, {
          method: 'POST',
          body: { actualBalance, note },
        }),
      )
    },

    /**
     * Ubah metadata akun (nama, role, scope, status).
     *
     * Dipakai mode rekening penyimpanan: role `safety` menandai akun, dan
     * nominalnya tetap disimpan sebagai alokasi dana — bukan angka terpisah.
     * Saldo tidak pernah disentuh dari sini.
     */
    updateAccount(
      accountId: string,
      payload: {
        name?: string
        institution?: string
        accountType?: string
        role?: TAccountRole
        ownerScope?: string
        isActive?: boolean
      },
    ) {
      return apiFetch(`/accounts/${accountId}`, {
        method: 'PATCH',
        body: payload,
      })
    },

    // Transfer antar akun sendiri. Tidak dihitung sebagai income/expense.
    transfer(payload: ITransferPayload): Promise<IConfirmTransactionResponse> {
      return apiFetch('/transactions/transfer', {
        method: 'POST',
        body: payload,
      })
    },

    /**
     * Hapus akun BESERTA riwayatnya.
     *
     * Server ikut menghapus transaksi akun ini (termasuk transfer yang
     * menunjuknya sebagai tujuan) supaya tidak meninggalkan riwayat yatim.
     * Angkanya sudah dikonfirmasi user lewat dialog sebelum dipanggil.
     */
    deleteAccount(accountId: string) {
      return apiFetch(`/accounts/${accountId}`, {
        method: 'DELETE',
      })
    },

    // Tandai dua pending (keluar + masuk) sebagai transfer antar rekening.
    convertPairToTransfer(outgoingId: string, incomingId: string) {
      return apiFetch('/transactions/transfer/from-pair', {
        method: 'POST',
        body: { outgoingId, incomingId },
      })
    },

    // Transaksi manual (bukan dari notifikasi bank): langsung confirmed dan
    // mengubah saldo akun di server.
    createManual(payload: IManualTransactionPayload, accountId: string): Promise<IConfirmTransactionResponse> {
      return apiFetch('/transactions', {
        method: 'POST',
        body: payload,
        headers: {
          'x-account-id': accountId,
        },
      })
    },

    getPending(accountId: string): Promise<IDataTransactionResponse> {
      return apiFetch('/transactions/pending', {
        method: 'GET',
        headers: {
          'x-account-id': accountId,
        },
      })
    },

    getHistory(accountId: string): Promise<IHistoryResponse> {
      return apiFetch('/transactions/confirmed', {
        method: 'GET',
        headers: {
          'x-account-id': accountId,
        },
      })
    },

    confirm(data: IConfirmTransaction, accountId: string): Promise<IConfirmTransactionResponse> {
      const { category, type } = data
      return apiFetch(`/transactions/${data.id}/confirm`, {
        method: 'PATCH',
        body: { category, type },
        headers: {
          'x-account-id': accountId,
        }
      })
    },

    getMonthlySummary(accountId: string, month?: number): Promise<IMonthlySummaryResponse> {
      const query = month ? `?month=${month}` : ''
      return apiFetch(`/transactions/summary/monthly/${query}`, {
        method: 'GET',
        headers: {
          'x-account-id': accountId,
        },
      })
    },

    getMonthlyAdvisor(accountId: string, month?: number): Promise<IMonthlyAdvisorResponse> {
      const query = month ? `?month=${month}` : ''
      return apiFetch(`/transactions/advisor/monthly/${query}`, {
        headers: {
          'x-account-id': accountId,
        },
      })
    },

    deletePendingTransaction(accountId: string, transactionId: string): Promise<IDeletePendingResponse> {
      return apiFetch(`/transactions/${transactionId}`, {
        method: 'DELETE',
        headers: {
          'x-account-id': accountId,
        },
      })
    },

    // Edit transaksi (dipakai halaman History). Saldo dikoreksi di server.
    update(transactionId: string, payload: IManualTransactionPayload, accountId: string): Promise<IConfirmTransactionResponse> {
      return apiFetch(`/transactions/${transactionId}`, {
        method: 'PATCH',
        body: payload,
        headers: {
          'x-account-id': accountId,
        },
      })
    }
  }
}
