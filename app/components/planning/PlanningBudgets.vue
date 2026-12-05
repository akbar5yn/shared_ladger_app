<template>
  <section class="flex flex-col gap-3">
    <div class="flex items-center justify-between">
      <p
        class="text-sm font-medium"
        :class="ui.isDark ? 'text-slate-400' : 'text-gray-400'">
        Anggaran
      </p>
      <div class="flex items-center gap-1.5">
        <!--
          Navigasi bulan. Hanya memengaruhi layar Anggaran — arus kas di
          komponen lain tidak ikut berpindah.
        -->
        <button
          type="button"
          class="w-7 h-7 rounded-lg flex items-center justify-center active:scale-95 transition"
          :class="ui.isDark ? 'bg-slate-800 text-slate-300' : 'bg-gray-100 text-gray-600'"
          aria-label="Bulan sebelumnya"
          @click="goPrevious">
          <UIcon name="i-heroicons-chevron-left" class="text-sm" />
        </button>

        <span class="text-sm min-w-[7.5rem] text-center" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
          {{ periodLabel }}
        </span>

        <button
          type="button"
          class="w-7 h-7 rounded-lg flex items-center justify-center active:scale-95 transition disabled:opacity-40"
          :class="ui.isDark ? 'bg-slate-800 text-slate-300' : 'bg-gray-100 text-gray-600'"
          :disabled="!canGoNext"
          aria-label="Bulan berikutnya"
          @click="goNext">
          <UIcon name="i-heroicons-chevron-right" class="text-sm" />
        </button>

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
      Belum ada pengeluaran tercatat untuk periode ini
    </div>

    <!--
      Rincian per kategori: hanya pengeluaran TERVERIFIKASI yang dihitung,
      tidak pernah termasuk notifikasi yang masih menunggu (dokumen §3).

      Baris tanpa anggaran TETAP tampil selama punya riwayat pada periode ini.
      Tanpa itu, membuka bulan yang belum pernah dibuatkan anggarannya
      menghasilkan daftar kosong padahal pengeluarannya tercatat.
    -->
    <ul v-else class="flex flex-col gap-3">
      <li v-for="b in budgets" :key="b.budgetId ?? b.category" class="flex flex-col gap-1">
        <div class="flex justify-between text-sm">
          <span :class="ui.isDark ? 'text-slate-300' : 'text-slate-600'">
            {{ categoryLabel(b.category) }}
          </span>
          <span class="flex items-center gap-2">
            <span
              v-if="b.hasBudget"
              :class="b.isOverBudget ? 'text-rose-500' : 'text-slate-400'">
              {{ b.usagePercent === null ? '—' : `${Math.round(b.usagePercent)}%` }}
            </span>
            <span
              v-else
              class="text-[11px]"
              :class="ui.isDark ? 'text-slate-600' : 'text-gray-400'">
              belum ada anggaran
            </span>
            <button
              type="button"
              class="w-6 h-6 rounded-md flex items-center justify-center active:scale-90 transition"
              :class="ui.isDark ? 'bg-slate-800 text-slate-300' : 'bg-gray-100 text-slate-600'"
              :aria-label="b.hasBudget ? 'Ubah anggaran' : 'Buat anggaran'"
              @click="openCrud(b)">
              <UIcon
                :name="b.hasBudget ? 'i-heroicons-pencil' : 'i-heroicons-plus'"
                class="text-[10px]" />
            </button>
          </span>
        </div>

        <div
