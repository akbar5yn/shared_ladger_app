<template>
  <div class="accounts-page">
    <PageHeader title="Akun" subtitle="Saldo tiap rekening dan dompet">
      <template #action>
        <div class="header-actions">
          <PageAction
            label="Akun aktif"
            icon="i-heroicons-banknotes"
            @click="openAccountPicker" />
          <PageAction
            label="Tambah"
            icon="i-heroicons-plus"
            variant="primary"
            @click="accountManager.open()" />
        </div>
      </template>
    </PageHeader>

    <main class="accounts-main">
      <!-- Loading: static blocks, no pulsing motion competing for attention. -->
      <div v-if="bankStore.isLoading" class="flex flex-col gap-3">
        <div v-for="i in 3" :key="i" class="surface r-card skeleton" />
      </div>

      <div v-else-if="!accounts.length" class="surface r-card empty">
        <UIcon name="i-heroicons-banknotes" class="text-[20px] empty-icon" />
        <p class="empty-title">Belum ada akun</p>
        <p class="note">Tambahkan rekening bank, tunai, atau e-wallet.</p>
        <button type="button" class="btn-primary press empty-cta" @click="accountManager.open()">
          Buat akun
        </button>
      </div>

      <template v-else>
        <p class="count">{{ accounts.length }} akun · {{ activeCount }} aktif</p>

        <ul class="account-list">
          <li v-for="acc in accounts" :key="acc.id" class="surface r-card account">
            <!--
              Seluruh baris membuka Kelola. Satu target besar lebih mudah
              ditekan daripada deretan tombol kecil, dan tombol aksi lain
              cukup satu di bawah.
            -->
            <button type="button" class="account-row press" @click="openEdit(acc.id)">
              <span class="account-mark">
                <UIcon :name="typeIcon(acc.accountType)" class="text-[18px]" />
              </span>

              <span class="account-body">
                <span class="account-name">{{ acc.name }}</span>
                <span class="account-meta">{{ metaFor(acc) }}</span>
              </span>

              <span class="account-right">
                <span class="account-balance figure">{{ transactionStore.formatIDR(acc.balance) }}</span>
                <span class="account-status" :class="{ 'is-off': acc.isActive === false }">
                  <span class="status-dot" :class="isActiveAccount(acc.id) ? 'is-live' : 'is-idle'" />
                  {{ statusFor(acc) }}
                </span>
              </span>
            </button>

            <!-- Signature yang sama dengan Beranda, di skala satu rekening:
                 satu bar untuk uang terlindungi vs yang bisa dipakai. -->
            <div v-if="protectedFor(acc.id) > 0" class="account-split-wrap">
              <div class="account-split">
                <div class="account-split-protected" :style="{ flexGrow: protectedRatio(acc) }"/>
                <div class="account-split-spendable" :style="{ flexGrow: spendableRatio(acc) }"/>
              </div>
              <p class="account-note">
                {{ transactionStore.formatIDR(protectedFor(acc.id)) }} dilindungi
                · {{ transactionStore.formatIDR(spendableFor(acc)) }} bisa dipakai
              </p>

              <!--
                Dana mana yang menempel di akun ini.

                Sebelumnya hanya ada satu bar "dilindungi" tanpa menyebut dana
                apa pun, sehingga user tidak bisa tahu uangnya dipakai dana mana
                — pertanyaan yang muncul sebagai "kok nyangkut ke rekening ini".
              -->
              <ul v-if="fundsHere(acc.id).length" class="account-funds">
                <li v-for="f in fundsHere(acc.id)" :key="f.id" class="account-fund">
                  <span class="account-fund-name">{{ f.name }}</span>
                  <span class="account-fund-amount figure">
                    {{ transactionStore.formatIDR(f.amount) }}
                  </span>
                </li>
              </ul>
            </div>

            <div class="account-actions">
              <button type="button" class="link press" :disabled="savingId === acc.id" @click="openFunds(acc.id)">
                Atur dana
              </button>
              <button type="button" class="link press" :disabled="savingId === acc.id" @click="openSavings(acc.id)">
                {{ isSavingsAccount(acc.role) ? 'Ubah alokasi' : 'Jadikan rekening simpanan' }}
              </button>

              <!--
                Status penangkapan notifikasi untuk akun ini.

                Menyala = ada aplikasi yang notifikasinya diteruskan ke sini.
                Dulu ini hanya bisa diatur di halaman Pengaturan sebagai daftar
                global, sehingga "aplikasi mana" terpisah dari "akun mana".
              -->
              <AccountNotificationBell
                :account-id="acc.id"
                :account-name="acc.name"
                @changed="loadNotificationMappings" />
            </div>
          </li>
        </ul>

        <p class="note footnote">
          Saldo dihitung server dari saldo awal dan seluruh transaksi terkonfirmasi.
          Notifikasi yang belum ditinjau tidak mengurangi saldo ini.
        </p>
      </template>
    </main>

    <CreateAccountModal />
    <SavingsAccountModal ref="savingsModal" />
    <EditAccountModal ref="editModal" />
    <AccountFundsModal ref="fundsModal" />
  </div>
