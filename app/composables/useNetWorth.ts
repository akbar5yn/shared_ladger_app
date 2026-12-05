import {
  fundService,
  netWorthService,
  type INetWorthFund,
  type INetWorthSummary,
} from '~/services/fund.service'

// Satu sumber data untuk panel net worth & fund di drawer.
export const useNetWorth = () => {
  const summary = useState<INetWorthSummary | null>('netWorth_summary', () => null)
  const isLoading = useState<boolean>('netWorth_loading', () => false)
  const error = useState<string | null>('netWorth_error', () => null)

  const refresh = async () => {
    isLoading.value = true
    error.value = null
    try {
      // Fund default dibuat sekali kalau user belum punya (Living/Emergency/
      // Sinking/Wealth). Server mengabaikan kalau sudah ada.
      await fundService().ensureDefaults()
      summary.value = await netWorthService().summary()
    } catch (e) {
      console.error('Gagal memuat net worth', e)
      error.value = 'Gagal memuat data kekayaan.'
    } finally {
      isLoading.value = false
    }
  }

  /**
   * Ringkasan fund dari /net-worth.
   *
   * Tipe item adalah `INetWorthFund`: bentuknya lebih ramping dari `IFund`
   * (tidak membawa `description`/`isActive`) tetapi sudah memuat `isProtected`
   * — field yang menentukan apakah alokasi dihitung sebagai Protected Money.
   */
  const funds = computed<INetWorthFund[]>(() => summary.value?.funds ?? [])

  /**
   * Akun personal beserta kapasitas alokasinya (`allocated` / `available`).
   *
   * Dipakai UI untuk menampilkan sisa yang bisa dialokasikan SEBELUM menyimpan,
   * sehingga penolakan "melebihi saldo akun" tidak lagi datang tiba-tiba.
   */
  const accounts = computed(() => summary.value?.accounts ?? [])

  const emergencyFund = computed(() => summary.value?.emergencyFund ?? 0)
  const sinkingFund = computed(() => summary.value?.sinkingFund ?? 0)
  const unallocated = computed(() => summary.value?.unallocated ?? 0)
  const netWorth = computed(() => summary.value?.financialNetWorth ?? 0)
  const goal = computed(() => summary.value?.goal ?? null)

  /**
   * Menetapkan nominal satu dana PADA SATU REKENING.
   *
   * Rekening wajib: kapasitas diperiksa per rekening, dan itulah yang mencegah
   * dua dana mengklaim uang yang sama (BUG-HISTORY #49/#50). Diatur dari
   * halaman Akun.
   */
  const allocate = async (fundId: string, accountId: string, amount: number) => {
    await fundService().setAllocation(fundId, { accountId, amount })
    await refresh()
  }

  return {
    summary,
    isLoading,
    error,
    funds,
    accounts,
    emergencyFund,
    sinkingFund,
    unallocated,
    netWorth,
    goal,
    refresh,
    allocate,
  }
}
