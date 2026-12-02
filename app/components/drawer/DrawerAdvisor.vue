<template>
  <!-- Panel Advisor untuk halaman /advisor.
       Metrik arus kas ada di Beranda (MonthlyFlow), dan rincian dana serta
       anggaran ada di halaman Dana — di sini hanya yang benar-benar milik
       advisor: rekomendasi, cakupan dana darurat, dan batasan (dokumen §3). -->
  <section class="flex flex-col gap-4">
    <div class="flex items-center justify-between">
      <div>
        <p
          class="text-sm font-medium"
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

    <!--
      Belum cukup data untuk periode BERJALAN.

      Penting: banner ini TIDAK boleh menyembunyikan rekomendasi yang sudah
      ada. Periode berjalan sering belum punya transaksi (mis. baru tanggal 1),
      sementara rekomendasi dari periode sebelumnya masih berlaku sampai akhir
      bulan berikutnya. Dulu seluruh daftar disembunyikan, sehingga user
      melihat "Belum cukup data" padahal API mengembalikan dua rekomendasi
      aktif — persis keluhan "di mana rekomendasinya".
    -->
    <div
      v-if="!hasSufficientData && !recommendations.length"
      class="rounded-2xl p-4 text-sm leading-relaxed"
      :class="ui.isDark ? 'bg-slate-800/60 text-slate-300' : 'bg-slate-50 text-slate-600'">
      <p class="font-bold mb-1">Belum cukup data untuk analisis ini</p>
      <p>
        Catat pemasukan dan pengeluaran terlebih dahulu.
        <template v-if="missingData.length">
          Yang masih kurang: {{ missingData.join(', ').trim() }}.
        </template>
      </p>
    </div>

    <div
      v-else-if="!hasSufficientData && recommendations.length"
      class="rounded-2xl p-3 text-[11px] leading-relaxed"
      :class="ui.isDark ? 'bg-slate-800/60 text-slate-400' : 'bg-slate-50 text-gray-500'">
      Periode ini belum punya catatan baru. Rekomendasi di bawah berasal dari
      data yang sudah tercatat dan masih berlaku.
    </div>

    <!--
      Cakupan dana darurat.

      Saat uang tidak cukup sampai pemasukan berikutnya, angka ini tetap
      ditampilkan sebagai FAKTA tetapi tanpa penilaian "kurang". Menyuruh
      menabung ketika uang tidak cukup sampai gajian tidak berguna dan
      terasa merendahkan — aturan advisor-nya pun ditahan di server.
    -->
    <div
      v-if="hasSufficientData || metrics?.emergencyCoverageMonths !== null"
      class="rounded-2xl p-4 flex items-center justify-between"
      :class="ui.isDark ? 'bg-slate-800/60' : 'bg-slate-50'">
      <div class="min-w-0">
        <p class="text-sm" :class="ui.isDark ? 'text-slate-400' : 'text-gray-500'">
          Cakupan dana darurat
        </p>
        <p class="text-xs mt-0.5" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
          {{ transactionStore.formatIDR(metrics?.emergencyFundBalance) }} teralokasikan
        </p>
        <p
          v-if="holdSavingsAdvice"
          class="text-[11px] mt-1 leading-relaxed"
          :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
          Target belum dinilai — utamakan cukup sampai pemasukan berikutnya dulu.
        </p>
      </div>
      <p
        class="text-lg font-black shrink-0"
        :class="holdSavingsAdvice
          ? (ui.isDark ? 'text-slate-300' : 'text-slate-500')
          : coverageOk ? 'text-emerald-500' : 'text-amber-500'">
        {{ coverageLabel }}
      </p>
    </div>

    <!-- Daftar rekomendasi.
         Judul section dibuat eksplisit supaya user tahu ini hasil analisis,
         bukan hiasan — keluhan awalnya "di mana rekomendasinya". -->
    <div class="flex items-center justify-between gap-2 mt-1">
      <p
        class="text-sm font-medium"
        :class="ui.isDark ? 'text-slate-400' : 'text-gray-400'">
        Hasil Analisis{{ activeCount ? ` (${activeCount})` : '' }}
      </p>

      <!--
        Rekomendasi yang diabaikan/diselesaikan TIDAK boleh hilang selamanya.
        Statusnya tetap di server; yang berubah hanya filternya. Tanpa sakelar
        ini, menekan "Abaikan" menghapus barisnya dan user tidak bisa
        membacanya lagi.
      -->
      <button
        type="button"
        class="text-[11px] font-medium active:opacity-60"
        :class="showAll ? 'text-amber-500' : muted"
        @click="toggleShowAll">
        {{ showAll ? 'Hanya yang aktif' : 'Tampilkan yang sudah diputuskan' }}
      </button>
    </div>

      <div v-if="recommendations.length" class="flex flex-col gap-2">
        <div
          v-for="rec in recommendations" :key="rec.id"
          class="rounded-2xl p-3 border flex flex-col gap-2"
          :class="[
            ui.isDark ? 'bg-slate-800/40 border-slate-700' : 'bg-white border-slate-200',
            rec.status !== 'ACTIVE' ? 'opacity-70' : '',
          ]">
          <div class="flex items-start justify-between gap-2">
            <p class="text-sm font-bold" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
              {{ rec.title }}
            </p>
            <!--
              Baris non-aktif diberi label status, bukan disembunyikan: user
              perlu tahu bahwa yang dilihatnya sudah diputuskan, bukan temuan
              baru yang masih perlu ditindak.
            -->
            <span
              v-if="rec.status !== 'ACTIVE'"
              class="text-[10px] font-medium px-2 py-0.5 rounded-full shrink-0"
              :class="ui.isDark ? 'bg-slate-700 text-slate-300' : 'bg-slate-100 text-slate-500'">
              {{ statusLabel(rec.status) }}
            </span>
            <span
              v-else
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
               karena user tidak tahu harus berbuat apa setelah membacanya.
               Tombol hanya muncul bila tujuannya memang ada; sebelumnya ia
               bergantung pada `suggestedAction` saja, sehingga rule tanpa
               rute tetap menampilkan tombol yang tidak melakukan apa pun. -->
          <button
            v-if="actionFor(rec)"
            type="button"
            class="w-full py-2 rounded-xl text-sm font-bold text-amber-500 active:scale-95 transition text-left px-1"
            :class="ui.isDark ? 'bg-amber-500/10' : 'bg-amber-50'"
            @click="goToAction(rec)">
            {{ actionFor(rec)!.label }} →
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
  showAll,
  refresh,
  evaluate,
  toggleShowAll,
  dismiss,
  complete,
} = useAdvisor()

