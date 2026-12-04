import { describe, expect, it } from 'vitest'
import { spendRatio } from '~/utils/spend-ratio'

/**
 * Regression test: "Efisiensi Saldo" melaporkan 100% walaupun pengeluaran
 * jauh di bawah pemasukan.
 *
 * Data aktual dari staging (akun Aladin, 2026-12-02):
 *   pemasukan  4.175.735
 *   pengeluaran 2.731.400
 *   saldo       1.444.335   (= pemasukan − pengeluaran)
 *
 * Versi lama membagi pengeluaran dengan SALDO:
 *   2.731.400 / 1.444.335 = 189%  →  di-clamp `Math.min(100, …)`  →  100%
 *
 * Jadi angka 100% bukan karena pengeluaran besar, tapi karena pembaginya
 * salah: saldo adalah SISA, bukan total yang bisa dibelanjakan. Setiap kali
 * pengeluaran melebihi separuh pemasukan, rasio terhadap saldo otomatis
 * melewati 100% dan clamp menyembunyikannya menjadi "100% terpakai".
 *
 * Yang benar: pengeluaran dibanding PEMASUKAN pada rentang yang sama.
 */

/** Data persis dari laporan bug. */
const ACTUAL = [
  { type: 'income' as const, amount: 4_175_735 },
  { type: 'expense' as const, amount: 2_731_400 },
]

describe('spendRatio', () => {
  it('menghitung pengeluaran terhadap pemasukan, bukan terhadap saldo', () => {
    // 2.731.400 / 4.175.735 = 65,4% → 65
    expect(spendRatio(ACTUAL)).toBe(65)
  })

  it('bukan 100% pada data aktual (bug yang dilaporkan)', () => {
    expect(spendRatio(ACTUAL)).not.toBe(100)
  })

  it('membiarkan pengeluaran di atas pemasukan terlihat, tidak di-clamp', () => {
    expect(
      spendRatio([
        { type: 'income', amount: 1_000_000 },
        { type: 'expense', amount: 1_500_000 },
      ]),
    ).toBe(150)
  })

  it('mengembalikan null bila belum ada pemasukan', () => {
    expect(spendRatio([{ type: 'expense', amount: 50_000 }])).toBeNull()
    expect(spendRatio([])).toBeNull()
  })

  it('mengabaikan transfer dan adjustment', () => {
    // Transfer antar akun sendiri bukan pengeluaran; adjustment bukan belanja.
    expect(
      spendRatio([
        { type: 'income', amount: 1_000_000 },
        { type: 'transfer', amount: 400_000 },
        { type: 'adjustment', amount: 90_000 },
        { type: 'expense', amount: 250_000 },
      ]),
    ).toBe(25)
  })

  it('menjumlahkan banyak baris, bukan memakai yang terakhir', () => {
    expect(
      spendRatio([
        { type: 'income', amount: 1_000_000 },
        { type: 'income', amount: 1_000_000 },
        { type: 'expense', amount: 300_000 },
        { type: 'expense', amount: 200_000 },
      ]),
    ).toBe(25)
  })
})
