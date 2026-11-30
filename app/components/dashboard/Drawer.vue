<template>
  <section
    id="drawer"
    class="fixed inset-x-0 rounded-t-[28px] shadow-[0_-20px_50px_rgba(0,0,0,0.2)] flex flex-col overflow-hidden transition-all"
    :style="{
      top: isMounted ? `${currentTop}px` : '100vh',
      // Berhenti DI ATAS bottom nav supaya tab tetap bisa ditekan.
      bottom: `${navHeight}px`,
      // SKALA Z-INDEX (satu-satunya tempat yang mendokumentasikannya):
      //   110 nav · 420 drawer tertutup · 430 konten modal · 440 overlay modal
      //   470 drawer terbuka · 480 dialog konfirmasi · 600 toast
      // Alasan drawer 470: drawer dipakai sebagai PEMILIH dari dalam modal
      // (mis. Atur Alokasi Dana -> pilih akun), jadi ia harus tampil di atas.
      // Saat tertutup tetap 420: hanya strip handle yang tersisa, dan strip itu
      // tidak perlu mengambang di atas backdrop modal.
      // Dialog konfirmasi 480 harus di atas drawer: ia bisa muncul saat drawer
      // maupun modal sedang terbuka.
      zIndex: isOpen ? 470 : 420,
      transform: `translateZ(0)`,
      transition: isDragging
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
        <p
          class="text-sm truncate transition-colors duration-500"
          :class="ui.isDark ? 'text-slate-300' : 'text-gray-600'">
          {{ hintText }}
        </p>

        <button
          type="button"
          class="w-8 h-8 shrink-0 flex items-center justify-center rounded-lg transition active:scale-90"
          :class="ui.isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'"
          :aria-label="isOpen ? 'Tutup aksi cepat' : 'Buka aksi cepat'"
          @touchstart.stop @touchend.stop @click="toggle">
          <UIcon
            :name="isOpen ? 'i-heroicons-chevron-down' : 'i-heroicons-chevron-up'"
            class="text-base transition-transform duration-300" />
        </button>
      </div>
    </div>

    <!-- Isi drawer ditentukan oleh KONTEKS aktif (dokumen §4). Hanya satu
         konteks pada satu waktu; tidak ada drawer bersarang. -->
    <div class="relative flex-1 overflow-y-auto px-6 pb-6 no-scrollbar">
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
import { useDrawerContext } from '~/composables/drawer/useDrawerContext'

const ui = useUIStore()
const bankStore = useBankStore()

// Konteks menentukan isi drawer; bukan lagi halaman yang menentukannya.
const { context } = useDrawerContext()

const {
  currentTop,
  isDragging,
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
} = useDrawerUI()

// Petunjuk mengikuti posisi sebenarnya (tiga tingkat), bukan hanya buka/tutup.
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
