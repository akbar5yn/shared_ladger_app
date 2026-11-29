<template>
  <!-- Judul halaman seragam (dokumen §8: standar konten bersama).
       Dipakai semua halaman utama supaya hierarki dan tipografi konsisten. -->
  <header class="flex flex-col gap-1">
    <p
      class="text-[10px] uppercase tracking-[0.2em] font-black"
      :class="ui.isDark ? 'text-amber-400' : 'text-amber-600'">
      {{ eyebrow }}
    </p>

    <div class="flex items-start justify-between gap-3">
      <div class="min-w-0">
        <h1
          class="text-2xl font-black tracking-tight leading-tight"
          :class="ui.isDark ? 'text-white' : 'text-slate-900'">
          {{ title }}
        </h1>
        <p v-if="subtitle" class="text-sm mt-0.5" :class="ui.isDark ? 'text-slate-400' : 'text-gray-500'">
          {{ subtitle }}
        </p>
      </div>

      <slot name="action" />
    </div>
  </header>
</template>

<script setup lang="ts">
import { useUIStore } from '~/stores/ui'

defineProps<{
  eyebrow: string
  title: string
  subtitle?: string
}>()

const ui = useUIStore()
</script>
