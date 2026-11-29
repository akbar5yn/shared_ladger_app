<template>
  <section
id="drawer"
    class="fixed inset-x-0 bottom-0 rounded-t-[28px] shadow-[0_-20px_50px_rgba(0,0,0,0.2)] flex flex-col overflow-hidden transition-all"
    :style="{
      top: isMounted ? `${currentTop}px` : '100vh',
      zIndex: 100,
      transform: `translateZ(0)`,
      transition: isDragging
        ? 'none'
        : 'top 0.8s cubic-bezier(0.16, 1, 0.3, 1), background-color 0.7s ease, border-color 0.7s ease',
    }" :class="[
      ui.isDark ? 'bg-slate-900 text-white' : 'bg-white text-slate-900',
      isMounted ? 'opacity-100' : 'opacity-0',
    ]">
    <!-- Header drawer. Saat tertutup hanya garis putih ini yang terlihat —
         petunjuk bahwa panel bisa ditarik ke atas. Tap = buka, drag tetap ada. -->
    <div id="drawer-header" class="pt-3 pb-2 select-none">
      <!-- Baris: instruksi di kiri, tombol expand di kanan.
           Seluruh baris tetap bisa di-drag; tombol panah hanya toggle. -->
      <div
        class="flex items-center justify-between gap-3 px-6 mt-2"
        @touchstart="onTouchStart" @touchmove="onTouchMove" @touchend="onTouchEnd">
        <p
          class="text-sm truncate transition-colors duration-500"
          :class="ui.isDark ? 'text-slate-300' : 'text-gray-600'">
          {{ isOpen ? 'Geser ke bawah untuk menutup' : 'Geser ke atas untuk lihat detail' }}
        </p>

        <button
          type="button"
          class="w-8 h-8 shrink-0 flex items-center justify-center rounded-lg transition active:scale-90"
          :class="ui.isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'"
          :aria-label="isOpen ? 'Tutup detail' : 'Buka detail'"
          @touchstart.stop @touchend.stop @click="toggle">
          <UIcon
            :name="isOpen ? 'i-heroicons-chevron-down' : 'i-heroicons-chevron-up'"
            class="text-base transition-transform duration-300" />
        </button>
      </div>
    </div>

    <div class="relative flex-1 overflow-y-auto px-6 pb-20 no-scrollbar">
      <DashboardNav />
      <slot>
        <!-- <div class="top-24 right-4 flex flex-col gap-2 opacity-50 hover:opacity-100">
          <button
            @click="
              transactionStore.addTransaction({
                title: 'Transaksi QRIS Berhasil',
                text: 'Transaksi di warmindo putra petir sebesar Rp15.000 berhasil',
                pkg: 'Aladin',
              })
            "
            class="bg-red-500 text-white text-sm px-3 py-2 rounded-xl shadow-lg active:scale-95"
          >
            🔥 Test QRIS
          </button>

          <button
            @click="
              transactionStore.addTransaction({
                title: 'Transaksi Uang Masuk Berhasil',
                text: 'Transaksi transfer masuk sebesar Rp100.000 dari Akbar berhasil',
                pkg: 'Aladin',
              })
            "
            class="bg-blue-500 text-white text-sm px-3 py-2 rounded-xl shadow-lg active:scale-95"
          >
            📸 Test Uang Masuk
          </button>
          <button
            @click="
              transactionStore.addTransaction({
                title: 'Transfer berhasil!',
                text:
                  'Transfer berhasil! Dana Rp100.000 telah terkirim ke Akbar Pratama (****1234) via BI-FAST. [REF-9922]. Terima kasih.',
                pkg: 'Aladin',
              })
            "
            class="bg-purple-500 text-white text-sm px-3 py-2 rounded-xl shadow-lg active:scale-95"
          >
            💸 Test TF Keluar
          </button>
          <button
            @click="
              transactionStore.addTransaction({
                title: 'Transaksi QRIS Berhasil',
                text: 'Transaksi di SPBU PERTAMINA COCO sebesar Rp50.000 berhasil.',
                pkg: 'Aladin',
              })
            "
            class="bg-slate-600 text-white text-sm px-3 py-2 rounded-xl shadow-lg active:scale-95"
          >
            ⛽ Test Isi Bensin
          </button>

          <button
            @click="
              transactionStore.addTransaction({
                title: 'Transaksi Berhasil',
                text: 'Pembayaran wifi Biznet Home bulan ini Rp350.000 sukses.',
                pkg: 'Aladin',
              })
            "
            class="bg-yellow-600 text-white text-sm px-3 py-2 rounded-xl shadow-lg active:scale-95"
          >
            ⚡ Test Tagihan
          </button>
        </div> -->
        <!-- //SECTION isi drawer: ditentukan oleh navigasi aktif -->
        <div class="flex items-center justify-between mt-2 mb-4">
          <h2
