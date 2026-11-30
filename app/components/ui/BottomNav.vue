<template>
  <!-- Navigasi utama (dokumen §9): ini tautan route BUKAN pengganti isi drawer.
       Tab = halaman yang sering dibuka untuk bertindak pada uang; halaman
       Advisor dan Settings diakses dari header/Beranda agar tidak menambah tab. -->
  <nav
    id="bottom-nav"
    class="fixed inset-x-0 bottom-0 z-[110] border-t"
    :class="ui.isDark
      ? 'bg-slate-950/95 border-slate-800 text-slate-400'
      : 'bg-white/95 border-slate-200 text-gray-400'"
    :style="{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }"
    aria-label="Navigasi utama">
    <div class="flex items-stretch">
      <NuxtLink
        v-for="tab in tabs"
        :key="tab.to"
        :to="tab.to"
        class="flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 py-2 transition active:scale-95"
        :aria-current="isActive(tab.to) ? 'page' : undefined">
        <span class="relative">
          <UIcon
            :name="tab.icon"
            class="text-xl transition-colors"
            :class="isActive(tab.to) ? 'text-amber-500' : ''" />

          <!-- Badge antrean: jumlah notifikasi yang belum dicatat. -->
          <span
            v-if="tab.badge && pendingCount > 0"
            class="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center">
            {{ pendingCount > 99 ? '99+' : pendingCount }}
          </span>
        </span>

        <span
          class="text-[10px] font-bold truncate max-w-full"
          :class="isActive(tab.to)
            ? (ui.isDark ? 'text-amber-400' : 'text-amber-600')
            : ''">
          {{ tab.label }}
        </span>
      </NuxtLink>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { useUIStore } from '~/stores/ui'
import { useTransactionStore } from '~/stores/useTransactionStore'

const ui = useUIStore()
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
  // Ikon harus ada di koleksi icon yang dimuat aplikasi. `pie-chart` TIDAK
  // tersedia (muncul "failed to load icon" di console), jadi pakai
  // `chart-bar-square` yang sudah terbukti dipakai komponen lain.
  //
  // Label "Dana", bukan "Perencanaan": halaman ini sekarang menjawab "uang
  // mana yang dilindungi dan mana yang bisa dipakai", bukan perencanaan
  // tujuan jangka panjang.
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
