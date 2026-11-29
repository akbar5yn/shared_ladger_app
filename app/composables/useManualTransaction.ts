import type { IManualTransactionPayload, TCategory } from '~/types/ITransaction'
import { transactionService } from '~/services/transaction.service'
import { useBankStore } from '~/stores/banks'
import { useTransactionStore } from '~/stores/useTransactionStore'
import { useBankObserver } from '~/composables/useBankObserver'
import { useSummary } from '~/composables/useSummary'
import { useUIStore } from '~/stores/ui'

// Kategori awal per tipe. Dipakai modal tambah transaksi sebagai pilihan cepat;
// nilai harus cocok dengan enum TransactionCategory di backend.
export const EXPENSE_CATEGORIES: { value: TCategory; label: string; icon: string }[] = [
  { value: 'food', label: 'Makan', icon: 'i-heroicons-cake' },
  { value: 'cafe', label: 'Jajan', icon: 'i-heroicons-cup-soda' },
  { value: 'grocery', label: 'Belanja', icon: 'i-heroicons-shopping-bag' },
  { value: 'transport', label: 'Transport', icon: 'i-heroicons-truck' },
  { value: 'bill', label: 'Tagihan', icon: 'i-heroicons-credit-card' },
  { value: 'other', label: 'Lainnya', icon: 'i-heroicons-ellipsis-horizontal-circle' },
]

export const INCOME_CATEGORIES: { value: TCategory; label: string; icon: string }[] = [
  { value: 'salary', label: 'Gaji', icon: 'i-heroicons-banknotes' },
  { value: 'transfer', label: 'Transfer Masuk', icon: 'i-heroicons-paper-airplane' },
  { value: 'investment', label: 'Investasi', icon: 'i-heroicons-chart-bar-square' },
  { value: 'other', label: 'Lainnya', icon: 'i-heroicons-ellipsis-horizontal-circle' },
]

export const useManualTransaction = () => {
  const isOpen = useState<boolean>('manualTransaction_isOpen', () => false)
  const isSaving = useState<boolean>('manualTransaction_isSaving', () => false)
  const defaultType = useState<'income' | 'expense'>(
    'manualTransaction_defaultType',
    () => 'expense',
  )

  // Form dianggap kotor begitu user mengubah apa pun; dipakai untuk meminta
  // konfirmasi sebelum membuang isian (dokumen §5).
  const isDirty = useState<boolean>('manualTransaction_isDirty', () => false)

  const bankStore = useBankStore()
  const transactionStore = useTransactionStore()
  const { notifyError, notifySuccess } = useNotifier()
  const { getAccount } = useBankObserver()
  const { getSummary, getAdvisor } = useSummary()

  // Buka modal. Tipe dipilih dari tombol yang ditekan (Income/Expense).
  const open = (type: 'income' | 'expense' = 'expense') => {
    defaultType.value = type
    isDirty.value = false
    isOpen.value = true
  }

  const close = () => {
    isDirty.value = false
    isOpen.value = false
  }

  const markDirty = () => {
    isDirty.value = true
  }

  // Dipakai tombol tutup / klik backdrop: konfirmasi dulu bila ada isian.
  const ui = useUIStore()

  const requestClose = () => {
    if (!isDirty.value) {
      close()
      return
    }

    ui.openConfirmModal({
      title: 'Buang perubahan?',
      description: 'Isian transaksi yang belum disimpan akan hilang.',
      confirmText: 'Buang',
      cancelText: 'Lanjut mengisi',
      variant: 'danger',
      icon: 'i-heroicons-exclamation-triangle',
      onConfirm: close,
    })
  }

  const save = async (payload: IManualTransactionPayload): Promise<boolean> => {
    const accountId = bankStore.activeAccountId

    if (!accountId) {
      notifyError('Pilih akun dompet dulu', 'error')
      return false
    }

    isSaving.value = true

    try {
      const res = await transactionService().createManual(payload, accountId)

      if (!res.success) {
        notifyError('Gagal menyimpan transaksi', 'error')
        return false
      }

      // Saldo & ringkasan dihitung ulang dari server supaya tetap konsisten
      // (server yang menghitung, bukan menambah angka di client).
      await getAccount()
      const active = bankStore.currentAccount
      if (active) {
        await transactionStore.setActualBalance(active.balance)
      }
      await getSummary(accountId)
      await getAdvisor(accountId)

      notifySuccess(
        payload.type === 'income' ? 'Pemasukan tercatat' : 'Pengeluaran tercatat',
        'success',
      )
      close()
      return true
    } catch (err) {
      console.error('Create manual transaction error', err)
      notifyError('Gagal menyimpan transaksi', 'error')
      return false
    } finally {
      isSaving.value = false
    }
  }

  return {
    isOpen,
    isSaving,
    isDirty,
    defaultType,
    open,
    close,
    requestClose,
    markDirty,
    save,
    EXPENSE_CATEGORIES,
    INCOME_CATEGORIES,
  }
}