</template>

<script setup lang="ts">
import PageHeader from '~/components/layout/PageHeader.vue'
import PageAction from '~/components/layout/PageAction.vue'
import { useBankStore } from '~/stores/banks'
import { useTransactionStore } from '~/stores/useTransactionStore'
import { useAccountManager } from '~/composables/useAccountManager'
import { useDrawerContext } from '~/composables/drawer/useDrawerContext'
import CreateAccountModal from '~/components/accounts/CreateAccountModal.vue'
import SavingsAccountModal from '~/components/accounts/SavingsAccountModal.vue'
import EditAccountModal from '~/components/accounts/EditAccountModal.vue'
import AccountFundsModal from '~/components/accounts/AccountFundsModal.vue'
import AccountNotificationBell from '~/components/accounts/AccountNotificationBell.vue'
import { useAccountSavings } from '~/composables/useAccountSavings'
import { useNetWorth } from '~/composables/useNetWorth'
import { useNotificationSources } from '~/composables/useNotificationSources'
import type { IDataAccount, TAccountType } from '~/types/ITransaction'

definePageMeta({ middleware: ['auth'], layout: 'default' })

const bankStore = useBankStore()
const transactionStore = useTransactionStore()
const accountManager = useAccountManager()
const { openContext } = useDrawerContext()
const { savingId, isSavingsAccount, load: loadAllocations } =
  useAccountSavings()
const { funds, refresh: refreshNetWorth } = useNetWorth()

/**
 * Pemetaan notifikasi dimuat di SINI, sekali, supaya lonceng di setiap kartu
 * membaca state yang sama. Memuatnya per kartu berarti satu permintaan per
 * akun untuk data yang sama.
 */
const { refresh: loadNotificationMappings } = useNotificationSources()

const accounts = computed(() => bankStore.accounts ?? [])

const activeCount = computed(
  () => accounts.value.filter((a) => a.isActive !== false).length,
)

const savingsModal = ref<{ open: (accountId: string) => void } | null>(null)
const openSavings = (accountId: string) => savingsModal.value?.open(accountId)

const editModal = ref<{ open: (accountId: string) => void } | null>(null)
const openEdit = (accountId: string) => editModal.value?.open(accountId)

/**
 * Pengaturan dana ada DI SINI, bukan di halaman Dana.
 *
 * Rekening adalah tempat uangnya, jadi kapasitasnya juga rekening: total semua
 * dana di satu rekening tidak boleh melebihi saldonya. Itu yang mencegah dua
 * dana mengklaim uang yang sama (BUG-HISTORY #49/#50).
 */
const fundsModal = ref<{ open: (accountId: string) => void } | null>(null)
const openFunds = (accountId: string) => fundsModal.value?.open(accountId)

const isActiveAccount = (accountId: string) => bankStore.activeAccountId === accountId

