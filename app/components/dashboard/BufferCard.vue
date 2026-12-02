<template>
  <section class="flex flex-col gap-3">
    <!-- What this is: all money, across accounts. -->
    <div class="surface r-card p-5">
      <div class="flex items-baseline justify-between gap-3">
        <p class="label">Total uang</p>
        <p v-if="periodText" class="label figure">{{ periodText }}</p>
      </div>

      <p class="total figure mt-1">{{ money(summary?.totalAssets) }}</p>

      <!-- The split, drawn once. Protected and spendable share one bar so the
           relationship is read before either number is. -->
      <div class="split mt-5" role="img" :aria-label="splitAria">
        <div class="split-protected" :style="{ flexGrow: protectedShare }" />
        <div class="split-spendable" :style="{ flexGrow: spendableShare }" />
      </div>

      <dl class="mt-3 flex flex-col gap-2">
        <div class="row">
          <dt class="row-label">
            <UIcon name="i-heroicons-lock-closed" class="row-icon" />
            Dilindungi
          </dt>
          <dd class="row-value figure">{{ money(summary?.protectedMoney) }}</dd>
        </div>
        <div class="row">
          <dt class="row-label">
            <UIcon name="i-heroicons-wallet" class="row-icon" />
            Bisa dipakai
          </dt>
          <dd class="row-value figure is-accent">{{ money(summary?.spendingMoney) }}</dd>
        </div>
      </dl>
    </div>

    <!-- Survival: how long the spendable money lasts. -->
    <div class="surface r-card p-5">
      <div class="flex items-center justify-between gap-3">
        <p class="label">Bertahan sampai gajian</p>
        <span class="status">
          <span class="status-dot" :class="`is-${statusTone}`" />
          {{ statusLabel }}
        </span>
      </div>

      <div class="flex items-end justify-between gap-3 mt-2">
        <p class="runway-figure">{{ runwayFigure }}</p>
        <p v-if="dailyLimit !== null" class="runway-limit">
          {{ money(dailyLimit) }}<span class="per-day"> /hari</span>
        </p>
      </div>

      <!-- The runway: one tick per day of the pay cycle. Spent days recede,
           remaining days take the accent, today is marked. This is the only
           place the day count becomes something you can see. -->
      <div v-if="ticks.length" class="runway" aria-hidden="true">
        <span
          v-for="tick in ticks"
          :key="tick.key"
          class="tick"
          :class="tick.state" />
      </div>

      <p class="note mt-3">{{ primaryReason }}</p>

      <ul v-if="limitations.length" class="mt-2 flex flex-col gap-1">
        <li v-for="(line, i) in limitations" :key="i" class="note">{{ line }}</li>
      </ul>

      <button
        v-if="extraReasons.length > 1 || basis"
        type="button"
        class="disclosure press"
        @click="showDetail = !showDetail">
        {{ showDetail ? 'Sembunyikan perhitungan' : 'Lihat perhitungan' }}
      </button>

      <div v-if="showDetail" class="detail">
        <dl class="detail-grid">
          <template v-if="basis">
            <dt>Hari data</dt>
            <dd class="figure">{{ basis.observedDays }} hari</dd>
            <dt>Rata-rata pokok</dt>
            <dd class="figure">{{ money(basis.essentialDailyRate) }}/hari</dd>
            <dt>Rata-rata variabel</dt>
            <dd class="figure">{{ money(basis.variableDailyRate) }}/hari</dd>
            <dt>Perkiraan terpakai</dt>
            <dd class="figure">{{ money(survival?.projectedSpending) }}</dd>
            <dt>Perkiraan sisa</dt>
            <dd class="figure">{{ money(survival?.predictedEndBalance) }}</dd>
          </template>
        </dl>

        <ul v-if="extraReasons.length" class="mt-2 flex flex-col gap-1">
          <li v-for="(line, i) in extraReasons" :key="`r-${i}`" class="note">{{ line }}</li>
        </ul>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { useTransactionStore } from '~/stores/useTransactionStore'
