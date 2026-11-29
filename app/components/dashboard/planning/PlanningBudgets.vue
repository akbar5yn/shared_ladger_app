<template>
  <section class="flex flex-col gap-3">
    <div class="flex items-center justify-between">
      <p
        class="text-sm uppercase tracking-widest font-bold"
        :class="ui.isDark ? 'text-slate-400' : 'text-gray-400'">
        Anggaran
      </p>
      <span class="text-sm" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
        {{ periodLabel }}
      </span>
    </div>

    <!-- Loading -->
    <div v-if="isLoading" class="flex flex-col gap-3">
      <div
        v-for="i in 3" :key="i"
        class="h-14 rounded-xl animate-pulse"
        :class="ui.isDark ? 'bg-slate-800/60' : 'bg-slate-100'" />
    </div>

    <!-- Kosong -->
    <div
v-else-if="!budgets.length" class="py-8 text-center text-sm"
      :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
      Belum ada anggaran untuk periode ini.
    </div>

    <!-- Rincian per kategori: hanya pengeluaran TERVERIFIKASI yang dihitung,
         tidak pernah termasuk notifikasi yang masih menunggu (dokumen §3). -->
    <ul v-else class="flex flex-col gap-3">
      <li v-for="b in budgets" :key="b.budgetId" class="flex flex-col gap-1">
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
          <span>
            {{ transactionStore.formatIDR(b.spent) }} / {{ transactionStore.formatIDR(b.amount) }}
          </span>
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
      </li>
    </ul>

    <p class="text-[11px] leading-relaxed" :class="ui.isDark ? 'text-slate-600' : 'text-gray-400'">
      Angka "terpakai" hanya dihitung dari transaksi yang sudah terkonfirmasi.
      Notifikasi yang menunggu peninjauan tidak ikut mengurangi anggaran.
    </p>
  </section>
</template>

<script setup lang="ts">
import { useUIStore } from '~/stores/ui'
import { useTransactionStore } from '~/stores/useTransactionStore'
import { useAdvisor } from '~/composables/useAdvisor'

const ui = useUIStore()
const transactionStore = useTransactionStore()

const { budgets, metrics, isLoading, refresh } = useAdvisor()

onMounted(refresh)

const periodLabel = computed(() => {
  const p = metrics.value?.period
  if (!p) return '—'
  return new Date(p.start).toLocaleDateString('id-ID', {
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  })
})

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
</script>