class="text-lg font-bold transition-colors duration-700"
            :class="ui.isDark ? 'text-white' : 'text-slate-900'">
            {{ activeSection === 'history' ? 'Riwayat' : 'Ringkasan' }}
          </h2>
          <div class="flex items-center gap-2">
            <button
class="text-sm font-semibold text-indigo-600 dark:text-indigo-400 transition-colors flex items-center gap-1 active:scale-95"
              @click="openTransfer()">
              Transfer
              <UIcon name="i-heroicons-arrows-right-left" class="text-sm" />
            </button>
            <button
class="text-sm font-semibold text-emerald-600 dark:text-emerald-400 transition-colors flex items-center gap-1 active:scale-95"
              @click="openManualTransaction('income')">
              Income
              <UIcon name="i-heroicons-arrow-down-circle" class="text-sm" />
            </button>
            <button
class="text-sm font-semibold text-rose-600 dark:text-rose-400 transition-colors flex items-center gap-1 active:scale-95"
              @click="openManualTransaction('expense')">
              Expense
              <UIcon name="i-heroicons-arrow-up-circle" class="text-sm" />
            </button>
          </div>
        </div>

        <!-- Navigasi mengubah ISI drawer, satu bagian sekaligus. -->
        <template v-if="activeSection === 'home'">
          <DrawerRecent class="mb-6" />
          <DrawerNetWorth class="mb-6" />
          <DrawerSummary class="mb-6" />
          <DrawerAdvisor />
        </template>

        <!-- Antrean notifikasi yang belum dicatat -->
        <RecentTransactionCard v-else-if="activeSection === 'pending'" embedded />

        <!-- Riwayat transaksi saja -->
        <DrawerHistory v-else />
      </slot>
    </div>

    <!-- //SECTION modal -->
    <ManualTransactionModal />

    <!-- Edit riwayat: dipakai tombol pensil di DrawerHistory -->
    <EditTransactionModal />

    <!-- Transfer antar akun (bukan income/expense) -->
    <TransferModal />

    <ConfirmModal />
  </section>

  <!-- Kunci interaksi SELURUH layar selama perpindahan section.
       Dulu overlay hanya menutup isi drawer, sehingga saat drawer turun user
       masih bisa menekan kartu akun di belakangnya dan mengganti akun. -->
  <Teleport to="body">
    <Transition name="switch-overlay">
      <div
        v-if="isSwitching"
        class="fixed inset-0 z-[300] flex flex-col items-center justify-center gap-3"
        :class="ui.isDark ? 'bg-slate-950/45' : 'bg-white/45'"
        @click.stop.prevent @touchstart.stop.prevent @touchend.stop.prevent>
        <UIcon name="i-heroicons-arrow-path" class="switch-spinner text-3xl text-amber-500" />
        <p class="text-base font-semibold" :class="ui.isDark ? 'text-slate-100' : 'text-slate-700'">
          Memuat…
        </p>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { useUIStore } from '~/stores/ui'
