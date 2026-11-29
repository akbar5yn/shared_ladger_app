<template>
  <div class="pending-page flex flex-col gap-4">
    <PageHeader
      eyebrow="Peninjauan"
      title="Notifikasi Masuk"
      subtitle="Belum jadi transaksi sampai kamu tekan Simpan." />

    <main class="flex-1 min-h-0 overflow-y-auto -mx-1 px-1 pb-32">
      <!-- Permission status: pemberitahuan, BUKAN penghalang. Notifikasi yang
           sudah tertangkap tetap harus bisa ditinjau dan dikonfirmasi. -->
      <div v-if="permissionDenied" class="card-wrapper mb-3">
        <div
          class="rounded-2xl p-4 text-sm leading-relaxed"
          :class="ui.isDark ? 'bg-amber-500/10 text-amber-200' : 'bg-amber-50 text-amber-800'">
          <p class="font-bold mb-1">Akses notifikasi belum aktif</p>
          <p>Ledger belum dapat menangkap notifikasi pengeluaran di perangkat ini.</p>
          <p class="mt-1 text-[11px]" :class="ui.isDark ? 'text-amber-300/70' : 'text-amber-700/80'">
            Kamu tetap bisa mencatat transaksi manual lewat tombol aksi cepat,
            dan meninjau notifikasi yang sudah tertangkap di bawah.
          </p>
        </div>
      </div>

      <RecentTransactionCard />

      <!-- Ringkasan status, jelas dipisah dari transaksi terkonfirmasi. -->
      <div v-if="pendingCount > 0" class="card-wrapper mt-2">
        <div
          class="rounded-2xl p-3 text-[11px] leading-relaxed"
          :class="ui.isDark ? 'bg-slate-800/50 text-slate-400' : 'bg-slate-50 text-gray-500'">
          {{ pendingCount }} notifikasi menunggu. Saldo terkonfirmasi
          <span class="font-bold">belum</span> berubah karena antrean ini.
        </div>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import PageHeader from '~/components/ui/PageHeader.vue'
import { useUIStore } from '~/stores/ui'
import { useTransactionStore } from '~/stores/useTransactionStore'
import { isNotificationStorageAvailable } from '~/services/notificationStorage'
import RecentTransactionCard from '~/components/dashboard/RecentTransactionCard.vue'

definePageMeta({ middleware: ['auth'], layout: 'default' })

const ui = useUIStore()
const transactionStore = useTransactionStore()

const pendingCount = computed(() => {
  const list = transactionStore.pendingOfTransactions
  return Array.isArray(list) ? list.length : 0
})

// Izin akses notifikasi. Hanya build Android yang punya listener native;
// di web penangkapan memang tidak mungkin, jadi statusnya harus jujur.
const permissionDenied = computed(() => {
  if (!import.meta.client) return false
  return !isNotificationStorageAvailable()
})
</script>

<style scoped>
.pending-page {
  position: relative;
  height: 100%;
  min-height: 0;
  /* Ruang untuk header yang mengambang + handle drawer + bottom nav. */
  padding-top: 6rem;
}
</style>
