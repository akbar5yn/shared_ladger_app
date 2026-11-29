<template>
  <section id="navigation-wrapper" class="navigation-wrapper">
    <div id="nav-container" class="nav-container flex justify-center overflow-x-auto pb-4 no-scrollbar">
      <div
        v-for="menu in menus" :key="menu.name" class="nav-item flex flex-col items-center gap-2 min-w-[70px]"
        @click="setActive(menu.name)">
        <div
          class="icon-box relative flex items-center border justify-center w-14 h-14 rounded-2xl transition-all duration-300 active:scale-90"
          :class="[
            {
              'border-gray-500/50 glasses-nav': !isDark && activeMenu !== menu.name,
              'border-white/30 glasses-nav': isDark && activeMenu !== menu.name,
            },
            activeMenu === menu.name
              ? isDark
                ? 'border-amber-500 btn-is-dark'
                : 'border-amber-500 btn-is-light'
              : '',
          ]">
          <UIcon
            :name="menu.icon" class="text-2xl transition-all duration-300" :class="[
              {
                'font-light': isDark,
                'text-amber-500': activeMenu === menu.name,
              },
            ]" />

          <!-- Badge antrean: jumlah notifikasi yang belum dicatat. -->
          <span
            v-if="menu.section === 'pending' && pendingCount > 0"
            class="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center">
            {{ pendingCount }}
          </span>
        </div>
        <span
          class="text-xs font-medium transition-all duration-300" :class="[
            { 'text-slate-300': isDark, 'text-amber-500': activeMenu === menu.name },
          ]">
          {{ menu.name }}
        </span>
      </div>

      <!-- Logout: aksi, bukan tab. Dipisah dari deretan navigasi. -->
      <div class="nav-item flex flex-col items-center gap-2 min-w-[70px] ml-auto" @click="handleLogout">
        <div
          class="icon-box flex items-center justify-center w-14 h-14 rounded-2xl border transition-all duration-300 active:scale-90"
          :class="isDark ? 'border-rose-500/40 text-rose-400' : 'border-rose-200 text-rose-500'">
          <UIcon name="i-heroicons-arrow-right-on-rectangle" class="text-2xl" />
        </div>
        <span class="text-xs font-medium" :class="isDark ? 'text-rose-400/80' : 'text-rose-500/80'">
          Logout
        </span>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { useUIStore } from "~/stores/ui";
import { useTransactionStore } from "~/stores/useTransactionStore";
import { useDrawerActions } from "~/composables/drawer/useDrawerActions";
import { useDrawerUI } from "~/composables/drawer/useDrawerUI";
import { useHistoryLoader } from "~/composables/drawer/useHistoryLoader";

const ui = useUIStore();
const transactionStore = useTransactionStore();
const { handleLogout } = useDrawerActions()
const { openSection, activeSection } = useDrawerUI()
const { loadHistory } = useHistoryLoader()

// Navigasi menentukan ISI drawer, satu bagian sekaligus:
//   Beranda -> saldo, arus kas, transaksi terakhir, advisor
//   Masuk   -> antrean notifikasi yang belum dicatat
//   Riwayat -> transaksi yang sudah tercatat
const menus = [
  { name: "Beranda", icon: "i-heroicons-home", section: "home" as const },
  { name: "Masuk", icon: "i-heroicons-inbox-arrow-down", section: "pending" as const },
  { name: "Riwayat", icon: "i-heroicons-clock", section: "history" as const },
];

const pendingCount = computed(() => {
  const list = transactionStore.pendingOfTransactions
  return Array.isArray(list) ? list.length : 0
})

// Menu aktif mengikuti section drawer, bukan path route (karena semua bagian
// berada di /dashboard).
const activeMenu = computed(() => {
  if (activeSection.value === "pending") return "Masuk";
  if (activeSection.value === "history") return "Riwayat";
  return "Beranda";
});

const isDark = computed(() => ui.isDark);

const setActive = async (name: string) => {
  const menu = menus.find((m) => m.name === name);
  if (!menu) return;

  if (menu.section === "history") {
    // Riwayat butuh data lengkap; muat dulu sebelum drawer dibuka lagi.
    await openSection("history", loadHistory);
    return;
  }

  // Beranda & Masuk memakai data yang sudah ada di store.
  await openSection(menu.section);
};
</script>

<style scoped lang="scss">
.navigation-wrapper {
  margin: 0 -20px;
  padding: 1px 20px;

  .nav-container {
    padding: 8px 0;
  }

  .nav-item {
    .glasses-nav {
      background: rgba(255, 255, 255, 0.1);
      backdrop-filter: blur(10px);
    }
  }
}
</style>
