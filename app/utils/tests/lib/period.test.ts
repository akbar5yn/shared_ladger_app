import { describe, expect, it } from 'vitest'
import {
  JAKARTA_OFFSET_MS,
  currentMonthBounds,
  endOfMonthJakarta,
  jakartaParts,
  startOfMonthJakarta,
} from '../../period'

/**
 * Regression test: batas bulan harus menurut kalender JAKARTA.
 *
 * Bug (2026-12-04): anggaran dibuat memakai `now.getUTCMonth()`. Karena WIB
 * = UTC+7, pada 00.00–06.59 WIB tanggal 1 komponen UTC masih menunjuk akhir
 * bulan sebelumnya — anggaran Desember yang dibuat 1 Desember dini hari
 * tersimpan sebagai NOVEMBER.
 *
 * Akibatnya laporan Desember bisa kehilangan anggarannya, dan anggaran
 * November bocor ke Desember karena `budgetUsageByCategory` memilih anggaran
 * yang periodenya beririsan dengan periode query.
 */

describe('jakartaParts', () => {
  it('membaca tanggal kalender Jakarta, bukan UTC', () => {
    // 2026-11-30T20:00Z = 1 Desember 03.00 WIB
    expect(jakartaParts(new Date('2026-11-30T20:00:00Z'))).toEqual({
      year: 2026,
      month: 12,
      day: 1,
    })
  })

  it('tetap November saat masih 30 November WIB', () => {
    // 2026-11-30T16:59Z = 30 November 23.59 WIB
    expect(jakartaParts(new Date('2026-11-30T16:59:00Z'))).toEqual({
      year: 2026,
      month: 11,
      day: 30,
    })
  })

  it('geser 7 jam, bukan komponen UTC mentah', () => {
    expect(JAKARTA_OFFSET_MS).toBe(7 * 60 * 60 * 1000)
  })
})

describe('currentMonthBounds — kasus yang pernah bug', () => {
  // INILAH bug-nya: jam 03.00 WIB tanggal 1 masih "November" menurut UTC.
  const diniHari1Desember = new Date('2026-11-30T20:00:00Z') // 1 Des 03.00 WIB

  it('membaca 1 Desember dini hari sebagai DESember, bukan November', () => {
    const b = currentMonthBounds(diniHari1Desember)

    expect(b.year).toBe(2026)
    expect(b.month).toBe(12)
  })

  it('pendekatan UTC lama memberi bulan yang salah', () => {
    // Dipertahankan sebagai bukti: kalau kembali ke getUTCMonth(), ini yang
    // terjadi. Tanpa baris ini, regresi ke pendekatan lama tidak terlihat.
    const utcMonth = diniHari1Desember.getUTCMonth() + 1
    expect(utcMonth).toBe(11) // November — persis bug-nya
  })

  it('awal dan akhir bulan sejajar dengan resolvePeriod backend', () => {
    const b = currentMonthBounds(diniHari1Desember)

    // 00.00 WIB 1 Desember = 17.00 UTC 30 November
    expect(b.start.toISOString()).toBe('2026-11-30T17:00:00.000Z')
    // 23.59.59.999 WIB 31 Desember = 16.59.59.999 UTC 31 Desember
    expect(b.end.toISOString()).toBe('2026-12-31T16:59:59.999Z')
  })

  it('sama persis dengan startOfMonthJakarta/endOfMonthJakarta', () => {
    const b = currentMonthBounds(diniHari1Desember)

    expect(b.start.getTime()).toBe(startOfMonthJakarta(2026, 12).getTime())
    expect(b.end.getTime()).toBe(endOfMonthJakarta(2026, 12).getTime())
  })

  it('batas awal tidak membocorkan anggaran ke bulan sebelumnya', () => {
    const b = currentMonthBounds(diniHari1Desember)

    // Anggaran Desember tidak boleh terpilih saat laporan November:
    // syaratnya periodStart <= akhirPeriodeNovember.
    const novEnd = endOfMonthJakarta(2026, 11)
    expect(b.start.getTime() > novEnd.getTime()).toBe(true)
  })

  it('batas akhir tidak membocorkan anggaran ke bulan berikutnya', () => {
    const b = currentMonthBounds(diniHari1Desember)

    // Anggaran Desember tidak boleh terpilih saat laporan Januari:
    // syaratnya periodEnd >= awalPeriodeJanuari.
    const janStart = startOfMonthJakarta(2027, 1)
    expect(b.end.getTime() < janStart.getTime()).toBe(true)
  })
})

describe('currentMonthBounds — batas normal', () => {
  it('pertengahan bulan memberi bulan yang sama', () => {
    const b = currentMonthBounds(new Date('2026-12-15T04:00:00Z')) // 15 Des 11.00 WIB
    expect(b.month).toBe(12)
    expect(b.start.toISOString()).toBe('2026-11-30T17:00:00.000Z')
  })

  it('akhir bulan masih bulan yang sama', () => {
    const b = currentMonthBounds(new Date('2026-12-31T10:00:00Z')) // 31 Des 17.00 WIB
    expect(b.month).toBe(12)
    expect(b.end.toISOString()).toBe('2026-12-31T16:59:59.999Z')
  })

  it('desember punya 31 hari', () => {
    const b = currentMonthBounds(new Date('2026-12-15T04:00:00Z'))
    const days = (b.end.getTime() - b.start.getTime() + 1) / 86_400_000
    expect(days).toBe(31)
  })

  it('februari tahun kabisat punya 29 hari', () => {
    const b = currentMonthBounds(new Date('2028-02-10T04:00:00Z'))
    expect(b.month).toBe(2)
    const days = (b.end.getTime() - b.start.getTime() + 1) / 86_400_000
    expect(days).toBe(29)
  })

  it('desember ke januari tidak tumpang tindih', () => {
    const dec = currentMonthBounds(new Date('2026-12-15T04:00:00Z'))
    const jan = currentMonthBounds(new Date('2027-01-15T04:00:00Z'))

    expect(dec.end.getTime() + 1).toBe(jan.start.getTime())
  })
})
