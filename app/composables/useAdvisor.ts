import {
  advisorService,
  budgetService,
  goalService,
  type IAdvisorEvaluation,
  type IAdvisorMetrics,
  type IAdvisorRecommendation,
  type IBudgetUsage,
  type IFinancialGoal,
} from '~/services/fund.service'

// Data Advisor + Budget + Goal untuk section drawer.
// Tidak menyimpan angka sendiri: semua berasal dari Financial Calculator di
// server (requirement/03), sehingga dashboard dan advisor tidak bisa berbeda.
export const useAdvisor = () => {
  const metrics = useState<IAdvisorMetrics | null>('advisor_metrics', () => null)
  const recommendations = useState<IAdvisorRecommendation[]>(
    'advisor_recommendations',
    () => [],
  )
  const budgets = useState<IBudgetUsage[]>('advisor_budgets', () => [])
  const goals = useState<IFinancialGoal[]>('advisor_goals', () => [])
  const history = useState<IAdvisorEvaluation[]>('advisor_history', () => [])
  const isLoading = useState<boolean>('advisor_loading', () => false)
  const isEvaluating = useState<boolean>('advisor_evaluating', () => false)
  const error = useState<string | null>('advisor_error', () => null)

  const refresh = async () => {
    isLoading.value = true
    try {
      // Goal default dibuat sekali bila belum ada.
      await goalService().ensureDefault()

      const [m, r, b, g, h] = await Promise.all([
        advisorService().overview(),
        advisorService().recommendations('ACTIVE'),
        budgetService().usage(),
        goalService().list(),
        advisorService().history(),
      ])

      metrics.value = m
      recommendations.value = r ?? []
      budgets.value = b?.budgets ?? []
      goals.value = g ?? []
      history.value = h ?? []
    } catch (e) {
      console.error('Gagal memuat advisor', e)
      error.value = 'Gagal memuat data advisor.'
    } finally {
      isLoading.value = false
    }
  }

  // Evaluasi manual dibatasi server (10 per 5 menit). Pesan 429 diteruskan
  // apa adanya supaya user tahu harus menunggu, bukan sekadar gagal.
  const evaluate = async () => {
    isEvaluating.value = true
    error.value = null
    try {
      await advisorService().evaluate()
      await refresh()
    } catch (e: unknown) {
      const err = e as { data?: { message?: string }; message?: string }
      error.value =
        err?.data?.message ?? err?.message ?? 'Gagal menjalankan analisis.'
    } finally {
      isEvaluating.value = false
    }
  }

  const dismiss = async (id: string) => {
    await advisorService().updateRecommendation(id, 'DISMISSED')
    recommendations.value = recommendations.value.filter((r) => r.id !== id)
    history.value = await advisorService().history()
  }

  const complete = async (id: string) => {
    await advisorService().updateRecommendation(id, 'COMPLETED')
    recommendations.value = recommendations.value.filter((r) => r.id !== id)
    history.value = await advisorService().history()
  }

  // Data belum cukup: UI harus menyatakan itu, bukan "semua aman".
  const dataCompleteness = computed(() => metrics.value?.dataCompleteness ?? null)

  const hasSufficientData = computed(() => {
    const c = dataCompleteness.value
    if (!c) return false
    return c.hasIncomeData || c.hasExpenseData
  })

  // Ringkas kelengkapan data dalam bahasa manusia.
  const missingData = computed(() => {
    const c = dataCompleteness.value
    if (!c) return [] as string[]
    const out: string[] = []
    if (!c.hasIncomeData) out.push('pemasukan')
    if (!c.hasExpenseData) out.push('pengeluaran')
    if (!c.hasEssentialExpenseClassification)
      out.push('klasifikasi pengeluaran esensial')
    return out
  })

  return {
    metrics,
    recommendations,
    budgets,
    goals,
    history,
    isLoading,
    isEvaluating,
    error,
    dataCompleteness,
    hasSufficientData,
    missingData,
    refresh,
    evaluate,
    dismiss,
    complete,
  }
}
