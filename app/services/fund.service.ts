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
    target: number
    current: number
    remaining: number
    progressPercent: number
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
