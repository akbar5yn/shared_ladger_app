<template>
  <section class="flex flex-col gap-4">
    <!-- ===== HERO =====
         Hanya ditampilkan bila ada UTANG.
         Tanpa utang, "Kekayaan Bersih" = "Total Uang" persis, sehingga
         menampilkannya berarti mengulang angka yang sudah ada di kartu
         paling atas Beranda (dokumen §3: hindari metrik duplikat). Dengan
         utang, angkanya benar-benar berbeda dan layak punya tempat sendiri. -->
    <div
      v-if="hasLiabilities"
      class="rounded-3xl p-5 border"
      :class="ui.isDark
        ? 'bg-gradient-to-br from-slate-800 to-slate-900 border-amber-500/20'
        : 'bg-gradient-to-br from-white to-slate-50 border-amber-200/60'">
      <div class="flex items-center justify-between mb-1">
        <p
          class="text-[10px] uppercase tracking-[0.2em] font-black"
          :class="ui.isDark ? 'text-amber-400' : 'text-amber-600'">
          Kekayaan Bersih
        </p>
        <span v-if="isLoading" class="text-xs text-slate-400">memuat…</span>
      </div>

      <!-- Gagal memuat: jangan menampilkan Rp0 seolah saldo nol. -->
      <div
        v-if="error"
        class="rounded-xl p-2 text-sm mb-2"
        :class="ui.isDark ? 'bg-rose-500/10 text-rose-300' : 'bg-rose-50 text-rose-600'">
        {{ error }}
      </div>

      <h2
        class="text-4xl font-black leading-none tracking-tight"
        :class="ui.isDark ? 'text-white' : 'text-slate-900'">
        {{ transactionStore.formatIDR(netWorth) }}
      </h2>

      <!-- Komposisi: aset dan utang, supaya selisihnya bisa ditelusuri. -->
      <div
        class="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-sm"
        :class="ui.isDark ? 'text-slate-400' : 'text-gray-500'">
        <span>Aset {{ transactionStore.formatIDR(summary?.totalAccountBalance ?? 0) }}</span>
        <span>Utang {{ transactionStore.formatIDR(summary?.totalLiabilities ?? 0) }}</span>
      </div>

      <!--
        Progres ke target kekayaan disembunyikan (The Money Buffer).
        Fokus Beranda bergeser dari "kejar target 100 juta" ke "apakah uang
        cukup sampai gajian". Datanya tidak dihapus: `goal` tetap tersedia di
        useNetWorth, blok ini tinggal dihidupkan lagi bila fitur tujuan
        dikembalikan.
      -->
      <div v-if="goal && showGoalTarget" class="mt-4">
        <div class="flex justify-between items-end text-sm mb-1.5">
          <span class="font-bold" :class="ui.isDark ? 'text-slate-300' : 'text-slate-700'">
            Target {{ transactionStore.formatIDR(goal.target) }}
          </span>
          <span class="font-black text-amber-500">
            {{ goal.progressPercent === null ? '—' : `${goal.progressPercent}%` }}
          </span>
        </div>

        <div class="w-full h-2.5 rounded-full overflow-hidden" :class="ui.isDark ? 'bg-slate-900' : 'bg-slate-200'">
          <div
            class="h-full rounded-full bg-amber-400 transition-all duration-700"
            :style="{ width: `${Math.min(Math.max(goal.progressPercent ?? 0, 0), 100)}%` }" />
        </div>

        <!-- Hanya "Sisa" yang ditampilkan. "Terkumpul" selalu sama dengan
             angka hero di atas (keduanya = Financial Net Worth), jadi
             menampilkannya hanya mengulang angka yang sama (dokumen §3). -->
        <div class="flex justify-end text-sm mt-1.5" :class="ui.isDark ? 'text-slate-400' : 'text-gray-500'">
          <span>Sisa {{ transactionStore.formatIDR(goal.remaining) }}</span>
        </div>
      </div>
    </div>

    <!-- ===== Ringkasan dana =====
         Hanya ringkasan di sini (dokumen §3: "Fund allocation summary").
         Rincian per fund ada di halaman Dana supaya tidak duplikat. -->
    <button
      type="button"
      class="rounded-2xl p-4 border flex items-center justify-between gap-3 text-left active:scale-[0.99] transition"
      :class="ui.isDark ? 'bg-slate-800/40 border-slate-700' : 'bg-white border-slate-200'"
      @click="goPlanning">
      <div class="min-w-0">
        <p class="text-sm font-bold" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
          Uang yang dilindungi
        </p>
        <p class="text-[11px] truncate" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
          {{ protectedFunds.length }} dana terlindungi
          {{ transactionStore.formatIDR(protectedTotal) }}
        </p>
      </div>
      <UIcon name="i-heroicons-chevron-right" class="text-slate-400 shrink-0" />
    </button>
  </section>
</template>

<script setup lang="ts">
import { useUIStore } from '~/stores/ui'
import { useTransactionStore } from '~/stores/useTransactionStore'
import { useNetWorth } from '~/composables/useNetWorth'

const ui = useUIStore()
const transactionStore = useTransactionStore()

/**
 * Set false untuk menyembunyikan target kekayaan dari Beranda tanpa menghapus
 * data atau kode. Goal adalah konsep lama yang akan dikembalikan setelah
 * fondasi The Money Buffer solid.
 */
const showGoalTarget = false

const { summary, isLoading, error, funds, netWorth, goal, refresh } =
  useNetWorth()

// Tanpa utang, "Kekayaan Bersih" identik dengan "Total Uang" di kartu atas.
const hasLiabilities = computed(() => (summary.value?.totalLiabilities ?? 0) > 0)

// Ringkasan dana diarahkan ke konsep Protected Money, bukan "tujuan".
// Yang ditampilkan hanya dana yang memang terlindungi, karena itulah yang
// memengaruhi angka "Bisa dipakai" di Beranda.
const protectedFunds = computed(() => funds.value.filter((f) => f.isProtected))
const protectedTotal = computed(() =>
  protectedFunds.value.reduce((sum, f) => sum + f.allocatedBalance, 0),
)

// Konten halaman sudah ter-mount, jadi muat langsung (bukan menunggu drawer).
onMounted(refresh)

const router = useRouter()
const goPlanning = () => {
  void router.push('/planning')
}
</script>
