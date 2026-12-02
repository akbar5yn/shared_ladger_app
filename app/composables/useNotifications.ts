import {
  notificationService,
  type IPendingNotification,
} from '~/services/notification.service'

/**
 * Antrean notifikasi masuk untuk halaman /pending.
 *
 * Sumber kebenaran ada di server (notifikasi bertahan setelah aplikasi
 * ditutup), bukan di store lokal. Dengan begitu badge di nav dan isi halaman
 * selalu sama.
 */
export const useNotifications = () => {
  const items = useState<IPendingNotification[]>('notifications_items', () => [])
  const isLoading = useState<boolean>('notifications_loading', () => false)
  const error = useState<string | null>('notifications_error', () => null)

  const refresh = async () => {
    isLoading.value = true
    error.value = null
    try {
      // The queue feeds four components (badge, banner, drawer, page). A body
      // that is not a list must not become `null` in state, or every one of
      // them throws on `.length` and the page cannot render at all.
      const list = await notificationService().list()
      items.value = Array.isArray(list) ? list : []
    } catch (e) {
      console.error('Gagal memuat notifikasi', e)
      items.value = []
      error.value = 'Gagal memuat antrean notifikasi.'
    } finally {
      isLoading.value = false
    }
  }

  // Dikelompokkan per akun; yang belum punya akun masuk grup sendiri
  // (dokumen §3 Pending Expenses: "Grouping by matched Ledger Account" +
  // "Unmatched account group").
  const groups = computed(() => {
    const byAccount = new Map<string, { name: string; items: IPendingNotification[] }>()
    const unmatched: IPendingNotification[] = []

    for (const item of items.value) {
      if (!item.accountId) {
        unmatched.push(item)
        continue
      }
      const key = item.accountId
      const existing = byAccount.get(key)
      if (existing) {
        existing.items.push(item)
      } else {
        byAccount.set(key, {
          name: item.account?.name ?? 'Akun',
          items: [item],
        })
      }
    }

    return {
      matched: [...byAccount.entries()].map(([id, g]) => ({ id, ...g })),
      unmatched,
    }
  })

  const actionableCount = computed(
    () => items.value.filter((i) => i.state !== 'non_expense').length,
  )

  const setAccount = async (id: string, accountId: string) => {
    await notificationService().setAccount(id, accountId)
    await refresh()
  }

  const ignore = async (id: string) => {
    await notificationService().ignore(id)
    await refresh()
  }

  // Konfirmasi wajib membawa kategori; server juga menolak bila kosong.
  const confirm = async (
    id: string,
    payload: { category: string; title?: string; amount?: number },
  ) => {
    await notificationService().confirm(id, payload)
    await refresh()
  }

  return {
    items,
    isLoading,
    error,
    groups,
    actionableCount,
    refresh,
    setAccount,
    ignore,
    confirm,
  }
}
