<template>
  <section class="flex flex-col gap-3">
    <!-- Net worth only earns its own card when there are liabilities. With
         none, it equals Total uang exactly, and printing the same number twice
         under two names is what made the old Beranda confusing. -->
    <div v-if="hasLiabilities" class="surface r-card p-5">
      <div class="flex items-baseline justify-between gap-3">
        <p class="label">Kekayaan bersih</p>
        <span v-if="isLoading" class="label">memuat</span>
      </div>

      <p v-if="error" class="error">{{ error }}</p>

      <p class="net figure mt-1">{{ money(netWorth) }}</p>

      <div class="composition">
        <span class="figure">Aset {{ money(summary?.totalAccountBalance ?? 0) }}</span>
        <span class="figure">Utang {{ money(summary?.totalLiabilities ?? 0) }}</span>
      </div>
    </div>

    <!-- Protected money, linked to where it is managed. Detail stays on the
         Dana page so the same allocation is not listed twice. -->
    <button type="button" class="fund-row press" @click="goPlanning">
      <span class="flex flex-col gap-0.5 min-w-0">
        <span class="fund-title">Uang yang dilindungi</span>
        <span class="fund-meta">
          {{ protectedFunds.length }} dana &middot; {{ money(protectedTotal) }}
        </span>

      </span>
      <UIcon name="i-heroicons-chevron-right" class="text-[16px] fund-chevron" />
    </button>
  </section>
</template>

<script setup lang="ts">
import { useTransactionStore } from '~/stores/useTransactionStore'
import { useNetWorth } from '~/composables/useNetWorth'

const transactionStore = useTransactionStore()

const { summary, isLoading, error, funds, netWorth, refresh } = useNetWorth()

// Without liabilities this panel would repeat Total uang verbatim.
const hasLiabilities = computed(() => (summary.value?.totalLiabilities ?? 0) > 0)

// Only funds actually marked protected: those are the ones behind the
// "Bisa dipakai" figure on Beranda.
const protectedFunds = computed(() => funds.value.filter((f) => f.isProtected))
const protectedTotal = computed(() =>
  protectedFunds.value.reduce((sum, f) => sum + f.allocatedBalance, 0),
)

const money = (value: number | null | undefined) =>
  transactionStore.formatIDR(value ?? 0)

onMounted(refresh)

const router = useRouter()
const goPlanning = () => {
  void router.push('/planning')
}
</script>

<style scoped lang="scss">
.label {
  font-size: 12px;
  font-weight: 400;
  line-height: 16px;
  color: var(--ink-3);
}

.net {
  font-size: 28px;
  font-weight: 500;
  line-height: 1.15;
  color: var(--ink);
}

.composition {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 16px;
  margin-top: 8px;
  font-size: 14px;
  line-height: 20px;
  color: var(--ink-2);
}

.error {
  margin-top: 8px;
  font-size: 12px;
  line-height: 18px;
  color: var(--neg);
}

.fund-row {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 16px;
  text-align: start;
  border-radius: 12px;
  background: var(--surface);
  border: 1px solid var(--line);
}

.fund-title {
  font-size: 14px;
  font-weight: 500;
  line-height: 20px;
  color: var(--ink);
}

.fund-meta {
  font-size: 12px;
  font-weight: 400;
  line-height: 16px;
  color: var(--ink-3);
  font-variant-numeric: tabular-nums;
}

.fund-chevron {
  flex-shrink: 0;
  color: var(--ink-3);
}
</style>
