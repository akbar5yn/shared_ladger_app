<template>
  <!-- Arus kas lintas SEMUA akun, dari Financial Calculator di server.
       Sengaja bukan per-akun — tampilan per-akun pernah menampilkan Rp0
       padahal ada pemasukan di akun lain, sehingga dua panel di layar yang
       sama saling bertentangan (dokumen §3: hindari metrik duplikat). -->
  <section class="flex flex-col gap-3">
    <div class="flex items-center justify-between">
      <div class="min-w-0">
        <p
          class="text-sm font-medium"
          :class="ui.isDark ? 'text-slate-400' : 'text-gray-400'">
          Arus Kas
        </p>
        <!--
          Lingkup ditulis: arus kas SEMUA akun sejak gajian terakhir, bukan
          saldo satu rekening dan bukan bulan kalender.

          Periode mengikuti SIKLUS GAJIAN, bukan bulan. Gajian tgl 28 membuat
          bulan kalender menampilkan pemasukan 0 selama tanggal 1–27, sehingga
          arus kas tampak minus tanpa ada yang salah dengan belanja.
        -->
        <p class="text-[10px] mt-0.5" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
          Semua akun · sejak gajian terakhir
        </p>
      </div>
      <span class="text-sm" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
        {{ periodLabel }}
      </span>
    </div>

    <!-- Belum cukup data: jangan menampilkan nol seolah itu fakta. -->
    <div
      v-if="!hasSufficientData"
      class="rounded-2xl p-4 text-sm leading-relaxed"
      :class="ui.isDark ? 'bg-slate-800/60 text-slate-300' : 'bg-slate-50 text-slate-600'">
      <p class="font-bold mb-1">Belum cukup data untuk periode ini</p>
      <p>
        Catat pemasukan dan pengeluaran terlebih dahulu.
        <template v-if="missingData.length">Yang masih kurang: {{ missingData.join(', ') }}.</template>
      </p>
    </div>

    <template v-else>
      <div
        class="rounded-2xl p-4 flex items-end justify-between gap-3"
        :class="ui.isDark ? 'bg-slate-800/60' : 'bg-slate-50'">
        <div>
          <p class="text-sm" :class="ui.isDark ? 'text-slate-400' : 'text-gray-500'">
            Arus kas bersih
          </p>
          <p
            class="text-2xl font-black"
            :class="isDeficit ? 'text-rose-500' : 'text-emerald-500'">
            {{ signed(metrics?.netCashFlow) }}
          </p>
        </div>
        <div class="text-right">
          <p class="text-sm" :class="ui.isDark ? 'text-slate-400' : 'text-gray-500'">
            Saving rate
          </p>
          <p class="text-lg font-black" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
            {{ savingRateLabel }}
          </p>
        </div>
      </div>

      <div class="grid grid-cols-2 gap-3">
        <div
          class="rounded-2xl p-3"
          :class="ui.isDark ? 'bg-slate-800/40' : 'bg-white border border-slate-200'">
          <p class="text-xs" :class="ui.isDark ? 'text-slate-400' : 'text-gray-500'">Masuk</p>
          <p class="text-base font-bold text-emerald-500">
            {{ transactionStore.formatIDR(metrics?.income) }}
          </p>
        </div>
        <div
          class="rounded-2xl p-3"
          :class="ui.isDark ? 'bg-slate-800/40' : 'bg-white border border-slate-200'">
          <p class="text-xs" :class="ui.isDark ? 'text-slate-400' : 'text-gray-500'">Keluar</p>
          <p class="text-base font-bold text-rose-500">
            {{ transactionStore.formatIDR(metrics?.expenses) }}
          </p>
        </div>
      </div>

      <!-- Status budget (ringkasan). Rincian per kategori di halaman Perencanaan.
           Persentase di sini AGREGAT, jadi ia bisa terlihat aman walau satu
           kategori sudah lewat batas (mis. Makan 150%, Transport 20% -> total
           85%). Karena itu, bila ada kategori yang melewati anggaran, itu
           dinyatakan terpisah — bukan disembunyikan di balik rata-rata. -->
      <div
        v-if="hasBudget"
        class="rounded-2xl p-3 flex flex-col gap-2"
        :class="ui.isDark ? 'bg-slate-800/40' : 'bg-white border border-slate-200'">
        <div class="flex items-center justify-between">
          <div class="min-w-0">
            <p class="text-xs" :class="ui.isDark ? 'text-slate-400' : 'text-gray-500'">
              Pemakaian anggaran
            </p>
            <!--
              Dasar perhitungan ditulis, karena inilah pertanyaan yang muncul:
              "pemakaian budget itu dari perhitungan apa?".
              Pembilang = pengeluaran pada kategori yang PUNYA anggaran saja;
              bukan seluruh pengeluaran.
            -->
            <p class="text-[10px] leading-relaxed" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
              Hanya kategori yang dianggarkan, bukan semua pengeluaran
            </p>
            <p class="text-sm font-bold mt-0.5" :class="overBudget ? 'text-rose-500' : 'text-emerald-500'">
              {{ transactionStore.formatIDR(metrics?.totalBudgetExpense) }}
              dari {{ transactionStore.formatIDR(metrics?.totalBudgetAmount) }}
            </p>
          </div>
          <p class="text-lg font-black shrink-0" :class="overBudget ? 'text-rose-500' : 'text-emerald-500'">
            {{ Math.round(metrics?.budgetUsagePercent ?? 0) }}%
          </p>
        </div>

        <!-- Kategori yang melewati batas disebut namanya, supaya user tahu
             harus memperbaiki apa tanpa membuka halaman lain. -->
        <p
          v-if="overBudgetCategories.length"
          class="text-[11px] font-bold text-rose-500 leading-relaxed">
          {{ overBudgetCategories.length }} kategori melewati anggaran:
          {{ overBudgetCategories.map((b) => categoryLabel(b.category)).join(', ') }}
        </p>
      </div>
      <p v-else class="text-sm" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
        Belum ada budget untuk periode ini.
      </p>
    </template>
  </section>
