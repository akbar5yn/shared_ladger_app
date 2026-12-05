import { apiFetch, unwrap } from './http'
import type { TAccountRole } from '~/types/ITransaction'

// Tipe fund, budget, goal, dan advisor sesuai requirement/01-06.
export type TFundType = 'living' | 'emergency' | 'sinking' | 'wealth'

// Satu sumber untuk peran akun; dipakai ulang di sini agar tidak ada
// definisi kembar (types/ITransaction.ts adalah pemiliknya).
export type { TAccountRole } from '~/types/ITransaction'

export interface IFund {
  id: string
  name: string
  fundType: TFundType
  description?: string | null
  targetAmount?: number | null
  targetDate?: string | null
  isActive: boolean
  /**
   * True bila alokasi pada fund ini dihitung sebagai Protected Money:
   * bagian dari total uang, tetapi tidak boleh dipakai untuk pengeluaran
   * harian. Ditentukan user, bukan disimpulkan dari `fundType`.
   */
  isProtected: boolean
  allocatedBalance: number
}

export interface IFundAllocation {
  id: string
  accountId: string
  fundId: string
  amount: number
  fund: { id: string; name: string; fundType: TFundType }
  account: { id: string; name: string }
}

export interface INetWorthAccount {
  id: string
  name: string
  role: TAccountRole
  ownerScope: 'personal' | 'business'
  balance: number
  /** Sudah dialokasikan ke dana mana pun dari akun ini. */
  allocated: number
  /**
   * Sisa yang masih bisa dialokasikan. Boleh negatif bila saldo turun setelah
   * alokasi dibuat — UI harus menandainya, bukan menampilkan 0.
   */
  available: number
}

export interface INetWorthAllocation {
  accountId: string
  accountName: string
  amount: number
}

export interface INetWorthFund {
  id: string
  name: string
  fundType: TFundType
  targetAmount?: number | null
  targetDate?: string | null
  isProtected: boolean
  /**
   * Dana turunan: nilainya dihitung, bukan disimpan (Living = sisa).
   *
   * UI memakai ini untuk menyembunyikan isian — mengubah Living berarti
   * mengubah dana lain, jadi tidak boleh ada jalan yang tampak bisa dipakai.
   */
  isDerived?: boolean
  allocatedBalance: number
  /**
   * Rincian alokasi per akun.
   *
   * Tanpa ini modal "Atur alokasi" hanya punya totalnya, jadi ia memprapilih
   * akun yang sedang aktif — yang terbaca seolah dana lain ikut pindah ke akun
   * itu, padahal datanya tidak berubah.
   */
  allocations: INetWorthAllocation[]
}

export interface INetWorthSummary {
  totalAccountBalance: number
  totalBusinessBalance: number
  accounts: INetWorthAccount[]

  funds: INetWorthFund[]
  totalAllocated: number
  unallocated: number
  emergencyFund: number
  sinkingFund: number
  livingFund: number

  totalLiabilities: number
  financialNetWorth: number

  goal: {
    id: string | null
    name: string
    metricType: string
    target: number
    current: number
    remaining: number
    // null bila target tidak valid — bukan 0.
    progressPercent: number | null
    startDate: string | null
    targetDate: string | null
  }
}

export interface ILiability {
  id: string
  name: string
  amount: number
  dueDate?: string | null
  note?: string | null
  createdAt: string
}

// Parameter periode dipakai konsisten oleh semua service.
const periodQuery = (month?: number, year?: number) => {
  const q = new URLSearchParams()
  if (month) q.set('month', String(month))
  if (year) q.set('year', String(year))
  const qs = q.toString()
  return qs ? `?${qs}` : ''
}

export const fundService = () => ({
  list(): Promise<IFund[]> {
    return unwrap(apiFetch('/funds', { method: 'GET' }))
  },

  ensureDefaults() {
    return unwrap(apiFetch('/funds/ensure-defaults', { method: 'POST' }))
  },

  create(payload: {
    name: string
    fundType: TFundType
    description?: string
    targetAmount?: number
    targetDate?: string
  }): Promise<IFund> {
    return unwrap(apiFetch('/funds', { method: 'POST', body: payload }))
  },

  update(
    id: string,
    payload: Partial<{
      name: string
      fundType: TFundType
      description: string
      targetAmount: number
      targetDate: string
      isActive: boolean
      isProtected: boolean
    }>,
  ): Promise<IFund> {
    return unwrap(apiFetch(`/funds/${id}`, { method: 'PATCH', body: payload }))
  },

  remove(id: string) {
    return unwrap(apiFetch(`/funds/${id}`, { method: 'DELETE' }))
  },

  // Dana bukan pengeluaran dan bukan rekening: hanya label pada uang yang
  // sudah ada. `accountId` adalah PREFERENSI rekening, bukan ikatan — server
  // meneruskan sisanya ke rekening lain bila saldonya kurang.
  setAllocation(
    fundId: string,
    payload: { amount: number; accountId?: string; note?: string },
  ): Promise<IFundAllocation> {
    return unwrap(
      apiFetch(`/funds/${fundId}/allocations`, {
        method: 'POST',
        body: payload,
      }),
    )
  },

  allocations(): Promise<IFundAllocation[]> {
    return unwrap(apiFetch('/funds/allocations', { method: 'GET' }))
  },

  logs(limit = 50) {
    return unwrap(
      apiFetch(`/funds/allocations/logs?limit=${limit}`, { method: 'GET' }),
    )
  },
})