import { useBuffer } from '~/composables/useBuffer'
import type { TSurvivalStatus } from '~/services/buffer.service'

const transactionStore = useTransactionStore()
const { summary, survival: survivalPayload } = useBuffer()

const showDetail = ref(false)

const money = (value: number | null | undefined) =>
  transactionStore.formatIDR(value ?? 0)

const survival = computed(() => survivalPayload.value?.survival ?? null)
const basis = computed(() => survival.value?.basis ?? null)
const limitations = computed(() => survival.value?.limitations ?? [])
const extraReasons = computed(() => survival.value?.reasons ?? [])
const primaryReason = computed(
  () => extraReasons.value[0] ?? 'Belum ada perhitungan untuk periode ini.',
)

const dailyLimit = computed(() => survival.value?.dailyLimit ?? null)

// Sentence case, no badge shapes: the status is a fact, not an achievement.
const STATUS: Record<TSurvivalStatus, { label: string; tone: string }> = {
  AMAN: { label: 'Aman', tone: 'ok' },
  PERHATIAN: { label: 'Perhatian', tone: 'warn' },
  BERISIKO: { label: 'Berisiko', tone: 'bad' },
  BELUM_TAHU: { label: 'Belum ada data', tone: 'idle' },
}

const statusLabel = computed(
  () => STATUS[survival.value?.status ?? 'BELUM_TAHU'].label,
)
const statusTone = computed(
  () => STATUS[survival.value?.status ?? 'BELUM_TAHU'].tone,
)

const runwayFigure = computed(() => {
  const days = survival.value?.daysRemaining
  // Never dress an unknown up as a date: "Gajian berikutnya" under a status of
  // "Belum ada data" reads as though the day were known.
  if (days === null || days === undefined) return 'Belum bisa dihitung'
  if (days <= 0) return 'Hari gajian'
  return `${days} hari lagi`
})

// Split bar proportions. Zero-value segments collapse rather than leaving a
// stub of colour with no meaning behind it.
const protectedValue = computed(() => summary.value?.protectedMoney ?? 0)
const spendableValue = computed(() => summary.value?.spendingMoney ?? 0)
const splitTotal = computed(() => Math.max(protectedValue.value + spendableValue.value, 1))
const protectedShare = computed(() => Math.max(protectedValue.value / splitTotal.value, 0))
const spendableShare = computed(() => Math.max(spendableValue.value / splitTotal.value, 0))

const splitAria = computed(
  () =>
    `Dilindungi ${money(protectedValue.value)} dari total ${money(splitTotal.value)}`,
)

const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    timeZone: 'Asia/Jakarta',
  })

const periodText = computed(() => {
  const salary = survivalPayload.value?.salary
  if (salary?.nextAt) return `sampai ${shortDate(salary.nextAt)}`
  const end = summary.value?.period?.end
  return end ? `sampai ${shortDate(end)}` : null
})

type TTick = { key: number; state: string }

/**
 * One tick per day in the pay cycle, so the remaining days are a length you
 * can see instead of a number you have to trust.
 *
 * The cycle comes from the confirmed salary transaction (`salary.at` … `nextAt`)
 * — the same anchor the server used to compute `daysRemaining`. When there is
 * no salary yet the strip is omitted rather than drawn from a guess.
 */
const ticks = computed<TTick[]>(() => {
  const salary = survivalPayload.value?.salary
  const remaining = survival.value?.daysRemaining
  if (!salary?.at || !salary?.nextAt || remaining === null || remaining === undefined) {
    return []
  }

  const start = new Date(salary.at).getTime()
  const end = new Date(salary.nextAt).getTime()
  const day = 86_400_000
  const total = Math.max(Math.round((end - start) / day), 1)

  // Clamp so a stale cycle can never render more ticks than the strip holds.
  const left = Math.min(Math.max(remaining, 0), total)
  const todayIndex = total - left

  return Array.from({ length: total }, (_, i) => {
    let state = 'remaining'
    if (i < todayIndex) state = 'spent'
    if (i === todayIndex && todayIndex < total) state = 'today'
    return { key: i, state }
  })
})
</script>

