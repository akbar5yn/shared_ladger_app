<template>
  <section class="flex flex-col gap-3">
    <div class="flex items-baseline justify-between gap-3">
      <p class="label">Arus kas</p>
      <p class="label figure">{{ periodLabel }}</p>
    </div>

    <!-- Not enough data: say so. Showing zero would read as a fact. -->
    <div v-if="!hasSufficientData" class="surface r-card p-5">
      <p class="empty-title">Belum cukup data untuk periode ini</p>
      <p class="note mt-1">
        Catat pemasukan dan pengeluaran terlebih dahulu.
        <template v-if="missingData.length">Yang masih kurang: {{ missingData.join(', ') }}.</template>
      </p>
    </div>

    <template v-else>
      <div class="surface r-card p-5">
        <!-- One figure leads. Everything else is a quiet line under it. -->
        <div class="flex items-baseline justify-between gap-3">
          <p class="label">Arus kas bersih</p>
          <p class="label">Semua akun</p>
        </div>

        <p class="flow figure mt-1" :class="isDeficit ? 'is-neg' : 'is-pos'">
          {{ signed(metrics?.netCashFlow) }}
        </p>

        <dl class="mt-4 flex flex-col gap-2">
          <div class="row">
            <dt class="row-label">Masuk</dt>
            <dd class="row-value figure is-pos">{{ money(metrics?.income) }}</dd>
          </div>
          <div class="row">
            <dt class="row-label">Keluar</dt>
            <dd class="row-value figure">{{ money(metrics?.expenses) }}</dd>
          </div>
          <div class="row">
            <dt class="row-label">Saving rate</dt>
            <dd class="row-value figure">{{ savingRateLabel }}</dd>
          </div>
        </dl>

        <!-- Budget is a different question from cash flow, so it gets one
             quiet line instead of its own panel with a second big percentage.
             Aggregates can look fine while one category is far over, so any
             category over its limit is named rather than averaged away. -->
        <div v-if="hasBudget" class="budget">
          <p class="note">
            Anggaran terpakai
            <span class="figure budget-value" :class="overBudget ? 'is-neg' : ''">
              {{ money(metrics?.totalBudgetExpense) }}
            </span>
            dari
            <span class="figure">{{ money(metrics?.totalBudgetAmount) }}</span>
          </p>
          <p v-if="overBudgetCategories.length" class="note is-neg">
            {{ overBudgetCategories.length }} kategori lewat batas:
            {{ overBudgetCategories.map((b) => categoryLabel(b.category)).join(', ') }}
          </p>
        </div>
        <p v-else class="note budget">Belum ada anggaran untuk periode ini.</p>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { useTransactionStore } from '~/stores/useTransactionStore'
import { useAdvisor } from '~/composables/useAdvisor'
import { useManualTransaction } from '~/composables/useManualTransaction'

const transactionStore = useTransactionStore()

const { metrics, budgets, hasSufficientData, missingData, refresh } = useAdvisor()
const { EXPENSE_CATEGORIES } = useManualTransaction()

// One place in this page loads advisor data.
onMounted(refresh)

const money = (value: number | null | undefined) =>
  transactionStore.formatIDR(value ?? 0)

const isDeficit = computed(() => (metrics.value?.netCashFlow ?? 0) < 0)

const overBudget = computed(() => (metrics.value?.budgetUsagePercent ?? 0) > 100)

// Categories genuinely over their limit, so a real problem cannot hide behind
// a healthy aggregate percentage.
const overBudgetCategories = computed(() =>
  (budgets.value ?? []).filter((b) => b.usagePercent !== null && b.usagePercent > 100),
)

const categoryLabel = (value: string) =>
  EXPENSE_CATEGORIES.find((c) => c.value === value)?.label ?? value

const hasBudget = computed(() => {
  const v = metrics.value?.budgetUsagePercent
  return v !== null && v !== undefined
})

// null means it could not be computed — not zero.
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
  if (!p) return ''

  // A date range, not one month name: the period follows the pay cycle
  // (e.g. 28 Nov – 27 Dec), so "November 2026" would be misleading — most of
  // it is December.
  const short = (iso: string) =>
    new Date(iso).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      timeZone: 'Asia/Jakarta',
    })

  const range = `${short(p.start)} – ${short(p.end)}`
  return p.isComplete ? range : `${range} · berjalan`
})
</script>

<style scoped lang="scss">
.label {
  font-size: 12px;
  font-weight: 400;
  line-height: 16px;
  color: var(--ink-3);
}

.note {
  font-size: 12px;
  font-weight: 400;
  line-height: 18px;
  color: var(--ink-2);

  &.is-neg {
    color: var(--neg);
  }

  &.budget {
    margin-top: 12px;
    padding-top: 12px;
    border-top: 1px solid var(--line);
  }
}

.empty-title {
  font-size: 14px;
  font-weight: 500;
  line-height: 20px;
  color: var(--ink);
}

.flow {
  font-size: 28px;
  font-weight: 500;
  line-height: 1.15;

  &.is-pos {
    color: var(--pos);
  }

  &.is-neg {
    color: var(--neg);
  }
}

.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 20px;
}

.row-label {
  font-size: 14px;
  font-weight: 400;
  line-height: 20px;
  color: var(--ink-2);
}

.row-value {
  font-size: 14px;
  font-weight: 500;
  line-height: 20px;
  color: var(--ink);

  &.is-pos {
    color: var(--pos);
  }
}

.budget-value {
  color: var(--ink);

  &.is-neg {
    color: var(--neg);
  }
}
</style>
