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
</script>

<style scoped lang="scss">
.label {
  font-size: 12px;
  font-weight: 400;
  line-height: 16px;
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
