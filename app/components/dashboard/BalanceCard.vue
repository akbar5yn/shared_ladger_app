<template>
  <div class="card-wrapper" @touchstart="onTouchStart" @touchend="onTouchEnd">
    <Transition :name="transitionName" mode="out-in">
      <!-- Last slide: add an account. -->
      <button
        v-if="bankStore.atAddCard"
        key="add-account-card"
        type="button"
        class="add-card press"
        @click="accountManager.open()">
        <UIcon name="i-heroicons-plus-circle" class="text-[24px]" />
        <span class="add-title">Tambah akun</span>
        <span class="add-hint">Bank, dompet digital, atau tunai</span>
        <span class="add-back">Geser ke kanan untuk kembali</span>
      </button>

      <!-- One account. Its balance already appears in the total above, so this
           card says what is *particular* to this account instead of repeating
           the same figure with a different label. -->
      <div
        v-else-if="bankStore.accounts.length > 0"
        :key="bankStore.currentAccount?.id"
        class="surface r-card p-5">
        <div class="flex items-start justify-between gap-4">
          <div class="min-w-0">
            <p class="label">Rekening ini</p>
            <p class="account-name truncate">{{ bankStore.currentAccount?.name.toUpperCase() }}</p>
          </div>

          <div class="flex flex-col items-end gap-2 shrink-0">
            <img
              v-if="bankStore.currentBankTheme.isImage"
              :src="bankStore.currentBankTheme.logo"
              alt=""
              class="bank-logo">
            <UIcon
              v-else
              :name="bankStore.currentBankTheme.logo"
              class="text-[24px] bank-icon" />
            <span v-if="accountCount > 1" class="swipe-hint">Geser untuk ganti</span>
          </div>
        </div>

        <!-- Composition of this account, drawn rather than repeated as digits.

             With one account the two figures here are identical to the total
             card above, so printing them again is the duplicate this screen
             used to carry. The bar shows the split without restating it; the
             numerals appear only once several accounts make them differ. -->
        <div class="account-split mt-4" role="img" :aria-label="splitAria">
          <div class="account-split-protected" :style="{ flexGrow: protectedShare }"/>
          <div class="account-split-spendable" :style="{ flexGrow: spendableShare }"/>
        </div>

        <!--
          Same two rows whether there is one account or several.

          This used to collapse to a single sentence below one account, because
          the two figures then repeated the total above. But the figures are not
          the total: they are THIS account's split, which is exactly what the
          card is for. Collapsing it also meant the card changed shape as accounts
          were added, so the same screen read differently from day to day.
        -->
        <dl class="mt-3 flex flex-col gap-2">
          <div class="row">
            <dt class="row-label">Dilindungi di sini</dt>
            <dd class="row-value figure">{{ money(protectedHere) }}</dd>
          </div>
          <div class="row">
            <dt class="row-label">Bisa dipakai di sini</dt>
            <dd class="row-value figure">{{ money(spendableHere) }}</dd>
          </div>
        </dl>

        <p v-if="accountIsNegative" class="alert">
          Saldo rekening ini minus. Defisitnya tidak mengurangi uang di akun lain.
        </p>
      </div>

      <!-- No account yet. -->
      <div v-else key="empty-state" class="empty-card">
        <UIcon name="i-heroicons-credit-card" class="text-[24px] empty-icon" />
        <p class="empty-text">Belum ada rekening atau dompet tercatat.</p>
        <button type="button" class="empty-cta press" @click="accountManager.open()">
          Buat akun pertama
        </button>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useTransactionStore } from '~/stores/useTransactionStore'
import { useBankStore } from '~/stores/banks'
import { useBuffer } from '~/composables/useBuffer'
import { useAccountManager } from '~/composables/useAccountManager'

const transactionStore = useTransactionStore()
const bankStore = useBankStore()
const accountManager = useAccountManager()
const { summary } = useBuffer()

const transitionName = ref('bank-swipe-right')

const money = (value: number | null | undefined) =>
  transactionStore.formatIDR(value ?? 0)

const accountCount = computed(() => bankStore.accounts.length)

// Per-account figures come from the server's buffer breakdown, not from local
// arithmetic. When the active account has no row yet, show zero rather than
// borrowing another account's numbers.
const bufferAccount = computed(() =>
  summary.value?.accounts?.find((a) => a.accountId === bankStore.currentAccount?.id) ?? null,
)

const protectedHere = computed(() => bufferAccount.value?.protectedAllocation ?? 0)
const spendableHere = computed(() => {
  const available = bufferAccount.value?.available
  return available === undefined ? (bankStore.currentAccount?.balance ?? 0) : available
})
const accountIsNegative = computed(() => bufferAccount.value?.isNegative === true)

