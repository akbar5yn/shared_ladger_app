<template>
  <!-- Tanpa pembungkus card: daftar transaksi masuk tampil langsung di atas
       background halaman, jadi lebih lega dan tidak dobel dengan kartu saldo.
       `embedded` dipakai saat komponen ini menjadi section drawer (tanpa
       gutter halaman, karena drawer sudah punya padding sendiri). -->
  <div :class="embedded ? '' : 'card-wrapper'">
    <div class="w-full" :class="embedded ? '' : 'mb-6'">
      <div class="flex items-center justify-between mb-3">
        <div>
          <p class="text-[10px] uppercase tracking-widest font-bold" :class="ui.isDark ? 'text-slate-400' : 'text-gray-400'">
            Transaksi Masuk
          </p>
          <p class="text-xs font-semibold truncate" :class="ui.isDark ? 'text-white' : 'text-slate-800'">
            {{ bankStore.currentAccount?.name ?? 'Belum ada akun' }}
          </p>
        </div>

        <span
          class="text-[10px] font-bold px-2 py-1 rounded-full"
          :class="pending.length
            ? 'bg-amber-500/15 text-amber-500'
            : (ui.isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-500')">
          {{ pending.length ? `${pending.length} perlu dicatat` : 'Tidak ada' }}
        </span>
      </div>

      <!-- Slide "tambah akun": belum ada akun aktif -->
      <div
        v-if="bankStore.atAddCard || !bankStore.activeAccountId"
        class="py-8 flex flex-col items-center gap-2 text-center">
        <UIcon name="i-heroicons-plus-circle" class="text-3xl text-amber-500" />
        <p class="text-xs italic text-slate-400">
          Buat akun dompet dulu untuk menerima transaksi otomatis.
        </p>
      </div>

      <div v-else-if="pending.length === 0" class="py-8 flex flex-col items-center gap-2 text-center">
        <UIcon name="i-heroicons-inbox" class="text-3xl text-slate-300" />
        <p class="text-xs italic text-slate-400">Belum ada notifikasi transaksi masuk.</p>
        <p class="text-[10px] text-slate-400 max-w-[240px] leading-relaxed">
          Notifikasi dari aplikasi bank di HP akan muncul di sini untuk kamu catat.
          Kalau sedang memakai versi web, penangkapan notifikasi memang tidak tersedia.
        </p>
      </div>

      <!-- Notifikasi masuk: pilih kategori = langsung dicatat -->
      <div v-else class="flex flex-col gap-3">
        <div
          v-for="item in pending" :key="item.id"
          class="flex flex-col gap-2 p-3 rounded-2xl border"
          :class="ui.isDark ? 'bg-slate-800/50 border-slate-700' : 'bg-slate-50 border-gray-200'">
          <div class="flex items-center gap-3">
            <div class="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-amber-500/15 text-amber-500">
              <UIcon
                :name="item.type === 'income' ? 'i-heroicons-arrow-down-circle' : 'i-heroicons-arrow-up-circle'"
                class="text-base" />
            </div>

            <div class="flex-1 min-w-0">
              <p class="text-sm font-bold truncate" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
                {{ item.title }}
              </p>
              <p class="text-[10px] text-gray-400 truncate">
                {{ formatDate(item.transactionDate ?? item.createdAt) }} •
                {{ formatTime(item.transactionDate ?? item.createdAt) }}
              </p>
            </div>

            <p
              class="text-sm font-bold shrink-0"
              :class="item.type === 'income' ? 'text-emerald-500' : 'text-rose-500'">
              {{ item.type === 'income' ? '+' : '-' }}{{ transactionStore.formatIDR(item.amount) }}
            </p>

            <button
              type="button"
              class="w-8 h-8 shrink-0 flex items-center justify-center rounded-lg active:scale-95"
              :class="ui.isDark ? 'bg-slate-900 text-slate-400' : 'bg-white text-slate-500'"
              aria-label="Buang notifikasi" @click="deleteTransaction(item.accountId, item.id)">
              <UIcon name="i-heroicons-trash" class="text-sm" />
            </button>
          </div>

          <p v-if="item.description" class="text-[11px] text-gray-500 line-clamp-2 px-1">
            {{ item.description }}
          </p>

          <!-- Ada pasangan nominal sama di akun lain: mungkin ini transfer
               antar rekening sendiri, bukan pengeluaran. -->
          <div
            v-if="item.transferCandidate && !dismissed.has(item.id)"
            class="rounded-xl p-2.5 flex flex-col gap-2"
            :class="ui.isDark ? 'bg-indigo-500/10' : 'bg-indigo-50'">
            <p class="text-xs leading-relaxed" :class="ui.isDark ? 'text-indigo-300' : 'text-indigo-700'">
              Ada dana masuk dengan nominal sama di
              <span class="font-bold">{{ item.transferCandidate.counterpartAccountName }}</span>.
              Mungkin ini pindah dana antar rekening sendiri?
            </p>
            <div class="flex gap-2">
              <button
                type="button"
                class="flex-1 py-1.5 rounded-lg text-xs font-bold active:scale-95 transition"
                :class="ui.isDark ? 'bg-indigo-500 text-white' : 'bg-indigo-600 text-white'"
                @click="markAsTransfer(item)">
                Ya, pindah dana
              </button>
              <button
                type="button"
                class="flex-1 py-1.5 rounded-lg text-xs font-bold active:scale-95 transition"
                :class="ui.isDark ? 'bg-slate-800 text-slate-300' : 'bg-white text-slate-600'"
                @click="dismissPair(item.id)">
                Bukan
              </button>
            </div>
          </div>

          <!-- Pilih kategori -> transaksi langsung dicatat -->
          <div
            class="flex flex-wrap gap-1.5 border-t pt-2"
            :class="ui.isDark ? 'border-slate-700' : 'border-gray-200'">
            <button
              v-for="opt in item.dynamicOptions ?? []" :key="opt.value" type="button"
              class="flex items-center gap-1 py-1.5 px-2.5 rounded-lg font-bold text-[10px] active:scale-95 transition-all"
              :class="colorFor(opt.color)" @click="confirm(item, opt)">
              <UIcon v-if="opt.icon" :name="opt.icon" class="shrink-0" />
              <span class="truncate">{{ opt.label }}</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Tombol ini hanya relevan di dashboard, bukan saat sudah di drawer. -->
      <button
        v-if="!embedded"
        type="button"
        class="mt-3 w-full py-2 rounded-xl text-[11px] font-bold transition active:scale-[0.98]"
        :class="ui.isDark ? 'bg-slate-800 text-amber-400' : 'bg-amber-50 text-amber-600'"
        @click="openDrawer()">
        Buka detail &amp; riwayat
        <UIcon name="i-heroicons-chevron-up" class="ml-1" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useUIStore } from '~/stores/ui'