import { useBankStore } from '~/stores/banks'
import { useDrawerUI } from '~/composables/drawer/useDrawerUI'
import { useManualTransaction } from '~/composables/useManualTransaction'
import { useTransferModal } from '~/composables/useTransferModal'
import { useNetWorth } from '~/composables/useNetWorth'
import ManualTransactionModal from './ManualTransactionModal.vue'
import EditTransactionModal from './EditTransactionModal.vue'
import TransferModal from './TransferModal.vue'
import DrawerSummary from './drawer/DrawerSummary.vue'
import DrawerNetWorth from './drawer/DrawerNetWorth.vue'
import DrawerAdvisor from './drawer/DrawerAdvisor.vue'
import DrawerRecent from './drawer/DrawerRecent.vue'
import RecentTransactionCard from './RecentTransactionCard.vue'
import DrawerHistory from './drawer/DrawerHistory.vue'
import ConfirmModal from '../ui/modals/ConfirmModal.vue'


/**
 * // ANCHOR 1. INITIALIZATION & STORES
 */
const ui = useUIStore()
const bankStore = useBankStore()
const route = useRoute()

/**
 * // ANCHOR 2. INITIALIZATION Compose
 */

const {
  currentTop,
  isDragging,
  isMounted,
  onTouchStart,
  onTouchMove,
  onTouchEnd,
  updatePositions,
  initialHeight,
  isSpendingLocked,
  initObserver,
  toggle,
  activeSection,
  isOpen,
  isSwitching,
} = useDrawerUI()

// Modal edit riwayat dipasang di template (EditTransactionModal).

// Tombol Income/Expense di header drawer membuka modal transaksi manual.
const { open: openManualTransaction } = useManualTransaction()

// Tombol Transfer membuka modal pindah dana antar akun.
const { open: openTransfer } = useTransferModal()

// Data kekayaan (akun + fund + net worth) dimuat saat drawer dibuka, dan
// dimuat ulang tiap kali akun aktif berubah.
const { refresh: refreshNetWorth } = useNetWorth()

watch(isOpen, (open) => {
  if (open) refreshNetWorth()
})

watch(() => bankStore.activeAccountId, () => {
  if (isOpen.value) refreshNetWorth()
})

/**
 * ANCHOR 5. WATCHERS & LIFECYCLE
 */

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

watch(
  () => route.fullPath,
  async () => {
    isSpendingLocked.value = false
  },
)

// Navigasi menentukan isi drawer (home = ringkasan, history = riwayat), jadi
// tidak perlu lagi scroll ke section tertentu.

onMounted(() => {
  initialHeight.value = window.innerHeight
  const mainSlot = document.getElementById('main-slot')
  if (mainSlot) {
    const resizeObserver = new ResizeObserver(() => updatePositions())
    resizeObserver.observe(mainSlot)
    // Cleanup reference in closure
    onUnmounted(() => resizeObserver.disconnect())
  }

  setTimeout(() => {
    updatePositions()
    isMounted.value = true
  }, 500)

  window.addEventListener('resize', updatePositions)
})

onUnmounted(() => {
  window.removeEventListener('resize', updatePositions)
})


/**
 * ANCHOR 6. Logical function
 */

</script>

<style>
section {
  will-change: transform, background-color;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  transform-style: preserve-3d;
}

/* Overlay "Memuat": muncul dengan fade + sedikit zoom, hilang lebih cepat. */
.switch-overlay-enter-active {
  transition: opacity 0.22s ease-out, transform 0.22s ease-out;
}

.switch-overlay-leave-active {
  transition: opacity 0.18s ease-in, transform 0.18s ease-in;
}

.switch-overlay-enter-from,
.switch-overlay-leave-to {
  opacity: 0;
  transform: scale(1.04);
}

/* Ikon berputar terus selama overlay tampil. */
.switch-spinner {
  animation: switch-spin 0.9s linear infinite;
}

@keyframes switch-spin {
  from {
    transform: rotate(0deg);
  }

  to {
    transform: rotate(360deg);
  }
}

/* Hormati preferensi "kurangi gerakan" di perangkat. */
@media (prefers-reduced-motion: reduce) {
  .switch-overlay-enter-active,
  .switch-overlay-leave-active {
    transition-duration: 0.01ms;
  }

  .switch-spinner {
    animation-duration: 2.5s;
  }
}
</style>
