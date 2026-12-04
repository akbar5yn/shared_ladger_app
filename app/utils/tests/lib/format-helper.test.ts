import { describe, expect, it } from 'vitest'
import { formatDate, formatTime } from '~/utils/format-helper'

describe('formatDate', () => {
  it('formats an ISO string as an id-ID date', () => {
    expect(formatDate('2026-01-15T00:00:00Z')).toMatch(/^\d{1,2}\/\d{1,2}\/2026$/)
  })

  it('accepts a Date instance', () => {
    expect(formatDate(new Date(2026, 0, 15))).toMatch(/2026$/)
  })

  it('does not include the time part', () => {
    expect(formatDate('2026-05-20T13:45:00Z')).not.toMatch(/\d{1,2}[.:]\d{2}(?!\/)/)
  })
})

describe('formatTime', () => {
  it('returns an hour and minute pair', () => {
    expect(formatTime('2026-01-15T03:07:00Z')).toMatch(/^\d{2}[.:]\d{2}$/)
  })

  it('accepts a Date instance', () => {
    expect(formatTime(new Date(2026, 0, 15, 14, 30))).toMatch(/^\d{2}[.:]\d{2}$/)
  })
})