/**
 * Tiga keadaan yang benar-benar berbeda, jadi tiap keadaan punya satu kata:
 * akun yang sedang dipakai, akun aktif lain, dan akun nonaktif. Sebelumnya
 * akun yang dipakai ditulis "Siap dipakai", yang tidak menjelaskan apa pun.
 */
const statusFor = (acc: IDataAccount) => {
  if (acc.isActive === false) return 'Nonaktif'
  return isActiveAccount(acc.id) ? 'Dipakai' : 'Aktif'
}

/**
 * Dana yang menempel di akun ini.
 *
 * Sumbernya `/net-worth`, yang SUDAH berisi atribusi per rekening hasil
 * hitungan server. Sebelumnya halaman ini memakai `/funds/allocations`, yang
 * bentuknya masih per-rekening dan tidak lagi bisa dipercaya setelah dana
 * melayang (DANA-MELAYANG.md). Satu sumber: apa yang tampil di sini sama
 * dengan yang tampil di halaman Dana.
 */
const fundsHere = (accountId: string) =>
  funds.value
    .flatMap((fund) =>
      fund.allocations
        .filter((a) => a.accountId === accountId)
        .map((a) => ({ id: fund.id, name: fund.name, amount: a.amount })),
    )
    // Dana terlindungi lebih dulu: itu yang menjelaskan "dilindungi" di atas.
    .sort(
      (a, b) =>
        Number(
          funds.value.find((f) => f.id === b.id)?.isProtected ?? false,
        ) -
        Number(funds.value.find((f) => f.id === a.id)?.isProtected ?? false),
    )

// Nominal yang sudah dialokasikan dari satu akun, lintas dana.
const protectedFor = (accountId: string) =>
  fundsHere(accountId).reduce((sum, f) => sum + f.amount, 0)

const spendableFor = (acc: IDataAccount) =>
  Math.max(0, (acc.balance ?? 0) - protectedFor(acc.id))

// Proporsi untuk bar. Nol tetap min-width di CSS, bukan warna palsu.
const totalFor = (acc: IDataAccount) =>
  Math.max(protectedFor(acc.id) + spendableFor(acc), 1)
const protectedRatio = (acc: IDataAccount) => protectedFor(acc.id) / totalFor(acc)
const spendableRatio = (acc: IDataAccount) => spendableFor(acc) / totalFor(acc)

onMounted(async () => {
  await Promise.all([
    loadAllocations(),
    refreshNetWorth(),
    // Lonceng butuh pemetaan; tanpa ini ia tampil mati pada kunjungan pertama
    // walau sambungannya sudah ada.
    loadNotificationMappings(),
  ])
})

const openAccountPicker = () => {
  openContext('account-picker', {
    payload: { pickerFor: 'set-active' },
    full: true,
  })
}

const TYPE_LABEL: Record<string, string> = {
  bank: 'Bank',
  cash: 'Tunai',
  e_wallet: 'E-wallet',
  investment: 'Investasi',
  business: 'Bisnis',
  other: 'Lainnya',
}

const ROLE_LABEL: Record<string, string> = {
  operational: 'Operasional',
  safety: 'Rekening simpanan',
  wealth: 'Kekayaan',
}

const typeLabel = (t?: TAccountType) => (t ? (TYPE_LABEL[t] ?? t) : 'Akun')

const typeIcon = (t?: TAccountType) => {
  switch (t) {
    case 'cash':
      return 'i-heroicons-banknotes'
    case 'e_wallet':
      return 'i-heroicons-device-phone-mobile'
    case 'investment':
      return 'i-heroicons-chart-bar'
    case 'business':
      return 'i-heroicons-briefcase'
    default:
      return 'i-heroicons-building-library'
  }
}

/**
 * Satu baris meta: institusi (atau jenis akun bila tidak ada), lalu peran.
 * Dulu tiga label berbeda dengan ukuran dan warna masing-masing; sekarang
 * satu kalimat yang tenang.
 */
