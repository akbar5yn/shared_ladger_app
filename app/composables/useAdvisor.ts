import {
  advisorService,
  budgetService,
  goalService,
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
  const isLoading = useState<boolean>('advisor_loading', () => false)

  const refresh = async () => {
    isLoading.value = true
    try {
      // Goal default dibuat sekali bila belum ada.
      await goalService().ensureDefault()

      const [m, r, b, g] = await Promise.all([
        advisorService().overview(),
        advisorService().recommendations('ACTIVE'),
        budgetService().usage(),
        goalService().list(),
      ])

      metrics.value = m
      recommendations.value = r ?? []
      budgets.value = b?.budgets ?? []
      goals.value = g ?? []
    } catch (e) {
      console.error('Gagal memuat advisor', e)
    } finally {
      isLoading.value = false
    }
  }

  const evaluate = async () => {
    isLoading.value = true
    try {
      await advisorService().evaluate()
      await refresh()
    } finally {
      isLoading.value = false
    }
  }

  const dismiss = async (id: string) => {
    await advisorService().updateRecommendation(id, 'DISMISSED')
    recommendations.value = recommendations.value.filter((r) => r.id !== id)
  }

  const complete = async (id: string) => {
    await advisorService().updateRecommendation(id, 'COMPLETED')
    recommendations.value = recommendations.value.filter((r) => r.id !== id)
  }

  // Data belum cukup: UI harus menyatakan itu, bukan "semua aman".
  const dataCompleteness = computed(() => metrics.value?.dataCompleteness ?? null)

  const hasSufficientData = computed(() => {
    const c = dataCompleteness.value
    if (!c) return false
    return c.hasIncomeData || c.hasExpenseData
  })

  return {
    metrics,
    recommendations,
    budgets,
    goals,
    isLoading,
    dataCompleteness,
    hasSufficientData,
    refresh,
    evaluate,
    dismiss,
    complete,
  }
}
