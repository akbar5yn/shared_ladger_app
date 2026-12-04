import type { TCategory } from '~/types/ITransaction'

/**
 * SATU sumber metadata kategori.
 *
 * Sebelum berkas ini ada, label dan ikon kategori tersebar di enam tempat
 * (`useIconMapper`, `useManualTransaction`, `PlanningCategories`, `DrawerRecent`,
 * `DrawerHistory`, `PlanningBudgets`) dan saling bertentangan:
 *
 *   - `cafe` dilabeli "Jajan" di tiga tempat dan "Kafe" di satu tempat;
 *   - `snack` dilabeli "Camilan" di satu tempat dan "Jajan" di dua tempat;
 *   - `food`, `cafe`, `snack` semuanya memakai ikon `cake`, jadi tiga kategori
 *     tampak identik;
 *   - `useManualTransaction` memakai `i-heroicons-cup-soda` untuk `cafe` — ikon
 *     itu TIDAK ADA di set heroicons, sehingga tidak pernah tergambar (itulah
 *     "ikon jajan tidak muncul di beberapa tempat").
 *
 * Menambah kategori kini cukup menambah satu entri di sini.
 */

export interface ICategoryMeta {
  key: TCategory
  /** Nama yang tampil. Satu nama untuk seluruh aplikasi. */
  label: string
  /** Ikon Iconify dengan prefix heroicons. Semua dipastikan ada di set itu. */
  icon: string
  /** Kata kunci untuk pencocokan dari teks notifikasi/transaksi. */
  keywords: string[]
  /** Pengeluaran masuk ke pemilihan kategori transaksi keluar. */
  isExpense: boolean
  /** Pemasukan masuk ke pemilihan kategori transaksi masuk. */
  isIncome: boolean
}

/**
 * Ikon dipilih dari heroicons v2 dan diverifikasi lewat API Iconify
 * (`api.iconify.design/heroicons.json`) — jangan menambah ikon tanpa
 * memeriksa dulu, karena ikon yang tidak ada tergambar kosong tanpa error.
 *
 * Memakai `satisfies`, BUKAN anotasi `: ICategoryMeta[]`. Anotasi akan
 * melebar `key` menjadi `TCategory`, sehingga pengaman `MissingCategory` di
 * bawah selalu `never` dan tidak pernah gagal.
 */