</template>

<script setup lang="ts">
import { useUIStore } from '~/stores/ui'
import { useTransactionStore } from '~/stores/useTransactionStore'
import { useAdvisor } from '~/composables/useAdvisor'
import { useManualTransaction } from '~/composables/useManualTransaction'

const ui = useUIStore()
const transactionStore = useTransactionStore()

const { metrics, budgets, hasSufficientData, missingData, refresh } = useAdvisor()
const { EXPENSE_CATEGORIES } = useManualTransaction()

// Satu-satunya tempat data advisor dimuat di halaman ini.
onMounted(refresh)

const isDeficit = computed(() => (metrics.value?.netCashFlow ?? 0) < 0)
const overBudget = computed(() => (metrics.value?.budgetUsagePercent ?? 0) > 100)

// Kategori yang benar-benar melewati batas. Dipakai untuk menyebut masalah
// yang bisa tersembunyi di balik rata-rata agregat.
const overBudgetCategories = computed(() =>
  (budgets.value ?? []).filter((b) => b.usagePercent !== null && b.usagePercent > 100),
)

const categoryLabel = (value: string) =>
  EXPENSE_CATEGORIES.find((c) => c.value === value)?.label ?? value

const hasBudget = computed(() => {
  const v = metrics.value?.budgetUsagePercent
  return v !== null && v !== undefined
})

// null berarti tidak bisa dihitung, bukan nol.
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
  if (!p) return '-'

  // Rentang tanggal, bukan nama satu bulan: periode mengikuti siklus gajian
  // (mis. 28 Nov – 27 Des), sehingga menulis "November 2026" akan menyesatkan
  // — mayoritas isinya justru Desember.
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
