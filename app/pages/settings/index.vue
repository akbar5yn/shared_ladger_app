<template>
  <div class="settings-page flex flex-col gap-4">
    <PageHeader
      title="Pengaturan"
      subtitle="Privasi, tampilan, dan akun" />

    <main class="flex-1 min-h-0 overflow-y-auto px-4 pb-32 flex flex-col gap-5">

      <!-- ============ 1. Privasi ============
           Satu-satunya tempat yang menjelaskan cara kerja penangkapan
           notifikasi. Pengaturannya pindah ke halaman Akun (lonceng pada tiap
           kartu), karena di sanalah keputusannya bermakna: satu aplikasi
           menunjuk satu rekening. -->
      <section class="flex flex-col gap-2">
        <p
          class="text-sm font-medium"
          :class="ui.isDark ? 'text-slate-400' : 'text-gray-400'">
          Privasi
        </p>

        <div
          class="rounded-2xl p-4 border text-sm leading-relaxed flex flex-col gap-3"
          :class="ui.isDark ? 'bg-slate-800/40 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-700'">
          <div>
            <p class="font-bold mb-1">Yang ditangkap</p>
            <p class="text-[11px] leading-relaxed" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
              Judul, isi, nama aplikasi sumber, dan waktu notifikasi — hanya
              untuk mendeteksi nominal, merchant, dan arah transaksi.
            </p>
          </div>

          <div>
            <p class="font-bold mb-1">Tidak pernah disimpan</p>
            <p class="text-[11px] leading-relaxed" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
              Kode OTP, PIN, password, dan kredensial autentikasi lain tidak
              disimpan maupun dicatat.
            </p>
          </div>

          <div>
            <p class="font-bold mb-1">Mengatur sumber notifikasi</p>
            <p class="text-[11px] leading-relaxed" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
              Buka halaman <span class="font-bold">Akun</span>, lalu tekan ikon
              lonceng di kartu rekening yang ingin menerima notifikasi.
              Lonceng menyala berarti rekening itu sedang memantau.
            </p>

            <button
              type="button"
              class="mt-2 text-[11px] font-bold underline underline-offset-2"
              :class="ui.isDark ? 'text-amber-400' : 'text-amber-600'"
              @click="goToAccounts">
              Buka halaman Akun
            </button>
          </div>

          <p
            v-if="!captureAvailable"
            class="text-[11px] leading-relaxed rounded-xl p-3"
            :class="ui.isDark ? 'bg-amber-500/10 text-amber-300' : 'bg-amber-50 text-amber-800'">
            Penangkapan notifikasi hanya tersedia di aplikasi Android. Di versi
            web, transaksi dicatat manual.
          </p>
        </div>
      </section>

      <!-- ============ 2. Tampilan ============ -->
      <section class="flex flex-col gap-2">
        <p
          class="text-sm font-medium"
          :class="ui.isDark ? 'text-slate-400' : 'text-gray-400'">
          Tampilan
        </p>

        <button
          type="button"
          class="rounded-2xl px-4 py-3 flex items-center justify-between gap-3 border active:scale-[0.99] transition"
          :class="ui.isDark ? 'bg-slate-800/40 border-slate-700' : 'bg-white border-slate-200'"
          @click="ui.toggleTheme()">
          <span class="text-sm font-bold" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
            Mode gelap
          </span>
          <span class="text-sm" :class="ui.isDark ? 'text-amber-400' : 'text-slate-500'">
            {{ ui.isDark ? 'Aktif' : 'Nonaktif' }}
          </span>
        </button>
      </section>

      <!-- ============ 3. Akun ============ -->
      <section class="flex flex-col gap-2">
        <p
          class="text-sm font-medium"
          :class="ui.isDark ? 'text-slate-400' : 'text-gray-400'">
          Akun
        </p>

        <button
          type="button"
          class="rounded-2xl px-4 py-3 flex items-center justify-between gap-3 border active:scale-[0.99] transition"
          :class="ui.isDark ? 'bg-rose-500/10 border-rose-500/25' : 'bg-rose-50 border-rose-200'"
          @click="handleLogout">
          <span class="text-sm font-bold text-rose-500">Keluar</span>
          <UIcon name="i-heroicons-arrow-right-on-rectangle" class="text-rose-500" />
        </button>
      </section>

      <p class="text-[11px] text-center" :class="ui.isDark ? 'text-slate-600' : 'text-gray-400'">
        Shared Ledger · versi aplikasi
      </p>
    </main>
  </div>
</template>

<script setup lang="ts">
import PageHeader from '~/components/layout/PageHeader.vue'
import { useUIStore } from '~/stores/ui'
import { useDrawerActions } from '~/composables/drawer/useDrawerActions'
import { isNotificationStorageAvailable } from '~/services/notificationStorage'

definePageMeta({ middleware: ['auth'], layout: 'default' })

const ui = useUIStore()
const { handleLogout } = useDrawerActions()

// Plugin native hanya ada di build Android. Di web penangkapan memang tidak
// mungkin, dan itu perlu dikatakan — bukan disembunyikan.
const captureAvailable = computed(() => {
  if (!import.meta.client) return false
  return isNotificationStorageAvailable()
})

const goToAccounts = () => navigateTo('/accounts')
</script>

<style scoped>
.settings-page {
  position: relative;
  height: 100%;
  min-height: 0;
  padding-top: 6rem;
}
</style>
