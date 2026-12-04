<template>
  <!-- Only renders when something is actually waiting. An empty card that says
       "nothing here" would spend a third of the first screen to say nothing. -->
  <button
    v-if="pendingCount > 0"
    type="button"
    class="pending press"
    @click="openPending">
    <span class="pending-icon">
      <UIcon name="i-heroicons-inbox-arrow-down" class="text-[18px]" />
    </span>

    <span class="pending-body">
      <span class="pending-title">{{ pendingCount }} notifikasi menunggu ditinjau</span>
      <span class="pending-meta">Belum tercatat sebagai transaksi</span>
    </span>

    <UIcon name="i-heroicons-chevron-right" class="text-[16px] pending-chevron" />
  </button>
</template>

<script setup lang="ts">
import { useNotifications } from '~/composables/useNotifications'

// Same source as the /pending page and the nav badge, so the three can never
// disagree about the count.
const { items, refresh } = useNotifications()
const pendingCount = computed(() => items.value.length)

onMounted(() => {
  if (!items.value.length) void refresh()
})

const router = useRouter()
const openPending = () => {
  void router.push('/pending')
}
</script>

<style scoped lang="scss">
.pending {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  text-align: start;
  border-radius: 12px;
  background: var(--surface);
  border: 1px solid var(--line);

  /* A hairline of accent, not a filled amber panel: the count is the only
     thing that needs to pull the eye. */
  border-inline-start: 2px solid var(--accent-fill);
}

.pending-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  flex-shrink: 0;
  border-radius: 8px;
  background: var(--raised);
  color: var(--accent);
}

.pending-body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex: 1;
}

.pending-title {
  font-size: 14px;
  font-weight: 500;
  line-height: 18px;
  color: var(--ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pending-meta {
  font-size: 12px;
  font-weight: 400;
  line-height: 16px;
  color: var(--ink-3);
}

.pending-chevron {
  flex-shrink: 0;
  color: var(--ink-3);
}
</style>
