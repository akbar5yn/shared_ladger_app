<template>
  <section class="buffer-card">
    <!-- Total uang: satu angka besar, lintas akun. -->
    <div
      class="rounded-3xl border p-5 transition-colors"
      :class="ui.isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-100'"
    >
      <p class="text-[11px] uppercase tracking-wider" :class="muted">
        Total uang
      </p>
      <h1
        class="text-3xl font-bold tracking-tight mt-1"
        :class="ui.isDark ? 'text-white' : 'text-slate-900'"
      >
        {{ money(summary?.totalAssets) }}
      </h1>

      <div class="mt-4 flex flex-col gap-2">
        <!-- Dua angka kecil: hubungan keduanya harus terbaca sekilas. -->
        <div class="flex items-center justify-between">
          <span class="flex items-center gap-2 text-xs" :class="muted">
            <UIcon name="i-heroicons-lock-closed" class="text-base text-emerald-500" />
            Dilindungi
          </span>
          <span class="text-sm font-semibold text-emerald-500">
            {{ money(summary?.protectedMoney) }}
          </span>
        </div>

        <div class="flex items-center justify-between">
          <span class="flex items-center gap-2 text-xs" :class="muted">
            <UIcon name="i-heroicons-wallet" class="text-base text-amber-500" />
            Bisa dipakai
          </span>
          <span class="text-sm font-semibold" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
            {{ money(summary?.spendingMoney) }}
          </span>
        </div>
      </div>

      <p class="mt-3 text-[10px] leading-relaxed" :class="muted">
        Dilindungi tidak ikut dipakai untuk pengeluaran harian. Total uang
        termasuk keduanya.
      </p>
    </div>

    <!-- Status bertahan sampai pemasukan berikutnya. -->
    <div
      class="rounded-3xl border p-5 mt-3"
      :class="ui.isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-100'"
    >
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <p class="text-[11px] uppercase tracking-wider" :class="muted">
            Bertahan sampai gajian
          </p>

          <div class="flex items-center gap-2 mt-1.5">
            <span
              class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold"
              :class="statusClass.badge"
            >
              <UIcon :name="statusClass.icon" class="text-sm" />
              {{ statusClass.label }}
            </span>
            <span v-if="daysText" class="text-[11px]" :class="muted">
              {{ daysText }}
            </span>
          </div>
        </div>
      </div>

      <!-- Penjelasan: alasan lebih dulu, keterbatasan setelahnya. -->
      <p
        v-if="primaryReason"
        class="mt-3 text-xs leading-relaxed"
        :class="ui.isDark ? 'text-slate-200' : 'text-slate-700'"
      >
        {{ primaryReason }}
      </p>

      <div v-if="survival?.dailyLimit !== null && survival?.dailyLimit !== undefined" class="mt-3 flex items-center justify-between">
        <span class="text-[11px]" :class="muted">Saran batas harian</span>
        <span class="text-sm font-semibold" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
          {{ money(survival?.dailyLimit) }}
        </span>
      </div>

      <!--
        Keterbatasan data ditampilkan apa adanya. Ini yang mencegah layar
        seolah-olah berkata "aman" padahal datanya belum cukup.
      -->
      <ul v-if="limitations.length" class="mt-3 flex flex-col gap-1">
        <li
          v-for="(line, i) in limitations"
          :key="i"
          class="text-[11px] leading-relaxed flex gap-1.5"
          :class="muted"
        >
          <span aria-hidden="true">•</span>
          <span>{{ line }}</span>
        </li>
      </ul>

      <button
        v-if="basis || extraReasons.length"
        class="mt-3 text-[11px] font-semibold text-amber-500 active:opacity-60"
        @click="showDetail = !showDetail"
      >
        {{ showDetail ? 'Sembunyikan rincian' : 'Lihat rincian perhitungan' }}
      </button>

      <div v-if="showDetail" class="mt-3 pt-3 border-t" :class="ui.isDark ? 'border-slate-800' : 'border-gray-100'">
        <ul class="flex flex-col gap-1">
          <li
            v-for="(line, i) in extraReasons"
            :key="`r-${i}`"
            class="text-[11px] leading-relaxed"
            :class="muted"
          >
            {{ line }}
          </li>
        </ul>

        <dl v-if="basis" class="mt-2 grid grid-cols-2 gap-y-1 text-[11px]">
          <dt :class="muted">Hari data</dt>
          <dd class="text-right" :class="strong">{{ basis.observedDays }} hari</dd>
          <dt :class="muted">Rata-rata pokok</dt>
          <dd class="text-right" :class="strong">{{ money(basis.essentialDailyRate) }}/hari</dd>
          <dt :class="muted">Rata-rata variabel</dt>
          <dd class="text-right" :class="strong">{{ money(basis.variableDailyRate) }}/hari</dd>
          <dt :class="muted">Perkiraan habis</dt>
          <dd class="text-right" :class="strong">{{ money(survival?.projectedSpending) }}</dd>
          <dt :class="muted">Perkiraan sisa</dt>
          <dd class="text-right" :class="strong">{{ money(survival?.predictedEndBalance) }}</dd>
        </dl>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { useUIStore } from '~/stores/ui'
import { useTransactionStore } from '~/stores/useTransactionStore'
import { useBuffer } from '~/composables/useBuffer'
import type { TSurvivalStatus } from '~/services/buffer.service'

const ui = useUIStore()
const transactionStore = useTransactionStore()
const { summary, survival: survivalPayload } = useBuffer()

const showDetail = ref(false)

const money = (value: number | null | undefined) =>
  transactionStore.formatIDR(value ?? 0)

const survival = computed(() => survivalPayload.value?.survival ?? null)
const basis = computed(() => survival.value?.basis ?? null)
const limitations = computed(() => survival.value?.limitations ?? [])
const extraReasons = computed(() => survival.value?.reasons ?? [])

const primaryReason = computed(() => extraReasons.value[0] ?? null)

const daysText = computed(() => {
  const days = survival.value?.daysRemaining
  if (days === null || days === undefined) return null
  return `${days} hari lagi`
})

const muted = computed(() => (ui.isDark ? 'text-slate-400' : 'text-slate-500'))
const strong = computed(() => (ui.isDark ? 'text-slate-200' : 'text-slate-800'))

// Warna status. BELUM_TAHU sengaja netral: bukan hijau, supaya tidak
// terbaca sebagai "aman" ketika datanya belum cukup.
const STATUS_STYLE: Record<
  TSurvivalStatus,
  { label: string; icon: string; badge: string }
> = {
  AMAN: {
    label: 'Aman',
    icon: 'i-heroicons-shield-check',
    badge: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  },
  PERHATIAN: {
    label: 'Perhatian',
    icon: 'i-heroicons-exclamation-circle',
    badge: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
  },
  BERISIKO: {
    label: 'Berisiko',
    icon: 'i-heroicons-exclamation-triangle',
    badge: 'bg-rose-500/15 text-rose-600 dark:text-rose-400',
  },
  BELUM_TAHU: {
    label: 'Belum tahu',
    icon: 'i-heroicons-question-mark-circle',
    badge: 'bg-slate-500/15 text-slate-600 dark:text-slate-300',
  },
}

const statusClass = computed(
  () => STATUS_STYLE[survival.value?.status ?? 'BELUM_TAHU'],
)
</script>
