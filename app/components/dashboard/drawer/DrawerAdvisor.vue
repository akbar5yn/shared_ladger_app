<template>
  <!-- Panel Advisor untuk halaman /advisor.
       Metrik arus kas ada di dashboard (MonthlyFlow), target ada di hero
       Kekayaan Bersih, dan rincian budget ada di Perencanaan — di sini hanya
       yang benar-benar milik advisor: rekomendasi, cakupan dana darurat,
       riwayat evaluasi, dan batasan (dokumen §3 Advisor). -->
  <section class="flex flex-col gap-4">
    <div class="flex items-center justify-between">
      <div>
        <p
          class="text-sm uppercase tracking-widest font-bold"
          :class="ui.isDark ? 'text-slate-400' : 'text-gray-400'">
          Rekomendasi
        </p>
        <p class="text-sm" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
          {{ periodLabel }}
        </p>
      </div>
      <button
        type="button"
        class="px-3 py-1.5 rounded-full text-sm font-bold active:scale-95 transition disabled:opacity-60"
        :class="isEvaluating || isLoading
          ? 'bg-slate-200 text-slate-400'
          : ui.isDark ? 'bg-slate-800 text-slate-200' : 'bg-slate-100 text-slate-700'"
        :disabled="isEvaluating || isLoading"
        @click="evaluate">
        {{ isEvaluating ? 'Menganalisis…' : 'Analisis' }}
      </button>
    </div>

    <!-- Error dari server (mis. rate limit 429) ditampilkan apa adanya. -->
    <div
      v-if="error"
      class="rounded-2xl p-3 text-sm"
      :class="ui.isDark ? 'bg-rose-500/10 text-rose-300' : 'bg-rose-50 text-rose-600'">
      {{ error }}
    </div>

    <!-- Hasil analisis terakhir: tanpa ini menekan "Analisis" terasa tidak
         melakukan apa pun ketika tidak ada rekomendasi baru. -->
    <div
      v-if="lastResult"
      class="rounded-2xl p-3 text-sm"
      :class="ui.isDark ? 'bg-slate-800/60 text-slate-300' : 'bg-slate-50 text-slate-600'">
      {{ lastResult }}
    </div>

    <!-- Belum cukup data: jangan pernah bilang "semua aman". -->
    <div
      v-if="!hasSufficientData"
      class="rounded-2xl p-4 text-sm leading-relaxed"
      :class="ui.isDark ? 'bg-slate-800/60 text-slate-300' : 'bg-slate-50 text-slate-600'">
      <p class="font-bold mb-1">Belum cukup data untuk analisis ini</p>
      <p>
        Catat pemasukan dan pengeluaran terlebih dahulu.
        <template v-if="missingData.length">
          Yang masih kurang: {{ missingData.join(', ') }}.
        </template>
      </p>
    </div>

    <template v-else>
      <!-- Cakupan dana darurat: metrik khas advisor. -->
      <div
        class="rounded-2xl p-4 flex items-center justify-between"
        :class="ui.isDark ? 'bg-slate-800/60' : 'bg-slate-50'">
        <div>
          <p class="text-sm" :class="ui.isDark ? 'text-slate-400' : 'text-gray-500'">
            Cakupan dana darurat
          </p>
          <p class="text-xs mt-0.5" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
            {{ transactionStore.formatIDR(metrics?.emergencyFundBalance) }} teralokasikan
          </p>
        </div>
        <p
          class="text-lg font-black"
          :class="coverageOk ? 'text-emerald-500' : 'text-amber-500'">
          {{ coverageLabel }}
        </p>
      </div>

      <!-- Daftar rekomendasi.
           Judul section dibuat eksplisit supaya user tahu ini hasil analisis,
           bukan hiasan — keluhan awalnya "di mana rekomendasinya". -->
      <p
        class="text-sm uppercase tracking-widest font-bold mt-1"
        :class="ui.isDark ? 'text-slate-400' : 'text-gray-400'">
        Hasil Analisis{{ recommendations.length ? ` (${recommendations.length})` : '' }}
      </p>

      <div v-if="recommendations.length" class="flex flex-col gap-2">
        <div
          v-for="rec in recommendations" :key="rec.id"
          class="rounded-2xl p-3 border flex flex-col gap-2"
          :class="ui.isDark ? 'bg-slate-800/40 border-slate-700' : 'bg-white border-slate-200'">
          <div class="flex items-start justify-between gap-2">
            <p class="text-sm font-bold" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
              {{ rec.title }}
            </p>
            <span
              class="text-[10px] font-black px-2 py-0.5 rounded-full shrink-0"
              :class="severityClass(rec.severity)">
              {{ rec.severity }}
            </span>
          </div>

          <!-- Dokumen §3: jelaskan apa yang terdeteksi, mengapa, angka
               pendukung, dan tindakan yang disarankan. -->
          <p class="text-sm leading-relaxed" :class="ui.isDark ? 'text-slate-400' : 'text-gray-600'">
            {{ rec.reason }}
          </p>

          <p
            v-if="rec.suggestedAction"
            class="text-sm leading-relaxed"
            :class="ui.isDark ? 'text-slate-300' : 'text-slate-700'">
            <span class="font-bold">Saran:</span> {{ rec.suggestedAction }}
          </p>

          <!-- Kode rule + masa berlaku: dipindah ke baris kecil paling bawah
               dan TIDAK ditonjolkan. Sebelumnya `ADV-003` tampil sejajar dengan
               penjelasan, sehingga user mengira itu bagian penting. -->
          <div
