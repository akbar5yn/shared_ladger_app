<template>
  <div class="dashboard-page flex flex-col gap-3">
    <!-- Header dipasang oleh layout (semua halaman), bukan di sini. -->
    <main id="main-slot" class="main-index flex flex-col gap-5">
      <ClientOnly>
        <Transition name="fade-layout" mode="out-in">
          <DashboardSkeleton v-if="isLoading" key="loading" />

          <!--
            Hierarki halaman Beranda (dokumen §3):
            saldo akun -> ringkasan dana & target -> arus kas bulan ini ->
            transaksi terakhir -> insight advisor.
            Tiap angka muncul TEPAT SATU tempat, di tingkat ringkas/detail
            yang tepat (progressive disclosure).
          -->
          <div v-else key="content" class="flex flex-col gap-5">
            <!--
              Urutan Beranda versi The Money Buffer:
              total uang (lintas akun) -> status bertahan -> akun ini ->
              antrean notifikasi -> arus kas -> transaksi -> insight.

              Tiap angka punya SATU lingkup yang tertulis jelas. Kebingungan
              sebelumnya muncul karena saldo per-akun, total aset, dan
              pemakaian budget tampil berdekatan tanpa label.
            -->
            <BufferCard id="buffer-card" />

            <BalanceCard id="balance-card" />

            <!-- Hanya muncul kalau ada notifikasi menunggu; kalau kosong
                 ruangnya hilang. Antrean penuh ada di halaman /pending. -->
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
  /* Acuan tinggi untuk header absolute + area scroll. */
  position: relative;
  height: 100%;
  min-height: 0;
}

/* Header tetap di atas; hanya area konten yang scroll. */
.main-index {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  -webkit-overflow-scrolling: touch;
  /* Ruang untuk header yang mengambang + handle drawer + bottom nav.
     Gutter horizontal dipasang di sini supaya semua kartu di Beranda
     sejajar dengan halaman lain (px-4). */
  padding: 6rem 1rem 8rem;
}

.fade-layout-enter-active,
.fade-layout-leave-active {
  transition: all 0.4s ease;
}

.fade-layout-enter-from,
.fade-layout-leave-to {
  opacity: 0;
  transform: translateY(10px);
}
</style>
