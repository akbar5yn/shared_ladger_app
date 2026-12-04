import { describe, expect, it } from 'vitest'
import { manualTransactionDate, notificationTime } from '~/utils/transaction-time'

/**
 * Regression test untuk dua bug waktu yang ditemukan dari data staging:
 *
 *   a) transaksi manual selalu tercatat 12.00
 *   b) notifikasi masuk 18.29 tercatat 20.19
 *
 * Keduanya soal "jam mana yang dipakai", bukan soal perhitungan.
 */

describe('notificationTime — jam kejadian notifikasi', () => {
  // Nilai nyata: 2 Des 2026 18.29 WIB.
  const NOTIF_AT = new Date('2026-12-02T11:29:00.000Z').getTime()

  it('membaca "timestamp" dari event realtime', () => {
    expect(notificationTime({ timestamp: NOTIF_AT })).toBe(NOTIF_AT)
  })

  it('membaca "time" dari antrean lokal Android', () => {
    // Inilah bug (b): AppNotificationListener menulis "time", klien hanya
    // membaca "timestamp", sehingga jam kejadian hilang dan server memakai
    // jam notifikasi diunggah.
    expect(notificationTime({ time: NOTIF_AT })).toBe(NOTIF_AT)
  })

  it('membaca "postTime" untuk payload lama', () => {
    expect(notificationTime({ postTime: NOTIF_AT })).toBe(NOTIF_AT)
  })

  it('tidak pernah jatuh ke jam sekarang saat jam kejadian tidak ada', () => {
    // undefined = pemanggil yang memutuskan; server baru memakai now() bila
    // memang tidak ada jam sama sekali. Mengembalikan Date.now() di sini akan
    // menyamarkan bug, bukan memperbaikinya.
    expect(notificationTime({})).toBeUndefined()
  })

  it('mengabaikan nilai yang bukan angka valid', () => {
    expect(notificationTime({ timestamp: Number.NaN })).toBeUndefined()
    expect(notificationTime({ timestamp: Infinity })).toBeUndefined()
  })

  it('mendahulukan "timestamp" bila beberapa kunci ada', () => {
    expect(notificationTime({ timestamp: 111, time: 222 })).toBe(111)
  })
})

describe('manualTransactionDate — jam transaksi manual', () => {
  // 2 Des 2026, 20.15 waktu lokal perangkat.
  const NOW = new Date(2026, 11, 2, 20, 15, 0)

  it('memakai jam saat menyimpan untuk tanggal hari ini', () => {
    // Bug (a): versi lama menempelkan T12:00:00 ke semua tanggal, jadi transaksi
    // pukul 20.15 tercatat 12.00.
    const iso = manualTransactionDate('2026-12-02', NOW)
    expect(new Date(iso).getTime()).toBe(NOW.getTime())

    const hours = new Date(iso).getHours()
    expect(hours).toBe(20)
    expect(hours).not.toBe(12)
  })

  it('memakai 12.00 untuk tanggal lampau agar tidak bergeser hari', () => {
    const iso = manualTransactionDate('2026-11-20', NOW)
    const d = new Date(iso)
    expect(d.getFullYear()).toBe(2026)
    expect(d.getMonth()).toBe(10) // November
    expect(d.getDate()).toBe(20)
    expect(d.getHours()).toBe(12)
  })

  it('memakai waktu sekarang bila tanggal dikosongkan', () => {
    expect(new Date(manualTransactionDate(undefined, NOW)).getTime()).toBe(NOW.getTime())
  })
})
