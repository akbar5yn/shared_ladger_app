import { useDrawerUI } from './useDrawerUI'

/**
 * Konteks isi drawer (dokumen §4 "Recommended drawer use cases").
 *
 * Drawer bukan lagi wadah navigasi; isinya ditentukan oleh KONTEKS yang
 * sedang diminta: aksi cepat, selector, detail, atau filter. Hanya satu
 * konteks aktif pada satu waktu (dokumen §5: "Only one primary drawer should
 * be active at a time", "Avoid nested drawers").
 */
export type DrawerContext =
  | 'quick-actions'
  | 'category-picker'
  | 'account-picker'
  | 'fund-picker'
  | 'tx-detail'
  | 'filter'
  | 'pending-review'

/** Payload minimal yang dibawa tiap konteks. */
export interface DrawerPayload {
  // category-picker: filter kategori untuk tipe transaksi tertentu
  pickerType?: 'income' | 'expense'
  // category-picker / account-picker / fund-picker: hasil dipakai siapa
  pickerFor?:
    | 'manual-transaction'
    | 'edit-transaction'
    | 'pending-review'
    | 'filter'
    | 'allocation'
    | 'set-active'
    | 'settings-mapping'
  // tx-detail: id transaksi yang dibuka
  transactionId?: string
  // pending-review: id notifikasi yang ditinjau
  pendingNotificationId?: string
  // filter: state filter saat ini
  filter?: Record<string, unknown>
}

export const useDrawerContext = () => {
  const { openFull, openHalf, openCompact, setProfile, closeDrawer } = useDrawerUI()

  const context = useState<DrawerContext>('drawer_context', () => 'quick-actions')
  const payload = useState<DrawerPayload>('drawer_context_payload', () => ({}))
  // Hasil pilihan dikirim balik lewat event sederhana; pemanggil mendaftarkan
  // handler sebelum membuka konteks.
  const onPick = useState<((value: string) => void) | null>(
    'drawer_context_onPick',
    () => null,
  )
  /**
   * Konteks yang harus dibuka kembali setelah memilih.
   *
   * Untuk alur bertahap (peninjauan notifikasi -> pilih kategori -> kembali ke
   * peninjauan), menutup drawer di tengah jalan akan membuang pekerjaan user.
   * Dokumen §5 melarang drawer bersarang, jadi kita tidak menumpuk: picker
   * menggantikan konteks, lalu konteks pemanggil dipulihkan.
   */
  const returnTo = useState<{
    context: DrawerContext
    payload: DrawerPayload
  } | null>('drawer_context_returnTo', () => null)

  /**
   * Buka drawer dengan konteks tertentu.
   * `size` menentukan posisi awal: 'full' untuk konten panjang (detail,
   * filter, selector), 'half' untuk pratinjau singkat.
   */
  const openContext = (
    next: DrawerContext,
    options: {
      payload?: DrawerPayload
      onPick?: (value: string) => void
      full?: boolean
      size?: 'half' | 'full'
      returnTo?: { context: DrawerContext; payload?: DrawerPayload }
    } = {},
  ) => {
    context.value = next
    payload.value = options.payload ?? {}
    onPick.value = options.onPick ?? null
    returnTo.value = options.returnTo
      ? {
          context: options.returnTo.context,
          payload: options.returnTo.payload ?? {},
        }
      : null

    // Panel aksi cepat dibuka setinggi isinya; konteks lain butuh ruang penuh.
    // Profil ditentukan DI SINI, bukan ditebak di Drawer, supaya urutannya
    // benar: posisi harus diketahui sebelum drawer mulai membuka.
    const compact = next === 'quick-actions'
    setProfile(compact ? 'compact' : 'full')

    const size = options.size ?? (options.full ? 'full' : 'full')
    if (compact) {
      void openCompact()
    } else if (size === 'half') {
      openHalf()
    } else {
      openFull()
    }
  }

  // Pilih nilai dari selector. Kalau pemanggil meminta kembali ke konteks
  // sebelumnya, drawer TIDAK ditutup — konteksnya dipulihkan.
  const pick = (value: string) => {
    const handler = onPick.value
    const back = returnTo.value

    onPick.value = null
    returnTo.value = null

    // Handler dulu, agar draft pemanggil sudah diperbarui saat dirender ulang.
    handler?.(value)

    if (back) {
      context.value = back.context
      payload.value = back.payload
      openFull()
      return
    }

    // Pilih selesai = panel selesai. Reset konteks supaya membuka lagi
    // menampilkan aksi cepat, bukan picker yang sama (bug 3a).
    reset()
    closeDrawer()
  }

  // Kembali ke aksi cepat tanpa menutup drawer (navigasi internal ringan).
  const reset = () => {
    context.value = 'quick-actions'
    payload.value = {}
    onPick.value = null
    returnTo.value = null
    setProfile('compact')
  }

  /**
   * Tutup drawer DAN kosongkan konteksnya.
   *
   * Bug 3a: konteks dulu hanya direset saat pindah route. Akibatnya menutup
   * lalu membuka lagi memunculkan panel lama (mis. "Akun aktif" padahal user
   * mengharapkan aksi cepat). Menutup harus berarti "selesai", bukan "pause".
   */
  const close = () => {
    reset()
    closeDrawer()
  }

  return { context, payload, openContext, pick, reset, close }
}
