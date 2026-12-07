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

      <!-- ============ 2. Sumber notifikasi ============
           DUA bagian, karena keduanya menjawab pertanyaan berbeda:
           - "Tersambung": sumber yang aktif mengirim. Hanya yang punya akun.
           - "Belum tersambung": sisa pilihan, supaya sumber yang baru dilepas
             bisa disambungkan lagi tanpa berpindah halaman.

           Versi sebelumnya hanya menampilkan yang tersambung, sehingga setelah
           menekan "Lepaskan" barisnya hilang dan tidak ada jalan untuk kembali. -->
      <section class="flex flex-col gap-2">
        <p
class="text-sm font-medium"
          :class="ui.isDark ? 'text-slate-400' : 'text-gray-400'">
          Sumber notifikasi
        </p>

        <p v-if="!bankStore.accounts.length" class="text-[11px]" :class="ui.isDark ? 'text-amber-300/70' : 'text-amber-700'">
          Belum ada akun. Buat akun dulu agar notifikasi bisa diteruskan.
        </p>

        <template v-else>
          <p class="text-[11px]" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
            Tersambung
          </p>

          <p
            v-if="!sources.length"
            class="text-[11px]"
            :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
            Belum ada sumber yang tersambung.
          </p>

          <ul v-else class="flex flex-col gap-1.5">
            <li
              v-for="app in sources" :key="app.packageName"
              class="rounded-xl px-3 py-2.5 flex items-center justify-between gap-3 border"
              :class="ui.isDark ? 'bg-slate-800/40 border-slate-700' : 'bg-white border-slate-200'">
              <div class="min-w-0">
                <p class="text-sm font-bold truncate" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
                  {{ app.label }}
                </p>
                <p class="text-[11px] truncate" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
                  {{ app.connectedTo ? `Tersambung ke ${app.connectedTo}` : 'Belum tersambung' }}
                </p>
              </div>

              <div class="flex items-center gap-2 shrink-0">
                <span
                  class="flex items-center gap-1 text-[11px] font-medium text-emerald-500">
                  <UIcon name="i-heroicons-check-circle" class="text-sm" />
                  Tersambung
                </span>

                <button
                  type="button"
                  class="px-2 py-1 rounded-lg text-[11px] font-bold text-rose-500 active:scale-95 transition"
                  @click="askDisconnect(app)">
                  Lepaskan
                </button>
              </div>
            </li>
          </ul>

          <!--
            Sisa pilihan. Daftarnya gabungan katalog server dan aplikasi yang
            terpasang di HP ini, dikurangi yang sudah tersambung.
          -->
          <template v-if="available.length">
            <p class="text-[11px] mt-2" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
              Belum tersambung
            </p>

            <ul class="flex flex-col gap-1.5">
              <li
                v-for="app in available" :key="app.packageName"
                class="rounded-xl px-3 py-2.5 flex items-center justify-between gap-3 border"
                :class="ui.isDark ? 'bg-slate-800/40 border-slate-700' : 'bg-white border-slate-200'">
                <div class="min-w-0">
                  <p class="text-sm font-bold truncate" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
                    {{ app.label }}
                  </p>
                  <p class="text-[11px] truncate" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
                    {{ app.installed ? 'Terpasang di perangkat ini' : 'Belum tersambung' }}
                  </p>
                </div>

                <button
                  type="button"
                  class="px-2.5 py-1 rounded-lg text-[11px] font-bold active:scale-95 transition shrink-0"
                  :class="ui.isDark ? 'bg-slate-800 text-amber-400' : 'bg-amber-50 text-amber-600'"
                  @click="askConnect(app)">
                  Sambungkan
                </button>
              </li>
            </ul>
          </template>
        </template>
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
import { useNotificationSources } from '~/composables/useNotificationSources'
import { useNotifier } from '~/composables/useNotifier'
import { isNotificationStorageAvailable } from '~/services/notificationStorage'
import { transactionService } from '~/services/transaction.service'

definePageMeta({ middleware: ['auth'], layout: 'default' })

const ui = useUIStore()
const bankStore = useBankStore()
const { handleLogout } = useDrawerActions()
const { openContext } = useDrawerContext()
const { notifySuccess, notifyError } = useNotifier()
const { refresh, link, unlink, catalogApps, unlinkedApps } = useNotificationSources()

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

/**
 * Sambungkan satu aplikasi ke sebuah akun.
 *
 * Membuka picker akun di drawer, lalu menyimpan pemetaannya. Ini SATU-SATUNYA
 * tempat menyambungkan — modal Tambah Akun tidak lagi menulis pemetaan, supaya
 * melepaskan sambungan di sini tidak mengubah daftar di modal.
 */
const askConnect = (app: { packageName: string; label: string }) => {
  openContext('account-picker', {
    full: true,
    payload: { pickerFor: 'settings-mapping' },
    onPick: async (accountId) => {
      try {
        await link(app.packageName, accountId)
        notifySuccess(`Notifikasi ${app.label} tersambung`, 'success')
      } catch {
        notifyError('Gagal menyambungkan notifikasi', 'error')
      }
    },
  })
}

/**
 * Lepaskan sambungan.
 *
 * Hanya menghapus PEMETAAN notifikasi. Akun Ledger tidak disentuh, dan daftar
 * di modal Tambah Akun tidak berubah — akunnya tetap ada di sana.
 */
const askDisconnect = (app: { packageName: string; label: string }) => {
  ui.openConfirmModal({
    title: 'Lepaskan sambungan?',
    description: `Notifikasi dari ${app.label} berhenti diteruskan ke akunnya. Akun dan riwayatnya tidak terhapus.`,
    confirmText: 'Lepaskan',
    cancelText: 'Batal',
    variant: 'danger',
    icon: 'i-heroicons-link-slash',
    onConfirm: async () => {
      try {
        await unlink(app.packageName)
        notifySuccess('Sambungan dilepas', 'success')
      } catch {
        notifyError('Gagal melepas sambungan', 'error')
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
 * Sumber yang TERSAMBUNG — hanya yang punya akun.
 *
 * Memakai pemetaan, bukan daftar aplikasi terpasang: notifikasi bisa datang
 * dari perangkat lain, jadi yang relevan di sini adalah "apakah sumber ini
 * tersambung", bukan "apakah aplikasinya ada di HP ini".
 */
const sources = computed(() => catalogApps())

/**
 * Sumber yang BELUM tersambung.
 *
 * Ada supaya melepas satu sumber tidak membuatnya mustahil disambungkan lagi:
 * barisnya pindah ke bagian ini, bukan menghilang.
 */
const available = computed(() => unlinkedApps())
</script>

<style scoped>
.settings-page {
  position: relative;
  height: 100%;
  min-height: 0;
  padding-top: 6rem;
}
</style>