export const CATEGORIES = [
  {
    key: 'food',
    label: 'Makan',
    icon: 'i-heroicons-cake',
    keywords: ['makan', 'bakso', 'mie', 'nasi', 'warung', 'resto', 'ayam', 'warmindo', 'kenyang', 'soto', 'pecel'],
    isExpense: true,
    isIncome: false,
  },
  {
    key: 'cafe',
    label: 'Jajan',
    icon: 'i-heroicons-face-smile',
    keywords: ['kopi', 'coffee', 'starbucks', 'mixue', 'boba', 'teh', 'cafe', 'fore', 'kopken', 'kenangan'],
    isExpense: true,
    isIncome: false,
  },
  {
    key: 'snack',
    label: 'Camilan',
    icon: 'i-heroicons-bolt',
    keywords: ['camilan', 'snack', 'keripik', 'cokelat', 'permen', 'roti'],
    isExpense: true,
    isIncome: false,
  },
  {
    key: 'grocery',
    label: 'Belanja harian',
    icon: 'i-heroicons-shopping-cart',
    keywords: ['indomaret', 'alfamart', 'supermarket', 'pasar', 'alfamidi', 'sayur', 'beras'],
    isExpense: true,
    isIncome: false,
  },
  {
    key: 'shopping',
    label: 'Belanja',
    icon: 'i-heroicons-shopping-bag',
    keywords: ['shopee', 'tokopedia', 'lazada', 'tiktok', 'mall', 'baju', 'sepatu'],
    isExpense: true,
    isIncome: false,
  },
  {
    key: 'transport',
    label: 'Transportasi',
    icon: 'i-heroicons-truck',
    keywords: ['bensin', 'pertamina', 'shell', 'parkir', 'tol', 'spbu', 'grab', 'gojek', 'maxim', 'ojek'],
    isExpense: true,
    isIncome: false,
  },
  {
    key: 'bill',
    label: 'Tagihan & cicilan',
    icon: 'i-heroicons-credit-card',
    // `bpjs` sengaja TIDAK di sini: bpjs adalah kesehatan, bukan tagihan rutin.
    keywords: ['listrik', 'token', 'pdam', 'wifi', 'pulsa', 'kuota', 'pajak', 'angsuran', 'cicilan', 'langganan'],
    isExpense: true,
    isIncome: false,
  },
  {
    key: 'health',
    label: 'Kesehatan',
    icon: 'i-heroicons-heart',
    keywords: ['bpjs', 'dokter', 'obat', 'apotek', 'rumah sakit', 'klinik', 'vaksin', 'gigi', 'lab'],
    isExpense: true,
    isIncome: false,
  },
  {
    key: 'housing',
    label: 'Tempat tinggal',
    icon: 'i-heroicons-home',
    keywords: ['sewa', 'kontrakan', 'kos', 'pbb', 'perumahan', 'rusun', 'maintenance', 'service ac'],
    isExpense: true,
    isIncome: false,
  },
  {
    key: 'education',
    label: 'Pendidikan',
    icon: 'i-heroicons-academic-cap',
    keywords: ['spp', 'sekolah', 'kursus', 'kuliah', 'buku', 'les', 'uang sekolah', 'daftar ulang'],
    isExpense: true,
    isIncome: false,
  },
  {
    key: 'entertainment',
    label: 'Hiburan',
    icon: 'i-heroicons-film',
    keywords: ['bioskop', 'netflix', 'spotify', 'langganan', 'game', 'hobi', 'konser', 'nonton', 'youtube'],
    isExpense: true,
    isIncome: false,
  },
  {
    key: 'social',
    label: 'Sosial & donasi',
    icon: 'i-heroicons-gift',
    keywords: ['infak', 'sedekah', 'zakat', 'kado', 'hadiah', 'donasi', 'amal', 'sumbangan', 'kondangan'],
    isExpense: true,
    isIncome: false,
  },
  {
    key: 'personal',
    label: 'Perawatan diri',
    icon: 'i-heroicons-scissors',
    keywords: ['salon', 'skincare', 'potong rambut', 'gym', 'perawatan', 'spa', 'barber'],
    isExpense: true,
    isIncome: false,
  },
  {
    key: 'travel',
    label: 'Perjalanan',
    icon: 'i-heroicons-map',
    keywords: ['liburan', 'tiket', 'hotel', 'pesawat', 'kereta', 'wisata', 'travel', 'penginapan'],
    isExpense: true,
    isIncome: false,
  },
  {
    key: 'salary',
    label: 'Gaji',
    icon: 'i-heroicons-banknotes',
    keywords: ['gaji', 'payroll', 'upah', 'bonus', 'insentif', 'cuan', 'thr'],
    isExpense: false,
    isIncome: true,
  },
  {
    key: 'transfer',
    label: 'Transfer',
    icon: 'i-heroicons-paper-airplane',
    keywords: ['tf', 'transfer', 'bi-fast', 'kirim', 'dana', 'ovo', 'gopay'],
    isExpense: false,
    isIncome: true,
  },
  {
    key: 'investment',
    label: 'Investasi',
    icon: 'i-heroicons-chart-bar-square',
    keywords: ['saham', 'reksadana', 'crypto', 'ajaib', 'bibit', 'emas'],
    isExpense: false,
    isIncome: true,
  },
  {
    key: 'other',
    label: 'Lainnya',
    icon: 'i-heroicons-ellipsis-horizontal-circle',
    keywords: [],
    isExpense: true,
    isIncome: true,
  },
] satisfies ICategoryMeta[]

const BY_KEY = new Map(CATEGORIES.map((c) => [c.key, c]))

type CategoryKey = (typeof CATEGORIES)[number]['key']
type MissingCategory = Exclude<TCategory, CategoryKey>

/**
 * Pengaman tingkat tipe.
 *
 * Bila ada nilai di `TransactionCategory` yang belum punya entri di
 * `CATEGORIES`, `MissingCategory` bukan `never`, hasil ekspresinya `never`,
 * dan penugasan `true` ke `never` membuat TYPECHECK GAGAL. Jadi menambah
 * kategori di enum tanpa memberinya label dan ikon tertangkap saat build —
 * bukan tampil mentah ("health") di layar.
 */
const _allCategoriesCovered: MissingCategory extends never ? true : never = true
void _allCategoriesCovered

/** Ikon cadangan untuk kategori yang tidak dikenal — ikon tag, bukan ikon gaji. */
const FALLBACK_ICON = 'i-heroicons-tag'

export const categoryMeta = (key: string | null | undefined): ICategoryMeta | undefined =>
  key ? BY_KEY.get(key as TCategory) : undefined

/** Nama kategori. Tidak dikenal -> kuncinya sendiri, jadi tidak pernah kosong. */
export const categoryLabel = (key: string | null | undefined): string =>
  categoryMeta(key)?.label ?? key ?? ''

/** Ikon kategori. Tidak dikenal -> ikon tag yang netral. */
export const categoryIcon = (key: string | null | undefined): string =>
  categoryMeta(key)?.icon ?? FALLBACK_ICON

export const expenseCategories = (): ICategoryMeta[] =>
  CATEGORIES.filter((c) => c.isExpense)

export const incomeCategories = (): ICategoryMeta[] =>
  CATEGORIES.filter((c) => c.isIncome)

/** Bentuk `{ value, label, icon }` yang dipakai pemilih kategori transaksi. */
export const toCategoryOptions = (
  list: ICategoryMeta[],
): { value: TCategory; label: string; icon: string }[] =>
  list.map((c) => ({ value: c.key, label: c.label, icon: c.icon }))
