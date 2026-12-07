// Satu daftar sumber notifikasi yang diizinkan.
//
// Defect D4: Android menerima `bca`, backend mendukung `bca`, tetapi daftar
// frontend hanya berisi `aladin` dan `telegram`. Akibatnya notifikasi BCA
// lolos di native lalu DIBUANG diam-diam di JS — user tidak pernah melihatnya
// dan tidak ada error apa pun.
//
// ATURAN: daftar ini menyebut PACKAGE APLIKASI, bukan nama bank.
//
// Satu bank bisa punya beberapa aplikasi. BCA punya `com.bca` (BCA mobile) dan
// `com.bcadigital.blu` (Blu by BCA Digital), dan keduanya adalah rekening yang
// berbeda. Menyaring per nama bank membuat keduanya tidak bisa dibedakan.
//
// Daftar ini harus mencerminkan `common/constants/banks.constant.ts` di
// backend. Sumber testing (telegram) tetap ada: ia digerbangi backend lewat
// isBankAllowed(), bukan disembunyikan di klien.
export interface IAllowedSource {
  /** Package aplikasi, mis. `com.bcadigital.blu`. */
  pkg: string
  label: string
  /** Nama bank, untuk mengelompokkan di UI. */
  bank: string
  // Sumber uji coba; backend menolaknya di production.
  isTest?: boolean
}

export const ALLOWED_SOURCES: IAllowedSource[] = [
  // Package resmi Bank Aladin dari Google Play. Sebelumnya `com.aladin` —
  // sebuah tebakan yang salah, sehingga aplikasi ini mustahil terdeteksi
  // padahal terpasang.
  //
  // Pencarian aplikasi memakai LABEL dari perangkat, jadi varian package lain
  // tetap bisa ditemukan dan ditautkan manual tanpa mengubah daftar ini.
  { pkg: 'id.aladinbank.mobile', label: 'Bank Aladin', bank: 'aladin' },
  { pkg: 'com.bca', label: 'BCA mobile', bank: 'bca' },
  { pkg: 'com.bcadigital.blu', label: 'Blu by BCA Digital', bank: 'bca' },
  { pkg: 'id.co.bni.wondr', label: 'BNI (Wondr)', bank: 'bni' },
  { pkg: 'org.telegram.messenger', label: 'Telegram (uji)', bank: 'telegram', isTest: true },
]

/** Semua package yang dikenal, untuk ditanyakan ke perangkat. */
export const ALLOWED_PACKAGES = ALLOWED_SOURCES.map((s) => s.pkg)

const normalize = (pkg: string) => pkg.trim().toLowerCase()

/**
 * Apakah package ini sumber yang kita dukung.
 *
 * Dicocokkan PERSIS (atau varian flavor dengan akhiran titik), bukan
 * `includes`: `com.contoh.bca` tidak boleh lolos hanya karena memuat "bca".
 */
export const isAllowedPackage = (pkg?: string): boolean => {
  if (!pkg) return false

  const value = normalize(pkg)
  return ALLOWED_SOURCES.some(
    (source) => value === source.pkg || value.startsWith(`${source.pkg}.`),
  )
}

/**
 * Label manusiawi untuk sebuah package; jatuh ke package-nya sendiri bila tidak
 * dikenal, supaya UI tidak pernah menampilkan string kosong.
 */
export const sourceLabel = (pkg: string): string => {
  const value = normalize(pkg)
  const found = ALLOWED_SOURCES.find(
    (s) => value === s.pkg || value.startsWith(`${s.pkg}.`),
  )
  return found?.label ?? pkg
}

/** Nama bank untuk sebuah package, dipakai untuk mengelompokkan. */
export const sourceBank = (pkg: string): string | null => {
  const value = normalize(pkg)
  const found = ALLOWED_SOURCES.find(
    (s) => value === s.pkg || value.startsWith(`${s.pkg}.`),
  )
  return found?.bank ?? null
}

/**
 * Label untuk sebuah sumber, yang boleh berupa PACKAGE **atau** NAMA BANK.
 *
 * Kenapa perlu: server menyimpan kunci pemetaan dalam bentuk kanonik. Untuk
 * bank biasa kanoniknya package (`com.bca`), tetapi untuk sumber uji
 * kanoniknya nama bank (`telegram`) — lihat `canonicalSource` di backend.
 *
 * `sourceLabel` hanya mengenal package, sehingga pemetaan `telegram` jatuh ke
 * fallback dan tampil sebagai "telegram" huruf kecil — sementara aplikasi yang
 * sama di perangkat tampil "Telegram (uji)". Dua baris untuk satu aplikasi.
 */
export const labelForSource = (pkgOrBank: string): string => {
  const value = normalize(pkgOrBank)

  const byBank = ALLOWED_SOURCES.find((s) => normalize(s.bank) === value)
  if (byBank) return byBank.label

  return sourceLabel(value)
}
