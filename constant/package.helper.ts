// Satu daftar sumber notifikasi yang diizinkan.
//
// Defect D4: Android menerima `bca`, backend mendukung `bca`, tetapi daftar
// frontend hanya berisi `aladin` dan `telegram`. Akibatnya notifikasi BCA
// lolos di native lalu DIBUANG diam-diam di JS — user tidak pernah melihatnya
// dan tidak ada error apa pun.
//
// Daftar ini harus mencerminkan common/constants/banks.constant.ts di backend.
// Sumber testing (telegram) sengaja tetap ada: ia digerbangi oleh backend
// lewat isBankAllowed(), bukan disembunyikan di klien.
export interface IAllowedSource {
  // Kata kunci yang dicocokkan ke nama paket (contains, case-insensitive).
  keyword: string
  label: string
  // Sumber uji coba; backend menolaknya di production.
  isTest?: boolean
}

export const ALLOWED_SOURCES: IAllowedSource[] = [
  { keyword: 'aladin', label: 'Bank Aladin' },
  { keyword: 'bca', label: 'BCA Mobile' },
  { keyword: 'bni', label: 'BNI (Wondr)' },
  { keyword: 'telegram', label: 'Telegram (uji)', isTest: true },
]

// Nama paket untuk ditampilkan di Pengaturan.
export const ALLOWED_PACKAGES = ALLOWED_SOURCES.map((s) => s.keyword)

export const isAllowedPackage = (pkg?: string): boolean => {
  if (!pkg) return false

  const normalized = pkg.toLowerCase()
  return ALLOWED_SOURCES.some((source) =>
    normalized.includes(source.keyword.toLowerCase()),
  )
}

// Label manusiawi untuk sebuah paket; jatuh ke paketnya sendiri bila tidak
// dikenal, supaya UI tidak pernah menampilkan string kosong.
export const sourceLabel = (pkg: string): string => {
  const normalized = pkg.toLowerCase()
  const found = ALLOWED_SOURCES.find((s) =>
    normalized.includes(s.keyword.toLowerCase()),
  )
  return found?.label ?? pkg
}
