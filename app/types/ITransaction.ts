export interface ITransactionCategoryOption {
  label: string
  value: string
  icon: string
  color: string
}

export type TCategory =
  | 'food'
  | 'shopping'
  | 'snack'
  | 'bill'
  | 'transfer'
  | 'investment'
  | 'salary'
  | 'grocery'
  | 'transport'
  | 'cafe'
  // Ditambah 2026-12-04, mengikuti enum di backend. Nilai baru WAJIB punya
  // entri di `constants/categories.ts` — `MissingCategory` di sana membuat
  // typecheck gagal kalau tidak.
  | 'health'
  | 'housing'
  | 'education'
  | 'entertainment'
  | 'social'
  | 'personal'
  | 'travel'
  | 'other'

//SECTION - interface untuk transaksi

export interface IDynamicOption {
  label: string
  value: TCategory
  icon: string
  color: string
  type: 'income' | 'expense'
}

export interface ITransferCandidate {
  counterpartId: string
  counterpartAccountId: string
  counterpartAccountName: string
  counterpartTitle: string
}

export interface IDataTransaction {
  id: string
  accountId: string
  title: string
  description: string
  amount: number
  type: 'income' | 'expense' | 'transfer' | 'adjustment'
  category: TCategory | null
  status: 'pending' | 'confirmed'
  transactionDate: Date
  createdAt: Date
  updatedAt: Date
  dynamicOptions?: IDynamicOption[]
  // Diisi server untuk pending yang punya pasangan nominal sama (diduga
  // transfer antar rekening sendiri).
  transferCandidate?: ITransferCandidate | null
}



export interface IConfirmTransaction {
  id: string | undefined
  category: TCategory
  type: 'income' | 'expense'
}

// Payload untuk mencatat transaksi manual dari UI (income/expense).
export interface IManualTransactionPayload {
  title: string
  description?: string
  amount: number
  type: 'income' | 'expense'
  category?: TCategory
  transactionDate?: string
}

export interface IMonthlySummaryData {
  month: number
  year: number
  totalExpenses: number
  totalIncome: number
  net: number
}

export interface IMonthlyAdvisorData {
  income: number
  expenses: number

  breakdown: {
    needs: number
    wants: number
    savings: number
  }

  limit: {
    needs: number
    wants: number
    savings: number
  }

  ratio: {
    needs: number
    wants: number
    savings: number
  }

  forecast?: {
    dailyBurnRate: number
    projectedMonthlyExpense: number
    projectedBalance: number
    burnRatio: number
  }

  prediction: string

  flags: string[]
}

export interface IDataAccount {
  id: string
  userId: number
  name: string
  balance: number
  // Metadata akun (Tahap 1): tipe, pemisahan pribadi/bisnis, saldo awal.
  institution?: string | null
  accountType?: TAccountType
  // Peran akun: fungsi (operasional/keamanan/kekayaan), bukan bentuk fisik.
  role?: TAccountRole
  ownerScope?: TOwnerScope
  currency?: string
  openingBalance?: number
  isActive?: boolean
  // Jumlah transaksi yang menunjuk akun ini (sebagai sumber atau tujuan
  // transfer). Dipakai UI untuk menyebut berapa riwayat yang ikut terhapus
  // saat akun dihapus.
  transactionCount?: number
  createdAt: Date
}

export type TAccountType =
  | 'bank'
  | 'cash'
  | 'e_wallet'
  | 'investment'
  | 'business'
  | 'other'

export type TOwnerScope = 'personal' | 'business'

export type TAccountRole = 'operational' | 'safety' | 'wealth' | 'none'

export interface ICreateAccountPayload {
  name: string
  institution?: string
  accountType?: TAccountType
  ownerScope?: TOwnerScope
  openingBalance?: number
}

// Transfer antar akun: bukan income/expense (skill-ladger.md prinsip #3).
export interface ITransferPayload {
  fromAccountId: string
  toAccountId: string
  amount: number
  description?: string
  transactionDate?: string
}

// Response dari GET /transactions/confirmed (riwayat transaksi terkonfirmasi).
// Backend mengembalikan object { account, transactions, allCategoryOptions }.
export interface IHistoryResponse {
  success: boolean
  data: {
    account: { id: string; name: string }
    transactions: IDataTransaction[]
    allCategoryOptions: IDynamicOption[]
  }
}

export interface IDeletePendingData {
  message: string
  id: string
  status: string
  amount: number
  type: string
}

//SECTION - response dari backend

export interface IDataTransactionResponse {
  success: boolean
  data: {
    account: {
      id: string,
      name: string,
    }
    transactions: IDataTransaction[]
    allCategoryOptions: IDynamicOption[]
  }
}

export interface IIngestTransactionResponse {
  success: boolean
  data: {
    transactions: IDataTransaction
  }
}

export interface IConfirmTransactionResponse {
  success: boolean
  data: IDataTransaction
}


export interface IMonthlySummaryResponse {
  success: boolean
  data: IMonthlySummaryData
}

export interface IMonthlyAdvisorResponse {
  success: boolean
  data: IMonthlyAdvisorData
}


export interface IDataAccountResponse {
  success: boolean
  data: IDataAccount[]
}

export interface IDeletePendingResponse {
  success: boolean
  data: IDeletePendingData
}