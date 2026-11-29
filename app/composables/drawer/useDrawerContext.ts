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
  // tx-detail: id transaksi yang dibuka
  transactionId?: string
  // filter: state filter saat ini
  filter?: Record<string, unknown>
}

export const useDrawerContext = () => {
  const { closeDrawer, openFull, openHalf } = useDrawerUI()

  const context = useState<DrawerContext>('drawer_context', () => 'quick-actions')
  const payload = useState<DrawerPayload>('drawer_context_payload', () => ({}))
  // Hasil pilihan dikirim balik lewat event sederhana; pemanggil mendaftarkan
  // handler sebelum membuka konteks.
  const onPick = useState<((value: string) => void) | null>(
    'drawer_context_onPick',
    () => null,
  )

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
    } = {},
  ) => {
    context.value = next
    payload.value = options.payload ?? {}
    onPick.value = options.onPick ?? null

    const size = options.size ?? (options.full ? 'full' : 'full')
    if (size === 'half') {
      openHalf()
    } else {
      openFull()
    }
  }

  // Pilih nilai dari selector, lalu tutup drawer.
  const pick = (value: string) => {
    const handler = onPick.value
    onPick.value = null
    closeDrawer()
    handler?.(value)
  }

  // Kembali ke aksi cepat tanpa menutup drawer (navigasi internal ringan).
  const reset = () => {
    context.value = 'quick-actions'
    payload.value = {}
    onPick.value = null
  }

  return { context, payload, openContext, pick, reset }
}
