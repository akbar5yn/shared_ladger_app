import {
  advisorService,
  budgetService,
  goalService,
  type IAdvisorEvaluation,
  type IAdvisorMetrics,
  type IAdvisorRecommendation,
  type IBudgetSuggestion,
  type IBudgetUsage,
  type IFinancialGoal,
} from '~/services/fund.service'

// Data Advisor + Budget + Goal untuk section drawer.
// Tidak menyimpan angka sendiri: semua berasal dari Financial Calculator di
// server (requirement/03), sehingga dashboard dan advisor tidak bisa berbeda.

import { jakartaParts } from '~/utils/period'

type TMonth = { month: number; year: number }

/**
 * Bulan sebelum bulan yang sedang dilihat.
 *
 * `null` berarti bulan berjalan, jadi yang jadi acuan adalah bulan kalender
 * sekarang — menurut JAKARTA, bukan UTC, supaya tepat pada tanggal 1 jam
 * 00.00–06.59 WIB tidak melompat ke bulan yang salah.
 */
const previousMonthOf = (current: TMonth | null): TMonth => {
  const base = current ?? jakartaParts(new Date())
  return base.month === 1
    ? { month: 12, year: base.year - 1 }
    : { month: base.month - 1, year: base.year }
}
export const useAdvisor = () => {
  const metrics = useState<IAdvisorMetrics | null>('advisor_metrics', () => null)
  const recommendations = useState<IAdvisorRecommendation[]>(
    'advisor_recommendations',
    () => [],
  )
  const budgets = useState<IBudgetUsage[]>('advisor_budgets', () => [])
  /**
   * Periode anggaran menurut KALENDER, bukan siklus gajian.
   *
   * `metrics.period` (hasil overview) memakai siklus gajian — periode 28 Nov
   * sampai 28 Des. Memakainya sebagai label layar Anggaran membuat layar itu
   * menulis "November 2026" padahal menampilkan anggaran Desember. Anggaran
   * selalu kalender, jadi labelnya harus datang dari `budgets/usage`.
   */
  const budgetPeriod = useState<IAdvisorMetrics['period'] | null>(
    'advisor_budgetPeriod',
    () => null,
  )
  /**
   * Saran anggaran dari riwayat, untuk kategori yang belum punya anggaran.
   *
   * Diambil terpisah dari `budgets` karena beda sumber: `budgets` adalah yang
   * SUDAH diisi, `suggestions` adalah yang BELUM — keduanya tidak boleh saling
   * menimpa.
   */
  const budgetSuggestions = useState<IBudgetSuggestion[]>(
    'advisor_budgetSuggestions',
    () => [],
  )
  /**
   * Bulan yang sedang dilihat di layar Anggaran. `null` = bulan berjalan.
   *
   * HANYA memengaruhi `budgets/usage`. `overview()` sengaja tidak ikut:
   * angka arus kas dipakai komponen lain (AdvisorInsight, DrawerAdvisor), dan
   * menggeser bulan untuk mereka akan membuat Beranda ikut berpindah bulan.
   */
  const budgetMonth = useState<{ month: number; year: number } | null>(
    'advisor_budgetMonth',
    () => null,
  )
  /**
   * Anggaran bulan SEBELUM yang sedang dilihat, untuk perbandingan.
   *
   * Diambil terpisah karena `usage()` hanya mengembalikan satu periode; tanpa
   * ini layar tidak bisa menyatakan "bulan lalu berapa".
   */
  const previousBudgets = useState<IBudgetUsage[]>(
    'advisor_previousBudgets',
    () => [],
  )
  const goals = useState<IFinancialGoal[]>('advisor_goals', () => [])
  const history = useState<IAdvisorEvaluation[]>('advisor_history', () => [])
  const isLoading = useState<boolean>('advisor_loading', () => false)
  const isEvaluating = useState<boolean>('advisor_evaluating', () => false)
  const error = useState<string | null>('advisor_error', () => null)
  /**
   * Hasil evaluasi terakhir, dalam bahasa manusia.
   *
   * Sebelumnya `evaluate()` tidak memberi umpan balik apa pun: kalau semua
   * rule SKIPPED (data belum cukup), layar tidak berubah sama sekali dan
   * tombol tampak "tidak melakukan apa-apa".
   */
  const lastResult = useState<string | null>('advisor_lastResult', () => null)

  /**
   * Tampilkan juga rekomendasi yang sudah diabaikan / diselesaikan.
   *
   * Tanpa ini, menekan "Abaikan" atau "Tandai selesai" menghapus barisnya dari
   * daftar selamanya — padahal datanya masih tersimpan dan user mungkin ingin
   * membacanya lagi. Statusnya tidak diubah; hanya filternya yang dilebarkan.
   */
  const showAll = useState<boolean>('advisor_showAll', () => false)

  const refresh = async () => {
    isLoading.value = true
    try {
      // Goal default dibuat sekali bila belum ada.
      await goalService().ensureDefault()

      const bm = budgetMonth.value
      const prev = previousMonthOf(bm)

      const [m, r, b, pb, s, g, h] = await Promise.all([
        advisorService().overview(),
        // Tanpa filter, server mengembalikan semua status; aktif tetap
        // dipisahkan oleh urutannya, dan yang non-aktif diberi label di UI.
        advisorService().recommendations(
          showAll.value ? undefined : 'ACTIVE',
        ),
        budgetService().usage(bm?.month, bm?.year),
        budgetService().usage(prev?.month, prev?.year),
        budgetService().suggestions(),
        goalService().list(),
        advisorService().history(),
      ])

      metrics.value = m
      recommendations.value = r ?? []
      budgets.value = b?.budgets ?? []
      budgetPeriod.value = b?.period ?? null
      previousBudgets.value = pb?.budgets ?? []
      budgetSuggestions.value = s?.suggestions ?? []
      goals.value = g ?? []
      history.value = h ?? []
    } catch (e) {
      console.error('Gagal memuat advisor', e)
      error.value = 'Gagal memuat data advisor.'
    } finally {
      isLoading.value = false
    }
  }

  const toggleShowAll = async () => {
    showAll.value = !showAll.value
    await refresh()
  }

  // Evaluasi manual dibatasi server (10 per 5 menit). Pesan 429 diteruskan
  // apa adanya supaya user tahu harus menunggu, bukan sekadar gagal.
  const evaluate = async () => {
    isEvaluating.value = true
    error.value = null
    lastResult.value = null
    try {
      const result = await advisorService().evaluate()
      await refresh()

      // Ringkas hasilnya agar perubahan (atau ketiadaan perubahan) terlihat.
      const created = result?.recommendationsCreated ?? 0
      const skipped = (result?.evaluations ?? []).filter(
        (e) => e.status === 'SKIPPED',
      ).length
      const active = recommendations.value.length

      if (created > 0) {
        lastResult.value = `Analisis selesai: ${created} rekomendasi baru.`
      } else if (active > 0) {
        // Penting: jangan bilang "belum ada rekomendasi" kalau sebenarnya ada
        // rekomendasi aktif yang masih berlaku. Itu yang membuat user bertanya
        // "di mana rekomendasinya" — datanya ada, pesannya salah.
        lastResult.value = `Tidak ada temuan baru. ${active} rekomendasi masih berlaku di bawah.`
      } else if (skipped > 0) {
        lastResult.value =
          'Analisis selesai, tetapi belum ada temuan. Sebagian aturan dilewati karena data belum cukup.'
      } else {
        lastResult.value =
          'Analisis selesai: tidak ada temuan pada periode ini.'
      }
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

  /**
   * Pindah bulan pada layar Anggaran.
   *
   * `null` kembali ke bulan berjalan. Hanya anggaran yang berpindah; angka
   * arus kas di komponen lain tetap di bulannya sendiri.
   */
  const setBudgetMonth = async (next: TMonth | null) => {
    budgetMonth.value = next
    await refresh()
  }

  return {
    metrics,
    recommendations,
    budgets,
    budgetPeriod,
    budgetSuggestions,
    budgetMonth,
    previousBudgets,
    setBudgetMonth,
    goals,
    history,
    isLoading,
    isEvaluating,
    error,
    lastResult,
    showAll,
    dataCompleteness,
    hasSufficientData,
    missingData,
    refresh,
    evaluate,
    toggleShowAll,
    dismiss,
    complete,
  }
}
