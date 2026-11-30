import { apiFetch, unwrap } from './http'

/**
 * Goal-Based Auto Budget Planner.
 *
 * Semua data di sini adalah HASIL HITUNGAN, bukan data tersimpan. Endpoint-nya
 * read-only: tidak ada fungsi tulis di service ini, karena penerapan
 * rekomendasi harus lewat persetujuan eksplisit user (spesifikasi §3).
 */

export type FeasibilityStatus = 'achievable' | 'tight' | 'unrealistic'

export interface IGoalProjection {
  gap: number
  requiredMonthlySaving: number
  currentMonthlySurplus: number
  surplusMargin: number
  projectedAmountAtDeadline: number
  projectedReachedAt: string | null
  isAchievable: boolean
}

export interface IDeadlineOption {
  months: number
  date: string
  requiredMonthlySaving: number
  fitsCurrentSurplus: boolean
}

export interface ICategoryOptimization {
  category: string
  currentAmount: number
  suggestedReduction: number
  suggestedAmount: number
}

export interface IFeasibility {
  status: FeasibilityStatus
  gap: number
  requiredMonthlySaving: number
  currentMonthlySurplus: number
  surplusMargin: number
  alternativeDeadlines: IDeadlineOption[]
  categoryOptimizations: ICategoryOptimization[]
  additionalIncomeNeeded: number | null
  reasons: string[]
  limitations: string[]
}

export interface ICategoryRecommendation {
  category: string
  actual: number
  currentBudget: number | null
  recommended: number
  delta: number
  isEssential: boolean
  reason: string
}

export interface IBudgetRecommendation {
  categories: ICategoryRecommendation[]
  totalRecommended: number
  totalActual: number
  spendingCap: number | null
  exceedsCap: boolean
  limitations: string[]
}

export interface IPlannerAssumptions {
  monthlySurplusSource: string
  targetMetric: string
  monthsRemaining: number
  assumedDeadline: boolean
  spendingCap: number | null
  realisticSaving: number
  calculationVersion: string
}

export interface IGoalPlan {
  goal: {
    id: string
    name: string
    targetAmount: number
    currentAmount: number
    targetDate: string | null
  }
  period: { start: string; end: string; isComplete: boolean }
  projection: IGoalProjection
  feasibility: IFeasibility
  recommendation: IBudgetRecommendation
  assumptions: IPlannerAssumptions
  limitations: string[]
}

export interface IGoalPlanSummary {
  id: string
  name: string
  targetAmount: number
  currentAmount: number
  targetDate: string | null
  isAchievable: boolean
  requiredMonthlySaving: number
  currentMonthlySurplus: number
}

export const plannerService = () => ({
  goals(): Promise<IGoalPlanSummary[]> {
    return unwrap(apiFetch('/planner/goals', { method: 'GET' }))
  },

  plan(goalId: string): Promise<IGoalPlan> {
    return unwrap(apiFetch(`/planner/goals/${goalId}`, { method: 'GET' }))
  },
})

/** Label status kelayakan dalam bahasa manusia. */
export const feasibilityLabel = (status: FeasibilityStatus): string => {
  const map: Record<FeasibilityStatus, string> = {
    achievable: 'Bisa dicapai',
    tight: 'Bisa, tetapi ketat',
    unrealistic: 'Belum realistis',
  }
  return map[status] ?? status
}
