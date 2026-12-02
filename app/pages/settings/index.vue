<template>
  <div class="settings-page flex flex-col gap-4">
    <PageHeader
      title="Pengaturan"
      subtitle="Izin notifikasi, sumber data, dan privasi" />

    <main class="flex-1 min-h-0 overflow-y-auto px-4 pb-32 flex flex-col gap-5">

      <!-- ============ 1. Akses notifikasi ============
           Status harus akurat (dokumen §3 Settings). -->
      <section class="flex flex-col gap-2">
        <p
class="text-sm font-medium"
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

      <!-- ============ 2. Sumber yang sudah tertaut ============
           Hanya yang tertaut yang ditampilkan.

           Badge "Aktif" sebelumnya menyesatkan: nilainya `captureAvailable`,
           yaitu "perangkat ini bisa menangkap notifikasi" — sama untuk SEMUA
           baris, termasuk yang belum ditautkan. Jadi BNI tampak "Aktif"
           padahal belum tentu meneruskan apa pun. -->
      <section class="flex flex-col gap-2">
        <p
class="text-sm font-medium"
          :class="ui.isDark ? 'text-slate-400' : 'text-gray-400'">
          Sumber notifikasi
        </p>

        <p v-if="!linkedSources.length" class="text-[11px]" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
          Belum ada aplikasi yang ditautkan. Tautkan dari tombol Tambah di halaman Akun.
        </p>

        <ul v-else class="flex flex-col gap-1.5">
          <li
            v-for="src in linkedSources" :key="src.pkg"
            class="rounded-xl px-3 py-2.5 flex items-center justify-between gap-3 border"
            :class="ui.isDark ? 'bg-slate-800/40 border-slate-700' : 'bg-white border-slate-200'">
            <div class="min-w-0">
              <p class="text-sm font-bold" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
                {{ src.label }}
              </p>
              <p class="text-[11px] truncate" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
                {{ src.accountName ? `Diteruskan ke ${src.accountName}` : 'Belum ada akun tujuan' }}
              </p>
            </div>
          </li>
        </ul>
      </section>

      <!-- ============ 3. Lepas tautan ============
           Pengaturan pemetaan yang dulu terpisah DIHAPUS.

           Alasannya: menautkan aplikasi kini terjadi sekaligus saat akun dibuat
           (satu aksi "Tautkan"), sehingga akun tujuan selalu pasti. Menyediakan
           pemetaan manual di sini hanya membuat dua tempat yang bisa berbeda —
           persis kebingungan "BNI aktif di sini tapi 'Buat' di modal Tambah".

           Yang tersisa hanya jalan keluar: melepas tautan. -->
      <section v-if="linkedSources.length" class="flex flex-col gap-2">
        <p
class="text-sm font-medium"
          :class="ui.isDark ? 'text-slate-400' : 'text-gray-400'">
          Kelola tautan
        </p>

        <ul class="flex flex-col gap-1.5">
          <li
            v-for="src in linkedSources" :key="src.pkg"
            class="rounded-xl px-3 py-2.5 flex items-center justify-between gap-3 border"
            :class="ui.isDark ? 'bg-slate-800/40 border-slate-700' : 'bg-white border-slate-200'">
            <div class="min-w-0">
              <p class="text-sm font-bold truncate" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
                {{ src.label }}
              </p>
              <p class="text-[11px] truncate" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
                {{ src.accountName ?? 'Belum ada akun tujuan' }}
              </p>
            </div>

            <button
              type="button"
              class="px-2 py-1 rounded-lg text-[11px] font-bold text-rose-500 active:scale-95 transition shrink-0"
              @click="clearMapping(src.pkg)">
              Lepas
            </button>
          </li>
        </ul>
      </section>

      <!-- ============ 4. Privasi ============
           Jelaskan apa yang ditangkap dan apa yang tidak (dokumen §3, §10). -->
      <section class="flex flex-col gap-2">
        <p
