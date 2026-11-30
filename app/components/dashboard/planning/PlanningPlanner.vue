<template>
  <!-- Rencana Keuangan (Goal-Based Auto Budget Planner).
       Semua angka di sini adalah HASIL HITUNGAN server, bukan data tersimpan.
       Tidak ada tombol yang mengubah anggaran/alokasi: sesuai spesifikasi,
       planner hanya menyarankan sampai user menyetujui. -->
  <section class="flex flex-col gap-3">
    <div class="flex items-center justify-between">
      <p
        class="text-sm uppercase tracking-widest font-bold"
        :class="ui.isDark ? 'text-slate-400' : 'text-gray-400'">
        Rencana Keuangan
      </p>
      <button
        v-if="plan"
        type="button"
        class="px-2.5 py-1 rounded-lg text-[11px] font-bold active:scale-95 transition"
        :class="ui.isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'"
        @click="backToList">
        Kembali
      </button>
    </div>

    <!-- Daftar goal: ringkasan mana yang layak dan mana yang belum. -->
    <template v-if="!plan">
      <div v-if="isLoading" class="flex flex-col gap-2">
        <div
          v-for="i in 2" :key="i"
          class="h-16 rounded-xl animate-pulse"
          :class="ui.isDark ? 'bg-slate-800/60' : 'bg-slate-100'" />
      </div>

      <p
v-else-if="!summaries.length" class="py-6 text-center text-sm"
        :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
        Belum ada tujuan keuangan. Tambahkan satu di tab Tujuan untuk melihat rencananya.
      </p>

      <ul v-else class="flex flex-col gap-2">
        <li
          v-for="g in summaries" :key="g.id"
          class="rounded-2xl border overflow-hidden"
          :class="ui.isDark ? 'bg-slate-800/40 border-slate-700' : 'bg-white border-slate-200'">
          <button
            type="button"
            class="w-full p-3 flex flex-col gap-2 text-left active:scale-[0.99] transition"
            @click="openPlan(g.id)">
            <div class="flex items-center justify-between gap-2">
              <p class="text-sm font-bold truncate" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
                {{ g.name }}
              </p>
              <span
                class="text-[10px] font-black px-2 py-0.5 rounded-full shrink-0"
                :class="g.isAchievable ? 'bg-emerald-500/15 text-emerald-500' : 'bg-rose-500/15 text-rose-500'">
                {{ g.isAchievable ? 'Layak' : 'Belum layak' }}
              </span>
            </div>

            <div
class="flex justify-between text-[11px]"
              :class="ui.isDark ? 'text-slate-400' : 'text-gray-500'">
              <span>{{ transactionStore.formatIDR(g.currentAmount) }} / {{ transactionStore.formatIDR(g.targetAmount) }}</span>
              <span>butuh {{ transactionStore.formatIDR(g.requiredMonthlySaving) }}/bln</span>
            </div>
          </button>
        </li>
      </ul>
    </template>

    <!-- Detail rencana satu goal. -->
    <template v-else>
      <div
v-if="isPlanLoading" class="py-8 text-center text-sm"
        :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
        Menghitung rencana…
      </div>

      <template v-else>
        <!-- Status: satu kalimat jelas, bukan sekadar warna. -->
        <div
          class="rounded-2xl p-4 flex flex-col gap-1"
          :class="statusBoxClass">
          <p class="text-sm font-bold">{{ feasibilityLabel(plan.feasibility.status) }}</p>
          <p
            v-for="(r, i) in plan.feasibility.reasons" :key="i"
            class="text-[11px] leading-relaxed opacity-90">
            {{ r }}
          </p>
          <p v-if="!plan.feasibility.reasons.length" class="text-[11px] leading-relaxed opacity-90">
            Dengan surplus sekarang, target ini bisa dicapai tepat waktu.
          </p>
        </div>

        <!-- Angka kunci: aktual vs proyeksi, dipisah agar tidak tertukar. -->
        <div class="grid grid-cols-2 gap-2">
          <div class="rounded-xl p-3" :class="cardClass">
            <p class="text-[10px] uppercase font-bold" :class="mutedClass">Butuh / bulan</p>
            <p class="text-sm font-bold" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
              {{ transactionStore.formatIDR(plan.projection.requiredMonthlySaving) }}
            </p>
          </div>
          <div class="rounded-xl p-3" :class="cardClass">
            <p class="text-[10px] uppercase font-bold" :class="mutedClass">Surplus sekarang</p>
            <p
