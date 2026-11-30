import {
  plannerService,
  feasibilityLabel,
  type IGoalPlan,
  type IGoalPlanSummary,
} from '~/services/planner.service'

/**
 * Data planner untuk halaman Perencanaan.
 *
 * Rencana dihitung server setiap kali dibuka (bukan disimpan di klien),
 * supaya angkanya selalu mengikuti transaksi terbaru dan tidak pernah
 * berbeda dari dashboard.
 */
export const usePlanner = () => {
  const summaries = useState<IGoalPlanSummary[]>('planner_summaries', () => [])
  const plan = useState<IGoalPlan | null>('planner_plan', () => null)
  const isLoading = useState<boolean>('planner_loading', () => false)
  const isPlanLoading = useState<boolean>('planner_plan_loading', () => false)
  const error = useState<string | null>('planner_error', () => null)

  const refresh = async () => {
    isLoading.value = true
    error.value = null
    try {
      summaries.value = await plannerService().goals()
    } catch (e) {
      console.error('Gagal memuat rencana', e)
      error.value = 'Gagal memuat rencana keuangan.'
    } finally {
      isLoading.value = false
    }
  }

  // Rencana lengkap satu goal. Dipanggil saat user membuka detail, bukan
  // untuk semua goal sekaligus — perhitungannya memuat rincian kategori.
  const loadPlan = async (goalId: string) => {
    isPlanLoading.value = true
    error.value = null
    plan.value = null
    try {
      plan.value = await plannerService().plan(goalId)
    } catch (e) {
      console.error('Gagal memuat detail rencana', e)
      error.value = 'Gagal memuat detail rencana.'
    } finally {
      isPlanLoading.value = false
    }
  }

  const clearPlan = () => {
    plan.value = null
  }

  return {
    summaries,
    plan,
    isLoading,
    isPlanLoading,
    error,
    refresh,
    loadPlan,
    clearPlan,
    feasibilityLabel,
  }
}
