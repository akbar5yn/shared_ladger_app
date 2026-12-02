<template>
  <div class="dashboard-page">
    <!-- Header is mounted by the layout (every page), not here. -->
    <main id="main-slot" class="main-index">
      <ClientOnly>
        <Transition name="fade-layout" mode="out-in">
          <DashboardSkeleton v-if="isLoading" key="loading" />

          <!--
            Hierarki Beranda (The Money Buffer):
            total uang -> status bertahan -> rekening ini -> antrean
            notifikasi -> kekayaan/dana -> arus kas -> transaksi -> analisis.

            Every figure appears in exactly one place. The duplicate this used
            to carry (the active account's balance, printed once as "Bisa
            dipakai" and again as the account card) is gone: the account card
            now shows what is particular to that account.
          -->
          <div v-else key="content" class="stack">
            <BufferCard id="buffer-card" />

            <BalanceCard id="balance-card" />

            <!-- Only renders when something is waiting. -->
            <PendingBanner id="pending-banner" />

            <DrawerNetWorth />

            <MonthlyFlow />

            <DrawerRecent />

            <AdvisorInsight />
          </div>
        </Transition>
      </ClientOnly>
    </main>

    <ToastModal />
    <CreateAccountModal />
  </div>
</template>

<script setup lang="ts">
import BalanceCard from '~/components/dashboard/BalanceCard.vue'
import BufferCard from '~/components/dashboard/BufferCard.vue'
import PendingBanner from '~/components/dashboard/PendingBanner.vue'
import DrawerNetWorth from '~/components/dashboard/drawer/DrawerNetWorth.vue'
import MonthlyFlow from '~/components/dashboard/MonthlyFlow.vue'
import DrawerRecent from '~/components/dashboard/drawer/DrawerRecent.vue'
import AdvisorInsight from '~/components/dashboard/AdvisorInsight.vue'
import ToastModal from '~/components/ui/modals/ToastModal.vue'
import CreateAccountModal from '~/components/dashboard/CreateAccountModal.vue'
import { useBankStore } from '~/stores/banks'
import { useUIStore } from '~/stores/ui'
import { useTransactionStore } from '~/stores/useTransactionStore'
import { useHistoryLoader } from '~/composables/drawer/useHistoryLoader'
import { useNotifications } from '~/composables/useNotifications'
import { useBuffer } from '~/composables/useBuffer'

definePageMeta({ middleware: ['auth'], layout: 'default' })

const ui = useUIStore()
const transactionStore = useTransactionStore()
const bankStore = useBankStore()
const { getAdvisor, getSummary } = useSummary()
const { loadHistory } = useHistoryLoader()
const {
  handleComeTransaction,
  checkPendingData,
  getAccount,
} = useBankObserver()
// Antrean notifikasi, bukan transaksi pending: notifikasi ditinjau dulu
// sebelum menjadi transaksi.
const { refresh: refreshNotifications } = useNotifications()
const { load: loadBuffer } = useBuffer()

const isLoading = ref(true)

onMounted(async () => {
  try {
    ui.setPageLoading(true)
    await transactionStore.rehydrate()
    handleComeTransaction()
    getAccount()
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        checkPendingData()
      }
    })
  } finally {
    setTimeout(() => {
      isLoading.value = false
      ui.setPageLoading(false)
    }, 800)
  }
})

// Data akun aktif: antrean notifikasi + ringkasan + advisor bulanan.
//
// `immediate: true` WAJIB. Tanpa ini, setelah login (finishAuth sudah memuat
// akun SEBELUM halaman mount), activeAccountId tidak pernah "berubah" sehingga
// watch tidak pernah fire — dan dashboard tampil kosong tanpa data sama sekali.
watch(
  () => bankStore.activeAccountId,
  async (newAccountId) => {
    if (bankStore.atAddCard || !newAccountId) {
      transactionStore.setSummaryLoading(false)
      return
    }
    transactionStore.setSummaryLoading(true)
    try {
      await refreshNotifications()
      // Buffer lintas akun: dimuat bersama agar angka total dan status
      // bertahan tidak tertinggal saat saldo berubah.
      await loadBuffer()
      await getAdvisor(newAccountId)
      await getSummary(newAccountId)
      // "Transaksi Terakhir" di Beranda membaca riwayat terkonfirmasi.
      await loadHistory()
    } finally {
      transactionStore.setSummaryLoading(false)
    }
  },
  { immediate: true },
)

watch(
  () => bankStore.atAddCard,
  (isAdd) => {
    if (isAdd) {
      transactionStore.setSummaryLoading(false)
    } else if (bankStore.activeAccountId) {
      transactionStore.setSummaryLoading(true)
      refreshNotifications()
      loadBuffer()
      getAdvisor(bankStore.activeAccountId)
      getSummary(bankStore.activeAccountId).finally(() =>
        transactionStore.setSummaryLoading(false),
      )
    }
  },
)
</script>

<style scoped>
.dashboard-page {
  /* Height reference for the absolute header and the scroll area.

     The flex column is load-bearing, not decoration: without it `.main-index`
     has no definite height to shrink against, so `flex: 1 1 auto` does
     nothing, the element grows to its full content height and never
     overflows. The layout wrapper would then be the scroller instead, and the
     header — which listens to `#main-slot` — would never see a scroll, so it
     stayed transparent after scrolling. */
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
}

/* The header stays put; only the content scrolls.

   The top inset clears the floating header (36px avatar + 12px padding + safe
   area); the bottom inset clears the drawer handle and the bottom nav. The
   horizontal gutter is 16px so Beranda lines up with every other page. */
.main-index {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  -webkit-overflow-scrolling: touch;
  padding: 76px 16px 128px;
}

/* Between sections: 16. Inside a card: 20. Sections therefore group tighter
   than the content they hold, so the page reads as one column of cards rather
   than a pile of unrelated blocks. */
.stack {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* One short fade on first paint, not every card flying in from a direction. */
.fade-layout-enter-active,
.fade-layout-leave-active {
  transition:
    opacity 0.24s var(--ease),
    transform 0.24s var(--ease);
}

.fade-layout-enter-from,
.fade-layout-leave-to {
  opacity: 0;
  transform: translateY(8px);
}
</style>
