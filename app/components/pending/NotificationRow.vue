<template>
  <button
    type="button"
    class="w-full text-left rounded-2xl p-3 border flex flex-col gap-2 active:scale-[0.99] transition"
    :class="rowClass"
    @click="$emit('review', item)">
    <div class="flex items-center gap-3">
      <div
        class="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
        :class="iconClass">
        <UIcon :name="iconName" class="text-base" />
      </div>

      <div class="flex-1 min-w-0">
        <p class="text-sm font-bold truncate" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
          {{ item.merchant || item.rawTitle }}
        </p>
        <p class="text-[10px] text-gray-400 truncate">
          {{ when }} · {{ item.sourcePkg }}
        </p>
      </div>

      <div class="text-right shrink-0">
        <p class="text-sm font-bold" :class="amountClass">
          {{ amountText }}
        </p>
        <p class="text-[10px]" :class="stateClass">
          {{ stateLabel }}
        </p>
      </div>
    </div>

    <!-- Alasan status: menjelaskan kenapa perlu tindakan, bukan sekadar label -->
    <p
      v-if="item.stateReason"
      class="text-[11px] leading-relaxed pl-12"
      :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
      {{ item.stateReason }}
    </p>

    <!-- Kategori belum dipilih: diingatkan sebelum menekan Simpan -->
    <p
      v-if="needsCategory"
      class="text-[11px] font-bold pl-12 text-amber-500">
      Kategori belum dipilih
    </p>

    <p
      v-if="item.state === 'possible_duplicate'"
      class="text-[11px] font-bold pl-12 text-rose-500">
      Kemungkinan duplikat — periksa sebelum menyimpan
    </p>
  </button>
</template>

<script setup lang="ts">
import { useUIStore } from '~/stores/ui'
import {
  notificationStateLabel,
  type IPendingNotification,
} from '~/services/notification.service'
import { formatDate, formatTime } from '~/utils/format-helper'
import { useTransactionStore } from '~/stores/useTransactionStore'

const props = defineProps<{ item: IPendingNotification }>()
defineEmits<{ review: [item: IPendingNotification] }>()

const ui = useUIStore()
const transactionStore = useTransactionStore()

const isIncome = computed(() => props.item.direction === 'income')

const amountText = computed(() => {
  // Nominal tidak terbaca: tampilkan tanda, bukan Rp0 yang menyesatkan.
  if (props.item.amount === null) return '—'
  const value = transactionStore.formatIDR(props.item.amount)
  return `${isIncome.value ? '+' : '-'}${value}`
})

const amountClass = computed(() => {
  if (props.item.amount === null) return 'text-slate-400'
  return isIncome.value ? 'text-emerald-500' : 'text-rose-500'
})

const when = computed(() => {
  const iso = props.item.occurredAt ?? props.item.createdAt
  return `${formatDate(iso)} ${formatTime(iso)}`
})

const stateLabel = computed(() => notificationStateLabel(props.item.state))

const needsCategory = computed(
  () =>
    props.item.state === 'needs_review' &&
    !props.item.category &&
    props.item.amount !== null,
)

const rowClass = computed(() => {
  if (props.item.state === 'non_expense' || props.item.state === 'failed') {
    return ui.isDark
      ? 'bg-slate-900/60 border-slate-800 opacity-70'
      : 'bg-slate-50 border-slate-200 opacity-70'
  }
  if (props.item.state === 'needs_account_match' || props.item.state === 'possible_duplicate') {
    return ui.isDark
      ? 'bg-amber-500/5 border-amber-500/30'
      : 'bg-amber-50/60 border-amber-200'
  }
  return ui.isDark ? 'bg-slate-800/40 border-slate-700' : 'bg-white border-slate-200'
})

const iconName = computed(() => {
  if (props.item.state === 'non_expense') return 'i-heroicons-no-symbol'
  if (props.item.state === 'failed') return 'i-heroicons-exclamation-triangle'
  if (props.item.state === 'needs_account_match') return 'i-heroicons-question-mark-circle'
  return isIncome.value
    ? 'i-heroicons-arrow-down-circle'
    : 'i-heroicons-arrow-up-circle'
})

const iconClass = computed(() => {
  if (props.item.state === 'non_expense') {
    return ui.isDark ? 'bg-slate-800 text-slate-500' : 'bg-slate-100 text-slate-400'
  }
  if (props.item.state === 'failed' || props.item.state === 'needs_account_match') {
    return 'bg-amber-500/15 text-amber-500'
  }
  return isIncome.value
    ? 'bg-emerald-500/15 text-emerald-500'
    : 'bg-rose-500/15 text-rose-500'
})

const stateClass = computed(() => {
  if (props.item.state === 'non_expense' || props.item.state === 'failed') {
    return 'text-slate-400'
  }
  if (props.item.state === 'needs_account_match' || props.item.state === 'possible_duplicate') {
    return 'text-amber-500 font-bold'
  }
  return 'text-slate-400'
})
</script>
