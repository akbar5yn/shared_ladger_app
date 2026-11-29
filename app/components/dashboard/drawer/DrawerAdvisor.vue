<template>
  <section class="flex flex-col gap-4">
    <!-- ============ 1. OVERVIEW ============ -->
    <div class="flex items-start justify-between gap-3">
      <div>
        <p
class="text-sm uppercase tracking-widest font-bold"
          :class="ui.isDark ? 'text-slate-400' : 'text-gray-400'">
          Financial Advisor
        </p>
        <p class="text-sm" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
          {{ periodLabel }}
        </p>
      </div>
      <button
class="px-3 py-1.5 rounded-full text-sm font-bold active:scale-95 transition"
        :class="isEvaluating || isLoading
          ? 'bg-slate-200 text-slate-400'
          : ui.isDark ? 'bg-slate-800 text-slate-200' : 'bg-slate-100 text-slate-700'"
        :disabled="isEvaluating || isLoading"
        @click="onEvaluate">
        {{ isEvaluating ? 'Menganalisis…' : 'Analisis' }}
      </button>
    </div>

    <!-- Error dari server (mis. rate limit 429) ditampilkan apa adanya. -->
    <div
v-if="error"
      class="rounded-2xl p-3 text-sm"
      :class="ui.isDark ? 'bg-rose-500/10 text-rose-300' : 'bg-rose-50 text-rose-600'">
      {{ error }}
    </div>

    <!-- Belum cukup data: jangan pernah bilang "semua aman" (requirement/06) -->
    <div
v-if="!hasSufficientData"
      class="rounded-2xl p-4 text-sm leading-relaxed"
      :class="ui.isDark ? 'bg-slate-800/60 text-slate-300' : 'bg-slate-50 text-slate-600'">
      <p class="font-bold mb-1">Belum cukup data untuk analisis ini</p>
      <p>
        Catat pemasukan dan pengeluaran terlebih dahulu.
        <template v-if="missingData.length">
          Yang masih kurang: {{ missingData.join(', ') }}.
        </template>
      </p>
    </div>

    <template v-else>
      <!-- Overview metrics: null = tidak bisa dihitung, bukan 0 -->
      <div class="grid grid-cols-2 gap-3">
        <div class="rounded-2xl p-3" :class="ui.isDark ? 'bg-slate-800/60' : 'bg-slate-50'">
          <p class="text-sm" :class="ui.isDark ? 'text-slate-400' : 'text-gray-500'">Arus kas bersih</p>
          <p
class="text-lg font-black"
            :class="(metrics?.netCashFlow ?? 0) < 0 ? 'text-rose-500' : 'text-emerald-500'">
            {{ transactionStore.formatIDR(metrics?.netCashFlow) }}
          </p>
        </div>

        <div class="rounded-2xl p-3" :class="ui.isDark ? 'bg-slate-800/60' : 'bg-slate-50'">
          <p class="text-sm" :class="ui.isDark ? 'text-slate-400' : 'text-gray-500'">Saving rate</p>
          <p class="text-lg font-black" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
            {{ savingRateLabel }}
          </p>
        </div>

        <div class="rounded-2xl p-3" :class="ui.isDark ? 'bg-slate-800/60' : 'bg-slate-50'">
          <p class="text-sm" :class="ui.isDark ? 'text-slate-400' : 'text-gray-500'">Dana darurat</p>
          <p class="text-lg font-black" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
            {{ coverageLabel }}
          </p>
        </div>

        <div class="rounded-2xl p-3" :class="ui.isDark ? 'bg-slate-800/60' : 'bg-slate-50'">
          <p class="text-sm" :class="ui.isDark ? 'text-slate-400' : 'text-gray-500'">Pemakaian budget</p>
          <p class="text-lg font-black" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
            {{ budgetLabel }}
          </p>
        </div>
      </div>

      <!-- ============ 3. FINANCIAL HEALTH ============ -->
      <div class="flex flex-col gap-2">
        <p class="text-sm font-bold" :class="ui.isDark ? 'text-slate-300' : 'text-slate-700'">
          Kesehatan Keuangan
        </p>

        <!-- Budget per kategori -->
        <div v-if="budgets.length" class="flex flex-col gap-2">
          <div
v-for="b in budgets" :key="b.budgetId"
            class="flex flex-col gap-1">
            <div class="flex justify-between text-sm">
              <span :class="ui.isDark ? 'text-slate-300' : 'text-slate-600'">
                {{ categoryLabel(b.category) }}
              </span>
              <span :class="b.isOverBudget ? 'text-rose-500' : 'text-slate-400'">
                {{ b.usagePercent === null ? '—' : `${Math.round(b.usagePercent)}%` }}
              </span>
            </div>
            <div