<style scoped lang="scss">
.label {
  font-size: 12px;
  font-weight: 400;
  line-height: 16px;
  color: var(--ink-3);
}

.total {
  font-size: 32px;
  font-weight: 500;
  line-height: 1.1;
  color: var(--ink);
}

// --- Split -------------------------------------------------
.split {
  display: flex;
  gap: 2px;
  height: 8px;
}

.split-protected,
.split-spendable {
  flex-basis: 0;
  min-width: 2px;
  border-radius: 4px;
  transition: flex-grow var(--t-med) var(--ease);
}

.split-protected {
  background: var(--ink-3);
  opacity: 0.45;
}

.split-spendable {
  background: var(--accent-fill);
}

// --- Legend ------------------------------------------------
.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 20px;
}

.row-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 400;
  line-height: 20px;
  color: var(--ink-2);
}

/* One icon box width in every row, so the labels start on the same line. */
.row-icon {
  width: 16px;
  height: 16px;
  font-size: 16px;
  flex-shrink: 0;
  color: var(--ink-3);
}

.row-value {
  font-size: 14px;
  font-weight: 500;
  line-height: 20px;
  color: var(--ink);

  &.is-accent {
    color: var(--accent);
  }
}

// --- Survival ----------------------------------------------
.status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 400;
  line-height: 16px;
  color: var(--ink-2);
}

/* Status reads as a dot plus a word, not a glowing pill. */
.status-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  flex-shrink: 0;

  &.is-ok { background: var(--pos); }
  &.is-warn { background: var(--accent-fill); }
  &.is-bad { background: var(--neg); }
  &.is-idle { background: var(--ink-3); }
}

.runway-figure {
  font-size: 20px;
  font-weight: 500;
  line-height: 28px;
  color: var(--ink);
}

.runway-limit {
  font-size: 14px;
  font-weight: 500;
  line-height: 20px;
  color: var(--ink);
  white-space: nowrap;

  .per-day {
    font-weight: 400;
    color: var(--ink-3);
  }
}

// --- The runway --------------------------------------------
/* The screen's one visual moment: the pay cycle drawn to scale. Sizes are on
   the 4px grid; the marks are 3px with 2px gaps so a 30-day cycle fits. */
.runway {
  display: flex;
  align-items: flex-end;
  gap: 2px;
  height: 28px;
  margin-top: 16px;
}

.tick {
  flex: 1 1 0;
  min-width: 2px;
  border-radius: 1px;
  transition:
    background-color var(--t-med) var(--ease),
    height var(--t-med) var(--ease);
}

.tick.spent {
  height: 10px;
  background: var(--line-strong);
}

.tick.remaining {
  height: 20px;
  background: var(--accent-fill);
  opacity: 0.32;
}

/* Today is the marker the eye lands on: full height, full colour. */
.tick.today {
  height: 28px;
  background: var(--accent-fill);
}

.note {
  font-size: 12px;
  font-weight: 400;
  line-height: 18px;
  color: var(--ink-2);
}

.disclosure {
  margin-top: 12px;
  align-self: flex-start;
  font-size: 12px;
  font-weight: 500;
  line-height: 16px;
  color: var(--accent);
  background: transparent;
}

.detail {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--line);
}

.detail-grid {
  display: grid;
  grid-template-columns: 1fr auto;
  row-gap: 4px;
  column-gap: 12px;
  font-size: 12px;
  line-height: 16px;

  dt {
    color: var(--ink-3);
  }

  dd {
    color: var(--ink);
    text-align: end;
  }
}
</style>
