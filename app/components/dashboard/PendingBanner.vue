<template>
  <!-- Banner ini HANYA muncul kalau ada notifikasi menunggu dicatat.
       Kalau kosong, ruangnya hilang sama sekali — bukan kartu kosong yang
       memakan layar untuk memberi tahu "tidak ada apa-apa". -->
  <button
    v-if="pendingCount > 0"
    type="button"
    class="card-wrapper text-left active:scale-[0.99] transition"
    @click="openPendingSection">
    <div
      class="w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl border"
      :class="ui.isDark
        ? 'bg-amber-500/10 border-amber-500/30'
        : 'bg-amber-50 border-amber-200'">
      <div class="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-amber-500/20 text-amber-500">
        <UIcon name="i-heroicons-bell-alert" class="text-base" />
      </div>

      <div class="flex-1 min-w-0">
        <p class="text-sm font-bold truncate" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
          {{ pendingCount }} transaksi menunggu dicatat
        </p>
        <p class="text-[10px] truncate" :class="ui.isDark ? 'text-amber-300/80' : 'text-amber-700'">
          Ketuk untuk mencatat sekarang
        </p>
      </div>

      <UIcon name="i-heroicons-chevron-right" class="text-amber-500 shrink-0" />
    </div>
  </button>
</template>

<script setup lang="ts">
import { useUIStore } from '~/stores/ui'
import { useTransactionStore } from '~/stores/useTransactionStore'
import { useDrawerUI } from '~/composables/drawer/useDrawerUI'

const ui = useUIStore()
const transactionStore = useTransactionStore()
const { openSection } = useDrawerUI()

const pendingCount = computed(() => {
  const list = transactionStore.pendingOfTransactions
  return Array.isArray(list) ? list.length : 0
})

// Membuka drawer langsung di bagian antrean, supaya user tidak perlu mencari.
const openPendingSection = () => {
  void openSection('pending')
}
</script>

<style scoped lang="scss">
.card-wrapper {
  padding: 0 15px;
  width: 100%;
}
</style>
