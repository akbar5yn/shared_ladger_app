<template>
  <div class="settings-page flex flex-col gap-4">
    <PageHeader
      eyebrow="Konfigurasi"
      title="Pengaturan"
      subtitle="Izin notifikasi, sumber data, dan privasi." />

    <main class="flex-1 min-h-0 overflow-y-auto -mx-1 px-1 pb-32 flex flex-col gap-5">

      <!-- ============ 1. Akses notifikasi ============
           Status harus akurat (dokumen §3 Settings). -->
      <section class="flex flex-col gap-2">
        <p
class="text-sm uppercase tracking-widest font-bold"
          :class="ui.isDark ? 'text-slate-400' : 'text-gray-400'">
          Akses Notifikasi
        </p>

        <div
          class="rounded-2xl p-4 border flex items-start gap-3"
          :class="captureAvailable
            ? (ui.isDark ? 'bg-emerald-500/10 border-emerald-500/25' : 'bg-emerald-50 border-emerald-200')
            : (ui.isDark ? 'bg-amber-500/10 border-amber-500/25' : 'bg-amber-50 border-amber-200')">
          <UIcon
            :name="captureAvailable ? 'i-heroicons-check-badge' : 'i-heroicons-exclamation-triangle'"
            class="text-xl shrink-0"
            :class="captureAvailable ? 'text-emerald-500' : 'text-amber-500'" />

          <div class="min-w-0">
            <p class="text-sm font-bold" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
              {{ captureAvailable ? 'Penangkapan notifikasi aktif' : 'Penangkapan notifikasi tidak tersedia' }}
            </p>
            <p class="text-[11px] mt-1 leading-relaxed" :class="ui.isDark ? 'text-slate-400' : 'text-gray-500'">
              <template v-if="captureAvailable">
                Notifikasi dari aplikasi bank yang didukung akan ditangkap dan
                menunggu peninjauan kamu.
              </template>
              <template v-else>
                Ledger hanya dapat menangkap notifikasi di aplikasi Android.
                Di versi web, kamu tetap bisa mencatat transaksi secara manual.
              </template>
            </p>
          </div>
        </div>
      </section>

      <!-- ============ 2. Sumber yang didukung ============ -->
      <section class="flex flex-col gap-2">
        <p
class="text-sm uppercase tracking-widest font-bold"
          :class="ui.isDark ? 'text-slate-400' : 'text-gray-400'">
          Sumber Notifikasi
        </p>

        <ul class="flex flex-col gap-1.5">
          <li
            v-for="src in sources" :key="src.pkg"
            class="rounded-xl px-3 py-2.5 flex items-center justify-between gap-3 border"
            :class="ui.isDark ? 'bg-slate-800/40 border-slate-700' : 'bg-white border-slate-200'">
            <div class="min-w-0">
              <p class="text-sm font-bold" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
                {{ src.label }}
              </p>
              <p class="text-[11px] truncate" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
                {{ src.pkg }}
              </p>
            </div>
            <span
              class="text-[10px] font-black px-2 py-0.5 rounded-full shrink-0"
              :class="src.enabled
                ? 'bg-emerald-500/15 text-emerald-500'
                : 'bg-slate-500/15 text-slate-400'">
              {{ src.enabled ? 'Aktif' : 'Tidak aktif' }}
            </span>
          </li>
        </ul>
      </section>

      <!-- ============ 3. Pemetaan sumber → akun ============
           Saat ini masih otomatis (nama akun mengandung kata kunci bank).
           Pemetaan manual butuh tabel di backend — tahap berikutnya. -->
      <section class="flex flex-col gap-2">
        <p
class="text-sm uppercase tracking-widest font-bold"
          :class="ui.isDark ? 'text-slate-400' : 'text-gray-400'">
          Pemetaan ke Akun
        </p>

        <div
          class="rounded-2xl p-4 border"
          :class="ui.isDark ? 'bg-slate-800/40 border-slate-700' : 'bg-white border-slate-200'">
          <p class="text-sm leading-relaxed" :class="ui.isDark ? 'text-slate-300' : 'text-slate-700'">
            Saat ini akun dicocokkan <span class="font-bold">otomatis</span> dari
            nama akun: nama akun harus mengandung kata kunci bank
            (mis. akun bernama "BCA" untuk notifikasi BCA).
          </p>
          <p class="text-[11px] mt-2 leading-relaxed" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
            Pemetaan manual per sumber akan tersedia pada tahap berikutnya,
            supaya satu bank bisa diarahkan ke beberapa akun dan kamu bisa
            memperbaiki kecocokan yang salah.
          </p>
        </div>
      </section>

      <!-- ============ 4. Privasi ============
           Jelaskan apa yang ditangkap dan apa yang tidak (dokumen §3, §10). -->
      <section class="flex flex-col gap-2">
        <p
class="text-sm uppercase tracking-widest font-bold"
          :class="ui.isDark ? 'text-slate-400' : 'text-gray-400'">
          Privasi
        </p>

        <div
          class="rounded-2xl p-4 border text-sm leading-relaxed"
          :class="ui.isDark ? 'bg-slate-800/40 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-700'">
          <p class="font-bold mb-1">Yang ditangkap</p>
          <p class="text-[11px] mb-3" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
            Judul, isi, nama aplikasi sumber, dan waktu — hanya untuk mendeteksi
            nominal, merchant, dan arah transaksi.
          </p>

          <p class="font-bold mb-1">Tidak pernah disimpan</p>
          <p class="text-[11px]" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
            Kode OTP, PIN, password, dan kredensial autentikasi lain tidak
            disimpan maupun dicatat.
          </p>
        </div>
      </section>

      <!-- ============ 5. Preferensi ============ -->
      <section class="flex flex-col gap-2">
        <p
class="text-sm uppercase tracking-widest font-bold"
          :class="ui.isDark ? 'text-slate-400' : 'text-gray-400'">
          Preferensi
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
import PageHeader from '~/components/ui/PageHeader.vue'
import { useUIStore } from '~/stores/ui'
import { useDrawerActions } from '~/composables/drawer/useDrawerActions'
import { isNotificationStorageAvailable } from '~/services/notificationStorage'
import { ALLOWED_PACKAGES } from '../../../constant/package.helper'

definePageMeta({ middleware: ['auth'], layout: 'default' })

const ui = useUIStore()
const { handleLogout } = useDrawerActions()

// Plugin native hanya ada di build Android. Di web penangkapan memang tidak
// mungkin, jadi statusnya harus jujur — bukan "aktif".
const captureAvailable = computed(() => {
  if (!import.meta.client) return false
  return isNotificationStorageAvailable()
})

// Label manusiawi untuk paket yang diizinkan frontend.
const labelFor = (pkg: string) => {
  const map: Record<string, string> = {
    aladin: 'Bank Aladin',
    telegram: 'Telegram (uji)',
    bca: 'BCA Mobile',
    bni: 'BNI Mobile',
  }
  return map[pkg] ?? pkg
}

const sources = computed(() =>
  ALLOWED_PACKAGES.map((pkg) => ({
    pkg,
    label: labelFor(pkg),
    enabled: captureAvailable.value,
  })),
)
</script>

<style scoped>
.settings-page {
  position: relative;
  height: 100%;
  min-height: 0;
  padding-top: 6rem;
}
</style>
