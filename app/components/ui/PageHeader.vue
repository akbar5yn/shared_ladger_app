<template>
  <!-- Judul halaman seragam (dokumen §8: standar konten bersama).
       Padding horizontal ada di sini supaya SEMUA halaman punya gutter yang
       sama; sebelumnya komponen ini tidak punya padding sehingga konten
       menempel ke tepi layar. -->
  <header class="page-header flex flex-col gap-1 px-4">
    <!--
      Eyebrow: kalimat biasa, bukan KAPITAL ber-tracking lebar.

      Huruf kapital dengan tracking 0.2em hanya memperlambat membaca dan
      membuat label terlihat seperti judul kedua. Ukuran kecil + warna kedua
      sudah cukup untuk memisahkannya dari judul.
    -->
    <p
      class="text-xs font-medium"
      :class="ui.isDark ? 'text-amber-400' : 'text-amber-600'">
      {{ eyebrow }}
    </p>

    <div class="flex items-start justify-between gap-3">
      <div class="min-w-0">
        <!--
          Berat 600, bukan 900. Hierarki datang dari ukuran dan warna, bukan
          dari tebal berlebih — judul 2xl sudah cukup menonjol dengan berat 600.
        -->
        <h1
          class="text-2xl font-semibold tracking-tight leading-tight"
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
