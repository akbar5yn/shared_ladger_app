<template>
  <!-- Bulan ini: arus kas lintas SEMUA akun, dari Financial Calculator di
       server. Sengaja bukan per-akun — tampilan per-akun pernah menampilkan
       Rp0 padahal ada pemasukan di akun lain, sehingga dua panel di layar
       yang sama saling bertentangan (dokumen §3: hindari metrik duplikat). -->
  <section class="flex flex-col gap-3">
    <div class="flex items-center justify-between">
      <p
        class="text-sm uppercase tracking-widest font-bold"
        :class="ui.isDark ? 'text-slate-400' : 'text-gray-400'">
        Bulan Ini
      </p>
      <span class="text-sm" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
        {{ periodLabel }}
      </span>
    </div>

    <!-- Belum cukup data: jangan menampilkan nol seolah itu fakta. -->
    <div
      v-if="!hasSufficientData"
      class="rounded-2xl p-4 text-sm leading-relaxed"
      :class="ui.isDark ? 'bg-slate-800/60 text-slate-300' : 'bg-slate-50 text-slate-600'">
      <p class="font-bold mb-1">Belum cukup data untuk periode ini</p>
      <p>
        Catat pemasukan dan pengeluaran terlebih dahulu.
        <template v-if="missingData.length">Yang masih kurang: {{ missingData.join(', ') }}.</template>
      </p>
    </div>

    <template v-else>
      <div
        class="rounded-2xl p-4 flex items-end justify-between gap-3"
        :class="ui.isDark ? 'bg-slate-800/60' : 'bg-slate-50'">
        <div>
          <p class="text-sm" :class="ui.isDark ? 'text-slate-400' : 'text-gray-500'">
            Arus kas bersih
          </p>
          <p
            class="text-2xl font-black"
            :class="isDeficit ? 'text-rose-500' : 'text-emerald-500'">
            {{ signed(metrics?.netCashFlow) }}
          </p>
        </div>
        <div class="text-right">
          <p class="text-sm" :class="ui.isDark ? 'text-slate-400' : 'text-gray-500'">
            Saving rate
          </p>
          <p class="text-lg font-black" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
            {{ savingRateLabel }}
          </p>
        </div>
      </div>

      <div class="grid grid-cols-2 gap-3">
        <div
          class="rounded-2xl p-3"
          :class="ui.isDark ? 'bg-slate-800/40' : 'bg-white border border-slate-200'">
          <p class="text-xs" :class="ui.isDark ? 'text-slate-400' : 'text-gray-500'">Masuk</p>
          <p class="text-base font-bold text-emerald-500">
            {{ transactionStore.formatIDR(metrics?.income) }}
          </p>
        </div>
        <div
          class="rounded-2xl p-3"
          :class="ui.isDark ? 'bg-slate-800/40' : 'bg-white border border-slate-200'">
          <p class="text-xs" :class="ui.isDark ? 'text-slate-400' : 'text-gray-500'">Keluar</p>
          <p class="text-base font-bold text-rose-500">
            {{ transactionStore.formatIDR(metrics?.expenses) }}
          </p>
        </div>
      </div>

      <!-- Status budget (ringkasan). Rincian per kategori di halaman Perencanaan. -->
      <div
        v-if="hasBudget"
        class="rounded-2xl p-3 flex items-center justify-between"
        :class="ui.isDark ? 'bg-slate-800/40' : 'bg-white border border-slate-200'">
        <div>
          <p class="text-xs" :class="ui.isDark ? 'text-slate-400' : 'text-gray-500'">
            Pemakaian budget
          </p>
          <p class="text-sm font-bold" :class="overBudget ? 'text-rose-500' : 'text-emerald-500'">
            {{ transactionStore.formatIDR(metrics?.totalBudgetExpense) }}
            dari {{ transactionStore.formatIDR(metrics?.totalBudgetAmount) }}
          </p>
        </div>
        <p class="text-lg font-black" :class="overBudget ? 'text-rose-500' : 'text-emerald-500'">
          {{ Math.round(metrics?.budgetUsagePercent ?? 0) }}%
        </p>
      </div>
      <p v-else class="text-sm" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
        Belum ada budget untuk periode ini.
      </p>
    </template>
  </section>
</template>

<script setup lang="ts">
import { useUIStore } from '~/stores/ui'
import { useTransactionStore } from '~/stores/useTransactionStore'
import { useAdvisor } from '~/composables/useAdvisor'

const ui = useUIStore()
const transactionStore = useTransactionStore()

const { metrics, hasSufficientData, missingData, refresh } = useAdvisor()

// Satu-satunya tempat data advisor dimuat di halaman ini.
onMounted(refresh)

const isDeficit = computed(() => (metrics.value?.netCashFlow ?? 0) < 0)
const overBudget = computed(() => (metrics.value?.budgetUsagePercent ?? 0) > 100)

const hasBudget = computed(() => {
  const v = metrics.value?.budgetUsagePercent
  return v !== null && v !== undefined
})

// null berarti tidak bisa dihitung, bukan nol.
const savingRateLabel = computed(() => {
  const v = metrics.value?.savingRate
  return v === null || v === undefined ? 'Belum tersedia' : `${v.toFixed(1)}%`
})

const signed = (value?: number) => {
  const v = value ?? 0
  const formatted = transactionStore.formatIDR(Math.abs(v))
  if (v === 0) return formatted
  return `${v > 0 ? '+' : '-'}${formatted}`
}

const periodLabel = computed(() => {
  const p = metrics.value?.period
  if (!p) return '—'
  const label = new Date(p.start).toLocaleDateString('id-ID', {
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  })
  return p.isComplete ? label : `${label} · berjalan`
})
</script>
