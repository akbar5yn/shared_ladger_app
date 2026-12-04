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
        <!--
          Akun aktif harus terbaca dari halaman mana pun.

          Sebelumnya konteks ini hanya berupa teks kecil ("Rekening BCA") yang
          mudah terlewat, padahal seluruh angka di layar bergantung padanya:
          transaksi yang dicatat akan masuk ke akun ini. Sekarang ditandai
          badge supaya terbaca sebagai keadaan, bukan keterangan.
        -->
        <button
          v-if="accountLabel"
          type="button"
          class="account-badge press"
          :aria-label="`Akun aktif: ${accountLabel}. Ganti akun`"
          @click="pickAccount">
          <span class="badge-dot" />
          <span class="badge-text truncate">{{ accountLabel }}</span>
        </button>
        <span v-else class="scope truncate">Belum ada akun</span>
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
import { useDrawerContext } from '~/composables/drawer/useDrawerContext'
import { isDebugEnabled } from '~/utils/app-env'

const { userInfo } = useAuthStore()
const themeStore = useUIStore()
const bankStore = useBankStore()
const { openContext } = useDrawerContext()
const router = useRouter()
const imgLoaded = ref(false)

const goSettings = () => {
  void router.push('/settings')
}

/** Nama akun aktif, sumber tunggal untuk badge di header. */
const accountLabel = computed(() => {
  const acc = bankStore.accounts.find((a) => a.id === bankStore.activeAccountId)
  return acc ? acc.name.toUpperCase() : ''
})

/**
 * Badge ini juga jalan pintas: menekannya membuka pemilih akun, jadi akun
 * bisa diganti dari halaman mana pun tanpa kembali ke Beranda.
 */
const pickAccount = () => {
  openContext('account-picker', {
    payload: { pickerFor: 'set-active' },
    full: true,
  })
}

// Header is transparent at rest and gains a surface only once content scrolls
// behind it. A gradient is unnecessary: one flat surface step plus a hairline
// does the same job and does not tint the text under it.
const scrolled = ref(false)
let listeners: { el: HTMLElement; fn: () => void }[] = []
let resizeObserver: ResizeObserver | null = null

/**
 * The pane that actually scrolls.
 *
 * This used to listen to `#main-slot` alone. When that element stopped being
 * the scroller — its flex parent was removed and it grew to its full content
 * height — the header silently stayed transparent forever, with no error to
 * notice. So instead of trusting one selector, every plausible ancestor is
 * observed and whichever one can actually scroll decides the state.
 */
const findScrollers = (): HTMLElement[] => {
  const candidates = [
    document.getElementById('main-slot'),
    document.querySelector<HTMLElement>('.glass-layer .main-slot'),
    document.querySelector<HTMLElement>('.glass-layer'),
  ].filter((el): el is HTMLElement => !!el)

  return [...new Set(candidates)]
}

// Seed the state from whichever pane is scrollable right now.
const syncNow = () => {
  const scroller = findScrollers().find((el) => el.scrollHeight > el.clientHeight)
  scrolled.value = (scroller?.scrollTop ?? 0) > 4
}

const detach = () => {
  for (const { el, fn } of listeners) el.removeEventListener('scroll', fn)
  listeners = []
}

const attach = () => {
  detach()

  listeners = findScrollers().map((el) => {
    const fn = () => {
      // Only an element that can actually scroll decides the header state;
      // otherwise the layout wrapper (which never moves) would keep resetting
      // it to transparent.
      if (el.scrollHeight <= el.clientHeight) return
      scrolled.value = el.scrollTop > 4
    }
    el.addEventListener('scroll', fn, { passive: true })
    return { el, fn }
  })

  syncNow()
}

const route = useRoute()

/**
 * Re-attach after every navigation.
 *
 * This header lives in the LAYOUT, so it never remounts. The pane it listens to
 * is `<main id="main-slot">`, which belongs to the PAGE and is a brand new node
 * after each route change. Without this the listeners stayed bound to a removed
 * element: the header kept whatever state it had, so returning to Beranda left
 * it transparent while the page was scrolled behind it.
 */
watch(
  () => route.fullPath,
  async () => {
    await nextTick()
    attach()
  },
)

onMounted(() => {
  attach()

  // Content height changes as data lands, so the scrollable pane can change
  // after mount. Re-syncing on resize keeps the header honest instead of
  // silently pinned to the wrong element.
  resizeObserver = new ResizeObserver(() => syncNow())
  const target = document.querySelector<HTMLElement>('.glass-layer .main-slot')
  if (target) resizeObserver.observe(target)
})

onUnmounted(() => {
  detach()
  resizeObserver?.disconnect()
  resizeObserver = null
})

const isDark = computed(() => themeStore.isDark)

// Konteks akun kini dipakai sebagai badge (`accountLabel`), bukan teks kecil.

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

/* Badge akun aktif. Sengaja berbentuk pil tipis dengan titik, bukan teks biasa:
   ini keadaan yang menentukan ke mana uang dicatat, jadi harus terbaca. */
.account-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 100%;
  padding: 2px 8px 2px 6px;
  border-radius: 999px;
  background: var(--raised);
  border: 1px solid var(--line);
  color: var(--ink-2);
  align-self: flex-start;
}

.badge-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  flex-shrink: 0;
  background: var(--accent-fill);
}

.badge-text {
  font-size: 11px;
  font-weight: 500;
  line-height: 16px;
  letter-spacing: 0;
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
