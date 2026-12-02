<template>
  <!-- Teleport ke <body> WAJIB.
       Nuxt UI membungkus seluruh aplikasi dengan `<div class="isolate">`
       (`isolation: isolate`), dan itu membentuk stacking context. Akibatnya
       z-index drawer (470) terkurung di dalamnya dan KALAH oleh modal (445)
       yang di-teleport langsung ke <body> — persis bug "pemilih akun muncul di
       bawah modal alokasi". Mengukur z-index elemen saja tidak menangkap ini;
       yang menentukan adalah stacking context leluhurnya. -->
  <Teleport to="body">
  <section
    id="drawer"
    class="pointer-events-auto fixed inset-x-0 rounded-t-[28px] shadow-[0_-20px_50px_rgba(0,0,0,0.2)] flex flex-col overflow-hidden transition-all"
    :style="{
      // Saat panel SEDANG bergerak (drag/settle/buka), pakai `currentTop`
      // supaya animasinya jalan. Saat sudah tertutup, posisi DIKUNCI ke
      // `snapTops.closed` (nilainya sama dengan `limits.max`).
      //
      // Kenapa dikunci: `currentTop` bisa basi. Modal yang dibuka dari aksi
      // cepat memakai scroll-lock dan keyboard mengubah tinggi viewport, lalu
      // `updatePositions()` menghitung ulang `limits.max` — sementara
      // `currentTop` bisa saja tertinggal di nilai lama. Akibatnya panel
      // berhenti di atas posisi tertutupnya: isi menyembul dan teks petunjuk
      // terdorong ke atas. Mengunci ke `snapTops.closed` membuat gejala itu
      // tidak mungkin terjadi, apa pun yang berubah selama modal terbuka.
      top: !isMounted
        ? '100vh'
        : isOpen || isDragging || isSettling
          ? `${currentTop}px`
          : `${snapTops.closed}px`,
      // Berhenti DI ATAS bottom nav supaya tab tetap bisa ditekan.
      bottom: `${navHeight}px`,
      // SKALA Z-INDEX (satu-satunya tempat yang mendokumentasikannya):
      //   110 nav · 420 drawer biasa · 430 konten modal · 440 overlay modal
      //   445 modal · 470 drawer-sebagai-pemilih · 480 dialog konfirmasi · 600 toast
      //
      // Drawer hanya naik ke 470 ketika ia dipakai sebagai PEMILIH dari dalam
      // modal (mis. tombol Dari akun di modal alokasi). Selain itu ia tetap
      // 420 — DI BAWAH modal — supaya form yang dibuka dari aksi cepat tidak
      // tertutup oleh drawer-nya sendiri.
      zIndex: isOpen && aboveModal ? 470 : 420,
      transform: `translateZ(0)`,
      // `isInstant` mematikan transisi saat menutup seketika (aksi cepat ->
      // modal), supaya isi panel tidak ikut terlihat saat modal muncul.
      transition: isDragging || isInstant
        ? 'none'
        : 'top 0.8s cubic-bezier(0.16, 1, 0.3, 1), background-color 0.7s ease, border-color 0.7s ease',
    }" :class="[
      ui.isDark ? 'bg-slate-900 text-white' : 'bg-white text-slate-900',
      isMounted ? 'opacity-100' : 'opacity-0',
    ]">
    <!-- Header drawer. Saat tertutup hanya handle yang terlihat — petunjuk
         bahwa panel bisa ditarik ke atas. Tombol panah = toggle eksplisit. -->
    <div id="drawer-header" class="pt-3 pb-2 select-none">
      <div
        class="flex items-center justify-between gap-3 px-6 mt-2"
        @touchstart="onTouchStart" @touchmove="onTouchMove" @touchend="onTouchEnd">
        <div class="min-w-0 flex flex-col">
          <!-- Judul konteks: memberi tahu user panel APA yang sedang terbuka.
               Tanpa ini, drawer akun terlihat sama seperti aksi cepat. -->
          <p
            v-if="isOpen && contextTitle"
            class="text-base font-bold truncate leading-tight"
            :class="ui.isDark ? 'text-white' : 'text-slate-900'">
            {{ contextTitle }}
          </p>
          <p
            class="text-sm truncate transition-colors duration-500"
            :class="isOpen && contextTitle
              ? (ui.isDark ? 'text-slate-500 text-[11px]' : 'text-gray-400 text-[11px]')
              : (ui.isDark ? 'text-slate-300' : 'text-gray-600')">
            {{ hintText }}
          </p>
        </div>

        <button
          type="button"
          class="w-8 h-8 shrink-0 flex items-center justify-center rounded-lg transition active:scale-90"
          :class="ui.isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'"
          :aria-label="isOpen ? `Tutup ${contextTitle || 'aksi cepat'}` : 'Buka aksi cepat'"
          @touchstart.stop @touchend.stop @click="onHeaderToggle">
          <UIcon
            :name="isOpen ? 'i-heroicons-chevron-down' : 'i-heroicons-chevron-up'"
            class="text-base transition-transform duration-300" />
        </button>
      </div>
    </div>

    <!-- Isi drawer ditentukan oleh KONTEKS aktif (dokumen §4). Hanya satu
         konteks pada satu waktu; tidak ada drawer bersarang.
         id dipakai useDrawerUI.measureCompact untuk mengukur tinggi isi panel
         aksi cepat, supaya drawer berhenti tepat setelah isinya habis.

         `invisible` saat tertutup: penjaga terakhir supaya isi tidak pernah
         terlihat walau posisi panel salah. Tetap memakai `visibility`, bukan
         `display`, supaya tata letak (dan perhitungan tinggi di
         measureCompact) tidak berubah. -->
    <div
      id="drawer-content"
      class="relative flex-1 overflow-y-auto px-6 pb-6 no-scrollbar"
      :class="isOpen ? '' : 'invisible'">
      <slot>
        <DrawerQuickActions v-if="context === 'quick-actions'" />
        <DrawerCategoryPicker v-else-if="context === 'category-picker'" />
        <DrawerAccountPicker v-else-if="context === 'account-picker'" />
        <DrawerFundPicker v-else-if="context === 'fund-picker'" />
        <DrawerTxDetail v-else-if="context === 'tx-detail'" />
        <DrawerFilter v-else-if="context === 'filter'" />
        <DrawerPendingReview v-else-if="context === 'pending-review'" />
      </slot>
    </div>

    <!-- //SECTION modal -->
    <ManualTransactionModal />

    <!-- Edit riwayat: dipakai tombol pensil di riwayat transaksi -->
    <EditTransactionModal />

    <!-- Transfer antar akun (bukan income/expense) -->
    <TransferModal />

    <ConfirmModal />
  </section>
  </Teleport>
