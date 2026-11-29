<template>
  <div class="advisor-page flex flex-col gap-4">
    <PageHeader
      eyebrow="Analisis"
      title="Advisor"
      subtitle="Rekomendasi berbasis aturan, bukan nasihat profesional." />

    <main class="flex-1 min-h-0 overflow-y-auto -mx-1 px-1 pb-32">
      <DrawerAdvisor />
    </main>
  </div>
</template>

<script setup lang="ts">
import DrawerAdvisor from '~/components/dashboard/drawer/DrawerAdvisor.vue'

import PageHeader from '~/components/ui/PageHeader.vue'

definePageMeta({ middleware: ['auth'], layout: 'default' })
</script>

<style scoped>
.advisor-page {
  position: relative;
  height: 100%;
  min-height: 0;
  padding-top: 6rem;
}
</style>
