<template>
  <section class="flex flex-col gap-3">
    <div class="flex items-center justify-between">
      <p
class="text-sm uppercase tracking-widest font-bold"
        :class="ui.isDark ? 'text-slate-400' : 'text-gray-400'">
        Transaksi Terakhir
      </p>
      <button
class="text-sm font-bold text-amber-500 active:scale-95 transition"
        @click="openHistory">
        Lihat semua
      </button>
    </div>

    <!-- Data belum dimuat -->
    <div v-if="isLoading" class="flex flex-col gap-2">
      <div
v-for="i in 3" :key="i"
        class="h-14 rounded-xl animate-pulse"
        :class="ui.isDark ? 'bg-slate-800/60' : 'bg-slate-100'" />
    </div>

    <!-- Belum ada transaksi sama sekali -->
    <div
v-else-if="recent.length === 0"
      class="py-8 flex flex-col items-center gap-2 text-center">
      <UIcon name="i-heroicons-receipt-percent" class="text-3xl text-slate-300" />
      <p class="text-sm italic text-slate-400">Belum ada transaksi bulan ini.</p>
      <p class="text-[11px] text-slate-400 max-w-[240px] leading-relaxed">
        Tambahkan lewat tombol Income atau Expense di atas, atau catat notifikasi
        transaksi masuk.
      </p>
    </div>

    <!-- Maksimal 5 baris, sisanya lewat "Lihat semua" (requirement UI: ringkas) -->
    <div v-else class="flex flex-col gap-2">
      <div
        v-for="item in recent" :key="item.id"
        class="flex items-center gap-3 py-1">
        <div
          class="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
          :class="iconClass(item)">
          <UIcon :name="iconFor(item)" class="text-base" />
        </div>

        <div class="flex-1 min-w-0">
          <p class="text-sm font-bold truncate" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
            {{ item.title }}
          </p>
          <p class="text-[10px] text-gray-400 truncate">
            {{ labelFor(item) }} •
            {{ formatDate(item.transactionDate ?? item.createdAt) }}
            {{ formatTime(item.transactionDate ?? item.createdAt) }}
          </p>
        </div>

        <p
          class="text-sm font-bold shrink-0"
          :class="amountClass(item)">
          {{ amountText(item) }}
        </p>
      </div>

      <button
        type="button"
        class="mt-1 w-full py-2 rounded-xl text-[11px] font-bold transition active:scale-[0.98]"
        :class="ui.isDark ? 'bg-slate-800 text-amber-400' : 'bg-amber-50 text-amber-600'"
        @click="openHistory">
        Lihat semua riwayat
        <UIcon name="i-heroicons-chevron-right" class="ml-1" />
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { useUIStore } from '~/stores/ui'
import { useTransactionStore } from '~/stores/useTransactionStore'
import { useDrawerUI } from '~/composables/drawer/useDrawerUI'
import { useHistoryLoader } from '~/composables/drawer/useHistoryLoader'
import { formatDate, formatTime } from '~/utils/format-helper'
import type { IDataTransaction } from '~/types/ITransaction'

const ui = useUIStore()
const transactionStore = useTransactionStore()
const { openSection } = useDrawerUI()
const { loadHistory } = useHistoryLoader()

// Beranda hanya butuh 5 terbaru, bukan seluruh riwayat.
const RECENT_LIMIT = 5

const isLoading = computed(() => transactionStore.isSummaryLoading)

const recent = computed(() => {
  const list = Array.isArray(transactionStore.history)
    ? transactionStore.history
    : []

  return [...list]
    .sort((a, b) => {
      const ta = new Date(a.transactionDate ?? a.createdAt ?? 0).getTime()
      const tb = new Date(b.transactionDate ?? b.createdAt ?? 0).getTime()
      return tb - ta
    })
    .slice(0, RECENT_LIMIT)
})

const openHistory = () => {
  void openSection('history', loadHistory)
}

// Arah uang ditentukan oleh tipe, bukan tanda nominal.
const isIncoming = (item: IDataTransaction) =>
  item.type === 'income'

const isTransfer = (item: IDataTransaction) => item.type === 'transfer'

const amountText = (item: IDataTransaction) => {
  const value = transactionStore.formatIDR(item.amount)
  if (isTransfer(item)) return value
  return `${isIncoming(item) ? '+' : '-'}${value}`
}

const amountClass = (item: IDataTransaction) => {
  if (isTransfer(item)) {
    return ui.isDark ? 'text-slate-400' : 'text-slate-500'
  }
  return isIncoming(item) ? 'text-emerald-500' : 'text-rose-500'
}

const iconFor = (item: IDataTransaction) => {
  if (isTransfer(item)) return 'i-heroicons-arrows-right-left'
  return isIncoming(item)
    ? 'i-heroicons-arrow-down-circle'
    : 'i-heroicons-arrow-up-circle'
}

const iconClass = (item: IDataTransaction) => {
  if (isTransfer(item)) {
    return ui.isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-500'
  }
  return isIncoming(item)
    ? 'bg-emerald-500/15 text-emerald-500'
    : 'bg-rose-500/15 text-rose-500'
}

const labelFor = (item: IDataTransaction) => {
  if (isTransfer(item)) return 'Pindah dana'
  if (isIncoming(item)) return 'Pemasukan'
  return item.category ? String(item.category) : 'Pengeluaran'
}
</script>