</template>

<script setup lang="ts">
import { useUIStore } from '~/stores/ui'
import { useBankStore } from '~/stores/banks'
import { useDrawerUI } from '~/composables/drawer/useDrawerUI'
import { useNetWorth } from '~/composables/useNetWorth'
import ManualTransactionModal from './ManualTransactionModal.vue'
import EditTransactionModal from './EditTransactionModal.vue'
import TransferModal from './TransferModal.vue'
import DrawerQuickActions from './drawer/DrawerQuickActions.vue'
import DrawerCategoryPicker from './drawer/DrawerCategoryPicker.vue'
import DrawerAccountPicker from './drawer/DrawerAccountPicker.vue'
import DrawerFundPicker from './drawer/DrawerFundPicker.vue'
import DrawerTxDetail from './drawer/DrawerTxDetail.vue'
import DrawerFilter from './drawer/DrawerFilter.vue'
import DrawerPendingReview from './drawer/DrawerPendingReview.vue'
import ConfirmModal from '../ui/modals/ConfirmModal.vue'
import { useDrawerContext, type DrawerContext } from '~/composables/drawer/useDrawerContext'

const ui = useUIStore()
const bankStore = useBankStore()

// Konteks menentukan isi drawer; bukan lagi halaman yang menentukannya.
const { context, reset: resetDrawerContext } = useDrawerContext()

