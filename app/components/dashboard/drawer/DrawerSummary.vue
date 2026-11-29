<template>
  <!-- Summary bulanan + advisor. Dipindah dari dashboard ke drawer karena
       area drawer lebih luas untuk detail seperti ini. -->
  <section class="flex flex-col gap-3">
    <div class="flex items-center justify-between">
      <p class="text-sm uppercase tracking-widest font-bold" :class="ui.isDark ? 'text-slate-400' : 'text-gray-400'">
        Summary of Monthly
      </p>

      <button
        class="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-sm font-bold transition-all active:scale-95"
        :class="isIncomeMode ? 'bg-emerald-500/10 text-emerald-500' : 'bg-amber-500/10 text-amber-500'"
        @click="isIncomeMode = !isIncomeMode">
        <UIcon :name="isIncomeMode ? 'i-heroicons-arrow-trending-up' : 'i-heroicons-arrow-trending-down'" />
        <span>{{ isIncomeMode ? 'Income' : 'Spending' }}</span>
      </button>
    </div>

    <div
v-if="bankStore.atAddCard || !bankStore.activeAccountId"
      class="py-8 flex flex-col items-center gap-2 text-center">
      <UIcon name="i-heroicons-plus-circle" class="text-3xl text-amber-500" />
      <p class="text-sm italic text-slate-400">Buat akun dompet dulu untuk melihat ringkasan.</p>
    </div>

    <div v-else-if="transactionStore.isSummaryLoading" class="flex flex-col gap-3">
      <div class="h-8 w-48 animate-pulse rounded-lg" :class="ui.isDark ? 'bg-slate-700' : 'bg-slate-200'" />
      <div
v-for="i in 3" :key="i" class="h-3 rounded-full animate-pulse"
        :class="ui.isDark ? 'bg-slate-800' : 'bg-slate-100'" />
    </div>

    <div v-else class="flex flex-col gap-4">
      <div class="flex items-baseline gap-2">
        <h2
class="text-2xl font-bold tracking-tight"
          :class="isIncomeMode ? 'text-emerald-500' : (ui.isDark ? 'text-red-400' : 'text-red-500')">
          {{ transactionStore.formatIDR(currentTotal) }}
        </h2>
        <span v-if="!isIncomeMode" class="text-sm" :class="ui.isDark ? 'text-slate-400' : 'text-gray-400'">
          dari income {{ transactionStore.formatIDR(transactionStore.income) }}
        </span>
        <span v-else class="text-emerald-500/60 text-sm italic">Monthly Profit</span>
      </div>

      <!-- Breakdown Needs / Wants / Savings -->
      <div v-if="transactionStore.advisorData && !isIncomeMode" class="flex flex-col gap-4">
        <div v-for="row in breakdownRows" :key="row.label">
          <div class="flex items-center justify-between mb-1.5">
            <div class="flex items-center gap-2">
              <div class="w-2.5 h-2.5 rounded-full" :class="row.dot" />
              <span class="text-sm font-semibold" :class="ui.isDark ? 'text-slate-200' : 'text-slate-700'">
                {{ row.label }}
              </span>
            </div>
            <span class="text-sm font-bold" :class="row.text">
              {{ transactionStore.formatIDR(row.used) }} / {{ transactionStore.formatIDR(row.limit) }}
            </span>
          </div>
          <div class="h-2 rounded-full overflow-hidden" :class="ui.isDark ? 'bg-slate-800' : 'bg-slate-200/70'">
            <div class="h-full rounded-full transition-all duration-700" :class="row.dot" :style="{ width: `${row.percent}%` }" />
          </div>
        </div>

        <!-- Forecast -->
        <div
