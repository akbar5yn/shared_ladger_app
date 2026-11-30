<template>
  <div class="planning-page flex flex-col gap-4">
    <PageHeader
      eyebrow="Tujuan"
      title="Perencanaan"
      subtitle="Uang disiapkan untuk apa." />

    <!-- Tab internal, bukan route terpisah — satu tanggung jawab halaman
         agar tidak membanjiri bottom nav (dokumen §9). -->
    <div class="flex gap-2 -mx-1 px-4 overflow-x-auto no-scrollbar" role="tablist">
      <button
        v-for="t in tabs" :key="t.id"
        type="button"
        role="tab"
        :aria-selected="activeTab === t.id"
        class="px-3 py-1.5 rounded-full text-sm font-bold whitespace-nowrap active:scale-95 transition"
        :class="activeTab === t.id
          ? (ui.isDark ? 'bg-amber-500 text-slate-950' : 'bg-amber-500 text-white')
          : (ui.isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600')"
        @click="activeTab = t.id">
        {{ t.label }}
      </button>
    </div>

    <main class="flex-1 min-h-0 overflow-y-auto px-4 pb-32">
      <PlanningFunds v-if="activeTab === 'funds'" />
      <PlanningBudgets v-else-if="activeTab === 'budgets'" />
      <PlanningGoals v-else-if="activeTab === 'goals'" />
      <PlanningPlanner v-else />
    </main>
  </div>
</template>

<script setup lang="ts">
import PageHeader from '~/components/ui/PageHeader.vue'
import { useUIStore } from '~/stores/ui'
import PlanningFunds from '~/components/dashboard/planning/PlanningFunds.vue'
import PlanningBudgets from '~/components/dashboard/planning/PlanningBudgets.vue'
import PlanningGoals from '~/components/dashboard/planning/PlanningGoals.vue'
import PlanningPlanner from '~/components/dashboard/planning/PlanningPlanner.vue'

definePageMeta({ middleware: ['auth'], layout: 'default' })

const ui = useUIStore()

const tabs = [
  { id: 'funds', label: 'Dana' },
  { id: 'budgets', label: 'Anggaran' },
  { id: 'goals', label: 'Tujuan' },
  { id: 'planner', label: 'Rencana' },
] as const

type TabId = (typeof tabs)[number]['id']
const activeTab = ref<TabId>('funds')
</script>

<style scoped>
.planning-page {
  position: relative;
  height: 100%;
  min-height: 0;
  padding-top: 6rem;
}
</style>