class="flex flex-wrap gap-x-3 gap-y-1 text-[11px]"
            :class="ui.isDark ? 'text-slate-600' : 'text-gray-400'">
            <span v-if="evidenceSummary(rec)">{{ evidenceSummary(rec) }}</span>
            <span v-if="rec.expiresAt">berlaku sampai {{ formatDate(rec.expiresAt) }}</span>
          </div>

          <!-- Jalan keluar: tanpa ini rekomendasi terasa "tidak ada impact"
               karena user tidak tahu harus berbuat apa setelah membacanya. -->
          <button
            v-if="rec.suggestedAction"
            type="button"
            class="w-full py-2 rounded-xl text-sm font-bold text-amber-500 active:scale-95 transition text-left px-1"
            :class="ui.isDark ? 'bg-amber-500/10' : 'bg-amber-50'"
            @click="goToAction(rec)">
            Lakukan sekarang →
          </button>

          <div class="flex gap-2">
            <button
              type="button"
              class="flex-1 py-2 rounded-xl text-sm font-bold active:scale-95 transition"
              :class="ui.isDark ? 'bg-slate-700 text-slate-100' : 'bg-slate-100 text-slate-700'"
              @click="complete(rec.id)">
              Tandai selesai
            </button>
            <button
              type="button"
              class="flex-1 py-2 rounded-xl text-sm font-bold text-slate-400 active:scale-95 transition"
              @click="dismiss(rec.id)">
              Abaikan
            </button>
          </div>
        </div>
      </div>

      <p v-else class="text-sm" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
        Tidak ada rekomendasi aktif. Jalankan "Analisis" untuk mengevaluasi ulang.
      </p>
    </template>

    <!-- Riwayat evaluasi DISEMBUNYIKAN dari user.
         Isinya kosakata mesin (ADV-003 · v1, MATCHED/SKIPPED) yang tidak
         berarti apa pun bagi user biasa — dilaporkan membingungkan bahkan oleh
         yang menulis kode. Data ini tetap tersimpan dan bisa diperiksa lewat
         API/log bila dibutuhkan untuk audit. -->

    <!-- Batasan: advisor tidak menjalankan transaksi, bukan penasihat profesional. -->
    <p class="text-[11px] leading-relaxed" :class="ui.isDark ? 'text-slate-600' : 'text-gray-400'">
      Advisor menganalisis data yang kamu catat dan tidak menjalankan transaksi apa pun.
      Hasilnya bukan jaminan dan tidak menggantikan penasihat keuangan profesional.
    </p>
  </section>