v-if="transactionStore.advisorData.forecast" class="rounded-2xl p-4"
          :class="ui.isDark ? 'bg-slate-800/70' : 'bg-slate-50'">
          <div class="flex items-center justify-between mb-3">
            <div>
              <p class="text-sm uppercase tracking-wider text-slate-400">AI Forecast</p>
              <h3 class="text-sm font-bold" :class="ui.isDark ? 'text-white' : 'text-slate-800'">
                Prediksi akhir bulan
              </h3>
            </div>
            <UIcon name="i-heroicons-chart-bar-square" class="text-xl text-indigo-400" />
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div>
              <p class="text-sm text-slate-400 mb-1">Daily Burn</p>
              <h4 class="font-bold text-sm" :class="ui.isDark ? 'text-white' : 'text-slate-800'">
                {{ transactionStore.formatIDR(transactionStore.advisorData.forecast.dailyBurnRate) }} / hari
              </h4>
            </div>
            <div>
              <p class="text-sm text-slate-400 mb-1">Monthly Projection</p>
              <h4 class="font-bold text-sm" :class="ui.isDark ? 'text-white' : 'text-slate-800'">
                {{ transactionStore.formatIDR(transactionStore.advisorData.forecast.projectedMonthlyExpense) }} / bulan
              </h4>
            </div>
            <div class="col-span-2">
              <p class="text-sm text-slate-400 mb-1">Estimated Remaining Balance</p>
              <h4 class="font-bold text-sm" :class="ui.isDark ? 'text-white' : 'text-slate-800'">
                {{ transactionStore.formatIDR(transactionStore.advisorData.forecast.projectedBalance) }}
              </h4>
            </div>
            <div class="col-span-2">
              <div class="flex items-center justify-between mb-1">
                <p class="text-sm text-slate-400">Burn Ratio</p>
                <span class="text-sm font-bold" :class="burnRatioColor">
                  {{ transactionStore.advisorData.forecast.burnRatio.toFixed(1) }}%
                </span>
              </div>
              <div class="h-2 rounded-full overflow-hidden" :class="ui.isDark ? 'bg-slate-700' : 'bg-slate-200'">
                <div
class="h-full transition-all duration-700" :class="burnRatioColor.replace('text-', 'bg-')"
                  :style="{ width: `${Math.min(transactionStore.advisorData.forecast.burnRatio, 100)}%` }" />
              </div>
            </div>
          </div>
        </div>

        <div v-if="transactionStore.advisorData.flags.length" class="flex flex-wrap gap-2">
          <div
v-for="flag in transactionStore.advisorData.flags" :key="flag"
            class="px-2.5 py-1 rounded-full text-sm font-bold" :class="flagClass(flag)">
            {{ flag.replaceAll('_', ' ') }}
          </div>
        </div>
      </div>

      <div
v-if="(!isIncomeMode && !transactionStore.advisorData) || (isIncomeMode && transactionStore.income === 0)"
        class="py-4 text-center text-sm italic text-slate-500 flex flex-col items-center gap-2">
        <UIcon name="i-heroicons-circle-stack" class="text-2xl opacity-20" />
        Belum ada data {{ isIncomeMode ? 'income' : 'spending' }} bulan ini.
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { useUIStore } from '~/stores/ui'
import { useBankStore } from '~/stores/banks'
import { useTransactionStore } from '~/stores/useTransactionStore'

const ui = useUIStore()
const bankStore = useBankStore()
const transactionStore = useTransactionStore()

const isIncomeMode = ref(false)

const currentTotal = computed(() =>
  isIncomeMode.value ? transactionStore.income : transactionStore.expense,
)

const pct = (used: number, limit: number) => {
  if (!limit || limit <= 0) return 0
  return Math.min((used / limit) * 100, 100)
}

const breakdownRows = computed(() => {
  const a = transactionStore.advisorData
  if (!a) return []
  return [
    { label: 'Needs', used: a.breakdown.needs, limit: a.limit.needs, percent: pct(a.breakdown.needs, a.limit.needs), dot: 'bg-red-400', text: 'text-red-400' },
    { label: 'Wants', used: a.breakdown.wants, limit: a.limit.wants, percent: pct(a.breakdown.wants, a.limit.wants), dot: 'bg-amber-400', text: 'text-red-400' },
    { label: 'Savings', used: a.breakdown.savings, limit: a.limit.savings, percent: pct(a.breakdown.savings, a.limit.savings), dot: 'bg-emerald-400', text: 'text-red-400' },
  ]
})

const burnRatioColor = computed(() => {
  const r = transactionStore.advisorData?.forecast?.burnRatio ?? 0
  if (r >= 80) return 'text-red-400'
  if (r >= 50) return 'text-amber-400'
  return 'text-emerald-400'
})

const flagClass = (flag: string) => {
  if (flag.includes('DANGER')) return 'bg-red-500/10 text-red-400'
  if (flag.includes('WARNING')) return 'bg-amber-500/10 text-amber-400'
  return 'bg-emerald-500/10 text-emerald-400'
}
</script>
