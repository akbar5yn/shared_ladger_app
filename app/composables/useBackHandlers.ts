import { useAndroidBack } from '~/composables/useAndroidBack'
import { useUIStore } from '~/stores/ui'

/**
 * Mengalihkan tombol Back Android ke modal/dialog yang sedang terbuka.
 *
 * Dipasang sekali di layout. `registerModalCloser` milik useAndroidBack
 * menyimpan penutup per modal, jadi Back selalu menutup lapisan paling atas
 * lebih dulu (dialog konfirmasi, lalu form), sebelum menyentuh drawer.
 */
export const useBackHandlers = () => {
  const { registerModalCloser } = useAndroidBack()

  const {
    isOpen: isManualOpen,
    close: closeManual,
  } = useManualTransaction()
  const { isOpen: isTransferOpen, close: closeTransfer } = useTransferModal()
  const { isOpen: isEditOpen, close: closeEdit } = useEditTransaction()
  const { isOpen: isAccountOpen, close: closeAccount } = useAccountManager()

  const ui = useUIStore()

  const closers: (() => boolean)[] = [
    // Dialog konfirmasi global paling atas.
    () => {
      if (!ui.isConfirmModalOpen) return false
      ui.isConfirmModalOpen = false
      return true
    },
    () => {
      if (!isEditOpen.value) return false
      closeEdit()
      return true
    },
    () => {
      if (!isTransferOpen.value) return false
      closeTransfer()
      return true
    },
    () => {
      if (!isManualOpen.value) return false
      closeManual()
      return true
    },
    () => {
      if (!isAccountOpen.value) return false
      closeAccount()
      return true
    },
  ]

  onMounted(() => {
    for (const closer of closers) registerModalCloser(closer)
  })
}