const {
  currentTop,
  isDragging,
  isSettling,
  isMounted,
  navHeight,
  onTouchStart,
  onTouchMove,
  onTouchEnd,
  updatePositions,
  initialHeight,
  initObserver,
  toggle,
  isOpen,
  isHalf,
  snapTops,
  setProfile,
  measureCompact,
  aboveModal,
  isInstant,
} = useDrawerUI()

/**
 * Judul per konteks, tampil di header saat drawer terbuka.
 *
 * Ini menjawab keluhan "drawer akun terlihat sama seperti aksi cepat": user
 * harus tahu panel apa yang sedang ia lihat, sama seperti modal punya judul.
 * `quick-actions` sengaja kosong — header-nya sudah berbunyi "AKSI CEPAT".
 */
const CONTEXT_TITLES: Record<DrawerContext, string> = {
  'quick-actions': '',
  'category-picker': 'Pilih Kategori',
  'account-picker': 'Pilih Akun',
  'fund-picker': 'Pilih Dana',
  'tx-detail': 'Detail Transaksi',
  filter: 'Filter Transaksi',
  'pending-review': 'Tinjau Notifikasi',
}

const contextTitle = computed(() => CONTEXT_TITLES[context.value] ?? '')

// Panel aksi cepat memakai profil setinggi isi; konteks lain butuh ruang penuh.
watch(
  context,
  (next) => {
    setProfile(next === 'quick-actions' ? 'compact' : 'full')
  },
  { immediate: true },
)

// Ukur ulang setelah isi dirender; tinggi konten aksi cepat bisa berubah.
watch(context, async () => {
  await nextTick()
  measureCompact()
})

/**
 * SATU tempat untuk mereset konteks saat drawer tertutup, apa pun jalurnya:
 * tombol header, drag ke bawah, atau pemanggilan programatik. Sebelumnya
 * konteks hanya direset saat pindah route, sehingga membuka lagi memunculkan
 * panel lama (bug 3a).
 */
watch(isOpen, (open, wasOpen) => {
  if (wasOpen && !open) resetDrawerContext()
})

/**
 * Tombol header: buka/tutup. Reset konteks ditangani watcher di atas, jadi
 * di sini cukup toggle.
 */
const onHeaderToggle = () => toggle()

// Petunjuk mengikuti posisi sebenarnya. Saat panel aksi cepat (compact)
// sudah pas setinggi isinya, "geser ke atas untuk memperbesar" menyesatkan —
// jadi petunjuknya langsung "geser ke bawah untuk menutup".
const hintText = computed(() => {
  if (!isOpen.value) return 'Geser ke atas untuk aksi cepat'
  if (isHalf.value) return 'Geser ke atas untuk memperbesar'
  return 'Geser ke bawah untuk menutup'
})

// Data kekayaan dimuat ulang saat drawer dibuka atau akun aktif berubah.
const { refresh: refreshNetWorth } = useNetWorth()

watch(isOpen, (open) => {
  if (open) refreshNetWorth()
})

watch(() => bankStore.activeAccountId, () => {
  if (isOpen.value) refreshNetWorth()
})

watch(
  () => ui.isPageLoading,
  async (loading) => {
    if (!loading) {
      await nextTick()
      setTimeout(() => {
        updatePositions()
        initObserver()
      }, 500)
    }
  },
)

onMounted(() => {
  initialHeight.value = window.innerHeight
  const mainSlot = document.getElementById('main-slot')
  if (mainSlot) {
    const resizeObserver = new ResizeObserver(() => updatePositions())
    resizeObserver.observe(mainSlot)
    onUnmounted(() => resizeObserver.disconnect())
  }

  setTimeout(() => {
    updatePositions()
    // Observer dipasang langsung, bukan menunggu `isPageLoading` false —
    // hanya /dashboard yang me-reset flag itu, jadi halaman lain tidak pernah
    // menginisialisasi observer dan posisi drawer menjadi basi.
    initObserver()
    isMounted.value = true
  }, 500)

  window.addEventListener('resize', updatePositions)
  // Bottom nav diukur setelah layout selesai, bukan pada saat mount.
  setTimeout(updatePositions, 100)
})

onUnmounted(() => {
  window.removeEventListener('resize', updatePositions)
})
</script>

<style>
section {
  will-change: transform, background-color;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  transform-style: preserve-3d;
}
</style>