export const netWorthService = () => ({
  summary(): Promise<INetWorthSummary> {
    return unwrap(apiFetch('/net-worth', { method: 'GET' }))
  },

  liabilities(): Promise<ILiability[]> {
    return unwrap(apiFetch('/net-worth/liabilities', { method: 'GET' }))
  },

  createLiability(payload: {
    name: string
    amount: number
    dueDate?: string
    note?: string
  }): Promise<ILiability> {
    return unwrap(
      apiFetch('/net-worth/liabilities', { method: 'POST', body: payload }),
    )
  },

  updateLiability(
    id: string,
    payload: Partial<{
      name: string
      amount: number
      dueDate: string
      note: string
    }>,
  ): Promise<ILiability> {
    return unwrap(
      apiFetch(`/net-worth/liabilities/${id}`, {
        method: 'PATCH',
        body: payload,
      }),
    )
  },

  removeLiability(id: string) {
    return unwrap(
      apiFetch(`/net-worth/liabilities/${id}`, { method: 'DELETE' }),
    )
  },
})

// =========================
// BUDGET (requirement/01, 03)
// =========================

export interface IBudget {
  id: string
  category: string
  periodType: string
  periodStart: string
  periodEnd: string
  amount: number
  isActive: boolean
}

export interface IBudgetUsage {
  /** null bila kategori ini belum punya anggaran — hanya punya riwayat. */
  budgetId: string | null
  category: string
  amount: number
  spent: number
  usagePercent: number | null
  isOverBudget: boolean
  /**
   * false = kategori tampil karena RIWAYAT-nya, bukan karena anggarannya.
   *
   * Layar ini dulu hanya mengembalikan kategori beranggaran, sehingga membuka
   * bulan tanpa anggaran menghasilkan daftar kosong padahal pengeluarannya
   * tercatat ("kenapa data November tidak ada").
   */
  hasBudget: boolean
}

export interface IBudgetUsageResponse {
  period: { start: string; end: string; isComplete: boolean }
  budgets: IBudgetUsage[]
}

/**
 * Saran anggaran dari riwayat, untuk kategori yang belum punya anggaran.
 *
 * `average` adalah rata-rata per bulan LENGKAP terakhir (bulan berjalan tidak
 * ikut, karena masih setengah jalan dan akan menarik angkanya ke bawah).
 * `monthsWithData` menyatakan dasarnya: saran dari 1 bulan jauh lebih lemah
 * daripada dari 3.
 */
export interface IBudgetSuggestion {
  category: string
  average: number
  monthsWithData: number
  lastMonth: number
}

export interface IBudgetSuggestionsResponse {
  months: number
  suggestions: IBudgetSuggestion[]
}

export const budgetService = () => ({
  list(month?: number, year?: number): Promise<IBudget[]> {
    return unwrap(
      apiFetch(`/budgets${periodQuery(month, year)}`, { method: 'GET' }),
    )
  },

  usage(month?: number, year?: number): Promise<IBudgetUsageResponse> {
    return unwrap(
      apiFetch(`/budgets/usage${periodQuery(month, year)}`, { method: 'GET' }),
    )
  },

  suggestions(months?: number): Promise<IBudgetSuggestionsResponse> {
    const qs = months ? `?months=${months}` : ''
    return unwrap(apiFetch(`/budgets/suggestions${qs}`, { method: 'GET' }))
  },

  create(payload: {
    category: string
    periodStart: string
    periodEnd: string
    amount: number
    periodType?: string
  }): Promise<IBudget> {
    return unwrap(apiFetch('/budgets', { method: 'POST', body: payload }))
  },

  update(
    id: string,
    payload: Partial<{ amount: number; isActive: boolean }>,
  ): Promise<IBudget> {
    return unwrap(apiFetch(`/budgets/${id}`, { method: 'PATCH', body: payload }))
  },

  remove(id: string) {
    return unwrap(apiFetch(`/budgets/${id}`, { method: 'DELETE' }))
  },
})

