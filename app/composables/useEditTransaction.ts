import type { IDataTransaction, IManualTransactionPayload } from '~/types/ITransaction'
import { transactionService } from '~/services/transaction.service'
import { useBankStore } from '~/stores/banks'
import { useTransactionStore } from '~/stores/useTransactionStore'
import { useBankObserver } from '~/composables/useBankObserver'
import { useSummary } from '~/composables/useSummary'

// State modal edit riwayat transaksi (halaman History).
export const useEditTransaction = () => {
  const isOpen = useState<boolean>('editTransaction_isOpen', () => false)
  const isSaving = useState<boolean>('editTransaction_isSaving', () => false)
  const target = useState<IDataTransaction | null>(
    'editTransaction_target',
    () => null,
  )

  const bankStore = useBankStore()
  const transactionStore = useTransactionStore()
  const { notifyError, notifySuccess } = useNotifier()
  const { getAccount } = useBankObserver()
  const { getSummary, getAdvisor } = useSummary()

  const open = (item: IDataTransaction) => {
    target.value = item
    isOpen.value = true
  }

  const close = () => {
    isOpen.value = false
  }

  const save = async (
    fields: {
      title: string
      description?: string
      amount: number
      type: 'income' | 'expense'
      // null dari baris history dinormalisasi ke undefined (opsional).
      category?: IDataTransaction['category'] | null
      transactionDate?: string
    },
  ): Promise<boolean> => {
    const item = target.value
    const accountId = bankStore.activeAccountId

    if (!item || !accountId) {
      notifyError('Transaksi atau akun tidak ditemukan', 'error')
      return false
    }

    isSaving.value = true

    try {
      const payload: IManualTransactionPayload = {
        ...fields,
        category: fields.category ?? undefined,
      }
      const res = await transactionService().update(item.id, payload, accountId)

      if (!res.success) {
        notifyError('Gagal menyimpan perubahan', 'error')
        return false
      }

      // Server menghitung ulang saldo; ambil nilainya, jangan menebak di client.
      await getAccount()
      const active = bankStore.currentAccount
      if (active) {
        await transactionStore.setActualBalance(active.balance)
      }

      // Perbarui baris yang tampil tanpa menunggu reload penuh.
      const idx = transactionStore.history.findIndex((t) => t.id === res.data.id)
      if (idx !== -1) {
        transactionStore.history.splice(idx, 1, {
          ...transactionStore.history[idx],
          ...res.data,
        } as IDataTransaction)
      }

      await getSummary(accountId)
      await getAdvisor(accountId)

      notifySuccess('Transaksi diperbarui', 'success')
      close()
      return true
    } catch (err) {
      console.error('Update transaction error', err)
      notifyError('Gagal menyimpan perubahan', 'error')
      return false
    } finally {
      isSaving.value = false
    }
  }

  return { isOpen, isSaving, target, open, close, save }
}
