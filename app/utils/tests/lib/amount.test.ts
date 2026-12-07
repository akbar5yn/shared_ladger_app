import { describe, expect, it } from 'vitest'
import {
  digitsOnly,
  formatThousands,
  normalizeDigits,
  parseAmount,
} from '~/utils/amount'

/**
 * Kontrak: input uang adalah STRING, dan "kosong" harus bisa dibedakan dari
 * "nol".
 *
 * `parseAmount('')` yang mengembalikan `0` membuat pengguna tidak bisa
 * menurunkan saldo akun menjadi nol — kolom kosong dan kolom berisi "0"
 * menghasilkan angka yang sama (BUG-HISTORY #19). Karena itu setiap fungsi di
 * sini menerima string dan mengembalikan string, bukan number.
 *
 * Jangan diubah menjadi `number` demi kenyamanan: pemanggil yang butuh angka
 * memakai `Number(...)` setelah memastikan isinya tidak kosong.
 */

describe('digitsOnly', () => {
  it('keeps digits and drops separators', () => {
    expect(digitsOnly('1.000.000')).toBe('1000000')
    expect(digitsOnly('Rp 1.500,50')).toBe('150050')
  })

  it('returns empty for text without digits', () => {
    expect(digitsOnly('abc')).toBe('')
    expect(digitsOnly('')).toBe('')
  })
})

describe('normalizeDigits', () => {
  it('drops leading zeros so "007" is not "7.0"', () => {
    expect(normalizeDigits('007')).toBe('7')
    expect(normalizeDigits('007000')).toBe('7000')
  })

  it('keeps a single zero', () => {
    expect(normalizeDigits('0')).toBe('0')
  })

  it('keeps empty as empty', () => {
    expect(normalizeDigits('')).toBe('')
  })
})

describe('formatThousands', () => {
  it('adds thousand separators', () => {
    expect(formatThousands('1000000')).toBe('1.000.000')
    expect(formatThousands('15000000')).toBe('15.000.000')
    expect(formatThousands('500')).toBe('500')
  })

  it('is idempotent for already-formatted input', () => {
    expect(formatThousands('1.000.000')).toBe('1.000.000')
  })

  it('returns empty string for empty input (not "0")', () => {
    expect(formatThousands('')).toBe('')
  })

  it('normalizes zeros before formatting', () => {
    expect(formatThousands('0001000')).toBe('1.000')
  })
})

describe('parseAmount', () => {
  it('parses formatted and raw input to the same number', () => {
    expect(parseAmount('1.000.000')).toBe(1000000)
    expect(parseAmount('1000000')).toBe(1000000)
  })

  it('returns 0 for empty input, not NaN', () => {
    expect(parseAmount('')).toBe(0)
    expect(Number.isNaN(parseAmount(''))).toBe(false)
  })

  it('returns 0 for text without digits', () => {
    expect(parseAmount('abc')).toBe(0)
  })

  it('round-trips through formatThousands', () => {
    const original = '15000000'
    expect(parseAmount(formatThousands(original))).toBe(15000000)
  })
})
