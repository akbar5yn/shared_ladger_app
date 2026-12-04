<template>
  <section class="flex flex-col gap-3">
    <div class="flex items-baseline justify-between gap-3">
      <p class="label">Transaksi terakhir</p>
      <button type="button" class="link press" @click="openHistory">Lihat semua</button>
    </div>

    <!-- Loading: plain blocks, no pulsing background animation. -->
    <div v-if="isLoading" class="flex flex-col">
      <div v-for="i in 3" :key="i" class="skeleton" />
    </div>

    <div v-else-if="recent.length === 0" class="surface r-card empty">
      <UIcon name="i-heroicons-receipt-percent" class="text-[20px] empty-icon" />
      <p class="empty-title">Belum ada transaksi</p>
      <p class="note">Transaksi dari notifikasi bank akan muncul di sini setelah dikonfirmasi.</p>
    </div>

    <!-- Five rows, then "Lihat semua". One height, one gap, figures right. -->
    <div v-else class="surface r-card list">
      <div v-for="item in recent" :key="item.id" class="tx">
        <span class="tx-icon">
          <UIcon :name="iconFor(item)" class="text-[16px]" />
        </span>

        <span class="tx-body">
          <span class="tx-title">{{ item.title }}</span>
          <span class="tx-meta figure">{{ labelFor(item) }} · {{ when(item) }}</span>
        </span>

        <span class="tx-amount figure" :class="amountTone(item)">
          {{ amountText(item) }}
        </span>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { useTransactionStore } from '~/stores/useTransactionStore'
import type { IDataTransaction } from '~/types/ITransaction'

const transactionStore = useTransactionStore()

// Beranda shows the five newest; the full history lives on /transactions.
const RECENT_LIMIT = 5

const isLoading = computed(() => transactionStore.isSummaryLoading)

const recent = computed(() => {
  const list = Array.isArray(transactionStore.history) ? transactionStore.history : []
  return [...list]
    .sort((a, b) => {
      const ta = new Date(a.transactionDate ?? a.createdAt ?? 0).getTime()
      const tb = new Date(b.transactionDate ?? b.createdAt ?? 0).getTime()
      return tb - ta
    })
    .slice(0, RECENT_LIMIT)
})

const router = useRouter()
const openHistory = () => {
  void router.push('/transactions')
}

// Direction comes from the type, not from the sign of the amount.
const isIncoming = (item: IDataTransaction) => item.type === 'income'
const isTransfer = (item: IDataTransaction) => item.type === 'transfer'

const amountText = (item: IDataTransaction) => {
  const value = transactionStore.formatIDR(item.amount)
  if (isTransfer(item)) return value
  return `${isIncoming(item) ? '+' : '-'}${value}`
}

const amountTone = (item: IDataTransaction) => {
  if (isTransfer(item)) return ''
  return isIncoming(item) ? 'is-pos' : ''
}

const iconFor = (item: IDataTransaction) => {
  if (isTransfer(item)) return 'i-heroicons-arrows-right-left'
  return isIncoming(item) ? 'i-heroicons-arrow-down' : 'i-heroicons-arrow-up'
}

// The raw enum used to leak here ("grocery", "cafe"). Categories get a
// readable label; anything unknown falls back to the transaction type.
const CATEGORY_LABEL: Record<string, string> = {
  food: 'Makan',
  grocery: 'Belanja harian',
  snack: 'Jajan',
  bill: 'Tagihan',
  transport: 'Transport',
  cafe: 'Kafe',
  shopping: 'Belanja',
  investment: 'Investasi',
  salary: 'Gaji',
  transfer: 'Pindah dana',
  other: 'Lainnya',
}

const labelFor = (item: IDataTransaction) => {
  if (isTransfer(item)) return 'Pindah dana'
  if (isIncoming(item)) return 'Pemasukan'
  const key = item.category ? String(item.category) : ''
  return CATEGORY_LABEL[key] ?? 'Pengeluaran'
}

const when = (item: IDataTransaction) => {
  const date = new Date(item.transactionDate ?? item.createdAt)
  // Same day: the time is what tells them apart. Otherwise a short date.
  const sameDay = date.toDateString() === new Date().toDateString()
  if (sameDay) {
    return date.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Jakarta',
    })
  }
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    timeZone: 'Asia/Jakarta',
  })
}
</script>

<style scoped lang="scss">
.label {
  font-size: 12px;
  font-weight: 400;
  line-height: 16px;
  color: var(--ink-3);
}

.link {
  font-size: 12px;
  font-weight: 500;
  line-height: 16px;
  color: var(--accent);
  background: transparent;
}

.note {
  font-size: 12px;
  font-weight: 400;
  line-height: 18px;
  color: var(--ink-3);
  max-width: 32ch;
}

/* One row rhythm for the whole list: 44px tall, 12px inside, one separator
   weight between rows and none under the last. */
.list {
  padding: 4px 16px;
}

.tx {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 44px;
  padding: 8px 0;

  & + & {
    border-top: 1px solid var(--line);
  }
}

.tx-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  flex-shrink: 0;
  border-radius: 8px;
  background: var(--raised);
  color: var(--ink-2);
}

.tx-body {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
  flex: 1;
}

.tx-title {
  font-size: 14px;
  font-weight: 500;
  line-height: 20px;
  color: var(--ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tx-meta {
  font-size: 12px;
  font-weight: 400;
  line-height: 16px;
  color: var(--ink-3);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tx-amount {
  font-size: 14px;
  font-weight: 500;
  line-height: 20px;
  color: var(--ink);
  flex-shrink: 0;
  text-align: end;

  &.is-pos {
    color: var(--pos);
  }
}

.skeleton {
  height: 44px;
  border-radius: 8px;
  background: var(--raised);
  margin-bottom: 4px;
}

.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 24px;
  text-align: center;
}

.empty-icon {
  color: var(--ink-3);
}

.empty-title {
  font-size: 14px;
  font-weight: 500;
  line-height: 20px;
  color: var(--ink);
}
</style>
