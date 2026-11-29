import { useTransactionStore } from '~/stores/useTransactionStore'
import { transactionService } from '~/services/transaction.service'
import type { IConfirmTransaction, IDataTransaction } from '~/types/ITransaction';
import { useUIStore } from '~/stores/ui';
import { useAuth } from '~/composables/useAuth';

export const useDrawerActions = () => {
  const transactionStore = useTransactionStore()
  const ui = useUIStore()

  const { notifyError, notifySuccess } = useNotifier()
  const { logout } = useAuth();

  const isEditModalOpen = ref(false)
  const selectedItemForEdit = ref<IDataTransaction | undefined>()
  const manualNote = ref('')

  const openEditModal = (item: IDataTransaction) => {
    selectedItemForEdit.value = item
    manualNote.value = item.description
    isEditModalOpen.value = true
  }

  const handleFinalConfirm = async (params: IConfirmTransaction, accountId: string) => {
    try {
      console.log(params);

      const res = await transactionService().confirm(params, accountId)
      console.log('CONFIRM RES:', res)
      if (!res.success) {
        setTimeout(() => {
          notifyError('Gagal Mencatat Transaksi', 'error')
        }, 300)
      }
      if (res.success) {
        // Update lokal langsung (optimistic) dari response confirm.
        transactionStore.confirmTransaction(res.data)
        // Selanjutnya UI di-refresh murni dari realtime: server emit
        // `ledger:updated` (balance + summary + advisor) via Socket.IO
        // setelah transaksi tersimpan di DB. Tidak ada REST fallback polling.
        setTimeout(() => {
          notifySuccess('Transaksi berhasil dicatat', 'success')
        }, 300)
        isEditModalOpen.value = false
      }
    } catch (err) {
      console.log(err);

      console.error('INGEST ERROR', err)
    }

  }

  async function handleDeletePendingTransaction(accountId: string, transactionId: string) {
    ui.openConfirmModal({
      title: 'Batalkan Transaksi?',
      // Sejak requirement/01, transaksi tidak lagi dihapus permanen: baris
      // ditandai voided agar jejaknya tetap bisa diaudit.
      description: 'Transaksi ini akan dibatalkan dan tidak lagi dihitung pada saldo maupun laporan. Riwayatnya tetap tersimpan.',
      confirmText: 'Batalkan Transaksi',
      cancelText: 'Gak jadi, simpan deh',
      variant: 'danger',
      icon: 'i-heroicons-trash',

      onConfirm: async () => {
        try {
          const res = await transactionService().deletePendingTransaction(accountId, transactionId)

          if (res.success) {
            // Hapus dari state global pinia transaksi
            transactionStore.removePending(res.data.id)

            // Trigger notifikasi sukses model kaca dropdown atas kita
            setTimeout(() => {
              notifySuccess(res.data.message || 'Transaksi berhasil dibatalkan', 'success')
            }, 300)
          }
        } catch (err) {
          console.error('Void pending error', err)
          setTimeout(() => {
            notifyError('Gagal membatalkan transaksi', 'error')
          }, 300)
        }
      }
    })
  }

  function handleLogout() {
    ui.openConfirmModal({
      title: 'Yakin mau keluar ?',
      description: 'Kamu harus login lagi nanti kalau mau cek pengeluaran dan monitroing keuangan mu.',
      confirmText: 'Ya, Keluar Aja',
      cancelText: 'Nggak jadi',
      variant: 'warning',
      icon: 'i-heroicons-arrow-right-on-rectangle',

      onConfirm: async () => {
        // Pakai logout dari useAuth: memutus socket, menghapus sesi, lalu
        // mengarahkan ke /auth. Sebelumnya memanggil authStore.logout() mentah
        // (socket tetap hidup) dan redirect ke "/" yang bukan halaman login.
        await logout()
      }
    })
  }

  return {
    openEditModal,
    handleFinalConfirm,
    manualNote,
    isEditModalOpen,
    detailTransaction: selectedItemForEdit,
    deleteTransaction: handleDeletePendingTransaction,
    handleLogout
  }
}
