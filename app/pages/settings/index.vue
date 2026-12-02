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

      <!-- ============ 2. Sumber yang didukung ============ -->
      <section class="flex flex-col gap-2">
        <p
class="text-sm font-medium"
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
           Pemetaan eksplisit (dokumen §6). Satu paket bank bisa mewakili
           beberapa rekening, jadi user menetapkannya di sini — bukan ditebak
           dari nama akun. -->
      <section class="flex flex-col gap-2">
        <p
class="text-sm font-medium"
          :class="ui.isDark ? 'text-slate-400' : 'text-gray-400'">
          Pemetaan ke Akun
        </p>

        <p class="text-[11px] leading-relaxed" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
          Tentukan akun Ledger untuk tiap sumber notifikasi. Tanpa pemetaan,
          notifikasi hanya otomatis masuk bila kamu punya tepat satu akun.
        </p>

        <ul class="flex flex-col gap-1.5">
          <li
            v-for="src in sources" :key="src.pkg"
            class="rounded-xl px-3 py-2.5 flex items-center justify-between gap-3 border"
            :class="ui.isDark ? 'bg-slate-800/40 border-slate-700' : 'bg-white border-slate-200'">
            <div class="min-w-0">
              <p class="text-sm font-bold truncate" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
                {{ src.label }}
              </p>
              <p class="text-[11px] truncate" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
                {{ accountFor(src.pkg)?.name ?? 'Belum dipetakan' }}
              </p>
            </div>

            <div class="flex items-center gap-1 shrink-0">
              <button
                type="button"
                class="px-2.5 py-1 rounded-lg text-[11px] font-bold active:scale-95 transition"
                :class="ui.isDark ? 'bg-slate-800 text-amber-400' : 'bg-amber-50 text-amber-600'"
                @click="chooseAccount(src.pkg)">
                {{ accountFor(src.pkg) ? 'Ubah' : 'Pilih akun' }}
              </button>
              <button
                v-if="accountFor(src.pkg)"
                type="button"
                class="px-2 py-1 rounded-lg text-[11px] font-bold text-rose-500 active:scale-95 transition"
                @click="clearMapping(src.pkg)">
                Hapus
              </button>
            </div>
          </li>
        </ul>

        <p v-if="!bankStore.accounts.length" class="text-[11px]" :class="ui.isDark ? 'text-amber-300/70' : 'text-amber-700'">
          Belum ada akun. Tambahkan akun terlebih dahulu.
        </p>

        <!--
          Peringatan yang mencegah notifikasi hilang diam-diam.

          Selama user punya lebih dari satu akun, sumber tanpa pemetaan tidak
          bisa ditebak server: notifikasinya berhenti di "perlu pilih akun".
          Tanpa peringatan ini, gejalanya tampak seperti "notifikasi tidak
          terdeteksi" padahal hanya belum dipetakan.
        -->
        <p
          v-else-if="unmappedSources.length"
          class="text-[11px] leading-relaxed rounded-lg px-2.5 py-2"
          :class="ui.isDark ? 'bg-amber-500/10 text-amber-200' : 'bg-amber-50 text-amber-800'">
          {{ unmappedSources.length }} sumber belum dipetakan:
          {{ unmappedSources.map((s) => s.label).join(', ') }}.
          Notifikasi dari sumber itu tidak akan otomatis masuk ke akun mana pun.
        </p>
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
import { useDrawerContext } from '~/composables/drawer/useDrawerContext'
import { useNotificationMappings } from '~/composables/useNotificationMappings'
import { useNotifier } from '~/composables/useNotifier'
import { isNotificationStorageAvailable } from '~/services/notificationStorage'
import { transactionService } from '~/services/transaction.service'
import { ALLOWED_PACKAGES, sourceLabel } from '../../../constant/package.helper'

definePageMeta({ middleware: ['auth'], layout: 'default' })

const ui = useUIStore()
const bankStore = useBankStore()
const { handleLogout } = useDrawerActions()
const { openContext } = useDrawerContext()
const { notifySuccess, notifyError } = useNotifier()
const { accountFor, refresh, setMapping, removeMapping } = useNotificationMappings()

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

// Pilih akun lewat drawer (bukan dropdown), lalu simpan pemetaannya.
// Tanpa returnTo: pemanggilnya halaman, bukan drawer — drawer cukup tertutup
// setelah memilih.
const chooseAccount = (sourcePkg: string) => {
  openContext('account-picker', {
    full: true,
    payload: { pickerFor: 'settings-mapping' },
    onPick: async (accountId) => {
      try {
        await setMapping(sourcePkg, accountId)
        notifySuccess('Pemetaan akun disimpan', 'success')
      } catch {
        notifyError('Gagal menyimpan pemetaan', 'error')
      }
    },
  })
}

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
// mungkin, jadi statusnya harus jujur — bukan "aktif".
const captureAvailable = computed(() => {
  if (!import.meta.client) return false
  return isNotificationStorageAvailable()
})

const sources = computed(() =>
  ALLOWED_PACKAGES.map((pkg) => ({
    pkg,
    label: sourceLabel(pkg),
    enabled: captureAvailable.value,
  })),
)

/**
 * Sumber yang belum punya akun tujuan.
 *
 * Hanya relevan bila user punya lebih dari satu akun: dengan tepat satu akun,
 * server tetap bisa menebak. Dengan dua atau lebih, sumber tanpa pemetaan
 * berhenti di "perlu pilih akun" — jadi ini peringatan yang berguna, bukan
 * kebisingan.
 */
const unmappedSources = computed(() => {
  if (bankStore.accounts.length <= 1) return []
  return sources.value.filter((s) => !accountFor(s.pkg))
})
</script>

<style scoped>
.settings-page {
  position: relative;
  height: 100%;
  min-height: 0;
  padding-top: 6rem;
}
</style>
