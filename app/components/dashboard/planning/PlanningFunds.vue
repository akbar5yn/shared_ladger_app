<template>
  <section class="flex flex-col gap-3">
    <div class="flex items-center justify-between">
      <p
        class="text-sm uppercase tracking-widest font-bold"
        :class="ui.isDark ? 'text-slate-400' : 'text-gray-400'">
        Dana per Tujuan
      </p>
      <span class="text-sm" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
        belum dialokasikan {{ transactionStore.formatIDR(unallocated) }}
      </span>
    </div>

    <!-- Loading -->
    <div v-if="isLoading" class="flex flex-col gap-2">
      <div
        v-for="i in 4" :key="i"
        class="h-16 rounded-xl animate-pulse"
        :class="ui.isDark ? 'bg-slate-800/60' : 'bg-slate-100'" />
    </div>

    <!-- Kosong -->
    <div
v-else-if="!funds.length" class="py-8 text-center text-sm"
      :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
      Belum ada dana tujuan.
    </div>

    <!-- Daftar fund: alokasi BUKAN aset tambahan, hanya label pada uang
         yang sudah ada di akun (dokumen §3 Funds). -->
    <ul v-else class="flex flex-col gap-2">
      <li
        v-for="fund in funds" :key="fund.id"
        class="rounded-xl p-3 border flex items-center justify-between gap-3"
        :class="ui.isDark ? 'bg-slate-800/40 border-slate-700' : 'bg-white border-slate-200'">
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
      </li>
    </ul>

    <p class="text-[11px] leading-relaxed" :class="ui.isDark ? 'text-slate-600' : 'text-gray-400'">
      Fund adalah tujuan penggunaan uang, bukan rekening. Menambah alokasi tidak
      menambah total aset dan tidak mencatat pengeluaran.
    </p>
  </section>
</template>

<script setup lang="ts">
import { useUIStore } from '~/stores/ui'
import { useTransactionStore } from '~/stores/useTransactionStore'
import { useNetWorth } from '~/composables/useNetWorth'
import type { TFundType } from '~/services/fund.service'

const ui = useUIStore()
const transactionStore = useTransactionStore()

const { funds, unallocated, isLoading, refresh } = useNetWorth()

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
