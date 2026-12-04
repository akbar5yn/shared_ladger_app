import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

/**
 * Regression test: periode anggaran dihitung menurut kalender Jakarta.
 *
 * Bug (2026-12-04): `PlanningCrudModal` memakai `now.getUTCMonth()` untuk
 * menentukan bulan anggaran. Karena WIB = UTC+7, pembuatan anggaran pada
 * 00.00–06.59 WIB tanggal 1 terbaca sebagai bulan SEBELUMNYA:
 *
 *   1 Desember 03.00 WIB  ->  30 November 20.00 UTC  ->  bulan 11 (November)
 *
 * Anggaran Desember lalu tersimpan sebagai November, sehingga laporan Desember
 * kehilangan anggarannya dan anggaran November bocor ke Desember.
 *
 * Logika perhitungannya ada di `utils/period.ts` (dites terpisah); test ini
 * mengunci bahwa modal benar-benar memakainya, bukan kembali ke UTC.
 */

const root = process.cwd() + '/'
const read = (p: string) => readFileSync(`${root}${p}`, 'utf8').replace(/\r\n/g, '\n')

const modal = read('app/components/planning/PlanningCrudModal.vue')

/** Buang komentar: komentar di berkas ini sengaja menyebut `getUTCMonth`
 *  untuk menjelaskan bug-nya, jadi memeriksa teks mentah akan menandai
 *  dokumentasi sebagai pelanggaran. */
const stripComments = (source: string): string =>
  source
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')

const code = stripComments(modal)

describe('PlanningCrudModal — periode anggaran', () => {
  it('memakai currentMonthBounds, bukan komponen UTC', () => {
    expect(code).toMatch(/currentMonthBounds\(\)/)
    expect(code).toMatch(/import \{ currentMonthBounds \} from '~\/utils\/period'/)
    expect(code).not.toMatch(/getUTCMonth/)
    expect(code).not.toMatch(/getUTCFullYear/)
  })

  it('tidak menyusun batas bulan sendiri dengan Date.UTC', () => {
    // Batas bulan harus datang dari satu sumber (utils/period.ts), supaya
    // frontend dan backend tidak punya dua rumus yang bisa berbeda.
    expect(code).not.toMatch(/Date\.UTC\(/)
  })

  it('mengirim periodStart dan periodEnd hasil hitungan itu', () => {
    expect(code).toMatch(/periodStart:\s*start\.toISOString\(\)/)
    expect(code).toMatch(/periodEnd:\s*end\.toISOString\(\)/)
  })
})

/**
 * Verifikasi perilaku (manual, tidak di CI):
 *
 *   1. Tanggal sistem diatur ke 1 bulan berikutnya, jam 03.00 WIB.
 *   2. Buat anggaran baru.
 *   3. `GET /budgets` -> periodStart harus 1 bulan berikutnya 00.00 WIB,
 *      bukan tanggal 1 bulan ini menurut UTC.
 */