</template>

<script setup lang="ts">
import { useUIStore } from '~/stores/ui'
import { useTransactionStore } from '~/stores/useTransactionStore'
import { useAdvisor } from '~/composables/useAdvisor'
import type { IAdvisorRecommendation } from '~/services/fund.service'

const ui = useUIStore()
const transactionStore = useTransactionStore()

const {
  metrics,
  recommendations,
  isLoading,
  isEvaluating,
  error,
  lastResult,
  hasSufficientData,
  missingData,
  refresh,
  evaluate,
  dismiss,
  complete,
} = useAdvisor()

// Halaman /advisor hanya memuat komponen ini, jadi ia harus memicu muat
// datanya sendiri (state dipakai bersama, jadi tidak dobel saat dari Beranda).
onMounted(refresh)

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  })

const periodLabel = computed(() => {
  const p = metrics.value?.period
  if (!p) return '—'
  const label = new Date(p.start).toLocaleDateString('id-ID', {
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  })
  return p.isComplete ? label : `${label} · berjalan`
})

// null = tidak bisa dihitung, bukan nol.
const coverageLabel = computed(() => {
  const v = metrics.value?.emergencyCoverageMonths
  return v === null || v === undefined ? 'Belum tersedia' : `${v.toFixed(1)} bulan`
})

const coverageOk = computed(() => (metrics.value?.emergencyCoverageMonths ?? 0) >= 3)

// Angka pendukung langsung dari evidence, supaya rekomendasi bisa dijelaskan.
const evidenceSummary = (rec: IAdvisorRecommendation) => {
  const e = rec.evidence ?? {}
  const parts: string[] = []
  const num = (key: string) => (typeof e[key] === 'number' ? e[key] : null)

  const income = num('income')
  const expenses = num('expenses')
  if (income !== null && expenses !== null) {
    parts.push(`masuk ${transactionStore.formatIDR(income)}`)
    parts.push(`keluar ${transactionStore.formatIDR(expenses)}`)
  }

  const coverage = num('coverageMonths')
  const target = num('targetMonths')
  if (coverage !== null && target !== null) {
    parts.push(`tertutup ${coverage.toFixed(1)} dari ${target} bulan`)
  }

  return parts.join(' · ')
}

const severityClass = (severity: string) => {
  if (severity === 'CRITICAL') return 'bg-rose-500/15 text-rose-500'
  if (severity === 'WARNING') return 'bg-amber-500/15 text-amber-500'
  return 'bg-slate-500/15 text-slate-400'
}

/**
 * Bawa user ke tempat ia bisa bertindak.
 *
 * Rekomendasi tanpa tujuan hanya jadi teks yang dibaca lalu dilupakan — itu
 * sebabnya advisor terasa "tidak ada impact". Pemetaan per rule sengaja
 * eksplisit: kalau rule baru ditambah tanpa tujuan, tombolnya tidak muncul
 * (lebih baik daripada mengarahkan ke halaman yang salah).
 */
const router = useRouter()
const ACTION_ROUTES: Record<string, { path: string; label: string }> = {
  // Dana darurat kurang -> kelola alokasi dana.
  'ADV-003': { path: '/planning', label: 'Atur alokasi dana' },
  // Arus kas negatif -> lihat transaksi untuk meninjau pengeluaran.
  'ADV-001': { path: '/transactions', label: 'Tinjau transaksi' },
  // Anggaran terlampaui -> kelola anggaran.
  'ADV-002': { path: '/planning', label: 'Kelola anggaran' },
}

const goToAction = (rec: IAdvisorRecommendation) => {
  const target = ACTION_ROUTES[rec.ruleCode]
  if (!target) return
  void router.push(target.path)
}

// evaluationLabel / evaluationClass dihapus bersama panel "Riwayat Evaluasi":
// keduanya hanya menerjemahkan status mesin (MATCHED/SKIPPED) untuk user.
</script>
