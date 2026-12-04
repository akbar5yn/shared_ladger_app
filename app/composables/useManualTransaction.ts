import type { IManualTransactionPayload, TCategory } from '~/types/ITransaction'
import { expenseCategories, incomeCategories, toCategoryOptions } from '~/constants/categories'
import { transactionService } from '~/services/transaction.service'
import { useBankStore } from '~/stores/banks'
import { useBankObserver } from '~/composables/useBankObserver'
import { useSummary } from '~/composables/useSummary'
import { useUIStore } from '~/stores/ui'

// Pilihan kategori transaksi, diturunkan dari `constants/categories.ts`.
//
// Dulu daftar ini ditulis tangan di sini, sehingga label dan ikonnya bisa
// berbeda dari layar lain — dan ikon `cafe` memakai `i-heroicons-cup-soda`
// yang tidak ada di set heroicons, sehingga tidak pernah tergambar.
//
// Dipakai enam komponen, jadi bentuk `{ value, label, icon }` dipertahankan.
export const EXPENSE_CATEGORIES: { value: TCategory; label: string; icon: string }[] =
  toCategoryOptions(expenseCategories())

export const INCOME_CATEGORIES: { value: TCategory; label: string; icon: string }[] =
  toCategoryOptions(incomeCategories())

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
