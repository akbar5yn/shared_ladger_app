import { useUIStore } from '~/stores/ui'

/**
 * Penjaga perubahan belum disimpan (dokumen §5 "Confirm before discarding
 * meaningful unsaved changes").
 *
 * Sebelumnya setiap modal hanya melakukan `isOpen.value = false`, jadi mengetuk
 * di luar form atau menekan Back membuang isian tanpa peringatan.
 *
 * Pemakaian di modal:
 *   const { markDirty, requestClose } = useUnsavedGuard(close)
 *   watch(form, markDirty, { deep: true })
 *   // ganti pemanggilan close() dengan requestClose()
 */
export const useUnsavedGuard = (onDiscard: () => void) => {
  const ui = useUIStore()
  const isDirty = ref(false)

  const markDirty = () => {
    isDirty.value = true
  }

  const reset = () => {
    isDirty.value = false
  }

  // Tutup langsung bila form masih bersih; kalau tidak, minta konfirmasi.
  const requestClose = () => {
    if (!isDirty.value) {
      onDiscard()
      return
    }

    ui.openConfirmModal({
      title: 'Buang perubahan?',
      description: 'Isian yang belum disimpan akan hilang.',
      confirmText: 'Buang',
      cancelText: 'Lanjut mengisi',
      variant: 'danger',
      icon: 'i-heroicons-exclamation-triangle',
      onConfirm: () => {
        isDirty.value = false
        onDiscard()
      },
    })
  }

  return { isDirty, markDirty, reset, requestClose }
}
