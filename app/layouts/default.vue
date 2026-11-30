<template>
  <!-- Pembungkus polos: TIDAK boleh diberi position/z-index/transform, karena
       itu akan membuat stacking context baru dan mengurung anak-anaknya lagi. -->
  <div>
    <div class="container-bg">
      <div class="layer light-layer" :class="{ 'hidden-layer': themeStore.isDark }"/>

      <div class="layer dark-layer" :class="{ 'active-layer': themeStore.isDark }"/>
    </div>

    <!-- Konten aplikasi SENGAJA bersaudara dengan .container-bg, bukan anaknya.
         .container-bg memakai z-index negatif agar latar berada di belakang
         konten; kalau konten berada di dalamnya, seluruh UI ikut terkurung di
         lapisan negatif itu dan modal yang di-teleport ke <body> (z 450) selalu
         menang — drawer tidak akan pernah bisa tampil di atas modal. -->
    <div class="glass-layer" :class="{ 'glass-blur': themeStore.isDark }" :style="{ paddingTop: 'env(safe-area-inset-top, 0px)' }">
      <!-- Probe tak terlihat: menerjemahkan env(safe-area-inset-bottom) ke px
           yang bisa dibaca JS (useDrawerUI), karena tidak ada API JS-nya. -->
      <div
        id="safe-area-probe"
        aria-hidden="true"
        style="position: fixed; bottom: 0; left: 0; width: 1px; pointer-events: none; height: env(safe-area-inset-bottom, 0px);"
      />
      <div class="main-slot flex flex-col w-full">
        <slot />
      </div>
      <!-- Header mengambang (avatar, salam, pengaturan, tema) dipasang di
           layout, bukan per halaman: sebelumnya hanya ada di /dashboard
           sehingga halaman lain tampak tanpa identitas. -->
      <DashboardHeader id="main-header" />
      <Drawer />
      <!-- Navigasi utama: tautan route, selalu terlihat di dasar layar.
           Drawer berhenti di atasnya (lihat useDrawerUI.navHeight). -->
      <BottomNav />
    </div>
  </div>
</template>

<script setup lang="ts">
import Drawer from "~/components/dashboard/Drawer.vue";
import DashboardHeader from "~/components/dashboard/DashboardHeader.vue";
import BottomNav from "~/components/ui/BottomNav.vue";
import { useUIStore } from "~/stores/ui";
import { useBankStore } from "~/stores/banks";
import { useAuthStore } from "~/stores/auth";
import { useBankObserver } from "~/composables/useBankObserver";
import { useNotifications } from "~/composables/useNotifications";
import { useDrawerUI } from "~/composables/drawer/useDrawerUI";
import { useBackHandlers } from "~/composables/useBackHandlers";
import { useDrawerContext } from "~/composables/drawer/useDrawerContext";

const themeStore = useUIStore();
onMounted(() => themeStore.initTheme());

// Tombol Back Android: tutup dialog -> modal -> drawer, lalu biarkan sistem.
useBackHandlers();

// Akun & antrean notifikasi harus tersedia di SEMUA halaman autentikasi,
// bukan hanya /dashboard. Tanpa ini, reload di /pending atau /transactions
// menyisakan daftar kosong, dan badge nav selalu 0.
const bankStore = useBankStore();
const { getAccount } = useBankObserver();
// Antrean notifikasi dimuat di layout supaya badge dan halaman /pending
// memakai data yang sama, di halaman mana pun user berada.
const { items: notificationItems, refresh: refreshNotifications } = useNotifications();

onMounted(async () => {
  if (!useAuthStore().isLoggedIn) return;

  if (!bankStore.accounts.length) {
    await getAccount();
  }

  // Sudah termuat dari halaman lain? jangan dobel.
  if (!notificationItems.value.length) {
    await refreshNotifications();
  }
});

// Pindah halaman: tutup drawer DAN kosongkan konteksnya. Tanpa reset,
// drawer akan menampilkan konteks milik halaman sebelumnya (mis. detail
// transaksi ikut terbawa ke Beranda).
const route = useRoute();
const { closeDrawer } = useDrawerUI();
const { reset: resetDrawerContext } = useDrawerContext();

watch(
  () => route.fullPath,
  (to, from) => {
    if (!from || to === from) return;
    resetDrawerContext();
    closeDrawer();
  },
);
</script>

<style lang="scss" scoped>
.container-bg {
  position: fixed;
  inset: 0;
  z-index: -2;

  .layer {
    position: absolute;
    inset: 0;
    transition: opacity 0.8s cubic-bezier(0.4, 0, 0.2, 1);
  }

  /* --- LIGHT MODE SETUP --- */
  .light-layer {
    background-color: #fafafa;
    opacity: 1;
    z-index: -2;
    overflow: hidden;
  }

  /* --- DARK MODE SETUP --- */
  .dark-layer {
    background: #0f172a;
    opacity: 0;
    z-index: -1;
  }

  /* Efek Vignette di sekeliling layar */
  .dark-layer::after {
    content: "";
    position: absolute;
    inset: 0;
    background: radial-gradient(circle at center,
        rgba(15, 23, 42, 0) 0%,
        rgba(2, 6, 23, 0.7) 100%);
  }

  .dark-layer.active-layer {
    opacity: 1;
  }
}

/* Konten aplikasi. Sengaja bukan anak .container-bg (lihat komentar template):
   kalau berada di dalam konteks z-index:-2, drawer tidak akan pernah bisa
   berada di atas modal. */
.glass-layer {
  width: 100%;
  min-height: 100dvh;
  transition: all 0.8s ease;

  .main-slot {
    height: 100vh;
    max-height: 100dvh;
    /* Dashboard bisa lebih tinggi dari layar (kartu akun + transaksi masuk),
       jadi area ini harus bisa di-scroll sendiri. Tanpa overflow, konten
       meluber dan halaman terasa "tidak bisa di-scroll". */
    overflow-y: auto;
    overflow-x: hidden;
    -webkit-overflow-scrolling: touch;
    /* Sisakan ruang untuk handle drawer (~3.5rem) + bottom nav (~4.5rem)
       supaya konten terakhir tidak tersembunyi di balik keduanya. */
    padding-bottom: 8rem;
  }
}

/* --- TRANSITION LOGIC --- */
.hidden-layer {
  opacity: 0;
}

/* Glass effect saat Dark Mode.
   Sebelumnya memakai sibling selector `.active-layer ~ .glass-layer`; setelah
   .container-bg dipisah, pasangannya adalah class langsung dari template. */
.glass-blur {
  background: rgba(0, 0, 0, 0.1);
  backdrop-filter: blur(6px);
}
</style>
