<template>
  <div class="transactions-page flex flex-col gap-4">
    <PageHeader
      eyebrow="Catatan"
      title="Transaksi"
      subtitle="Hanya transaksi yang sudah terkonfirmasi.">
      <template #action>
        <button
          type="button"
          class="px-3 py-1.5 rounded-full text-sm font-bold active:scale-95 transition"
          :class="ui.isDark ? 'bg-slate-800 text-slate-200' : 'bg-slate-100 text-slate-700'"
          @click="reload">
          Muat ulang
        </button>
      </template>
    </PageHeader>

    <main class="flex-1 min-h-0 overflow-y-auto -mx-1 px-1 pb-32">
      <!-- Konten riwayat dipakai ulang apa adanya: total, efisiensi saldo,
           baris per tanggal, dan aksi edit. -->
      <DrawerHistory />
    </main>
  </div>
</template>

<script setup lang="ts">
import PageHeader from '~/components/ui/PageHeader.vue'
import { useUIStore } from '~/stores/ui'
import DrawerHistory from '~/components/dashboard/drawer/DrawerHistory.vue'
import { useHistoryLoader } from '~/composables/drawer/useHistoryLoader'

definePageMeta({ middleware: ['auth'], layout: 'default' })

const ui = useUIStore()
const { loadHistory } = useHistoryLoader()

const reload = () => {
  void loadHistory()
}
</script>

<style scoped>
.transactions-page {
  position: relative;
  height: 100%;
  min-height: 0;
  padding-top: 6rem;
}
</style>