// Proportions for the per-account bar. Zero segments collapse so a stub of
// colour never implies an amount that is not there.
const hereTotal = computed(() => Math.max(protectedHere.value + spendableHere.value, 1))
const protectedShare = computed(() => Math.max(protectedHere.value / hereTotal.value, 0))
const spendableShare = computed(() => Math.max(spendableHere.value / hereTotal.value, 0))

const splitAria = computed(() => {
  const name = bankStore.currentAccount?.name?.toUpperCase() ?? 'Rekening'
  return `${name}: dilindungi ${protectedHere.value}, bisa dipakai ${spendableHere.value}`
})

/* Swipe between accounts, unchanged: the gesture is how this app reaches the
   next account, and the layout above is the same card in every slide. */
let startX = 0

function onTouchStart(e: TouchEvent) {
  startX = e.touches?.[0]?.clientX ?? 0
}

function onTouchEnd(e: TouchEvent) {
  const endX = e.changedTouches[0]?.clientX ?? 0
  const diff = endX - startX

  if (Math.abs(diff) < 40) return

  if (bankStore.atAddCard) {
    if (diff > 0) {
      bankStore.setAddCard(false)
      transitionName.value = 'bank-swipe-left'
    }
    return
  }

  if (bankStore.accounts.length === 0) return

  if (diff < 0) {
    const direct = bankStore.nextBank()
    if (direct === 'none') {
      bankStore.setAddCard(true)
      transitionName.value = 'bank-swipe-right'
    } else {
      transitionName.value = 'bank-swipe-right'
    }
  } else {
    const direct = bankStore.prevBank()
    if (direct !== 'none') transitionName.value = 'bank-swipe-left'
  }
}
</script>

<style scoped lang="scss">
.card-wrapper {
  width: 100%;
}

.label {
  font-size: 12px;
  font-weight: 400;
  line-height: 16px;
  color: var(--ink-3);
}

.account-name {
  font-size: 16px;
  font-weight: 500;
  line-height: 22px;
  color: var(--ink);
  margin-top: 2px;
}

.bank-logo {
  width: 40px;
  height: 28px;
  object-fit: contain;
}

.bank-icon {
  color: var(--ink-3);
}

.swipe-hint {
  font-size: 11px;
  font-weight: 400;
  line-height: 16px;
  color: var(--ink-3);
}

.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 20px;
}

/* Same construction as the split in the total card, so the two bars read as
   one idea at two scopes. */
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
  transition: flex-grow 200ms cubic-bezier(0.22, 1, 0.36, 1);
}

.account-split-protected {
  background: var(--ink-3);
  opacity: 0.45;
}

.account-split-spendable {
  background: var(--accent-fill);
}

.row-label {
  font-size: 14px;
  font-weight: 400;
  line-height: 20px;
  color: var(--ink-2);
}

.row-value {
  font-size: 14px;
  font-weight: 500;
  line-height: 20px;
  color: var(--ink);
}

.alert {
  margin-top: 4px;
  font-size: 12px;
  font-weight: 400;
  line-height: 18px;
  color: var(--neg);
}

// --- Add card ----------------------------------------------
.add-card {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 24px;
  text-align: center;
  border-radius: 16px;
  border: 1px dashed var(--line-strong);
  background: transparent;
  color: var(--ink-3);
}

.add-title {
  font-size: 14px;
  font-weight: 500;
  line-height: 20px;
  color: var(--ink);
}

.add-hint {
  font-size: 12px;
  line-height: 16px;
  color: var(--ink-3);
}

.add-back {
  margin-top: 8px;
  font-size: 11px;
  line-height: 16px;
  color: var(--ink-3);
}

// --- Empty state -------------------------------------------
.empty-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 32px 24px;
  text-align: center;
  border-radius: 16px;
  border: 1px dashed var(--line-strong);
}

.empty-icon {
  color: var(--ink-3);
}

.empty-text {
  font-size: 14px;
  line-height: 20px;
  color: var(--ink-2);
  max-width: 24ch;
}

.empty-cta {
  margin-top: 4px;
  padding: 8px 16px;
  border-radius: 10px;
  background: var(--accent-fill);
  color: var(--accent-ink);
  font-size: 14px;
  font-weight: 600;
  line-height: 20px;
}

.bank-swipe-right-enter-active,
.bank-swipe-right-leave-active,
.bank-swipe-left-enter-active,
.bank-swipe-left-leave-active {
  transition:
    opacity var(--t-med) var(--ease),
    transform var(--t-med) var(--ease);
}

.bank-swipe-right-enter-from {
  opacity: 0;
  transform: translateX(16px);
}

.bank-swipe-right-leave-to {
  opacity: 0;
  transform: translateX(-16px);
}

.bank-swipe-left-enter-from {
  opacity: 0;
  transform: translateX(-16px);
}

.bank-swipe-left-leave-to {
  opacity: 0;
  transform: translateX(16px);
}
</style>
