import {
  notificationMappingService,
  type INotificationMapping,
} from '~/services/notification-mapping.service'

/**
 * Pemetaan sumber notifikasi -> akun.
 *
 * Tanpa pemetaan, server hanya bisa menebak kalau user punya tepat satu akun.
 * Untuk dua akun atau lebih, notifikasi akan berhenti di "perlu pilih akun" —
 * itulah alasan halaman ini ada.
 */
export const useNotificationMappings = () => {
  const mappings = useState<INotificationMapping[]>(
    'notification_mappings',
    () => [],
  )
  const isLoading = useState<boolean>('notification_mappings_loading', () => false)
  const error = useState<string | null>('notification_mappings_error', () => null)

  const refresh = async () => {
    isLoading.value = true
    error.value = null
    try {
      mappings.value = await notificationMappingService().list()
    } catch (e) {
      console.error('Gagal memuat pemetaan notifikasi', e)
      error.value = 'Gagal memuat pemetaan sumber notifikasi.'
    } finally {
      isLoading.value = false
    }
  }

  const accountFor = (sourcePkg: string) =>
    mappings.value.find((m) => m.sourcePkg === sourcePkg)?.account ?? null

  const setMapping = async (sourcePkg: string, accountId: string) => {
    await notificationMappingService().set(sourcePkg, accountId)
    await refresh()
  }

  const removeMapping = async (sourcePkg: string) => {
    await notificationMappingService().remove(sourcePkg)
    await refresh()
  }

  return {
    mappings,
    isLoading,
    error,
    refresh,
    accountFor,
    setMapping,
    removeMapping,
  }
}
