<template>
  <nav
    id="bottom-nav"
    class="bottom-nav"
    :style="{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }"
    aria-label="Navigasi utama">
    <NuxtLink
      v-for="tab in tabs"
      :key="tab.to"
      :to="tab.to"
      class="tab press"
      :aria-current="isActive(tab.to) ? 'page' : undefined">
      <span class="icon-wrap">
        <UIcon :name="tab.icon" class="text-[20px]" />

        <!-- Queue count. The only colour in the bar besides the active tab. -->
        <span v-if="tab.badge && pendingCount > 0" class="badge">
          {{ pendingCount > 99 ? '99+' : pendingCount }}
        </span>
      </span>

      <span class="label">{{ tab.label }}</span>
    </NuxtLink>
  </nav>
</template>

<script setup lang="ts">
import { useTransactionStore } from '~/stores/useTransactionStore'

const transactionStore = useTransactionStore()
const route = useRoute()

// Badge memakai antrean server (useNotifications) bila sudah dimuat; kalau
// belum, jatuh ke store lokal. Tanpa ini badge bisa 0 padahal halaman /pending
// menampilkan beberapa baris.
const { items } = useNotifications()

const tabs: { to: string; label: string; icon: string; badge?: boolean }[] = [
  { to: '/dashboard', label: 'Beranda', icon: 'i-heroicons-home' },
  { to: '/pending', label: 'Masuk', icon: 'i-heroicons-inbox-arrow-down', badge: true },
  { to: '/transactions', label: 'Transaksi', icon: 'i-heroicons-receipt-percent' },
  { to: '/accounts', label: 'Akun', icon: 'i-heroicons-banknotes' },
  // Label "Dana", bukan "Perencanaan": halaman ini menjawab "uang mana yang
  // dilindungi dan mana yang bisa dipakai".
  { to: '/planning', label: 'Dana', icon: 'i-heroicons-chart-bar-square' },
]

const pendingCount = computed(() => {
  // Sumber utama: antrean notifikasi dari server.
  if (items.value.length) return items.value.length
  const list = transactionStore.pendingOfTransactions
  return Array.isArray(list) ? list.length : 0
})

// Tab aktif mengikuti path route, bukan state drawer.
const isActive = (to: string) => route.path === to
</script>

<style scoped>
.bottom-nav {
  position: fixed;
  inset-inline: 0;
  bottom: 0;
  z-index: 110;
  display: flex;
  align-items: stretch;
  background: var(--surface);
  border-top: 1px solid var(--line);
}

.tab {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  padding: 8px 0;
  color: var(--ink-3);
  transition: color 140ms cubic-bezier(0.22, 1, 0.36, 1);
}

/* The active tab is the one accent in the bar. It used to be bold 700 at 10px
   in amber: too heavy for a label, and too small to read. */
.tab[aria-current="page"] {
  color: var(--accent);
}

.icon-wrap {
  position: relative;
  display: flex;
}

.label {
  font-size: 11px;
  font-weight: 500;
  line-height: 16px;
  letter-spacing: 0;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.badge {
  position: absolute;
  top: -4px;
  inset-inline-end: -8px;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: 999px;
  /* Deep red rather than the bright error tone: white on this badge has to
     clear 4.5:1, and the bright tone only reaches 2.7:1. */
  background: #9f1c14;
  color: #ffffff;
  font-size: 10px;
  font-weight: 600;
  line-height: 16px;
  text-align: center;
}
</style>
