<template>
  <section class="flex flex-col gap-3">
    <div class="flex items-center justify-between">
      <p class="text-sm font-medium" :class="ui.isDark ? 'text-slate-400' : 'text-gray-400'">
        Riwayat Transaksi
      </p>
      <span class="text-sm font-medium" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
        {{ total }} transaksi
      </span>
    </div>

    <!-- Ringkasan kecil -->
    <div class="grid grid-cols-2 gap-2">
      <div class="rounded-2xl p-3" :class="ui.isDark ? 'bg-slate-800/50' : 'bg-slate-50'">
        <p class="text-sm text-slate-400">Pengeluaran</p>
        <p class="text-base font-bold text-rose-500">{{ transactionStore.formatIDR(totalExpense) }}</p>
      </div>
      <div class="rounded-2xl p-3" :class="ui.isDark ? 'bg-slate-800/50' : 'bg-slate-50'">
        <p class="text-sm text-slate-400">Pemasukan</p>
        <p class="text-base font-bold text-emerald-500">{{ transactionStore.formatIDR(totalIncome) }}</p>
      </div>
    </div>

    <!--
      Berapa persen PEMASUKAN yang sudah terpakai.

      Dulu blok ini membagi pengeluaran dengan SALDO akun. Saldo adalah sisa,
      jadi rasionya melewati 100% begitu pengeluaran lebih dari separuh
      pemasukan, lalu `Math.min(100, …)` menyembunyikannya menjadi "100%
      terpakai" — persis laporan bug pada data 2.731.400 / 4.175.735.
    -->
    <div class="space-y-2">
      <div class="flex justify-between items-end text-sm font-medium">
        <span :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">Terpakai dari pemasukan</span>
        <span v-if="usedPercent === null" class="text-slate-400">Belum ada pemasukan</span>
        <span v-else :class="usedPercent > 80 ? 'text-rose-500' : 'text-amber-500'">
          {{ usedPercent }}%
        </span>
      </div>

      <div
        v-if="usedPercent !== null"
        class="w-full h-2 rounded-full overflow-hidden"
        :class="ui.isDark ? 'bg-slate-800' : 'bg-slate-200'">
        <!-- Lebar bar dibatasi 100% supaya tidak meluber, angkanya tetap jujur
             (bisa lebih dari 100%) bila pengeluaran melampaui pemasukan. -->
        <div
          class="h-full transition-all duration-1000 ease-out rounded-full"
          :class="usedPercent > 90 ? 'bg-rose-500' : usedPercent > 70 ? 'bg-orange-400' : 'bg-amber-400'"
          :style="{ width: `${Math.min(100, usedPercent)}%` }" />
      </div>

      <p class="text-sm leading-relaxed" :class="ui.isDark ? 'text-slate-600' : 'text-gray-400'">
        Pengeluaran dibanding pemasukan yang tercatat. Transfer antar akun
        sendiri tidak dihitung.
      </p>
    </div>

    <div
v-if="bankStore.atAddCard || !bankStore.activeAccountId"
      class="py-8 text-center text-sm text-slate-400">
      Pilih akun dompet dulu untuk melihat riwayat.
    </div>

    <div v-else-if="!grouped.length" class="py-8 text-center text-sm text-slate-400">
      Belum ada riwayat untuk akun ini.
    </div>

    <div v-else class="flex flex-col gap-4">
      <div v-for="group in grouped" :key="group.date" class="flex flex-col gap-2">
        <span
class="text-sm font-bold px-2 py-0.5 rounded-full self-start"
          :class="ui.isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-500'">
          {{ group.date }}
        </span>

        <div
v-for="item in group.items" :key="item.id"
          class="flex items-center gap-3 p-3 rounded-2xl border"
          :class="ui.isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'">
          <div
class="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
            :class="item.type === 'income' ? 'bg-emerald-500/15 text-emerald-500' : 'bg-rose-500/15 text-rose-500'">
            <UIcon :name="categoryIcon(item.category)" class="text-base" />
          </div>

          <div class="flex-1 min-w-0">
            <p class="text-sm font-bold truncate" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
              {{ item.title }}
            </p>
            <p class="text-sm text-gray-400 truncate">
              {{ formatTime(item.transactionDate ?? item.createdAt) }}
              <span v-if="item.description">• {{ item.description }}</span>
            </p>
          </div>

          <p
