/**
 * Periode bulan kalender menurut Asia/Jakarta.
 *
 * Kenapa tidak memakai komponen UTC: tanggal di aplikasi ini menurut kalender
 * Jakarta (UTC+7, tanpa DST), sama seperti `resolvePeriod` di backend. Memakai
 * `getUTCMonth()` membuat jam 00.00–06.59 WIB tanggal 1 masih terbaca sebagai
 * akhir bulan sebelumnya — sehingga anggaran yang dibuat 1 Desember dini hari
 * tersimpan untuk November.
 *
 * Nilai `start`/`end` dinyatakan sebagai Date UTC, sama seperti
 * `startOfMonthJakarta` / `endOfMonthJakarta` di backend, supaya perbandingan
 * rentang dengan `resolvePeriod` tidak meleset 7 jam di kedua ujungnya.
 */

/** Asia/Jakarta tidak memakai DST, jadi offset-nya tetap. */
export const JAKARTA_OFFSET_MS = 7 * 60 * 60 * 1000

export interface IMonthBounds {
  /** Tahun kalender Jakarta, mis. 2026. */
  year: number
  /** Bulan kalender Jakarta, 1-12. */
  month: number
  /** Awal bulan 00.00 WIB, dinyatakan sebagai Date UTC. */
  start: Date
  /** Akhir bulan 23.59.59.999 WIB, dinyatakan sebagai Date UTC. */
  end: Date
}

/**
 * Bagian tanggal menurut kalender Jakarta.
 *
 * Geser dulu ke UTC+7 lalu baca komponen UTC-nya: itu cara paling langsung
 * mendapat "tanggal berapa di Jakarta" tanpa bergantung pada zona runtime.
 */
export const jakartaParts = (date: Date): { year: number; month: number; day: number } => {
  const shifted = new Date(date.getTime() + JAKARTA_OFFSET_MS)
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
  }
}

/** Awal bulan (00.00 WIB) untuk tahun+bulan kalender Jakarta. */
export const startOfMonthJakarta = (year: number, month: number): Date =>
  new Date(Date.UTC(year, month - 1, 1) - JAKARTA_OFFSET_MS)

/**
 * Akhir bulan inklusif (23.59.59.999 WIB).
 *
 * `Date.UTC(year, month, 1)` adalah hari pertama bulan BERIKUTNYA, jadi
 * dikurangi 1 ms hasilnya tepat akhir bulan ini.
 */
export const endOfMonthJakarta = (year: number, month: number): Date =>
  new Date(Date.UTC(year, month, 1) - JAKARTA_OFFSET_MS - 1)

/** Batas bulan berjalan menurut kalender Jakarta. */
export const currentMonthBounds = (now: Date = new Date()): IMonthBounds => {
  const { year, month } = jakartaParts(now)
  return {
    year,
    month,
    start: startOfMonthJakarta(year, month),
    end: endOfMonthJakarta(year, month),
  }
}
