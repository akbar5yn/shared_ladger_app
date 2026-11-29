<template>
  <!-- Selector fund (dokumen §4E).
       Memilih fund TIDAK membuat transaksi dan tidak mengubah total aset:
       alokasi hanya memberi label tujuan pada uang yang sudah ada. -->
  <section class="flex flex-col gap-3">
    <div class="flex items-center justify-between">
      <p
        class="text-sm uppercase tracking-widest font-bold"
        :class="ui.isDark ? 'text-slate-400' : 'text-gray-400'">
        Pilih Dana
      </p>
      <span class="text-sm" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
        belum dialokasikan {{ transactionStore.formatIDR(unallocated) }}
      </span>
    </div>

    <div v-if="isLoading" class="flex flex-col gap-2">
      <div
        v-for="i in 4" :key="i"
        class="h-14 rounded-xl animate-pulse"
        :class="ui.isDark ? 'bg-slate-800/60' : 'bg-slate-100'" />
    </div>

    <div
v-else-if="!funds.length" class="py-8 text-center text-sm"
      :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
      Belum ada dana tujuan.
    </div>

    <button
      v-for="fund in funds" :key="fund.id"
      type="button"
      class="flex items-center justify-between gap-3 px-3 py-3 rounded-xl border active:scale-[0.99] transition text-left"
      :class="ui.isDark ? 'bg-slate-800/40 border-slate-700' : 'bg-white border-slate-200'"
      @click="pick(fund.id)">
      <div class="min-w-0">
        <p class="text-sm font-bold truncate" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
          {{ fund.name }}
        </p>
        <p class="text-[11px] truncate" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
          {{ typeLabel(fund.fundType) }}
        </p>
      </div>

      <div class="text-right shrink-0">
        <p class="text-sm font-bold" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
          {{ transactionStore.formatIDR(fund.allocatedBalance) }}
        </p>
        <p v-if="fund.targetAmount" class="text-[11px] text-amber-500">
          / {{ transactionStore.formatIDR(fund.targetAmount) }}
        </p>
      </div>
    </button>

    <p class="text-[11px] leading-relaxed" :class="ui.isDark ? 'text-slate-600' : 'text-gray-400'">
      Dana bukan rekening. Memilih dana tidak menambah aset dan tidak mencatat pengeluaran.
    </p>
  </section>
</template>

<script setup lang="ts">
import { useUIStore } from '~/stores/ui'
import { useTransactionStore } from '~/stores/useTransactionStore'
import { useNetWorth } from '~/composables/useNetWorth'
import { useDrawerContext } from '~/composables/drawer/useDrawerContext'
import type { TFundType } from '~/services/fund.service'

const ui = useUIStore()
const transactionStore = useTransactionStore()
const { funds, unallocated, isLoading, refresh } = useNetWorth()
const { pick } = useDrawerContext()

onMounted(refresh)

const typeLabel = (type: TFundType) => {
  const map: Record<TFundType, string> = {
    living: 'Kebutuhan hidup',
    emergency: 'Dana darurat',
    sinking: 'Biaya berkala',
    wealth: 'Target kekayaan',
  }
  return map[type] ?? type
}
</script>