class="text-sm font-medium"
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
class="text-sm font-medium"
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
import PageHeader from '~/components/layout/PageHeader.vue'
import { useUIStore } from '~/stores/ui'
import { useBankStore } from '~/stores/banks'
import { useDrawerActions } from '~/composables/drawer/useDrawerActions'
import { useNotificationSources } from '~/composables/useNotificationSources'
import { useNotifier } from '~/composables/useNotifier'
import { isNotificationStorageAvailable } from '~/services/notificationStorage'
import { transactionService } from '~/services/transaction.service'
import { sourceLabel } from '../../../constant/package.helper'

definePageMeta({ middleware: ['auth'], layout: 'default' })

const ui = useUIStore()
const bankStore = useBankStore()
const { handleLogout } = useDrawerActions()
const { notifySuccess, notifyError } = useNotifier()
const { refresh, removeMapping, mappings, appOptions } = useNotificationSources()

onMounted(async () => {
  if (!bankStore.accounts.length) {
    try {
      const res = await transactionService().getAccount()
      if (res.success) bankStore.setAccounts(res.data)
    } catch (e) {
      console.error('Gagal memuat akun', e)
    }
  }
  await refresh()
})

// Pemilihan akun manual dihapus bersama bagian "Pemetaan ke Akun": penautan
// kini terjadi sekali saat akun dibuat, jadi tidak ada dua tempat yang bisa
// berbeda. Yang tersisa hanya melepas tautan.

const clearMapping = (sourcePkg: string) => {
  ui.openConfirmModal({
    title: 'Hapus pemetaan?',
    description:
      'Notifikasi dari sumber ini tidak lagi otomatis diarahkan ke akun tersebut.',
    confirmText: 'Hapus',
    cancelText: 'Batal',
    variant: 'danger',
    icon: 'i-heroicons-exclamation-triangle',
    onConfirm: async () => {
      try {
        await removeMapping(sourcePkg)
        notifySuccess('Pemetaan dihapus', 'success')
      } catch {
        notifyError('Gagal menghapus pemetaan', 'error')
      }
    },
  })
}

// Plugin native hanya ada di build Android. Di web penangkapan memang tidak
// mungkin.
const captureAvailable = computed(() => {
  if (!import.meta.client) return false
  return isNotificationStorageAvailable()
})

/**
 * Sumber notifikasi yang SUDAH DITAUTKAN.
 *
 * Daftar ini berasal dari pemetaan server, bukan dari konstanta klien. Itulah
 * bedanya dengan versi lama yang menampilkan semua bank dan memberi badge
 * "Aktif" — badge itu sebenarnya hanya berarti "perangkat bisa menangkap",
 * sama untuk semua baris, sehingga BNI tampak aktif padahal belum tertaut.
 *
 * Label aplikasi diambil dari daftar yang didukung; package yang tidak dikenal
 * (ditautkan manual) tetap ditampilkan apa adanya supaya tidak hilang diam-diam.
 */
const linkedSources = computed(() => {
  const catalog = appOptions(bankStore.accounts ?? [])

  return mappings.value.map((m) => {
    const known = catalog.find((c) => c.packageName === m.sourcePkg)
    return {
      pkg: m.sourcePkg,
      label: known?.label ?? sourceLabel(m.sourcePkg),
      accountName: m.account?.name ?? null,
    }
  })
})

// Peringatan "sumber belum dipetakan" ikut dihapus: sumber yang ditampilkan di
// sini sudah PASTI tertaut, jadi tidak ada lagi sumber "belum dipetakan" yang
// perlu diperingatkan. Daftar aplikasi yang bisa ditautkan ada di modal Tambah
// Akun, tempat tindakannya berada.
</script>

<style scoped>
.settings-page {
  position: relative;
  height: 100%;
  min-height: 0;
  padding-top: 6rem;
}
</style>
