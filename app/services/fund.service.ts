import { apiFetch } from './http'

// Tipe fund & net worth sesuai target-aplikasi.md.
export type TFundType = 'living' | 'emergency' | 'sinking' | 'wealth'
export type TAccountRole = 'operational' | 'safety' | 'wealth' | 'none'

export interface IFund {
  id: string
  name: string
  fundType: TFundType
  description?: string | null
  targetAmount?: number | null
  targetDate?: string | null
  isActive: boolean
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
}

export interface INetWorthSummary {
  totalAccountBalance: number
  totalBusinessBalance: number
  accounts: INetWorthAccount[]

  funds: IFund[]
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

export const fundService = () => ({
  list(): Promise<IFund[]> {
    return apiFetch('/funds', { method: 'GET' })
  },

  ensureDefaults() {
    return apiFetch('/funds/ensure-defaults', { method: 'POST' })
  },

  create(payload: {
    name: string
    fundType: TFundType
    description?: string
    targetAmount?: number
    targetDate?: string
  }): Promise<IFund> {
    return apiFetch('/funds', { method: 'POST', body: payload })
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
    }>,
  ): Promise<IFund> {
    return apiFetch(`/funds/${id}`, { method: 'PATCH', body: payload })
  },

  remove(id: string) {
    return apiFetch(`/funds/${id}`, { method: 'DELETE' })
  },

  // Alokasi bukan pengeluaran: hanya memberi label tujuan pada uang di akun.
  setAllocation(
    fundId: string,
    payload: { accountId: string; amount: number; note?: string },
  ): Promise<IFundAllocation> {
    return apiFetch(`/funds/${fundId}/allocations`, {
      method: 'POST',
      body: payload,
    })
  },

  allocations(): Promise<IFundAllocation[]> {
    return apiFetch('/funds/allocations', { method: 'GET' })
  },

  logs(limit = 50) {
    return apiFetch(`/funds/allocations/logs?limit=${limit}`, { method: 'GET' })
  },
})

export const netWorthService = () => ({
  summary(): Promise<INetWorthSummary> {
    return apiFetch('/net-worth', { method: 'GET' })
  },

  liabilities(): Promise<ILiability[]> {
    return apiFetch('/net-worth/liabilities', { method: 'GET' })
  },

  createLiability(payload: {
    name: string
    amount: number
    dueDate?: string
    note?: string
  }): Promise<ILiability> {
    return apiFetch('/net-worth/liabilities', { method: 'POST', body: payload })
  },

  updateLiability(
    id: string,
    payload: Partial<{ name: string; amount: number; dueDate: string; note: string }>,
  ): Promise<ILiability> {
    return apiFetch(`/net-worth/liabilities/${id}`, {
      method: 'PATCH',
      body: payload,
    })
  },

  removeLiability(id: string) {
    return apiFetch(`/net-worth/liabilities/${id}`, { method: 'DELETE' })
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
  budgetId: string
  category: string
  amount: number
  spent: number
  usagePercent: number | null
  isOverBudget: boolean
}

export interface IBudgetUsageResponse {
  period: { start: string; end: string; isComplete: boolean }
  budgets: IBudgetUsage[]
}

export const budgetService = () => ({
  list(month?: number, year?: number): Promise<IBudget[]> {
    const q = new URLSearchParams()
    if (month) q.set('month', String(month))
    if (year) q.set('year', String(year))
    const qs = q.toString()
    return apiFetch(`/budgets${qs ? `?${qs}` : ''}`, { method: 'GET' })
  },

  usage(month?: number, year?: number): Promise<IBudgetUsageResponse> {
    const q = new URLSearchParams()
    if (month) q.set('month', String(month))
    if (year) q.set('year', String(year))
    const qs = q.toString()
    return apiFetch(`/budgets/usage${qs ? `?${qs}` : ''}`, { method: 'GET' })
  },

  create(payload: {
    category: string
    periodStart: string
    periodEnd: string
    amount: number
    periodType?: string
  }): Promise<IBudget> {
    return apiFetch('/budgets', { method: 'POST', body: payload })
  },

  update(id: string, payload: Partial<{ amount: number; isActive: boolean }>): Promise<IBudget> {
    return apiFetch(`/budgets/${id}`, { method: 'PATCH', body: payload })
  },

  remove(id: string) {
    return apiFetch(`/budgets/${id}`, { method: 'DELETE' })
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
  current?: number
  progressPercent?: number | null
}

export const goalService = () => ({
  list(): Promise<IFinancialGoal[]> {
    return apiFetch('/goals', { method: 'GET' })
  },

  ensureDefault() {
    return apiFetch('/goals/ensure-default', { method: 'POST' })
  },

  create(payload: {
    name: string
    targetAmount: number
    metricType?: string
    targetDate?: string
  }): Promise<IFinancialGoal> {
    return apiFetch('/goals', { method: 'POST', body: payload })
  },

  update(
    id: string,
    payload: Partial<{ name: string; targetAmount: number; targetDate: string; status: string }>,
  ): Promise<IFinancialGoal> {
    return apiFetch(`/goals/${id}`, { method: 'PATCH', body: payload })
  },

  remove(id: string) {
    return apiFetch(`/goals/${id}`, { method: 'DELETE' })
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
  createdAt: string
}

export interface IAdvisorEvaluateResult {
  period: { start: string; end: string; isComplete: boolean }
  snapshotId: string
  evaluations: { ruleCode: string; status: string }[]
  recommendationsCreated: number
}

export const advisorService = () => ({
  overview(month?: number, year?: number): Promise<IAdvisorMetrics> {
    const q = new URLSearchParams()
    if (month) q.set('month', String(month))
    if (year) q.set('year', String(year))
    const qs = q.toString()
    return apiFetch(`/advisor/overview${qs ? `?${qs}` : ''}`, { method: 'GET' })
  },

  metrics(month?: number, year?: number): Promise<IAdvisorMetrics> {
    const q = new URLSearchParams()
    if (month) q.set('month', String(month))
    if (year) q.set('year', String(year))
    const qs = q.toString()
    return apiFetch(`/advisor/metrics${qs ? `?${qs}` : ''}`, { method: 'GET' })
  },

  recommendations(status?: string): Promise<IAdvisorRecommendation[]> {
    return apiFetch(
      `/advisor/recommendations${status ? `?status=${status}` : ''}`,
      { method: 'GET' },
    )
  },

  recommendation(id: string): Promise<IAdvisorRecommendation> {
    return apiFetch(`/advisor/recommendations/${id}`, { method: 'GET' })
  },

  updateRecommendation(
    id: string,
    status: 'ACTIVE' | 'DISMISSED' | 'COMPLETED',
  ): Promise<IAdvisorRecommendation> {
    return apiFetch(`/advisor/recommendations/${id}`, {
      method: 'PATCH',
      body: { status },
    })
  },

  history() {
    return apiFetch('/advisor/history', { method: 'GET' })
  },

  evaluate(month?: number, year?: number): Promise<IAdvisorEvaluateResult> {
    return apiFetch('/advisor/evaluate', {
      method: 'POST',
      body: { month: month ? String(month) : undefined, year: year ? String(year) : undefined },
    })
  },
})
