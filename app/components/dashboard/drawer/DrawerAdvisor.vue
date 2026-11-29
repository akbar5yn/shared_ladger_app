<template>
  <section class="flex flex-col gap-4">
    <!-- Header + periode -->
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
class="px-3 py-1.5 rounded-full text-sm font-bold"
        :class="ui.isDark ? 'bg-slate-800 text-slate-200' : 'bg-slate-100 text-slate-700'"
        @click="onEvaluate">
        {{ isLoading ? 'Menganalisis…' : 'Analisis' }}
      </button>
    </div>

    <!-- Belum cukup data: jangan pernah bilang "semua aman" -->
    <div
v-if="!hasSufficientData"
      class="rounded-2xl p-4 text-sm leading-relaxed"
      :class="ui.isDark ? 'bg-slate-800/60 text-slate-300' : 'bg-slate-50 text-slate-600'">
      <p class="font-bold mb-1">Belum cukup data untuk analisis ini</p>
      <p>
        Catat pemasukan dan pengeluaran terlebih dahulu.
        <span v-if="!dataCompleteness?.hasEssentialExpenseClassification">
          Klasifikasi pengeluaran esensial juga belum diatur, sehingga dana darurat
          belum bisa dihitung.
        </span>
      </p>
    </div>

    <!-- Metrik utama -->
    <div v-else class="grid grid-cols-2 gap-3">
      <div
class="rounded-2xl p-3"
        :class="ui.isDark ? 'bg-slate-800/60' : 'bg-slate-50'">
        <p class="text-sm" :class="ui.isDark ? 'text-slate-400' : 'text-gray-500'">Arus kas bersih</p>
        <p
class="text-lg font-black"
          :class="(metrics?.netCashFlow ?? 0) < 0 ? 'text-rose-500' : 'text-emerald-500'">
          {{ transactionStore.formatIDR(metrics?.netCashFlow) }}
        </p>
      </div>

      <div
class="rounded-2xl p-3"
        :class="ui.isDark ? 'bg-slate-800/60' : 'bg-slate-50'">
        <p class="text-sm" :class="ui.isDark ? 'text-slate-400' : 'text-gray-500'">Saving rate</p>
        <p class="text-lg font-black" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
          {{ savingRateLabel }}
        </p>
      </div>

      <div
class="rounded-2xl p-3"
        :class="ui.isDark ? 'bg-slate-800/60' : 'bg-slate-50'">
        <p class="text-sm" :class="ui.isDark ? 'text-slate-400' : 'text-gray-500'">Dana darurat</p>
        <p class="text-lg font-black" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
          {{ coverageLabel }}
        </p>
      </div>

      <div
class="rounded-2xl p-3"
        :class="ui.isDark ? 'bg-slate-800/60' : 'bg-slate-50'">
        <p class="text-sm" :class="ui.isDark ? 'text-slate-400' : 'text-gray-500'">Pemakaian budget</p>
        <p class="text-lg font-black" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
          {{ budgetLabel }}
        </p>
      </div>
    </div>

    <!-- Prioritas rekomendasi -->
    <div v-if="recommendations.length" class="flex flex-col gap-2">
      <p class="text-sm font-bold" :class="ui.isDark ? 'text-slate-300' : 'text-slate-700'">
        Perlu perhatian
      </p>

      <div
v-for="rec in recommendations" :key="rec.id"
        class="rounded-2xl p-3 border"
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

        <p
class="text-sm mt-1 leading-relaxed"
          :class="ui.isDark ? 'text-slate-400' : 'text-gray-600'">
          {{ rec.reason }}
        </p>

        <div v-if="rec.suggestedAction" class="mt-2 flex gap-2">
          <button
class="flex-1 py-2 rounded-xl text-sm font-bold"
            :class="ui.isDark ? 'bg-slate-700 text-slate-100' : 'bg-slate-100 text-slate-700'"
            @click="complete(rec.id)">
            Tandai selesai
          </button>
          <button
class="flex-1 py-2 rounded-xl text-sm font-bold text-slate-400"
            @click="dismiss(rec.id)">
            Abaikan
          </button>
        </div>
      </div>
    </div>

    <p
v-else-if="hasSufficientData" class="text-sm"
      :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
      Tidak ada rekomendasi aktif. Jalankan "Analisis" untuk mengevaluasi ulang.
    </p>
  </section>
</template>

<script setup lang="ts">
import { useUIStore } from '~/stores/ui'
import { useTransactionStore } from '~/stores/useTransactionStore'
import { useAdvisor } from '~/composables/useAdvisor'

const ui = useUIStore()
const transactionStore = useTransactionStore()

const {
  metrics,
  recommendations,
  isLoading,
  dataCompleteness,
  hasSufficientData,
  refresh,
  evaluate,
  dismiss,
  complete,
} = useAdvisor()

onMounted(refresh)

const onEvaluate = async () => {
  await evaluate()
}

const periodLabel = computed(() => {
  const p = metrics.value?.period
  if (!p) return 'Periode bulan ini'
  const start = new Date(p.start)
  const label = start.toLocaleDateString('id-ID', {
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

// Severity tidak boleh hanya dibedakan lewat warna; labelnya tetap ditampilkan.
const severityClass = (severity: string) => {
  if (severity === 'CRITICAL') return 'bg-rose-500/15 text-rose-500'
  if (severity === 'WARNING') return 'bg-amber-500/15 text-amber-500'
  return 'bg-slate-500/15 text-slate-400'
}
</script>
