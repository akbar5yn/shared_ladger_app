<template>
  <section class="flex flex-col gap-3">
    <div class="flex items-center justify-between">
      <p
        class="text-sm uppercase tracking-widest font-bold"
        :class="ui.isDark ? 'text-slate-400' : 'text-gray-400'">
        Tujuan Keuangan
      </p>
      <button
        type="button"
        class="px-2.5 py-1 rounded-lg text-[11px] font-bold active:scale-95 transition"
        :class="ui.isDark ? 'bg-slate-800 text-amber-400' : 'bg-amber-50 text-amber-600'"
        @click="openCrud()">
        Tambah
      </button>
    </div>

    <!-- Loading -->
    <div v-if="isLoading" class="flex flex-col gap-3">
      <div
        v-for="i in 2" :key="i"
        class="h-24 rounded-2xl animate-pulse"
        :class="ui.isDark ? 'bg-slate-800/60' : 'bg-slate-100'" />
    </div>

    <!-- Kosong -->
    <div
v-else-if="!goals.length" class="py-8 text-center text-sm"
      :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
      Belum ada tujuan keuangan.
    </div>

    <!-- Daftar tujuan. Progress dihitung server dari Financial Net Worth,
         bukan disimpan, jadi tidak mungkin menyimpang. -->
    <ul v-else class="flex flex-col gap-3">
      <li
        v-for="goal in goals" :key="goal.id"
        class="rounded-2xl p-4 border flex flex-col gap-2"
        :class="ui.isDark ? 'bg-slate-800/40 border-slate-700' : 'bg-white border-slate-200'">
        <div class="flex justify-between items-end gap-2">
          <div class="min-w-0">
            <p class="text-sm font-bold truncate" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
              {{ goal.name }}
            </p>
            <p class="text-[11px]" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
              {{ goal.targetDate ? `Tenggat ${formatDate(goal.targetDate)}` : 'Tanpa tenggat' }}
            </p>
          </div>
          <span class="flex items-center gap-1.5 shrink-0">
            <span class="text-sm font-black text-amber-500">
              {{ goal.progressPercent === null ? '—' : `${goal.progressPercent}%` }}
            </span>
            <button
              type="button"
              class="w-6 h-6 rounded-md flex items-center justify-center active:scale-90 transition"
              :class="ui.isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'"
              aria-label="Ubah tujuan"
              @click="openCrud(goal)">
              <UIcon name="i-heroicons-pencil" class="text-[10px]" />
            </button>
          </span>
        </div>

        <!-- Bar dibatasi 100%; nilai aktual boleh melebihi (dokumen §3). -->
        <div
class="w-full h-2 rounded-full overflow-hidden"
          :class="ui.isDark ? 'bg-slate-900' : 'bg-slate-200'">
          <div
            class="h-full rounded-full bg-amber-400 transition-all duration-700"
            :style="{ width: `${Math.min(Math.max(goal.progressPercent ?? 0, 0), 100)}%` }" />
        </div>

        <div
class="flex justify-between text-sm"
          :class="ui.isDark ? 'text-slate-400' : 'text-gray-400'">
          <span>{{ transactionStore.formatIDR(goal.current) }}</span>
          <span>dari {{ transactionStore.formatIDR(goal.targetAmount) }}</span>
        </div>
      </li>
    </ul>

    <p class="text-[11px] leading-relaxed" :class="ui.isDark ? 'text-slate-600' : 'text-gray-400'">
      Nilai terkumpul memakai metrik Financial Net Worth (aset finansial pribadi
      dikurangi utang), sehingga saldo akun dan alokasi fund tidak dihitung ganda.
    </p>

    <PlanningCrudModal ref="crudModal" />
  </section>
</template>

<script setup lang="ts">
import { useUIStore } from '~/stores/ui'
import { useTransactionStore } from '~/stores/useTransactionStore'
import { useAdvisor } from '~/composables/useAdvisor'
import PlanningCrudModal from './PlanningCrudModal.vue'
import type { IFinancialGoal } from '~/services/fund.service'

const ui = useUIStore()
const transactionStore = useTransactionStore()

const { goals, isLoading, refresh } = useAdvisor()

const refreshTick = useState<number>('planning_refresh_tick', () => 0)
watch(refreshTick, () => void refresh())

onMounted(refresh)

const crudModal = ref<{
  open: (kind: 'fund' | 'budget' | 'goal', options?: unknown) => void
} | null>(null)

const openCrud = (goal?: IFinancialGoal) => {
  crudModal.value?.open(
    'goal',
    goal
      ? {
          id: goal.id,
          initial: {
            name: goal.name,
            amountInput: String(goal.targetAmount),
            dateInput: goal.targetDate ? goal.targetDate.slice(0, 10) : '',
          },
        }
      : {},
  )
}

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  })
</script>