// =========================
// FINANCIAL GOAL (requirement/01)
// =========================

export interface IFinancialGoal {
  id: string
  name: string
  metricType: string
  targetAmount: number
  startDate: string
  targetDate: string | null
  status: string
  // Dihitung server dari Financial Net Worth, bukan disimpan.
  current: number
  progressPercent: number | null
}

export const goalService = () => ({
  list(): Promise<IFinancialGoal[]> {
    return unwrap(apiFetch('/goals', { method: 'GET' }))
  },

  ensureDefault() {
    return unwrap(apiFetch('/goals/ensure-default', { method: 'POST' }))
  },

  create(payload: {
    name: string
    targetAmount: number
    metricType?: string
    targetDate?: string
  }): Promise<IFinancialGoal> {
    return unwrap(apiFetch('/goals', { method: 'POST', body: payload }))
  },

  update(
    id: string,
    payload: Partial<{
      name: string
      targetAmount: number
      targetDate: string
      status: string
    }>,
  ): Promise<IFinancialGoal> {
    return unwrap(apiFetch(`/goals/${id}`, { method: 'PATCH', body: payload }))
  },

  remove(id: string) {
    return unwrap(apiFetch(`/goals/${id}`, { method: 'DELETE' }))
  },
})

// =========================
// ADVISOR (requirement/04-06)
// =========================

export interface IAdvisorMetrics {
  period: { start: string; end: string; isComplete: boolean }
  income: number
  expenses: number
  netCashFlow: number
  savingRate: number | null
  financialAssets: number
  totalLiabilities: number
  financialNetWorth: number
  emergencyFundBalance: number
  emergencyCoverageMonths: number | null
  budgetUsagePercent: number | null
  totalBudgetAmount: number
  totalBudgetExpense: number
  dataCompleteness: {
    hasIncomeData: boolean
    hasExpenseData: boolean
    hasEssentialExpenseClassification: boolean
    isPeriodComplete: boolean
  }
  calculationVersion: string
}

export interface IAdvisorRecommendation {
  id: string
  ruleCode: string
  title: string
  description: string
  reason: string
  severity: 'CRITICAL' | 'WARNING' | 'INFO'
  priority: number
  suggestedAction: string
  evidence: Record<string, unknown>
  status: 'ACTIVE' | 'DISMISSED' | 'COMPLETED' | 'EXPIRED'
  expiresAt: string | null
  createdAt: string
}

export interface IAdvisorEvaluation {
  id: string
  ruleCode: string
  ruleVersion: number
  snapshotId: string
  status: 'MATCHED' | 'NOT_MATCHED' | 'SKIPPED' | 'ERROR'
  evidence: Record<string, unknown>
  evaluatedAt: string
}

export interface IAdvisorEvaluateResult {
  period: { start: string; end: string; isComplete: boolean }
  snapshotId: string
  evaluations: { ruleCode: string; status: string }[]
  recommendationsCreated: number
}

export const advisorService = () => ({
  overview(month?: number, year?: number): Promise<IAdvisorMetrics> {
    return unwrap(
      apiFetch(`/advisor/overview${periodQuery(month, year)}`, {
        method: 'GET',
      }),
    )
  },

  metrics(month?: number, year?: number): Promise<IAdvisorMetrics> {
    return unwrap(
      apiFetch(`/advisor/metrics${periodQuery(month, year)}`, { method: 'GET' }),
    )
  },

  recommendations(status?: string): Promise<IAdvisorRecommendation[]> {
    return unwrap(
      apiFetch(`/advisor/recommendations${status ? `?status=${status}` : ''}`, {
        method: 'GET',
      }),
    )
  },

  recommendation(id: string): Promise<IAdvisorRecommendation> {
    return unwrap(
      apiFetch(`/advisor/recommendations/${id}`, { method: 'GET' }),
    )
  },

  updateRecommendation(
    id: string,
    status: 'ACTIVE' | 'DISMISSED' | 'COMPLETED',
  ): Promise<IAdvisorRecommendation> {
    return unwrap(
      apiFetch(`/advisor/recommendations/${id}`, {
        method: 'PATCH',
        body: { status },
      }),
    )
  },

  history(): Promise<IAdvisorEvaluation[]> {
    return unwrap(apiFetch('/advisor/history', { method: 'GET' }))
  },

  evaluate(month?: number, year?: number): Promise<IAdvisorEvaluateResult> {
    return unwrap(
      apiFetch('/advisor/evaluate', {
        method: 'POST',
        body: {
          month: month ? String(month) : undefined,
          year: year ? String(year) : undefined,
        },
      }),
    )
  },
})
