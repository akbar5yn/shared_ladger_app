<template>
  <section class="flex flex-col gap-3">
    <div class="flex items-center justify-between">
      <p
        class="text-sm font-medium"
        :class="ui.isDark ? 'text-slate-400' : 'text-gray-400'">
        Anggaran
      </p>
      <div class="flex items-center gap-2">
        <span class="text-sm" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
          {{ periodLabel }}
        </span>
        <button
          type="button"
          class="px-2.5 py-1 rounded-lg text-[11px] font-bold active:scale-95 transition"
          :class="ui.isDark ? 'bg-slate-800 text-amber-400' : 'bg-amber-50 text-amber-600'"
          @click="openCrud()">
          Tambah
        </button>
      </div>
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
          <span class="flex items-center gap-2">
            <span :class="b.isOverBudget ? 'text-rose-500' : 'text-slate-400'">
              {{ b.usagePercent === null ? '—' : `${Math.round(b.usagePercent)}%` }}
            </span>
            <button
              type="button"
              class="w-6 h-6 rounded-md flex items-center justify-center active:scale-90 transition"
              :class="ui.isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'"
              aria-label="Ubah anggaran"
              @click="openCrud(b)">
              <UIcon name="i-heroicons-pencil" class="text-[10px]" />
            </button>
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

    <!--
      Saran dari riwayat untuk kategori yang BELUM punya anggaran.

      Server sudah memfilter kategori yang sudah diisi, jadi daftar ini tidak
      pernah menimpa pilihan user — ia hanya mengisi kekosongan. Angkanya
      rata-rata bulan lengkap terakhir, bukan bulan berjalan yang masih setengah
      jalan.
    -->
    <div v-if="suggestions.length" class="flex flex-col gap-2">
      <p class="text-sm font-medium" :class="ui.isDark ? 'text-slate-400' : 'text-gray-400'">
        Belum ada anggaran
      </p>

      <ul class="flex flex-col gap-1.5">
        <li
          v-for="s in suggestions"
          :key="s.category"
          class="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 border"
          :class="ui.isDark ? 'bg-slate-800/40 border-slate-700' : 'bg-white border-gray-200'">
          <div class="min-w-0">
            <p class="text-sm" :class="ui.isDark ? 'text-slate-300' : 'text-slate-600'">
              {{ categoryLabel(s.category) }}
            </p>
            <p class="text-[11px] figure" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
              {{ transactionStore.formatIDR(s.average) }}
              · {{ s.monthsWithData }} bulan data
            </p>
          </div>
          <button
            type="button"
            class="px-3 py-1.5 rounded-lg text-[11px] font-bold active:scale-95 transition shrink-0"
            :class="ui.isDark ? 'bg-slate-800 text-amber-400' : 'bg-amber-50 text-amber-600'"
            @click="applySuggestion(s)">
            Pakai
          </button>
        </li>
      </ul>
    </div>

    <p class="text-[11px] leading-relaxed" :class="ui.isDark ? 'text-slate-600' : 'text-gray-400'">
      Angka "terpakai" hanya dihitung dari transaksi yang sudah terkonfirmasi.
      Notifikasi yang menunggu peninjauan tidak ikut mengurangi anggaran.
    </p>

    <PlanningCrudModal ref="crudModal" />
  </section>
</template>

<script setup lang="ts">
import { useUIStore } from '~/stores/ui'
import { useTransactionStore } from '~/stores/useTransactionStore'
import { useAdvisor } from '~/composables/useAdvisor'
import { categoryLabel as categoryName } from '~/constants/categories'
import PlanningCrudModal from '~/components/planning/PlanningCrudModal.vue'
import type { IBudgetSuggestion, IBudgetUsage } from '~/services/fund.service'

const ui = useUIStore()
const transactionStore = useTransactionStore()

const { budgets, budgetPeriod, budgetSuggestions, isLoading, refresh } = useAdvisor()

/** Kategori yang belum punya anggaran, sudah diurutkan dari saran terbesar. */
const suggestions = computed(() => budgetSuggestions.value)

const refreshTick = useState<number>('planning_refresh_tick', () => 0)
watch(refreshTick, () => void refresh())

onMounted(refresh)

const crudModal = ref<{
  open: (kind: 'fund' | 'budget' | 'goal', options?: unknown) => void
} | null>(null)

const openCrud = (budget?: IBudgetUsage) => {
  crudModal.value?.open(
    'budget',
    budget
      ? {
          id: budget.budgetId,
          initial: {
            category: budget.category,
            amountInput: String(budget.amount),
          },
        }
      : {},
  )
}

/**
 * Pakai saran: membuka form yang sama dengan kategori dan nominal sudah terisi.
 *
 * Sengaja TANPA `id`, supaya modusnya tetap BUAT anggaran baru — memberi `id`
 * akan berubah jadi mengubah anggaran yang sudah ada, padahal saran hanya
 * berlaku untuk kategori yang belum punya anggaran.
 */
const applySuggestion = (s: IBudgetSuggestion) => {
  crudModal.value?.open('budget', {
    initial: {
      category: s.category,
      amountInput: String(s.average),
    },
  })
}

/**
 * Label periode diambil dari `budgets/usage`, BUKAN dari `metrics`.
 *
 * `metrics.period` memakai siklus gajian (28 Nov – 28 Des), jadi memakainya
 * membuat layar Anggaran menulis "November 2026" padahal menampilkan anggaran
 * Desember. Anggaran selalu kalender, jadi labelnya harus dari sumber yang sama
 * dengan daftar anggarannya — supaya label dan isi tidak pernah berbeda bulan.
 */
const periodLabel = computed(() => {
  const p = budgetPeriod.value
  if (!p) return '—'
  return new Date(p.start).toLocaleDateString('id-ID', {
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  })
})

// Label dari satu sumber (constants/categories). Dulu peta lokal ini punya
// `snack: 'Jajan'` yang bertabrakan dengan `cafe: 'Jajan'` — dua kategori
// berbeda tampil dengan nama yang sama.
const categoryLabel = (category: string) => categoryName(category) || category
</script>
