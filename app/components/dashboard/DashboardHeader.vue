<template>
  <header class="dashboard-header" :class="{ 'is-dark': isDark, 'is-scrolled': scrolled }">
    <div class="profile-wrapper flex items-center gap-5">
      <ClientOnly>
        <div class="img-wrapper relative w-14 h-14">
          <NuxtImg
src="/icons/user.png" alt="user_avatar" width="50" height="50"
            :class="imgLoaded ? 'opacity-100' : 'opacity-0'" @load="onImgLoad" />
        </div>
      </ClientOnly>
      <!--
        Tidak ada sapaan ("Good Evening,").

        Sapaan tidak menyebut konteks apa pun dan berubah tiap jam, jadi
        pembaca tidak bisa mengandalkannya. Judul halaman di bawah sudah
        menyatakan konteksnya; di sini cukup nama pemilik akun, tenang.
      -->
      <div class="flex flex-col gap-0 justify-center">
        <span class="username text-slate-900" :class="[{ 'font-medium': isDark }]" @click="onProfileTap">{{
          userInfo?.name ?? "User"
        }}</span>
      </div>
    </div>
    <div class="toggle-btn-wrapper flex items-center gap-2">
      <!-- Pengaturan: halaman konfigurasi (izin notifikasi, sumber, privasi). -->
      <button
        class="w-10 h-10 flex items-center justify-center rounded-xl backdrop-blur-md border overflow-hidden transition-colors duration-300 active:scale-90"
        :class="[{ 'btn-is-dark': isDark, 'btn-is-light': !isDark }]"
        aria-label="Pengaturan"
        @click="goSettings">
        <UIcon name="i-heroicons-cog-6-tooth" class="text-lg" />
      </button>

      <button
        :class="[{ 'btn-is-dark': isDark, 'btn-is-light': !isDark }]"
        class="relative w-10 h-10 flex items-center justify-center rounded-xl backdrop-blur-md border overflow-hidden transition-colors duration-300 active:scale-90"
        @click="toggleMode">
        <transition name="sun-moon">
          <div v-if="isDark" key="moon" class="absolute">
            <svg
xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
              class="text-yellow-400">
              <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
            </svg>
          </div>
          <div v-else key="sun" class="absolute">
            <svg
xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
              class="text-orange-300">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2" />
              <path d="M12 20v2" />
              <path d="m4.93 4.93 1.41 1.41" />
              <path d="m17.66 17.66 1.41 1.41" />
              <path d="M2 12h2" />
              <path d="M20 12h2" />
              <path d="m6.34 17.66-1.41 1.41" />
              <path d="m19.07 4.93-1.41 1.41" />
            </svg>
          </div>
        </transition>
      </button>
    </div>
  </header>
</template>

<script setup lang="ts">
import { useAuthStore } from "~/stores/auth";
import { useUIStore } from "~/stores/ui";
import { isDebugEnabled } from "~/utils/app-env";

const { userInfo } = useAuthStore();
const themeStore = useUIStore();
const router = useRouter();
const imgLoaded = ref(false);

const goSettings = () => {
  void router.push("/settings");
};

// Header transparan saat halaman di posisi paling atas (tidak ada konten yang
// lewat di belakangnya). Gradient baru aktif setelah konten di-scroll.
const scrolled = ref(false);
let scrollTarget: HTMLElement | null = null;
let handleScroll: (() => void) | null = null;

// `#main-slot` hanya ada di /dashboard. Halaman lain memakai container milik
// layout, jadi gradient harus mendengarkan elemen itu — tanpa fallback ini,
// header tidak pernah berubah menjadi solid di halaman selain Beranda.
const findScroller = () =>
  document.getElementById("main-slot") ??
  document.querySelector<HTMLElement>(".glass-layer .main-slot");

onMounted(() => {
  scrollTarget = findScroller();
  if (!scrollTarget) return;

  handleScroll = () => {
    // Ambang kecil supaya getaran scroll (bounce) tidak membuat kedip.
    scrolled.value = (scrollTarget?.scrollTop ?? 0) > 4;
  };

  scrollTarget.addEventListener("scroll", handleScroll, { passive: true });
  handleScroll();
});

onUnmounted(() => {
  if (scrollTarget && handleScroll) {
    scrollTarget.removeEventListener("scroll", handleScroll);
  }
});

// SECTION Computed
const isDark = computed(() => themeStore.isDark);

function onImgLoad() {
  imgLoaded.value = true;
}

const toggleMode = () => {
  themeStore.toggleTheme();
};

// Debug: tap nama profile 3x untuk buka halaman API log
let profileTapCount = 0;
let profileTapTimer: ReturnType<typeof setTimeout> | null = null;
const onProfileTap = () => {
  if (!isDebugEnabled) return
  profileTapCount++;
  if (profileTapTimer) clearTimeout(profileTapTimer);
  profileTapTimer = setTimeout(() => {
    profileTapCount = 0;
  }, 800);
  if (profileTapCount >= 3) {
    profileTapCount = 0;
    router.push("/debug-log");
  }
};

// Sapaan dihapus bersama baris `greeting` di template: judul halaman sudah
// menyatakan konteks, dan sapaan berdasar jam tidak bisa diandalkan pembaca.
</script>

<style scoped lang="scss">
.dashboard-header {
  /* Header mengambang di atas area yang di-scroll, supaya konten yang lewat
     di belakangnya tetap terlihat samar di bagian atas. */
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  z-index: 20;

  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px;

  /* Default: benar-benar transparan, di posisi paling atas tidak ada konten
     yang lewat di belakang header. */
  background: transparent;
  transition: background 0.25s ease, backdrop-filter 0.25s ease;

  /* Gradient hanya aktif saat konten di-scroll: 20% transparan di area profile
     -> 80% solid di bawahnya, supaya konten yang lewat tetap terbaca. */
  &.is-scrolled {
    background: linear-gradient(
      to bottom,
      rgba(250, 250, 250, 0.2) 0%,
      rgba(250, 250, 250, 0.8) 100%
    );
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
  }

  &.is-dark {
    background: transparent;

    &.is-scrolled {
      background: linear-gradient(
        to bottom,
        rgba(15, 23, 42, 0.2) 0%,
        rgba(15, 23, 42, 0.8) 100%
      );
    }
  }

  .img-wrapper {
    border-radius: 50%;
    background-color: transparent;
    overflow: hidden;
    border: white 2px solid;
    /* Tanpa drop-shadow oranye: glow berwarna di sekitar avatar hanya
       menambah satu titik warna yang tidak berarti apa pun. */
  }

  .username {
    font-size: 16px;
    font-weight: 500;
    line-height: 1.3;
  }
}

.sun-moon-enter-active,
.sun-moon-leave-active {
  transition: all 0.5s cubic-bezier(0.4, 0, 0.2, 1);
}

.sun-moon-enter-from {
  transform: translateY(30px) rotate(90deg);
  opacity: 0;
}

.sun-moon-leave-to {
  transform: translateY(-30px) rotate(-90deg);
  opacity: 0;
}
</style>
