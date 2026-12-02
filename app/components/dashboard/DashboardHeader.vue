<template>
  <header class="dashboard-header" :class="{ 'is-scrolled': scrolled }">
    <div class="flex items-center gap-3">
      <button
        type="button"
        class="avatar press"
        aria-label="Buka profil"
        @click="onProfileTap">
        <NuxtImg
          src="/icons/user.png"
          alt=""
          width="36"
          height="36"
          class="avatar-img"
          :class="imgLoaded ? 'opacity-100' : 'opacity-0'"
          @load="onImgLoad" />
      </button>
      <div class="flex flex-col gap-0.5 min-w-0">
        <span class="name truncate">{{ userInfo?.name ?? 'Pengguna' }}</span>
        <span class="scope truncate">{{ scopeLabel }}</span>
      </div>
    </div>

    <div class="flex items-center gap-1.5">
      <button
        type="button"
        class="icon-btn press"
        aria-label="Pengaturan"
        @click="goSettings">
        <UIcon name="i-heroicons-cog-6-tooth" class="text-[18px]" />
      </button>

      <button
        type="button"
        class="icon-btn press"
        :aria-label="isDark ? 'Aktifkan tema terang' : 'Aktifkan tema gelap'"
        @click="toggleMode">
        <UIcon
          :name="isDark ? 'i-heroicons-moon' : 'i-heroicons-sun'"
          class="text-[18px]" />
      </button>
    </div>
  </header>
</template>

<script setup lang="ts">
import { useAuthStore } from '~/stores/auth'
import { useUIStore } from '~/stores/ui'
import { useBankStore } from '~/stores/banks'
import { isDebugEnabled } from '~/utils/app-env'

const { userInfo } = useAuthStore()
const themeStore = useUIStore()
const bankStore = useBankStore()
const router = useRouter()
const imgLoaded = ref(false)

const goSettings = () => {
  void router.push('/settings')
}

// Header is transparent at rest and gains a surface only once content scrolls
// behind it. A gradient is unnecessary: one flat surface step plus a hairline
// does the same job and does not tint the text under it.
const scrolled = ref(false)
let scrollTarget: HTMLElement | null = null
let handleScroll: (() => void) | null = null

// `#main-slot` hanya ada di /dashboard. Halaman lain memakai container milik
// layout, jadi harus ada fallback — tanpa itu header tidak pernah menjadi solid
// di halaman selain Beranda.
const findScroller = () =>
  document.getElementById('main-slot') ??
  document.querySelector<HTMLElement>('.glass-layer .main-slot')

onMounted(() => {
  scrollTarget = findScroller()
  if (!scrollTarget) return

  handleScroll = () => {
    scrolled.value = (scrollTarget?.scrollTop ?? 0) > 4
  }

  scrollTarget.addEventListener('scroll', handleScroll, { passive: true })
  handleScroll()
})

onUnmounted(() => {
  if (scrollTarget && handleScroll) {
    scrollTarget.removeEventListener('scroll', handleScroll)
  }
})

const isDark = computed(() => themeStore.isDark)

// Which money this header is talking about. The name alone does not say it.
const scopeLabel = computed(() => {
  const account = bankStore.currentAccount
  if (!account) return 'Semua akun'
  return `Rekening ${account.name.toUpperCase()}`
})

function onImgLoad() {
  imgLoaded.value = true
}

const toggleMode = () => {
  themeStore.toggleTheme()
}

// Debug: tap the avatar 3x to open the API log page.
let profileTapCount = 0
let profileTapTimer: ReturnType<typeof setTimeout> | null = null
const onProfileTap = () => {
  if (!isDebugEnabled) return
  profileTapCount++
  if (profileTapTimer) clearTimeout(profileTapTimer)
  profileTapTimer = setTimeout(() => {
    profileTapCount = 0
  }, 800)
  if (profileTapCount >= 3) {
    profileTapCount = 0
    router.push('/debug-log')
  }
}
</script>

<style scoped lang="scss">
.dashboard-header {
  /* Floats above the scrolling area so content passes behind it. */
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  z-index: 20;

  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;

  background: transparent;
  border-bottom: 1px solid transparent;
  transition:
    background-color var(--t-med) var(--ease),
    border-color var(--t-med) var(--ease);

  &.is-scrolled {
    background: var(--bg);
    border-bottom-color: var(--line);
  }
}

.avatar {
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  border-radius: 999px;
  overflow: hidden;
  background: var(--raised);
  border: 1px solid var(--line);

  /* No coloured drop-shadow: an amber glow around an avatar is a second
     accent, and it said nothing about the account. */
  .avatar-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: opacity var(--t-med) var(--ease);
  }
}

.name {
  font-size: 14px;
  font-weight: 500;
  line-height: 20px;
  color: var(--ink);
}

.scope {
  font-size: 12px;
  font-weight: 400;
  line-height: 16px;
  color: var(--ink-3);
}

.icon-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  color: var(--ink-2);
  background: transparent;
  border: 1px solid transparent;
  transition:
    background-color var(--t-fast) var(--ease),
    border-color var(--t-fast) var(--ease),
    color var(--t-fast) var(--ease);

  &:hover {
    background: var(--raised);
  }

  &:active {
    background: var(--raised);
  }
}
</style>
