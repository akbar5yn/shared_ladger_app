<template>
  <section class="flex flex-col gap-3">
    <div class="flex items-baseline justify-between gap-3">
      <p class="label">Perlu perhatian</p>
      <button
        v-if="recommendations.length > 1"
        type="button"
        class="link press"
        @click="goAdvisor">
        Lihat semua ({{ recommendations.length }})
      </button>
    </div>

    <div v-if="isLoading" class="skeleton" />

    <!-- Not enough data is a state, not a failure. Never say "all clear". -->
    <div v-else-if="!hasSufficientData" class="surface r-card p-4">
      <p class="body">Belum cukup data untuk analisis.</p>
      <p v-if="missingData.length" class="note">Kurang: {{ missingData.join(', ') }}.</p>
    </div>

    <button
      v-else-if="top"
      type="button"
      class="surface r-card advice press"
      @click="goAdvisor">
      <span class="advice-mark" :class="severityTone(top.severity)" />

      <span class="advice-body">
        <span class="advice-title">{{ top.title }}</span>
        <span class="note advice-reason">{{ top.reason }}</span>
      </span>

      <UIcon name="i-heroicons-chevron-right" class="text-[16px] advice-chevron" />
    </button>

    <p v-else class="note">
      Tidak ada yang perlu ditindak.
      <button type="button" class="link" @click="goAdvisor">Buka analisis</button>
    </p>
  </section>
</template>

<script setup lang="ts">
import { useAdvisor } from '~/composables/useAdvisor'

const { recommendations, isLoading, hasSufficientData, missingData, refresh } = useAdvisor()

// Shared state; loading once here covers Beranda and /advisor.
onMounted(refresh)

const top = computed(() => recommendations.value[0] ?? null)

const router = useRouter()
const goAdvisor = () => {
  void router.push('/advisor')
}

// Severity was rendered as the raw enum in an uppercase badge ("WARNING").
// A short rule in the tone colour says the same thing without shouting.
const severityTone = (severity: string) => {
  if (severity === 'CRITICAL') return 'is-bad'
  if (severity === 'WARNING') return 'is-warn'
  return 'is-idle'
}
</script>

<style scoped lang="scss">
.label {
  font-size: 12px;
  font-weight: 400;
  line-height: 16px;
  color: var(--ink-3);
}

.body {
  font-size: 14px;
  font-weight: 500;
  line-height: 20px;
  color: var(--ink);
}

.note {
  font-size: 12px;
  font-weight: 400;
  line-height: 18px;
  color: var(--ink-3);
}

.link {
  font-size: 12px;
  font-weight: 500;
  line-height: 16px;
  color: var(--accent);
  background: transparent;
}

.advice {
  width: 100%;
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 16px;
  text-align: start;
}

.advice-mark {
  width: 3px;
  align-self: stretch;
  flex-shrink: 0;
  border-radius: 2px;

  &.is-bad { background: var(--neg); }
  &.is-warn { background: var(--accent-fill); }
  &.is-idle { background: var(--ink-3); }
}

.advice-body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex: 1;
}

.advice-title {
  font-size: 14px;
  font-weight: 500;
  line-height: 20px;
  color: var(--ink);
}

.advice-reason {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.advice-chevron {
  flex-shrink: 0;
  color: var(--ink-3);
  margin-top: 2px;
}

.skeleton {
  height: 68px;
  border-radius: 12px;
  background: var(--raised);
}
</style>