import { useBankStore } from '~/stores/banks'
import { useTransactionStore } from '~/stores/useTransactionStore'
import { formatDate, formatTime } from '~/utils/format-helper'
import { useDrawerActions } from '~/composables/drawer/useDrawerActions'
import { useDrawerUI } from '~/composables/drawer/useDrawerUI'
import { useNotifier } from '~/composables/useNotifier'
import { useBankObserver } from '~/composables/useBankObserver'
import { transactionService } from '~/services/transaction.service'
import type { IDataTransaction, IDynamicOption } from '~/types/ITransaction'

// Saat dipakai sebagai section drawer, gutter halaman tidak dipakai.
withDefaults(defineProps<{ embedded?: boolean }>(), { embedded: false })

const ui = useUIStore()
const bankStore = useBankStore()
const transactionStore = useTransactionStore()

// Validasi/buang notifikasi memakai aksi drawer yang sudah ada.
const { handleFinalConfirm, deleteTransaction } = useDrawerActions()
const { openDrawer } = useDrawerUI()
const { notifySuccess, notifyError } = useNotifier()
const { getAccount, getPendingTransaction } = useBankObserver()

// Yang tampil di section ini = notifikasi yang BELUM dicatat.
// Riwayat yang sudah tercatat ada di section History.
const pending = computed(() => {
  const list = Array.isArray(transactionStore.pendingOfTransactions)
    ? transactionStore.pendingOfTransactions
    : []
  return [...list].sort((a, b) => {
    const ta = new Date(a.transactionDate ?? a.createdAt ?? 0).getTime()
    const tb = new Date(b.transactionDate ?? b.createdAt ?? 0).getTime()
    return tb - ta
  })
})

const confirm = (item: IDataTransaction, opt: IDynamicOption) => {
  handleFinalConfirm(
    { id: item.id, category: opt.value, type: opt.type },
    item.accountId,
  )
}

// User menolak saran: sembunyikan tawaran untuk baris ini saja (tanpa ubah data).
const dismissed = ref<Set<string>>(new Set())
const dismissPair = (id: string) => {
  dismissed.value = new Set(dismissed.value).add(id)
}

// Tandai dua pending sebagai transfer antar rekening sendiri.
const markAsTransfer = async (item: IDataTransaction) => {
  const pair = item.transferCandidate
  if (!pair) return

  try {
    await transactionService().convertPairToTransfer(item.id, pair.counterpartId)
    await getAccount()
    // Muat ulang pending + riwayat akun aktif.
    await getPendingTransaction(item.accountId)
    notifySuccess('Ditandai sebagai pindah dana', 'success')
  } catch (e) {
    console.error('Convert pair error', e)
    notifyError('Gagal menandai pindah dana', 'error')
  }
}

// Warna tombol kategori (sama seperti yang dipakai di drawer).
const colorFor = (key: string) => {
  const map: Record<string, { dark: string; light: string }> = {
    'emerald-income': { dark: 'bg-emerald-500/20 text-emerald-400', light: 'bg-emerald-500/10 text-emerald-600' },
    'amber-makan': { dark: 'bg-amber-200 text-black', light: 'bg-amber-200/40 text-amber-600' },
    'amber-jajan': { dark: 'bg-amber-500 text-black', light: 'bg-amber-500/30 text-amber-600' },
    'teal-belanja': { dark: 'bg-teal-500 text-black', light: 'bg-teal-500/10 text-teal-600' },
    'blue-transfer': { dark: 'bg-emerald-500 text-black', light: 'bg-emerald-300/30 text-emerald-600' },
    'red-bill': { dark: 'bg-red-400 text-black', light: 'bg-red-400/20 text-red-600' },
    'indigo-invest': { dark: 'bg-indigo-500 text-black', light: 'bg-indigo-500/20 text-indigo-600' },
    'slate-transport': { dark: 'bg-slate-700 text-slate-300', light: 'bg-slate-500/10 text-slate-600' },
  }
  const style = map[key] ?? map['slate-transport']!
  return ui.isDark ? style.dark : style.light
}
</script>

<style scoped lang="scss">
.card-wrapper {
  padding: 0 15px;
  width: 100%;
}
</style>
