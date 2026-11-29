<template>
  <!-- Insight advisor di dashboard: SATU rekomendasi teratas + jalan ke
       halaman Advisor. Dokumen §3 minta "advisor insights" sebagai ringkasan,
       bukan daftar lengkap (daftar ada di /advisor). -->
  <section class="flex flex-col gap-2">
    <div class="flex items-center justify-between">
      <p
        class="text-sm uppercase tracking-widest font-bold"
        :class="ui.isDark ? 'text-slate-400' : 'text-gray-400'">
        Perlu Perhatian
      </p>
      <button
        v-if="recommendations.length > 1"
        type="button"
        class="text-sm font-bold text-amber-500 active:scale-95 transition"
        @click="goAdvisor">
        Lihat semua ({{ recommendations.length }})
      </button>
    </div>

    <!-- Loading -->
    <div
v-if="isLoading" class="h-16 rounded-2xl animate-pulse"
      :class="ui.isDark ? 'bg-slate-800/60' : 'bg-slate-100'" />

    <!-- Belum cukup data: jangan bilang "aman" (dokumen §8). -->
    <div
      v-else-if="!hasSufficientData"
      class="rounded-2xl p-3 text-sm leading-relaxed"
      :class="ui.isDark ? 'bg-slate-800/60 text-slate-300' : 'bg-slate-50 text-slate-600'">
      Belum cukup data untuk analisis.
      <template v-if="missingData.length">Kurang: {{ missingData.join(', ') }}.</template>
    </div>

    <!-- Rekomendasi teratas -->
    <button
      v-else-if="top"
      type="button"
      class="rounded-2xl p-3 border text-left flex items-start gap-3 active:scale-[0.99] transition"
      :class="ui.isDark ? 'bg-slate-800/40 border-slate-700' : 'bg-white border-slate-200'"
      @click="goAdvisor">
      <UIcon
        name="i-heroicons-exclamation-triangle"
        class="text-xl shrink-0 mt-0.5"
        :class="severityClass(top.severity)" />

      <div class="min-w-0 flex-1">
        <div class="flex items-center justify-between gap-2">
          <p class="text-sm font-bold truncate" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
            {{ top.title }}
          </p>
          <span
            class="text-[10px] font-black px-2 py-0.5 rounded-full shrink-0"
            :class="severityClass(top.severity)">
            {{ top.severity }}
          </span>
        </div>
        <p class="text-[11px] mt-1 line-clamp-2" :class="ui.isDark ? 'text-slate-400' : 'text-gray-500'">
          {{ top.reason }}
        </p>
      </div>

      <UIcon name="i-heroicons-chevron-right" class="text-slate-400 shrink-0 mt-1" />
    </button>

    <!-- Tidak ada rekomendasi -->
    <p v-else class="text-sm" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
      Tidak ada rekomendasi aktif.
      <button type="button" class="font-bold text-amber-500" @click="goAdvisor">
        Buka Advisor
      </button>
    </p>
  </section>
</template>

<script setup lang="ts">
import { useUIStore } from '~/stores/ui'
import { useAdvisor } from '~/composables/useAdvisor'

const ui = useUIStore()

const { recommendations, isLoading, hasSufficientData, missingData, refresh } = useAdvisor()

// State dipakai bersama; memuat sekali di sini cukup untuk dashboard + /advisor.
onMounted(refresh)

const top = computed(() => recommendations.value[0] ?? null)

const router = useRouter()
const goAdvisor = () => {
  void router.push('/advisor')
}

const severityClass = (severity: string) => {
  if (severity === 'CRITICAL') return 'text-rose-500'
  if (severity === 'WARNING') return 'text-amber-500'
  return 'text-slate-400'
}
</script>