class="text-sm font-bold shrink-0"
            :class="item.type === 'income' ? 'text-emerald-500' : 'text-rose-500'">
            {{ item.type === 'income' ? '+' : '-' }}{{ transactionStore.formatIDR(item.amount) }}
          </p>

          <button
            type="button" class="w-8 h-8 shrink-0 flex items-center justify-center rounded-lg active:scale-95"
            :class="ui.isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-500'"
            aria-label="Detail transaksi" @click="openDetail(item)">
            <UIcon name="i-heroicons-chevron-right" class="text-sm" />
          </button>

          <button
            type="button" class="w-8 h-8 shrink-0 flex items-center justify-center rounded-lg active:scale-95"
            :class="ui.isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-500'"
            aria-label="Edit transaksi" @click="openEdit(item)">
            <UIcon name="i-heroicons-pencil-square" class="text-sm" />
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { useUIStore } from '~/stores/ui'
import { useBankStore } from '~/stores/banks'
import { useTransactionStore } from '~/stores/useTransactionStore'
import { formatTime } from '~/utils/format-helper'
import { spendRatio } from '~/utils/spend-ratio'
import { ICON_LIBRARY } from '~/utils/useIconMapper'
import { useEditTransaction } from '~/composables/useEditTransaction'
import { useHistoryLoader } from '~/composables/drawer/useHistoryLoader'
import { useDrawerContext } from '~/composables/drawer/useDrawerContext'
import type { IDataTransaction } from '~/types/ITransaction'

const ui = useUIStore()
const bankStore = useBankStore()
const transactionStore = useTransactionStore()
const { open: openEdit } = useEditTransaction()
const { openContext } = useDrawerContext()

// Detail transaksi dibuka di drawer (dokumen §4F).
const openDetail = (item: IDataTransaction) => {
  openContext('tx-detail', {
    payload: { transactionId: item.id },
    full: true,
  })
}

// Loader dipakai bersama dengan navigasi History (lihat useHistoryLoader).
const { loadHistory } = useHistoryLoader()

onMounted(loadHistory)
watch(() => bankStore.activeAccountId, loadHistory)

const total = computed(() =>
  Array.isArray(transactionStore.history) ? transactionStore.history.length : 0,
)

const totalIncome = computed(() => {
  const list = Array.isArray(transactionStore.history) ? transactionStore.history : []
  return list.filter((t) => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0)
})

const totalExpense = computed(() => {
  const list = Array.isArray(transactionStore.history) ? transactionStore.history : []
  return list.filter((t) => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0)
})

// Berapa persen pemasukan yang sudah terpakai (pengeluaran / pemasukan).
// null = tidak bisa dihitung (belum ada pemasukan), bukan 0%.
//
// Sumbernya `spendRatio` di app/utils: dulu rasio ini membagi pengeluaran
// dengan saldo akun, sehingga pengeluaran 2.731.400 atas pemasukan 4.175.735
// tampil "100%" (189% di-clamp). Saldo adalah sisa, bukan dasar pembanding.
const usedPercent = computed<number | null>(() => {
  const list = Array.isArray(transactionStore.history) ? transactionStore.history : []
  return spendRatio(list)
})

// Dikelompokkan per tanggal, terbaru di atas.
const grouped = computed(() => {
  const raw = Array.isArray(transactionStore.history) ? [...transactionStore.history] : []

  raw.sort((a, b) => {
    const ta = new Date(a.transactionDate ?? a.createdAt ?? 0).getTime()
    const tb = new Date(b.transactionDate ?? b.createdAt ?? 0).getTime()
    return tb - ta
  })

  const map = new Map<string, IDataTransaction[]>()
  for (const item of raw) {
    const key = new Date(item.transactionDate ?? item.createdAt).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
    const bucket = map.get(key)
    if (bucket) bucket.push(item)
    else map.set(key, [item])
  }

  return [...map.entries()].map(([date, items]) => ({ date, items }))
})

const categoryIcon = (category: IDataTransaction['category']) => {
  if (!category) return 'i-heroicons-banknotes'
  return ICON_LIBRARY[String(category).toLowerCase()]?.icon ?? 'i-heroicons-banknotes'
}
</script>
