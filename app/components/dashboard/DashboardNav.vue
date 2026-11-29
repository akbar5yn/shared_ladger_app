<template>
  <section id="navigation-wrapper" class="navigation-wrapper">
    <div id="nav-container" class="nav-container flex justify-center overflow-x-auto pb-4 no-scrollbar">
      <div
v-for="menu in menus" :key="menu.name" class="nav-item flex flex-col items-center gap-2 min-w-[70px]"
        @click="setActive(menu.name)">
        <div
          class="icon-box flex items-center border justify-center w-14 h-14 rounded-2xl transition-all duration-300 active:scale-90"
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
import { useDrawerActions } from "~/composables/drawer/useDrawerActions";
import { useDrawerUI } from "~/composables/drawer/useDrawerUI";
import { useHistoryLoader } from "~/composables/drawer/useHistoryLoader";

const ui = useUIStore();
const route = useRoute();
const { handleLogout } = useDrawerActions()
const { openSection, activeSection } = useDrawerUI()
const { loadHistory } = useHistoryLoader()

// Navigasi menentukan ISI drawer: Home -> ringkasan, History -> riwayat.
// "Send" masih halaman terpisah (belum ada halamannya).
const menus = [
  { name: "Home", icon: "i-heroicons-home", section: "home" as const },
  { name: "History", icon: "i-heroicons-clock", section: "history" as const },
  { name: "Send", icon: "i-heroicons-paper-airplane", path: "/dashboard/send" },
];

// Menu aktif mengikuti section drawer, bukan path route (karena Home & History
// sama-sama berada di /dashboard).
const activeMenu = computed(() => {
  if (route.path === "/dashboard") {
    return activeSection.value === "history" ? "History" : "Home";
  }
  const currentMenu = menus.find(
    (m) => "path" in m && m.path === route.path,
  );
  return currentMenu ? currentMenu.name : "";
});

const isDark = computed(() => ui.isDark);

const setActive = async (name: string) => {
  const menu = menus.find((m) => m.name === name);
  if (!menu) return;

  // Home / History: ganti isi drawer.
  if ("section" in menu && menu.section) {
    if (name === "Home") {
      // Ringkasan tidak butuh fetch tambahan; datanya sudah ada di store.
      await openSection("home");
      return;
    }
    // Riwayat: muat dulu sebelum drawer dibuka lagi.
    await openSection("history", loadHistory);
    return;
  }

  if ("path" in menu && menu.path) {
    navigateTo(menu.path);
  }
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
