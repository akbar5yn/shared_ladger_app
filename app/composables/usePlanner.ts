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
  const isApplying = useState<boolean>('planner_applying', () => false)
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

  /**
   * Terapkan usulan yang dipilih user.
   *
   * Selalu mengirim daftar kategori eksplisit — tidak ada "terapkan semua"
   * implisit, supaya apa yang berubah persis sama dengan apa yang dilihat
   * user di layar.
   */
  const applyPlan = async (
    goalId: string,
    items: { category: string; amount: number }[],
  ) => {
    isApplying.value = true
    error.value = null
    try {
      const result = await plannerService().apply(goalId, items)
      // Rencana dihitung ulang setelah penerapan agar angka di layar
      // mencerminkan keadaan baru, bukan usulan lama.
      await loadPlan(goalId)
      return result
    } catch (e) {
      console.error('Gagal menerapkan rencana', e)
      error.value = 'Gagal menerapkan rencana.'
      throw e
    } finally {
      isApplying.value = false
    }
  }

  return {
    summaries,
    plan,
    isLoading,
    isPlanLoading,
    isApplying,
    error,
    refresh,
    loadPlan,
    clearPlan,
    applyPlan,
    feasibilityLabel,
  }
}