// Jumlah yang masih perlu ditindak. Yang sudah diputuskan tidak dihitung,
// supaya angka di judul tetap berarti walau daftarnya dilebarkan.
const activeCount = computed(
  () => recommendations.value.filter((r) => r.status === 'ACTIVE').length,
)

// Label status untuk baris yang sudah diputuskan.
const statusLabel = (status: string) => {
  const map: Record<string, string> = {
    DISMISSED: 'Diabaikan',
    COMPLETED: 'Selesai',
    EXPIRED: 'Kedaluwarsa',
  }
  return map[status] ?? status
}

// Peran warna teks kedua; dipakai sakelar saat tidak aktif.
const muted = computed(() => (ui.isDark ? 'text-slate-500' : 'text-gray-400'))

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

/**
 * Apakah saran menabung sedang ditahan.
 *
 * Server menahan ADV-003 saat survival BERISIKO. UI harus menyatakan hal yang
 * sama, supaya tidak ada angka "kurang" yang menempel pada saran yang sengaja
 * belum diberikan. Status survival dibaca dari rekomendasi yang ada, bukan
 * dihitung ulang di sini.
 */
const holdSavingsAdvice = computed(
  () => recommendations.value.some((r) => r.ruleCode === 'ADV-005'),
)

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

  // ADV-005: sisa uang yang diproyeksikan pada akhir periode (boleh minus).
  const predicted = num('predictedEndBalance')
  const days = num('daysRemaining')
  if (predicted !== null) {
    parts.push(`perkiraan sisa ${transactionStore.formatIDR(predicted)}`)
    if (days !== null) parts.push(`${days} hari lagi`)
  }

  // ADV-004: laju per hari, bukan total, karena periode berjalan bisa sebagian.
  const currentRate = num('currentDailyRate')
  const baselineRate = num('baselineDailyRate')
  if (currentRate !== null && baselineRate !== null) {
    parts.push(`sekarang ${transactionStore.formatIDR(currentRate)}/hari`)
    parts.push(`biasanya ${transactionStore.formatIDR(baselineRate)}/hari`)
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
  // Uang tidak cukup sampai pemasukan berikutnya -> tinjau pengeluaran.
  'ADV-005': { path: '/transactions', label: 'Tinjau pengeluaran' },
  // Variabel naik vs kebiasaan -> lihat transaksi per kategori.
  'ADV-004': { path: '/transactions', label: 'Lihat kategori yang naik' },
  // Dana darurat kurang -> kelola alokasi dana.
  'ADV-003': { path: '/planning', label: 'Atur alokasi dana' },
  // Arus kas negatif -> lihat transaksi untuk meninjau pengeluaran.
  'ADV-001': { path: '/transactions', label: 'Tinjau transaksi' },
  // Anggaran terlampaui -> kelola anggaran.
  'ADV-002': { path: '/planning', label: 'Kelola anggaran' },
}

const actionFor = (rec: IAdvisorRecommendation) =>
  ACTION_ROUTES[rec.ruleCode] ?? null

const goToAction = (rec: IAdvisorRecommendation) => {
  const target = actionFor(rec)
  if (!target) return
  void router.push(target.path)
}

// evaluationLabel / evaluationClass dihapus bersama panel "Riwayat Evaluasi":
// keduanya hanya menerjemahkan status mesin (MATCHED/SKIPPED) untuk user.
</script>