class="text-sm font-bold"
              :class="plan.projection.currentMonthlySurplus > 0 ? 'text-emerald-500' : 'text-rose-500'">
              {{ transactionStore.formatIDR(plan.projection.currentMonthlySurplus) }}
            </p>
          </div>
        </div>

        <!-- Tenggat alternatif: ini inti "jangan hanya menampilkan angka". -->
        <div v-if="plan.feasibility.alternativeDeadlines.length" class="flex flex-col gap-1.5">
          <p class="text-xs font-bold" :class="ui.isDark ? 'text-slate-300' : 'text-slate-600'">
            Tenggat yang realistis
          </p>
          <div
            v-for="opt in plan.feasibility.alternativeDeadlines" :key="opt.months"
            class="rounded-xl px-3 py-2 flex items-center justify-between text-[11px]"
            :class="cardClass">
            <span :class="ui.isDark ? 'text-slate-300' : 'text-slate-600'">
              {{ formatDate(opt.date) }} · {{ opt.months }} bulan
            </span>
            <span class="font-bold" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
              {{ transactionStore.formatIDR(opt.requiredMonthlySaving) }}/bln
            </span>
          </div>
        </div>

        <!-- Optimasi kategori fleksibel. Kebutuhan pokok tidak pernah muncul. -->
        <div v-if="plan.feasibility.categoryOptimizations.length" class="flex flex-col gap-1.5">
          <p class="text-xs font-bold" :class="ui.isDark ? 'text-slate-300' : 'text-slate-600'">
            Ruang yang bisa dihemat
          </p>
          <div
            v-for="o in plan.feasibility.categoryOptimizations" :key="o.category"
            class="rounded-xl px-3 py-2 flex items-center justify-between text-[11px]"
            :class="cardClass">
            <span :class="ui.isDark ? 'text-slate-300' : 'text-slate-600'">
              {{ categoryLabel(o.category) }}
            </span>
            <span class="font-bold text-amber-500">
              −{{ transactionStore.formatIDR(o.suggestedReduction) }}
            </span>
          </div>
        </div>

        <!-- Simulasi pendapatan: alternatif bila penghematan belum cukup. -->
        <div
          v-if="plan.feasibility.additionalIncomeNeeded"
          class="rounded-xl px-3 py-2 text-[11px] leading-relaxed"
          :class="ui.isDark ? 'bg-indigo-500/10 text-indigo-300' : 'bg-indigo-50 text-indigo-700'">
          Atau tambah pemasukan
          <span class="font-bold">{{ transactionStore.formatIDR(plan.feasibility.additionalIncomeNeeded) }}</span>/bulan
          agar target tetap tercapai.
        </div>

        <!-- Usulan anggaran: hanya usulan, tanpa tombol terapkan. -->
        <div v-if="plan.recommendation.categories.length" class="flex flex-col gap-1.5">
          <div class="flex items-center justify-between">
            <p class="text-xs font-bold" :class="ui.isDark ? 'text-slate-300' : 'text-slate-600'">
              Usulan anggaran bulanan
            </p>
            <span class="text-[10px]" :class="mutedClass">
              {{ transactionStore.formatIDR(plan.recommendation.totalRecommended) }}
            </span>
          </div>

          <!-- Pilihan per kategori: user mencentang yang disetujui, bukan
               "terapkan semua". Apa yang berubah = apa yang dipilih. -->
          <label
            v-for="c in plan.recommendation.categories" :key="c.category"
            class="rounded-xl px-3 py-2 flex flex-col gap-0.5 cursor-pointer"
            :class="cardClass">
            <div class="flex items-center justify-between text-[11px] gap-2">
              <span class="flex items-center gap-2 min-w-0">
                <input
                  type="checkbox"
                  class="shrink-0 accent-amber-500"
                  :checked="selected.has(c.category)"
                  @change="toggleCategory(c.category)">
                <span class="font-bold truncate" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
                  {{ categoryLabel(c.category) }}
                  <span v-if="c.isEssential" class="text-[9px] font-normal" :class="mutedClass">· pokok</span>
                </span>
              </span>
              <span :class="c.delta < 0 ? 'text-amber-500 font-bold' : (ui.isDark ? 'text-slate-300' : 'text-slate-600')">
                {{ transactionStore.formatIDR(c.recommended) }}
              </span>
            </div>
            <p class="text-[10px] pl-6" :class="mutedClass">{{ c.reason }}</p>
          </label>

          <p
            v-if="plan.recommendation.exceedsCap"
            class="text-[11px] font-bold text-rose-500 leading-relaxed">
            Kebutuhan pokok saja sudah melebihi batas belanja.
          </p>

          <!-- Tombol terapkan: satu-satunya aksi yang menulis data, dan hanya
               aktif bila ada kategori yang dicentang. -->
          <button
            v-if="selected.size"
            type="button"
            class="w-full py-2.5 rounded-xl text-sm font-bold active:scale-[0.98] transition disabled:opacity-50"
            :class="ui.isDark ? 'bg-amber-500 text-slate-950' : 'bg-amber-500 text-white'"
            :disabled="isApplying"
            @click="requestApply">
            {{ isApplying ? 'Menerapkan…' : `Terapkan ${selected.size} kategori` }}
          </button>
        </div>

        <!-- Keterbatasan data: jangan sembunyikan ketidakpastian. -->
        <p
          v-if="allLimitations.length"
          class="text-[11px] leading-relaxed rounded-xl p-3"
          :class="ui.isDark ? 'bg-slate-800/60 text-slate-400' : 'bg-slate-50 text-gray-500'">
          <span class="font-bold">Catatan:</span>
          {{ allLimitations.join(' ') }}
        </p>

        <p class="text-[11px] leading-relaxed" :class="ui.isDark ? 'text-slate-600' : 'text-gray-400'">
          Rencana ini hanya saran. Tidak ada anggaran yang diubah sampai kamu
          mencentang kategori dan menekan Terapkan.
        </p>
      </template>
    </template>
  </section>