class="flex justify-between text-sm"
              :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
              <span>{{ transactionStore.formatIDR(b.spent) }} / {{ transactionStore.formatIDR(b.amount) }}</span>
              <span v-if="b.usagePercent !== null">
                {{ b.isOverBudget ? 'melebihi' : 'sisa' }}
                {{ transactionStore.formatIDR(Math.abs(b.amount - b.spent)) }}
              </span>
            </div>
            <div
class="w-full h-1.5 rounded-full overflow-hidden"
              :class="ui.isDark ? 'bg-slate-800' : 'bg-slate-200'">
              <div
class="h-full rounded-full transition-all duration-700"
                :class="b.isOverBudget ? 'bg-rose-500' : 'bg-amber-400'"
                :style="{ width: `${Math.min(b.usagePercent ?? 0, 100)}%` }" />
            </div>
          </div>
        </div>
        <p v-else class="text-sm" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
          Belum ada budget untuk periode ini.
        </p>

        <!-- Goal progress -->
        <div v-if="goals.length" class="flex flex-col gap-2 mt-1">
          <div
v-for="g in goals" :key="g.id"
            class="flex flex-col gap-1">
            <div class="flex justify-between text-sm">
              <span :class="ui.isDark ? 'text-slate-300' : 'text-slate-600'">{{ g.name }}</span>
              <span class="text-amber-500">
                {{ g.progressPercent === null ? '—' : `${g.progressPercent}%` }}
              </span>
            </div>
            <div
class="w-full h-1.5 rounded-full overflow-hidden"
              :class="ui.isDark ? 'bg-slate-800' : 'bg-slate-200'">
              <div
class="h-full rounded-full bg-amber-400 transition-all duration-700"
                :style="{ width: `${Math.min(Math.max(g.progressPercent ?? 0, 0), 100)}%` }" />
            </div>
            <p class="text-sm" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
              {{ transactionStore.formatIDR(g.current) }} dari
              {{ transactionStore.formatIDR(g.targetAmount) }}
            </p>
          </div>
        </div>
      </div>

      <!-- ============ 2. PRIORITY RECOMMENDATIONS ============ -->
      <div class="flex flex-col gap-2">
        <div class="flex items-center justify-between">
          <p class="text-sm font-bold" :class="ui.isDark ? 'text-slate-300' : 'text-slate-700'">
            Perlu Perhatian
          </p>
          <span class="text-sm" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
            {{ recommendations.length }} aktif
          </span>
        </div>

        <div
v-for="rec in recommendations" :key="rec.id"
          class="rounded-2xl p-3 border flex flex-col gap-2"
          :class="ui.isDark ? 'bg-slate-800/40 border-slate-700' : 'bg-white border-slate-200'">
          <div class="flex items-start justify-between gap-2">
            <p class="text-sm font-bold" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
              {{ rec.title }}
            </p>
            <span
class="text-[10px] font-black px-2 py-0.5 rounded-full shrink-0"
              :class="severityClass(rec.severity)">
              {{ rec.severity }}
            </span>
          </div>

          <!-- Requirement 06: jelaskan apa yang terdeteksi, mengapa, angka
               pendukung, periode, dan tindakan. -->
          <p class="text-sm leading-relaxed" :class="ui.isDark ? 'text-slate-400' : 'text-gray-600'">
            {{ rec.reason }}
          </p>

          <p
v-if="rec.suggestedAction" class="text-sm leading-relaxed"
            :class="ui.isDark ? 'text-slate-300' : 'text-slate-700'">
            <span class="font-bold">Saran:</span> {{ rec.suggestedAction }}
          </p>

          <div
class="flex flex-wrap gap-x-3 gap-y-1 text-sm"
            :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
            <span>{{ rec.ruleCode }}</span>
            <span v-if="rec.expiresAt">
              berlaku sampai {{ formatDate(rec.expiresAt) }}
            </span>
            <span v-if="evidenceSummary(rec)">
              {{ evidenceSummary(rec) }}
            </span>
          </div>

          <div class="flex gap-2">
            <button
class="flex-1 py-2 rounded-xl text-sm font-bold active:scale-95 transition"
              :class="ui.isDark ? 'bg-slate-700 text-slate-100' : 'bg-slate-100 text-slate-700'"
              @click="complete(rec.id)">
              Tandai selesai
            </button>
            <button
class="flex-1 py-2 rounded-xl text-sm font-bold text-slate-400 active:scale-95 transition"
              @click="dismiss(rec.id)">
              Abaikan
            </button>
          </div>
        </div>

        <p
v-if="!recommendations.length" class="text-sm"
          :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
          Tidak ada rekomendasi aktif. Jalankan "Analisis" untuk mengevaluasi ulang.
        </p>
      </div>

      <!-- ============ 4. HISTORY ============ -->
      <div class="flex flex-col gap-2">
        <p class="text-sm font-bold" :class="ui.isDark ? 'text-slate-300' : 'text-slate-700'">
          Riwayat Evaluasi
        </p>

        <div v-if="history.length" class="flex flex-col gap-1">
          <div
