<template>
  <!-- Contextual drawer (Quick Actions).
       It repeats no figure from the page: the drawer is for acting, the page
       is for reading. -->
  <section class="flex flex-col gap-3">
    <div class="flex items-baseline justify-between gap-3">
      <p class="label">Aksi cepat</p>
      <span class="label">{{ pendingCount > 0 ? `${pendingCount} menunggu` : 'Tidak ada antrean' }}</span>
    </div>

    <div class="grid grid-cols-2 gap-2">
      <button type="button" class="action press" @click="openAction(() => openManualTransaction('income'))">
        <UIcon name="i-heroicons-arrow-down" class="action-icon text-[18px]" />
        <span class="action-label">Tambah pemasukan</span>
      </button>

      <button type="button" class="action press" @click="openAction(() => openManualTransaction('expense'))">
        <UIcon name="i-heroicons-arrow-up" class="action-icon text-[18px]" />
        <span class="action-label">Tambah pengeluaran</span>
      </button>

      <button type="button" class="action press" @click="openAction(() => openTransfer())">
        <UIcon name="i-heroicons-arrows-right-left" class="action-icon text-[18px]" />
        <span class="action-label">Pindah dana</span>
      </button>

      <button type="button" class="action press" @click="goPending">
        <span class="relative">
          <UIcon name="i-heroicons-inbox-arrow-down" class="action-icon text-[18px]" />
          <span v-if="pendingCount > 0" class="badge">{{ pendingCount }}</span>
        </span>
        <span class="action-label">Tinjau notifikasi</span>
      </button>
    </div>

    <!--
      Pilih akun dari mana saja.

      Sebelumnya akun aktif hanya bisa diganti dari Beranda (swipe kartu) atau
      halaman Akun. Dari halaman Transaksi, mengganti akun berarti meninggalkan
      halaman itu dua kali. Baris ini membuka pemilih akun yang sama tanpa
      berpindah halaman.
    -->
    <button type="button" class="account-pick press" @click="pickAccount">
      <span class="account-mark">
        <UIcon name="i-heroicons-banknotes" class="text-[16px]" />
      </span>
      <span class="account-body">
        <span class="account-label">Akun aktif</span>
        <span class="account-name">{{ activeAccountName }}</span>
      </span>
      <span class="account-balance figure">{{ activeAccountBalance }}</span>
      <UIcon name="i-heroicons-chevron-right" class="account-chevron text-[16px]" />
    </button>

    <!-- The one rule the whole product depends on, stated once. -->
    <p class="note">
      Notifikasi bank masuk sebagai antrean. Tidak ada yang menjadi transaksi
      sampai kamu meninjau dan menyimpannya.
    </p>
  </section>
</template>

<script setup lang="ts">
import { useNotifications } from '~/composables/useNotifications'
import { useManualTransaction } from '~/composables/useManualTransaction'
import { useTransferModal } from '~/composables/useTransferModal'
import { useDrawerUI } from '~/composables/drawer/useDrawerUI'
import { useDrawerContext } from '~/composables/drawer/useDrawerContext'
import { useBankStore } from '~/stores/banks'
import { useTransactionStore } from '~/stores/useTransactionStore'

const { open: openManualTransaction } = useManualTransaction()
const { open: openTransfer } = useTransferModal()
const { closeDrawerInstant } = useDrawerUI()

// Queue from the server, the same source as /pending and the nav badge.
const { items } = useNotifications()
const pendingCount = computed(() => items.value.length)

/**
 * Close the quick-action panel BEFORE opening the form.
 *
 * The form is a modal and the drawer sits below it, so an animated close would
 * still be sliding while the modal appears — and its contents would peek out
 * again once the modal is dismissed. Closing instantly leaves only the handle.
 */
const openAction = (open: () => void) => {
  closeDrawerInstant()
  open()
}

const router = useRouter()
const goPending = () => {
  void router.push('/pending')
}

/**
 * Akun aktif ditampilkan di baris ini supaya user tahu ke akun mana transaksi
 * akan dicatat SEBELUM menekan aksi di atas.
 */
const bankStore = useBankStore()
const transactionStore = useTransactionStore()
const { openContext } = useDrawerContext()

const activeAccountName = computed(() => {
  const acc = bankStore.accounts.find((a) => a.id === bankStore.activeAccountId)
  return acc ? acc.name.toUpperCase() : 'Belum dipilih'
})

const activeAccountBalance = computed(() => {
  const acc = bankStore.accounts.find((a) => a.id === bankStore.activeAccountId)
  return acc ? transactionStore.formatIDR(acc.balance) : ''
})

/**
 * Buka pemilih akun di drawer yang sama, tanpa berpindah halaman.
 *
 * `full: true` memberi panel ruang penuh karena daftar akun bisa panjang.
 * Konteks diganti di tempat: tidak ada drawer bersarang.
 */
const pickAccount = () => {
  openContext('account-picker', {
    payload: { pickerFor: 'set-active' },
    full: true,
  })
}
</script>

<style scoped lang="scss">
.label {
  font-size: 12px;
  font-weight: 400;
  line-height: 16px;
  color: var(--ink-3);
}

/* Baris akun aktif: satu target besar, angka di kanan, sejajar dengan
   angka di halaman lain. */
.account-pick {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  text-align: start;
  border-radius: 12px;
  border: 1px solid var(--line);
  background: var(--surface);
}

.account-mark {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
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

.account-label {
  font-size: 12px;
  font-weight: 400;
  line-height: 16px;
  color: var(--ink-3);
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

.account-balance {
  font-size: 14px;
  font-weight: 500;
  line-height: 20px;
  color: var(--ink-2);
  flex-shrink: 0;
}

.account-chevron {
  flex-shrink: 0;
  color: var(--ink-3);
}

.note {
  font-size: 12px;
  font-weight: 400;
  line-height: 18px;
  color: var(--ink-3);
}

/* Neutral surface, muted icon, one line of text. The old version gave each
   tile its own colour, which spent four accents on four equally important
   actions and made none of them read as the thing to press. */
.action {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  padding: 16px;
  min-height: 76px;
  text-align: start;
  border-radius: 12px;
  background: var(--raised);
  border: 1px solid transparent;

  &:hover {
    border-color: var(--line-strong);
  }
}

.action-icon {
  color: var(--ink-2);
}

.action-label {
  font-size: 14px;
  font-weight: 500;
  line-height: 18px;
  color: var(--ink);
}

.badge {
  position: absolute;
  top: -4px;
  inset-inline-end: -8px;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: 999px;
  background: var(--accent-fill);
  color: var(--accent-ink);
  font-size: 10px;
  font-weight: 600;
  line-height: 16px;
  text-align: center;
}
</style>
