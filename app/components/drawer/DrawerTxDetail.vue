<template>
  <!-- Detail transaksi (dokumen §4F).
       Menampilkan provenance: dari mana transaksi ini berasal, statusnya, dan
       tindakan yang tersedia. Tidak ada aksi yang mengubah angka secara
       diam-diam — edit/void punya jalur dan konfirmasi sendiri. -->
  <section class="flex flex-col gap-4">
    <div
v-if="!tx" class="py-8 text-center text-sm"
      :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
      Transaksi tidak ditemukan.
    </div>

    <template v-else>
      <!-- Nominal sebagai hero, arah ditentukan tipe -->
      <div
        class="rounded-2xl p-4 border"
        :class="ui.isDark ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200'">
        <p class="text-sm" :class="ui.isDark ? 'text-slate-400' : 'text-gray-500'">
          {{ typeLabel }}
        </p>
        <p class="text-2xl font-black mt-0.5" :class="amountClass">
          {{ amountText }}
        </p>
        <p class="text-sm mt-1" :class="ui.isDark ? 'text-slate-400' : 'text-gray-500'">
          {{ tx.title }}
        </p>
      </div>

      <!-- Rincian: label di kiri, nilai di kanan, mudah dipindai -->
      <dl class="flex flex-col gap-2">
        <div v-for="row in rows" :key="row.label" class="flex justify-between gap-3 text-sm">
          <dt :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">{{ row.label }}</dt>
          <dd
class="text-right min-w-0 truncate font-bold"
            :class="ui.isDark ? 'text-slate-200' : 'text-slate-700'">
            {{ row.value }}
          </dd>
        </div>
      </dl>

      <p
v-if="tx.description" class="text-sm leading-relaxed rounded-xl p-3"
        :class="ui.isDark ? 'bg-slate-800/40 text-slate-400' : 'bg-slate-50 text-gray-600'">
        {{ tx.description }}
      </p>

      <!-- Status jelas: pending bukan transaksi final -->
      <div
        class="rounded-xl p-3 text-[11px] leading-relaxed"
        :class="tx.status === 'confirmed'
          ? (ui.isDark ? 'bg-emerald-500/10 text-emerald-300' : 'bg-emerald-50 text-emerald-700')
          : (ui.isDark ? 'bg-amber-500/10 text-amber-300' : 'bg-amber-50 text-amber-800')">
        <template v-if="tx.status === 'confirmed'">
          Terkonfirmasi. Transaksi ini sudah dihitung pada saldo akun.
        </template>
        <template v-else>
          Masih menunggu peninjauan. Belum dihitung pada saldo akun.
        </template>
      </div>

      <div class="flex gap-2">
        <button
          v-if="tx.status === 'confirmed'"
          type="button"
          class="flex-1 py-2.5 rounded-xl text-sm font-bold active:scale-95 transition"
          :class="ui.isDark ? 'bg-slate-800 text-slate-100' : 'bg-slate-100 text-slate-700'"
          @click="edit">
          Ubah
        </button>
        <button
          type="button"
          class="flex-1 py-2.5 rounded-xl text-sm font-bold text-rose-500 active:scale-95 transition"
          :class="ui.isDark ? 'bg-rose-500/10' : 'bg-rose-50'"
          @click="remove">
          {{ tx.status === 'confirmed' ? 'Batalkan' : 'Abaikan' }}
        </button>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { useUIStore } from '~/stores/ui'
import { useBankStore } from '~/stores/banks'
import { useTransactionStore } from '~/stores/useTransactionStore'
import { useDrawerContext } from '~/composables/drawer/useDrawerContext'
import { useDrawerActions } from '~/composables/drawer/useDrawerActions'
import { useEditTransaction } from '~/composables/useEditTransaction'
import { formatDate, formatTime } from '~/utils/format-helper'

const ui = useUIStore()
const bankStore = useBankStore()
const transactionStore = useTransactionStore()
const { payload } = useDrawerContext()
const { deleteTransaction } = useDrawerActions()
const { open: openEdit } = useEditTransaction()

// Cari di riwayat maupun antrean: detail bisa dibuka dari keduanya.
const tx = computed(() => {
  const id = payload.value.transactionId
  if (!id) return null
  const all = [
    ...(Array.isArray(transactionStore.history) ? transactionStore.history : []),
    ...(Array.isArray(transactionStore.pendingOfTransactions)
      ? transactionStore.pendingOfTransactions
      : []),
  ]
  return all.find((t) => t.id === id) ?? null
})

const isIncome = computed(() => tx.value?.type === 'income')
const isTransfer = computed(() => tx.value?.type === 'transfer')

const typeLabel = computed(() => {
  if (!tx.value) return ''
  if (isTransfer.value) return 'Pindah dana'
  if (tx.value.type === 'adjustment') return 'Penyesuaian saldo'
  return isIncome.value ? 'Pemasukan' : 'Pengeluaran'
})

const amountText = computed(() => {
  if (!tx.value) return ''
  const value = transactionStore.formatIDR(tx.value.amount)
  if (isTransfer.value || tx.value.type === 'adjustment') return value
  return `${isIncome.value ? '+' : '-'}${value}`
})

const amountClass = computed(() => {
  if (!tx.value) return ''
  if (isTransfer.value || tx.value.type === 'adjustment') {
    return ui.isDark ? 'text-slate-200' : 'text-slate-700'
  }
  return isIncome.value ? 'text-emerald-500' : 'text-rose-500'
})

const rows = computed(() => {
  const t = tx.value
  if (!t) return []
  const account = bankStore.accounts.find((a) => a.id === t.accountId)

  return [
    { label: 'Akun', value: account?.name ?? '—' },
    {
      label: 'Tanggal',
      value: `${formatDate(t.transactionDate ?? t.createdAt)} ${formatTime(
        t.transactionDate ?? t.createdAt,
      )}`,
    },
    { label: 'Kategori', value: t.category ? String(t.category) : 'Belum dipilih' },
    { label: 'Status', value: t.status === 'confirmed' ? 'Terkonfirmasi' : 'Menunggu' },
    { label: 'Sumber', value: t.status === 'pending' ? 'Notifikasi bank' : 'Tercatat' },
  ]
})

const router = useRouter()

const edit = () => {
  if (!tx.value) return
  void router.push('/transactions')
  openEdit(tx.value)
}

const remove = () => {
  const t = tx.value
  if (!t) return
  deleteTransaction(t.accountId, t.id)
}
</script>