v-for="h in history.slice(0, 8)" :key="h.id"
            class="flex justify-between text-sm py-1">
            <span :class="ui.isDark ? 'text-slate-400' : 'text-gray-500'">
              {{ h.ruleCode }} · v{{ h.ruleVersion }}
            </span>
            <span :class="evaluationClass(h.status)">
              {{ evaluationLabel(h.status) }}
            </span>
          </div>
        </div>
        <p v-else class="text-sm" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
          Belum pernah dievaluasi.
        </p>
      </div>
    </template>

    <!-- Batasan advisor: tidak menjamin hasil, bukan penasihat profesional. -->
    <p
class="text-[11px] leading-relaxed"
      :class="ui.isDark ? 'text-slate-600' : 'text-gray-400'">
      Advisor menganalisis data yang kamu catat dan tidak menjalankan transaksi apa pun.
      Hasilnya bukan jaminan dan tidak menggantikan penasihat keuangan profesional.
    </p>
  </section>
</template>

<script setup lang="ts">
import { useUIStore } from '~/stores/ui'
import { useTransactionStore } from '~/stores/useTransactionStore'
import { useAdvisor } from '~/composables/useAdvisor'
import type { IAdvisorRecommendation } from '~/services/fund.service'

const ui = useUIStore()
const transactionStore = useTransactionStore()

const {
  metrics,
  recommendations,
  budgets,
  goals,
  history,
  isLoading,
  isEvaluating,
  error,
  hasSufficientData,
  missingData,
  refresh,
  evaluate,
  dismiss,
  complete,
} = useAdvisor()

onMounted(refresh)

const onEvaluate = async () => {
  await evaluate()
}

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  })

const periodLabel = computed(() => {
  const p = metrics.value?.period
  if (!p) return 'Periode bulan ini'
  const label = new Date(p.start).toLocaleDateString('id-ID', {
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  })
  // Periode berjalan belum selesai — jangan tampil seolah final.
  return p.isComplete ? label : `${label} · belum selesai`
})

// null berarti tidak bisa dihitung, bukan 0.
const savingRateLabel = computed(() => {
  const v = metrics.value?.savingRate
  return v === null || v === undefined ? 'Belum tersedia' : `${v.toFixed(1)}%`
})

const coverageLabel = computed(() => {
  const v = metrics.value?.emergencyCoverageMonths
  return v === null || v === undefined ? 'Belum tersedia' : `${v.toFixed(1)} bulan`
})

const budgetLabel = computed(() => {
  const v = metrics.value?.budgetUsagePercent
  return v === null || v === undefined ? 'Belum ada budget' : `${v.toFixed(0)}%`
})

// Angka pendukung langsung dari evidence, supaya rekomendasi bisa dijelaskan.
const evidenceSummary = (rec: IAdvisorRecommendation) => {
  const e = rec.evidence ?? {}
  const parts: string[] = []
  const num = (key: string) => (typeof e[key] === 'number' ? e[key] : null)

  const income = num('income')
  const expenses = num('expenses')
  if (income !== null && expenses !== null) {
    parts.push(`masuk ${transactionStore.formatIDR(income)}`)
    parts.push(`keluar ${transactionStore.formatIDR(expenses)}`)
  }

  const coverage = num('coverageMonths')
  const target = num('targetMonths')
  if (coverage !== null && target !== null) {
    parts.push(`tertutup ${coverage.toFixed(1)} dari ${target} bulan`)
  }

  return parts.join(' · ')
}

const categoryLabel = (category: string) => {
  const map: Record<string, string> = {
    food: 'Makan',
    grocery: 'Belanja',
    transport: 'Transport',
    bill: 'Tagihan',
    cafe: 'Jajan',
    shopping: 'Belanja',
    snack: 'Jajan',
    investment: 'Investasi',
    salary: 'Gaji',
    transfer: 'Transfer',
    other: 'Lainnya',
  }
  return map[category] ?? category
}

// Severity tidak boleh hanya dibedakan lewat warna; labelnya tetap ditampilkan.
const severityClass = (severity: string) => {
  if (severity === 'CRITICAL') return 'bg-rose-500/15 text-rose-500'
  if (severity === 'WARNING') return 'bg-amber-500/15 text-amber-500'
  return 'bg-slate-500/15 text-slate-400'
}

const evaluationLabel = (status: string) => {
  const map: Record<string, string> = {
    MATCHED: 'Cocok',
    NOT_MATCHED: 'Tidak cocok',
    SKIPPED: 'Data kurang',
    ERROR: 'Gagal',
  }
  return map[status] ?? status
}

const evaluationClass = (status: string) => {
  if (status === 'MATCHED') return 'text-amber-500 font-bold'
  if (status === 'ERROR') return 'text-rose-500'
  if (status === 'SKIPPED') return 'text-slate-400 italic'
  return 'text-emerald-500'
}
</script>
