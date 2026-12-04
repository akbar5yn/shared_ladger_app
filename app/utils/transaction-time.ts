/**
 * Waktu yang dipakai untuk dua jalur pencatatan, dipisah dari komponen supaya
 * bisa diuji tanpa browser maupun perangkat Android.
 *
 * Dua bug nyata yang dikunci di sini (2026-12-02), keduanya ditemukan dari data
 * staging, bukan dari membaca kode:
 *
 * 1. Transaksi manual selalu tercatat pukul 12.00.
 * 2. Notifikasi yang masuk pukul 18.29 tercatat pukul 20.19 (jam dikonfirmasi
 *    atau diunggah), karena jam kejadiannya hilang di jalur antrean.
 */

/** Kunci yang dipakai Android untuk membawa waktu notifikasi. */
export const BANK_NOTIFICATION_KEYS = ['timestamp', 'time', 'postTime'] as const

export type TNotifTimeSource = Partial<Record<(typeof BANK_NOTIFICATION_KEYS)[number], number>>

/**
 * Waktu kejadian notifikasi dari payload apa pun bentuknya.
 *
 * Event realtime memakai "timestamp", antrean lokal menulis "time". Membaca
 * satu nama saja membuat salah satu jalur kehilangan jamnya.
 */
export const notificationTime = (item: TNotifTimeSource): number | undefined => {
  for (const key of BANK_NOTIFICATION_KEYS) {
    const value = item[key]
    if (typeof value === 'number' && Number.isFinite(value)) return value
  }
  return undefined
}

/**
 * ISO untuk transaksi manual dari `<input type="date">`.
 *
 * Input itu hanya membawa tanggal, tanpa jam. Menempelkan `T12:00:00` ke
 * SEMUA tanggal membuat transaksi hari ini tercatat pukul 12.00, padahal
 * user baru menekan Simpan pukul 20.00.
 *
 * Aturan:
 *  - tanggal hari ini  -> waktu sekarang (jam user menyimpan)
 *  - tanggal lampau    -> 12.00 siang, agar tanggal kalender tidak bergeser ke
 *                         hari sebelumnya di zona waktu mana pun
 */
export const manualTransactionDate = (
  chosenDate: string | undefined,
  now: Date = new Date(),
): string => {
  if (!chosenDate) return now.toISOString()

  const localToday = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`

  if (chosenDate === localToday) return now.toISOString()

  return new Date(`${chosenDate}T12:00:00`).toISOString()
}
