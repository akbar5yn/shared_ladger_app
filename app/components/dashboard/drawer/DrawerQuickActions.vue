<template>
  <!-- Drawer kontekstual (dokumen §4A Quick Actions).
       Isinya TIDAK boleh mengulang metrik halaman — dokumen §3 melarang
       duplikasi metrik finansial. Drawer = tindakan, halaman = informasi. -->
  <section class="flex flex-col gap-3">
    <div class="flex items-center justify-between">
      <p
        class="text-sm uppercase tracking-widest font-bold"
        :class="ui.isDark ? 'text-slate-400' : 'text-gray-400'">
        Aksi Cepat
      </p>
      <span class="text-sm" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
        {{ greeting }}
      </span>
    </div>

    <div class="grid grid-cols-2 gap-3">
      <button
        type="button"
        class="rounded-2xl p-4 flex flex-col items-start gap-2 text-left active:scale-95 transition border"
        :class="ui.isDark
          ? 'bg-emerald-500/10 border-emerald-500/25'
          : 'bg-emerald-50 border-emerald-200'"
        @click="openAction(() => openManualTransaction('income'))">
        <UIcon name="i-heroicons-arrow-down-circle" class="text-2xl text-emerald-500" />
        <span class="text-sm font-bold" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
          Tambah Pemasukan
        </span>
      </button>

      <button
        type="button"
        class="rounded-2xl p-4 flex flex-col items-start gap-2 text-left active:scale-95 transition border"
        :class="ui.isDark
          ? 'bg-rose-500/10 border-rose-500/25'
          : 'bg-rose-50 border-rose-200'"
        @click="openAction(() => openManualTransaction('expense'))">
        <UIcon name="i-heroicons-arrow-up-circle" class="text-2xl text-rose-500" />
        <span class="text-sm font-bold" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
          Tambah Pengeluaran
        </span>
      </button>

      <button
        type="button"
        class="rounded-2xl p-4 flex flex-col items-start gap-2 text-left active:scale-95 transition border"
        :class="ui.isDark
          ? 'bg-indigo-500/10 border-indigo-500/25'
          : 'bg-indigo-50 border-indigo-200'"
        @click="openAction(() => openTransfer())">
        <UIcon name="i-heroicons-arrows-right-left" class="text-2xl text-indigo-500" />
        <span class="text-sm font-bold" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
          Pindah Dana
        </span>
      </button>

      <!-- Badge antrean: pintu ke alur peninjauan notifikasi. -->
      <button
        type="button"
        class="rounded-2xl p-4 flex flex-col items-start gap-2 text-left active:scale-95 transition border relative"
        :class="ui.isDark
          ? 'bg-amber-500/10 border-amber-500/25'
          : 'bg-amber-50 border-amber-200'"
        @click="goPending">
        <UIcon name="i-heroicons-inbox-arrow-down" class="text-2xl text-amber-500" />
        <span class="text-sm font-bold" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
          Notifikasi Masuk
        </span>

        <span
          v-if="pendingCount > 0"
          class="absolute top-3 right-3 min-w-[20px] h-5 px-1.5 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center">
          {{ pendingCount }}
        </span>
      </button>
    </div>

    <p
      class="text-[11px] leading-relaxed"
      :class="ui.isDark ? 'text-slate-600' : 'text-gray-400'">
      Notifikasi pengeluaran yang belum dicatat menunggu di menu
      <span class="font-bold">Masuk</span>. Belum ada yang jadi transaksi
      sampai kamu menekan Simpan.
    </p>
  </section>
</template>

<script setup lang="ts">
import { useUIStore } from '~/stores/ui'
import { useNotifications } from '~/composables/useNotifications'
import { useManualTransaction } from '~/composables/useManualTransaction'
import { useTransferModal } from '~/composables/useTransferModal'
import { useDrawerContext } from '~/composables/drawer/useDrawerContext'

const ui = useUIStore()

const { open: openManualTransaction } = useManualTransaction()
const { open: openTransfer } = useTransferModal()
const { close: closeDrawer } = useDrawerContext()

/**
 * Tutup panel aksi cepat SEBELUM membuka form.
 *
 * Form transaksi/transfer adalah modal, dan drawer berada di bawah modal
 * (z 420 vs 445). Kalau drawer dibiarkan terbuka, ia hanya menggantung di
 * belakang backdrop lalu muncul lagi setelah modal ditutup — membingungkan.
 * Menutupnya membuat perpindahan terasa jelas: pilih aksi, panel selesai.
 */
const openAction = (open: () => void) => {
  closeDrawer()
  open()
}

// Antrean notifikasi dari server, sumber yang sama dengan halaman /pending.
const { items } = useNotifications()
const pendingCount = computed(() => items.value.length)

const greeting = computed(() => {
  const h = new Date().getHours()
  if (h < 11) return 'Selamat pagi'
  if (h < 15) return 'Selamat siang'
  if (h < 18) return 'Selamat sore'
  return 'Selamat malam'
})

const router = useRouter()
const goPending = () => {
  void router.push('/pending')
}
</script>
