<template>
  <div class="pending-page flex flex-col gap-4">
    <PageHeader
      eyebrow="Peninjauan"
      title="Notifikasi Masuk"
      subtitle="Belum jadi transaksi sampai kamu tekan Simpan.">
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

    <main class="flex-1 min-h-0 overflow-y-auto px-4 pb-32 flex flex-col gap-4">
      <!-- Permission status: pemberitahuan, bukan penghalang -->
      <div
        v-if="permissionDenied"
        class="rounded-2xl p-4 text-sm leading-relaxed"
        :class="ui.isDark ? 'bg-amber-500/10 text-amber-200' : 'bg-amber-50 text-amber-800'">
        <p class="font-bold mb-1">Akses notifikasi belum aktif</p>
        <p>Ledger belum dapat menangkap notifikasi pengeluaran di perangkat ini.</p>
        <p class="mt-1 text-[11px]" :class="ui.isDark ? 'text-amber-300/70' : 'text-amber-700/80'">
          Kamu tetap bisa mencatat manual lewat aksi cepat, dan meninjau
          notifikasi yang sudah tertangkap di bawah.
        </p>
      </div>

      <!-- Error -->
      <div
        v-if="error"
        class="rounded-2xl p-3 text-sm"
        :class="ui.isDark ? 'bg-rose-500/10 text-rose-300' : 'bg-rose-50 text-rose-600'">
        {{ error }}
      </div>

      <!-- Loading -->
      <div v-if="isLoading" class="flex flex-col gap-2">
        <div
          v-for="i in 3" :key="i"
          class="h-20 rounded-2xl animate-pulse"
          :class="ui.isDark ? 'bg-slate-800/60' : 'bg-slate-100'" />
      </div>

      <!-- Kosong -->
      <div
        v-else-if="!items.length"
        class="py-12 flex flex-col items-center gap-2 text-center">
        <UIcon name="i-heroicons-inbox" class="text-4xl text-slate-300" />
        <p class="text-sm" :class="ui.isDark ? 'text-slate-400' : 'text-gray-500'">
          Belum ada notifikasi pengeluaran yang perlu ditinjau.
        </p>
        <p class="text-[11px] max-w-[260px]" :class="ui.isDark ? 'text-slate-600' : 'text-gray-400'">
          Notifikasi bank akan muncul di sini setelah ditangkap di perangkat
          Android.
        </p>
      </div>

      <template v-else>
        <!-- Ringkasan: jelas terpisah dari saldo terkonfirmasi -->
        <div
          class="rounded-2xl p-3 text-[11px] leading-relaxed"
          :class="ui.isDark ? 'bg-slate-800/50 text-slate-400' : 'bg-slate-50 text-gray-500'">
          {{ actionableCount }} notifikasi menunggu. Saldo terkonfirmasi
          <span class="font-bold">belum</span> berubah karena antrean ini.
        </div>

        <!-- Belum cocok akun: diminta memilih lebih dulu -->
        <section v-if="groups.unmatched.length" class="flex flex-col gap-2">
          <p class="text-sm font-bold text-amber-500">Perlu pilih akun</p>
          <p class="text-[11px]" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
            Akun Ledger belum cocok dengan sumber notifikasi ini. Pilih akun yang
            benar untuk melanjutkan.
          </p>

          <ul class="flex flex-col gap-2">
            <li v-for="item in groups.unmatched" :key="item.id">
              <NotificationRow :item="item" @review="openReview" />
            </li>
          </ul>
        </section>

        <!-- Sudah cocok: dikelompokkan per akun -->
        <section
          v-for="group in groups.matched"
          :key="group.id"
          class="flex flex-col gap-2">
          <p class="text-sm font-bold" :class="ui.isDark ? 'text-slate-300' : 'text-slate-700'">
            {{ group.name }}
          </p>
          <ul class="flex flex-col gap-2">
            <li v-for="item in group.items" :key="item.id">
              <NotificationRow :item="item" @review="openReview" />
            </li>
          </ul>
        </section>
      </template>
    </main>
  </div>
</template>

<script setup lang="ts">
import PageHeader from '~/components/ui/PageHeader.vue'
import { useUIStore } from '~/stores/ui'
import { useNotifications } from '~/composables/useNotifications'
import { isNotificationStorageAvailable } from '~/services/notificationStorage'
import NotificationRow from '~/components/pending/NotificationRow.vue'
import { useDrawerContext } from '~/composables/drawer/useDrawerContext'
import type { IPendingNotification } from '~/services/notification.service'

definePageMeta({ middleware: ['auth'], layout: 'default' })

const ui = useUIStore()
const { items, isLoading, error, groups, actionableCount, refresh } = useNotifications()
const { openContext } = useDrawerContext()

onMounted(refresh)

const reload = () => {
  void refresh()
}

// Di web tidak ada listener notifikasi; statusnya harus jujur.
const permissionDenied = computed(() => {
  if (!import.meta.client) return false
  return !isNotificationStorageAvailable()
})

// Buka peninjauan di drawer (dokumen §4B): drawer sudah menjadi tempat semua
// interaksi kontekstual, jadi tidak perlu modal terpisah.
const openReview = (item: IPendingNotification) => {
  openContext('pending-review', {
    payload: { pendingNotificationId: item.id },
    full: true,
  })
}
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