const metaFor = (acc: IDataAccount) => {
  const parts = [acc.institution || typeLabel(acc.accountType)]
  if (acc.role && acc.role !== 'none') parts.push(ROLE_LABEL[acc.role] ?? acc.role)
  return parts.join(' · ')
}
</script>

<style scoped>
.accounts-page {
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  /* Clears the floating header (36px avatar + 12px padding + safe area). */
  padding-top: 72px;
}

/* Only the list scrolls; the header stays put, same as Beranda. */
.accounts-main {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  -webkit-overflow-scrolling: touch;
  padding: 16px 16px 128px;
}

/* --- Header actions --------------------------------------- */
.header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.btn-primary {
  padding: 8px 12px;
  border-radius: 10px;
  background: var(--accent-fill);
  color: var(--accent-ink);
  font-size: 13px;
  font-weight: 600;
  line-height: 20px;
}

/* --- Meta -------------------------------------------------- */
.count {
  font-size: 12px;
  font-weight: 400;
  line-height: 16px;
  color: var(--ink-3);
  margin-bottom: 12px;
}

.note {
  font-size: 12px;
  font-weight: 400;
  line-height: 18px;
  color: var(--ink-3);
}

.footnote {
  margin-top: 16px;
  max-width: 44ch;
}

/* --- List -------------------------------------------------- */
.account-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.account {
  padding: 16px;
}

.account-row {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
  text-align: start;
}

/* One icon box width in every row, so the names start on the same line. */
.account-mark {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  border-radius: 8px;
  background: var(--raised);
  color: var(--ink-2);
}

.account-body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex: 1;
}

.account-name {
  font-size: 14px;
  font-weight: 500;
  line-height: 20px;
  color: var(--ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.account-meta {
  font-size: 12px;
  font-weight: 400;
  line-height: 16px;
  color: var(--ink-3);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.account-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
  flex-shrink: 0;
}

.account-balance {
  font-size: 16px;
  font-weight: 500;
  line-height: 22px;
  color: var(--ink);
}

.account-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 400;
  line-height: 16px;
  color: var(--ink-3);
}

.status-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  flex-shrink: 0;
}

/* The active account is the one accent on the card. */
.status-dot.is-live {
  background: var(--accent);
}

.status-dot.is-idle {
  background: var(--ink-3);
  opacity: 0.5;
}

/* --- Split (same construction as Beranda) ------------------ */
.account-split-wrap {
  margin-top: 12px;
}

.account-split {
  display: flex;
  gap: 2px;
  height: 6px;
}

.account-split-protected,
.account-split-spendable {
  flex-basis: 0;
  min-width: 2px;
  border-radius: 3px;
}

.account-split-protected {
  background: var(--ink-3);
  opacity: 0.45;
}

.account-split-spendable {
  background: var(--accent-fill);
}

.account-note {
  margin-top: 8px;
  font-size: 12px;
  font-weight: 400;
  line-height: 16px;
  color: var(--ink-3);
  font-variant-numeric: tabular-nums;
}

/* --- Dana yang menempel di akun ---------------------------- */
.account-funds {
  margin-top: 8px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.account-fund {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  font-size: 12px;
  line-height: 16px;
}

.account-fund-name {
  color: var(--ink-2);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.account-fund-amount {
  color: var(--ink);
  flex-shrink: 0;
}

/* --- Actions ----------------------------------------------- */
.account-actions {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--line);
}

/* Lonceng duduk di ujung kanan, sejajar dengan aksi lain. */
.account-actions > :last-child {
  margin-left: auto;
}

.link {
  font-size: 13px;
  font-weight: 500;
  line-height: 20px;
  color: var(--accent);
  background: transparent;
}

/* --- Empty / loading --------------------------------------- */
.skeleton {
  height: 76px;
}

.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 32px 24px;
  text-align: center;
}

.empty-icon {
  color: var(--ink-3);
}

.empty-title {
  font-size: 14px;
  font-weight: 500;
  line-height: 20px;
  color: var(--ink);
}

.empty-cta {
  margin-top: 8px;
}
</style>