class="flex justify-between text-sm"
          :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
          <span v-if="b.hasBudget">
            {{ transactionStore.formatIDR(b.spent) }} / {{ transactionStore.formatIDR(b.amount) }}
          </span>
          <span v-else>
            {{ transactionStore.formatIDR(b.spent) }} terpakai
            <template v-if="suggestedFor(b.category)">
              · saran {{ transactionStore.formatIDR(suggestedFor(b.category)!.average) }}
            </template>
          </span>

          <span v-if="b.hasBudget && b.usagePercent !== null">
            {{ b.isOverBudget ? 'melebihi' : 'sisa' }}
            {{ transactionStore.formatIDR(Math.abs(b.amount - b.spent)) }}
          </span>
          <span
            v-else-if="!b.hasBudget && suggestedFor(b.category)"
            class="text-[11px]">
            {{ suggestedFor(b.category)!.monthsWithData }} bulan data
          </span>
        </div>

        <!--
          Perbandingan terpakai dengan bulan sebelumnya.
          Kosong bila bulan sebelumnya tidak punya anggaran untuk kategori
          ini — membandingkan dengan nol akan menghasilkan angka yang menyesatkan.
        -->
        <p
          v-if="spentDelta(b.category) !== null"
          class="text-[11px] figure"
          :class="spentDelta(b.category)! > 0
            ? (ui.isDark ? 'text-rose-400' : 'text-rose-600')
            : (ui.isDark ? 'text-emerald-400' : 'text-emerald-600')">
          {{ spentDelta(b.category)! > 0 ? 'lebih banyak' : 'lebih sedikit' }}
          {{ transactionStore.formatIDR(Math.abs(spentDelta(b.category)!)) }}
          dari bulan lalu
        </p>

        <!--
          Bar.

          Dengan anggaran: pemakaian terhadap anggaran (aksen) — inilah yang
          menjawab "sisa berapa".

          Tanpa anggaran: porsi terhadap total terpakai periode ini (netral).
          Tidak ada anggaran berarti tidak ada target untuk diukur, jadi
          memakai warna aksen akan menyiratkan ada yang dilanggar. Warna netral
          menjelaskan bahwa ini sekadar proporsi, bukan capaian.
        -->
        <div
          class="w-full h-1.5 rounded-full overflow-hidden"
          :class="ui.isDark ? 'bg-slate-800' : 'bg-slate-200'">
          <div
            class="h-full rounded-full transition-all duration-700"
            :class="b.hasBudget
              ? (b.isOverBudget ? 'bg-rose-500' : 'bg-amber-400')
              : (ui.isDark ? 'bg-slate-600' : 'bg-slate-400')"
            :style="{ width: `${barWidth(b)}%` }" />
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
      Bar kuning menunjukkan pemakaian anggaran; bar abu-abu menunjukkan
      porsi terhadap total pengeluaran bulan itu.
    </p>

    <PlanningCrudModal ref="crudModal" />
  </section>
</template>

<script setup lang="ts">
import { useUIStore } from '~/stores/ui'
import { useTransactionStore } from '~/stores/useTransactionStore'
import { useAdvisor } from '~/composables/useAdvisor'
import { categoryLabel as categoryName } from '~/constants/categories'
import { jakartaParts } from '~/utils/period'
import PlanningCrudModal from '~/components/planning/PlanningCrudModal.vue'
import type { IBudgetSuggestion, IBudgetUsage } from '~/services/fund.service'

const ui = useUIStore()
const transactionStore = useTransactionStore()

const { budgets, budgetPeriod, budgetSuggestions, budgetMonth, previousBudgets, isLoading, refresh, setBudgetMonth } =
  useAdvisor()

/**
 * Kategori yang belum punya anggaran, diurutkan dari saran terbesar.
 *
 * Difilter terhadap yang SUDAH tampil di daftar utama: server mengembalikan
 * saran untuk kategori tanpa anggaran, sedangkan daftar utama kini juga
 * menampilkan kategori ber-riwayat tanpa anggaran — tanpa saringan ini satu
 * kategori akan muncul dua kali.
 *
 * Disembunyikan saat melihat bulan lampau: saran menjawab "bulan ini harusnya
 * berapa", dan bulan lampau sudah lewat.
 */
const suggestions = computed(() => {
  if (budgetMonth.value) return []
  const listed = new Set(budgets.value.map((b) => b.category))
  return budgetSuggestions.value.filter((s) => !listed.has(s.category))
})

const currentMonth = computed(() => jakartaParts(new Date()))

