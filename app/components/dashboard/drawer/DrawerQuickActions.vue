<template>
  <!-- Drawer kontekstual (dokumen §4A Quick Actions).
       Isinya TIDAK boleh mengulang metrik halaman — dokumen §3 melarang
       duplikasi metrik finansial. Drawer = tindakan, halaman = informasi. -->
  <section class="flex flex-col gap-3">
    <div class="flex items-center justify-between">
      <p
        class="text-sm font-medium"
        :class="ui.isDark ? 'text-slate-400' : 'text-gray-400'">
        Aksi Cepat
      </p>
      <span class="text-sm" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
        {{ greeting }}
      </span>
    </div>

    <!--
      Permukaan netral untuk keempat aksi.

      Sebelumnya tiap ubin punya latar, border, dan ikon berwarna berbeda
      (emerald, rose, indigo, amber) — empat aksen pada satu layar, sehingga
      tidak ada yang menonjol dan ikon-ikonnya mengambil warnanya sendiri.
      Warna sekarang hanya muncul pada satu penanda: jumlah notifikasi
      menunggu, yang memang menandai sesuatu perlu ditindak.
    -->
    <div class="grid grid-cols-2 gap-3">
      <button
        type="button"
        class="rounded-2xl p-4 flex flex-col items-start gap-2 text-left active:scale-95 transition-colors border"
        :class="ui.isDark
          ? 'bg-slate-800/50 border-slate-700'
          : 'bg-white border-slate-200'"
        @click="openAction(() => openManualTransaction('income'))">
        <UIcon name="i-heroicons-arrow-down-circle" class="text-xl" :class="muted" />
        <span class="text-sm font-medium" :class="ui.isDark ? 'text-slate-100' : 'text-slate-800'">
          Tambah Pemasukan
        </span>
      </button>

      <button
        type="button"
        class="rounded-2xl p-4 flex flex-col items-start gap-2 text-left active:scale-95 transition-colors border"
        :class="ui.isDark
          ? 'bg-slate-800/50 border-slate-700'
          : 'bg-white border-slate-200'"
        @click="openAction(() => openManualTransaction('expense'))">
        <UIcon name="i-heroicons-arrow-up-circle" class="text-xl" :class="muted" />
        <span class="text-sm font-medium" :class="ui.isDark ? 'text-slate-100' : 'text-slate-800'">
          Tambah Pengeluaran
        </span>
      </button>

      <button
        type="button"
        class="rounded-2xl p-4 flex flex-col items-start gap-2 text-left active:scale-95 transition-colors border"
        :class="ui.isDark
          ? 'bg-slate-800/50 border-slate-700'
          : 'bg-white border-slate-200'"
        @click="openAction(() => openTransfer())">
        <UIcon name="i-heroicons-arrows-right-left" class="text-xl" :class="muted" />
        <span class="text-sm font-medium" :class="ui.isDark ? 'text-slate-100' : 'text-slate-800'">
          Pindah Dana
        </span>
      </button>

      <!-- Badge antrean: satu-satunya warna di panel ini. -->
      <button
        type="button"
        class="rounded-2xl p-4 flex flex-col items-start gap-2 text-left active:scale-95 transition-colors border relative"
        :class="ui.isDark
          ? 'bg-slate-800/50 border-slate-700'
          : 'bg-white border-slate-200'"
        @click="goPending">
        <UIcon name="i-heroicons-inbox-arrow-down" class="text-xl" :class="muted" />
        <span class="text-sm font-medium" :class="ui.isDark ? 'text-slate-100' : 'text-slate-800'">
          Notifikasi Masuk
        </span>

        <span
          v-if="pendingCount > 0"
          class="absolute top-3 right-3 min-w-[20px] h-5 px-1.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-semibold flex items-center justify-center">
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
import { useDrawerUI } from '~/composables/drawer/useDrawerUI'

const ui = useUIStore()

// Ikon mengambil peran warna teksnya (kedua), bukan warna sendiri.
const muted = computed(() => (ui.isDark ? 'text-slate-400' : 'text-slate-500'))

const { open: openManualTransaction } = useManualTransaction()
const { open: openTransfer } = useTransferModal()
const { closeDrawerInstant } = useDrawerUI()

/**
 * Tutup panel aksi cepat SEBELUM membuka form.
 *
 * Form transaksi/transfer adalah modal, dan drawer berada di bawah modal
 * (z 420 vs 445). Penutupan dipaksa SEKETIKA, bukan beranimasi 0.8s: kalau
 * beranimasi, isi panel masih meluncur turun saat modal muncul, dan setelah
 * modal ditutup potongan panel ikut muncul kembali — persis keluhan "konten
 * di dalam drawer ngintip". Yang tersisa hanya handle dan petunjuknya.
 */
const openAction = (open: () => void) => {
  closeDrawerInstant()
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