</template>

<script setup lang="ts">
import { useUIStore } from '~/stores/ui'
import { useTransactionStore } from '~/stores/useTransactionStore'
import { usePlanner } from '~/composables/usePlanner'
import { useManualTransaction } from '~/composables/useManualTransaction'
import { useNotifier } from '~/composables/useNotifier'

const ui = useUIStore()
const transactionStore = useTransactionStore()
const { EXPENSE_CATEGORIES } = useManualTransaction()
const { notifySuccess, notifyError } = useNotifier()

const {
  summaries,
  plan,
  isLoading,
  isPlanLoading,
  isApplying,
  feasibilityLabel,
  refresh,
  loadPlan,
  clearPlan,
  applyPlan,
} = usePlanner()

onMounted(refresh)

/**
 * Kategori yang dicentang user.
 *
 * Awalnya kosong dengan sengaja: tidak ada yang diterapkan tanpa pilihan
 * eksplisit, dan default "semua tercentang" membuat user menyetujui sesuatu
 * yang belum ia baca.
 */
const selected = ref<Set<string>>(new Set())

const toggleCategory = (category: string) => {
  const next = new Set(selected.value)
  if (next.has(category)) next.delete(category)
  else next.add(category)
  selected.value = next
}

const openPlan = async (goalId: string) => {
  selected.value = new Set()
  await loadPlan(goalId)
}

const backToList = () => {
  selected.value = new Set()
  clearPlan()
}

/**
 * Konfirmasi sebelum menulis.
 *
 * Ini satu-satunya aksi di aplikasi yang mengubah anggaran user, jadi daftar
 * perubahannya ditampilkan lebih dulu — bukan konfirmasi generik "yakin?".
 */
const requestApply = () => {
  const p = plan.value
  if (!p || !selected.value.size) return

  const items = p.recommendation.categories
    .filter((c) => selected.value.has(c.category))
    .map((c) => ({ category: c.category, amount: c.recommended }))

  const lines = p.recommendation.categories
    .filter((c) => selected.value.has(c.category))
    .map((c) => {
      const label = categoryLabel(c.category)
      const from = c.currentBudget === null ? 'belum ada' : transactionStore.formatIDR(c.currentBudget)
      return `${label}: ${from} → ${transactionStore.formatIDR(c.recommended)}`
    })

  ui.openConfirmModal({
    title: 'Terapkan rencana anggaran?',
    description: lines.join('\n'),
    confirmText: 'Terapkan',
    cancelText: 'Batal',
    variant: 'warning',
    icon: 'i-heroicons-adjustments-horizontal',
    onConfirm: async () => {
      try {
        await applyPlan(p.goal.id, items)
        selected.value = new Set()
        notifySuccess('Rencana anggaran diterapkan', 'success')
        await refresh()
      } catch {
        notifyError('Gagal menerapkan rencana', 'error')
      }
    },
  })
}

const categoryLabel = (value: string) =>
  EXPENSE_CATEGORIES.find((c) => c.value === value)?.label ?? value

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  })

const cardClass = computed(() =>
  ui.isDark ? 'bg-slate-800/40' : 'bg-white border border-slate-200',
)
const mutedClass = computed(() => (ui.isDark ? 'text-slate-500' : 'text-gray-400'))

const statusBoxClass = computed(() => {
  const status = plan.value?.feasibility.status
  if (status === 'achievable') {
    return ui.isDark ? 'bg-emerald-500/10 text-emerald-300' : 'bg-emerald-50 text-emerald-700'
  }
  if (status === 'tight') {
    return ui.isDark ? 'bg-amber-500/10 text-amber-300' : 'bg-amber-50 text-amber-800'
  }
  return ui.isDark ? 'bg-rose-500/10 text-rose-300' : 'bg-rose-50 text-rose-700'
})

// Keterbatasan dari server (data) + dari rekomendasi anggaran.
const allLimitations = computed(() => {
  const p = plan.value
  if (!p) return []
  return [...p.limitations, ...p.recommendation.limitations]
})
</script>