/** Bulan berikutnya boleh ditekan hanya sampai bulan berjalan. */
const canGoNext = computed(() => {
  if (!budgetMonth.value) return false
  const now = currentMonth.value
  return (
    budgetMonth.value.year < now.year ||
    (budgetMonth.value.year === now.year && budgetMonth.value.month < now.month)
  )
})

const shiftMonth = (delta: number) => {
  const base = budgetMonth.value ?? currentMonth.value
  let month = base.month + delta
  let year = base.year
  while (month < 1) {
    month += 12
    year -= 1
  }
  while (month > 12) {
    month -= 12
    year += 1
  }
  void setBudgetMonth({ month, year })
}

const goPrevious = () => shiftMonth(-1)
const goNext = () => {
  if (canGoNext.value) shiftMonth(1)
}

/**
 * Selisih terpakai terhadap bulan sebelumnya.
 *
 * `null` bila bulan sebelumnya tidak punya anggaran untuk kategori ini.
 * Membandingkan dengan nol akan menghasilkan "lebih banyak Rp X" yang seolah
 * kejadiannya nyata, padahal hanya berarti bulan lalu tidak mencatatnya.
 */
const spentDelta = (category: string): number | null => {
  const now = budgets.value.find((b) => b.category === category)
  const before = previousBudgets.value.find((b) => b.category === category)
  if (!now || !before) return null
  return now.spent - before.spent
}

/**
 * Total terpakai pada periode yang sedang dilihat.
 *
 * `budgets` berisi SEMUA kategori yang punya anggaran ATAU riwayat pada
 * periode ini, jadi jumlahnya adalah total pengeluaran bulan itu. Kategori
 * tanpa pengeluaran menyumbang nol dan tidak merusak totalnya.
 */
const totalSpent = computed(() =>
  budgets.value.reduce((sum, b) => sum + b.spent, 0),
)

/**
 * Lebar bar untuk satu baris, dalam persen.
 *
 * Dengan anggaran: pemakaian terhadap anggaran. Tanpa anggaran: porsi
 * terhadap total terpakai periode ini — tidak ada target, jadi yang bisa
 * ditampilkan hanyalah proporsinya.
 */
const barWidth = (b: IBudgetUsage): number => {
  if (b.hasBudget) return Math.min(b.usagePercent ?? 0, 100)
  const total = totalSpent.value
  if (total <= 0) return 0
  return Math.min((b.spent / total) * 100, 100)
}

const refreshTick = useState<number>('planning_refresh_tick', () => 0)
watch(refreshTick, () => void refresh())

onMounted(refresh)

const crudModal = ref<{
  open: (kind: 'fund' | 'budget' | 'goal', options?: unknown) => void
} | null>(null)

const openCrud = (budget?: IBudgetUsage) => {
  // `budgetId` null berarti baris ini tampil karena riwayatnya, bukan karena
  // anggarannya. Mengirim `id: null` akan berubah jadi mode ubah dengan id
  // kosong, jadi id-nya hanya disertakan bila benar-benar ada.
  const suggested = budget ? suggestedFor(budget.category) : null
  const amount = budget?.amount || suggested?.average || 0

  // Bulan yang sedang dilihat ikut dikirim: tanpa ini modal membuat anggaran
  // untuk bulan BERJALAN, sehingga menekan "Tambah" di November menghasilkan
  // anggaran Desember.
  const viewed = budgetMonth.value ?? currentMonth.value

  crudModal.value?.open(
    'budget',
    {
      ...(budget?.budgetId ? { id: budget.budgetId } : {}),
      month: viewed.month,
      year: viewed.year,
      ...(budget || suggested
        ? {
            initial: {
              category: budget?.category ?? suggested?.category ?? '',
              amountInput: amount > 0 ? String(amount) : '',
            },
          }
        : {}),
    },
  )
}

/** Saran rata-rata untuk satu kategori, bila ada. */
const suggestedFor = (category: string): IBudgetSuggestion | null =>
  budgetSuggestions.value.find((s) => s.category === category) ?? null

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
