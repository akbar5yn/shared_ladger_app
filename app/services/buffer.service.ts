import { apiFetch, unwrap } from './http'

/**
 * The Money Buffer — read only.
 *
 * Angka di sini datang dari Financial Calculator di server. UI tidak boleh
 * menghitung ulang: dashboard dan drawer harus menampilkan nilai yang sama
 * persis, dan satu-satunya cara menjamin itu adalah tidak menghitung di dua
 * tempat.
 */

export type TSurvivalStatus = 'AMAN' | 'PERHATIAN' | 'BERISIKO' | 'BELUM_TAHU'

export interface IBufferAccount {
  accountId: string
  balance: number
  protectedAllocation: number
  available: number
  isNegative: boolean
}

export interface IBufferSummary {
  totalAssets: number
  protectedMoney: number
  spendingMoney: number
  financialNetWorth: number
  totalLiabilities: number
  accounts: IBufferAccount[]
  period: { start: string; end: string }
}

export interface ISurvival {
  status: TSurvivalStatus
  // null = belum bisa dihitung. BUKAN 0.
  dailyLimit: number | null
  projectedSpending: number | null
  predictedEndBalance: number | null
  avgDailySpend: number | null
  daysRemaining: number | null
  basis: {
    observedDays: number
    essentialDailyRate: number
    variableDailyRate: number
  } | null
  reasons: string[]
  limitations: string[]
}

export interface IBufferSurvival {
  survival: ISurvival
  salary: { at: string; nextAt: string } | null
  spending: { essential: number; variable: number }
}

export const bufferService = () => ({
  summary: () => unwrap<IBufferSummary>(apiFetch('/buffer/summary')),
  survival: () => unwrap<IBufferSurvival>(apiFetch('/buffer/survival')),
})
