import { transactionService } from '~/services/transaction.service'
import { useBankStore } from '~/stores/banks'
import { useTransactionStore } from '~/stores/useTransactionStore'

// Satu sumber untuk memuat riwayat transaksi akun aktif.
// Dipakai oleh DrawerHistory (saat mount) dan oleh menu navigasi History
// (sebelum drawer dibuka lagi), supaya datanya tidak dimuat dua kali dengan
// cara berbeda.
export const useHistoryLoader = () => {
  const bankStore = useBankStore()
  const transactionStore = useTransactionStore()

  const loadHistory = async (): Promise<void> => {
    const accountId = bankStore.activeAccountId
    if (!accountId) return

    try {
      const res = await transactionService().getHistory(accountId)
      if (res?.success) {
        transactionStore.setHistory(res.data.transactions ?? [])
      }
    } catch (e) {
      console.error('Gagal load history', e)
    }
  }

  return { loadHistory }
}
