import { useDrawerUI } from './useDrawerUI'

/**
 * Callback hasil pilihan, disimpan di scope MODUL — bukan `useState`.
 *
 * `useState` di Nuxt adalah state SSR yang ikut di-hydrate ke klien, dan
 * isinya harus bisa diserialisasi. Fungsi tidak bisa: menyimpan `onPick` di
 * sana membuatnya hilang di antara "user memilih akun" dan "handler dipanggil",
 * sehingga memilih akun untuk menyambungkan notifikasi (mis. Telegram) tidak
 * melakukan apa pun — sementara alur lain yang kebetulan masih di halaman yang
 * sama tampak normal.
 *
 * Scope modul sudah cukup karena drawer hanya satu per aplikasi, dan drawer
 * bukan bagian dari pohon SSR yang perlu dipulihkan.
 */
let onPickCallback: ((value: string) => void) | null = null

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
  const { openFull, openHalf, openCompact, setProfile, closeDrawer, aboveModal } =
    useDrawerUI()

  const context = useState<DrawerContext>('drawer_context', () => 'quick-actions')
  const payload = useState<DrawerPayload>('drawer_context_payload', () => ({}))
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
      /**
       * Set true HANYA bila drawer dibuka sebagai pemilih dari dalam modal
       * (mis. "Dari akun" di modal alokasi). Drawer lalu tampil di atas modal.
       * Untuk pemakaian biasa biarkan false: drawer harus di BAWAH modal,
       * supaya form yang dibuka dari aksi cepat tidak tertutup drawer.
       */
      aboveModal?: boolean
    } = {},
  ) => {
    context.value = next
    payload.value = options.payload ?? {}
    onPickCallback = options.onPick ?? null
    aboveModal.value = options.aboveModal === true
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
    const handler = onPickCallback
    const back = returnTo.value

    onPickCallback = null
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
    onPickCallback = null
    returnTo.value = null
    // Drawer kembali ke lapisan biasa (di bawah modal). Kalau ini tertinggal
    // true, drawer akan terus menutupi modal mana pun yang terbuka.
    aboveModal.value = false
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
