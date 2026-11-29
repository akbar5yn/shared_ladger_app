<template>
  <section class="flex flex-col gap-4">
    <div class="flex items-center justify-between">
      <p class="text-sm uppercase tracking-widest font-bold" :class="ui.isDark ? 'text-slate-400' : 'text-gray-400'">
        Kekayaan Bersih
      </p>
      <span v-if="isLoading" class="text-sm text-slate-400">memuat…</span>
    </div>

    <!-- Gagal memuat: jangan tampilkan Rp0 seolah-olah saldo nol. -->
    <div
v-if="error" class="rounded-2xl p-3 text-sm"
      :class="ui.isDark ? 'bg-rose-500/10 text-rose-300' : 'bg-rose-50 text-rose-600'">
      {{ error }}
    </div>

    <!-- Financial Net Worth = aset finansial pribadi − liabilitas.
         Saldo fund TIDAK ditambahkan (target-aplikasi.md §60). -->
    <div class="rounded-2xl p-4" :class="ui.isDark ? 'bg-slate-800/60' : 'bg-slate-50'">
      <p class="text-sm" :class="ui.isDark ? 'text-slate-400' : 'text-gray-500'">Financial Net Worth</p>
      <h2 class="text-2xl font-black" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
        {{ transactionStore.formatIDR(netWorth) }}
      </h2>
      <div class="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-sm" :class="ui.isDark ? 'text-slate-400' : 'text-gray-500'">
        <span>Aset: {{ transactionStore.formatIDR(summary?.totalAccountBalance ?? 0) }}</span>
        <span>Utang: {{ transactionStore.formatIDR(summary?.totalLiabilities ?? 0) }}</span>
      </div>
    </div>

    <!-- Progres target (requirement/03 Goal Progress).
         Nilai aktual boleh melebihi 100%; hanya bar yang dibatasi. -->
    <div v-if="goal" class="flex flex-col gap-2">
      <div class="flex justify-between items-end text-sm font-bold">
        <span :class="ui.isDark ? 'text-slate-300' : 'text-slate-700'">
          {{ goal.name }} · {{ transactionStore.formatIDR(goal.target) }}
        </span>
        <span class="text-amber-500">
          {{ goal.progressPercent === null ? '—' : `${goal.progressPercent}%` }}
        </span>
      </div>

      <div class="w-full h-2.5 rounded-full overflow-hidden" :class="ui.isDark ? 'bg-slate-800' : 'bg-slate-200'">
        <div
class="h-full rounded-full bg-amber-400 transition-all duration-700"
          :style="{ width: `${Math.min(Math.max(goal.progressPercent ?? 0, 0), 100)}%` }" />
      </div>

      <div class="flex justify-between text-sm" :class="ui.isDark ? 'text-slate-400' : 'text-gray-500'">
        <span>Terkumpul {{ transactionStore.formatIDR(goal.current) }}</span>
        <span>Sisa {{ transactionStore.formatIDR(goal.remaining) }}</span>
      </div>
    </div>

    <!-- Dana per tujuan (fund) -->
    <div class="flex flex-col gap-2">
      <div class="flex items-center justify-between">
        <p class="text-sm font-bold" :class="ui.isDark ? 'text-slate-300' : 'text-slate-700'">Dana per Tujuan</p>
        <span class="text-sm" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
          belum dialokasikan {{ transactionStore.formatIDR(unallocated) }}
        </span>
      </div>

      <div
v-for="fund in funds" :key="fund.id"
        class="flex items-center justify-between gap-3 p-3 rounded-xl"
        :class="ui.isDark ? 'bg-slate-800/40' : 'bg-white border border-slate-200'">
        <div class="min-w-0">
          <p class="text-sm font-bold truncate" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
            {{ fund.name }}
          </p>
          <p class="text-sm text-gray-400">{{ fundTypeLabel(fund.fundType) }}</p>
        </div>
        <div class="text-right shrink-0">
          <p class="text-sm font-bold" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
            {{ transactionStore.formatIDR(fund.allocatedBalance) }}
          </p>
          <p v-if="fund.targetAmount" class="text-sm text-amber-500">
            / {{ transactionStore.formatIDR(fund.targetAmount) }}
          </p>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { useUIStore } from '~/stores/ui'
import { useTransactionStore } from '~/stores/useTransactionStore'
import { useNetWorth } from '~/composables/useNetWorth'
import type { TFundType } from '~/services/fund.service'

const ui = useUIStore()
const transactionStore = useTransactionStore()

const { summary, isLoading, error, funds, unallocated, netWorth, goal, refresh } =
  useNetWorth()

// Konten drawer sudah ter-mount sejak awal (hanya posisinya yang di luar layar),
// jadi watch(isOpen) di Drawer tidak cukup: kalau drawer tidak pernah dibuka,
// panel ini akan tampil Rp0 padahal datanya ada. Muat langsung di sini.
onMounted(refresh)

const fundTypeLabel = (type: TFundType) => {
  const map: Record<TFundType, string> = {
    living: 'Kebutuhan hidup',
    emergency: 'Dana darurat',
    sinking: 'Biaya berkala',
    wealth: 'Target kekayaan',
  }
  return map[type] ?? type
}
</script>
