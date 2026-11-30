<template>
  <section class="flex flex-col gap-3">
    <div class="flex items-center justify-between">
      <p
        class="text-sm uppercase tracking-widest font-bold"
        :class="ui.isDark ? 'text-slate-400' : 'text-gray-400'">
        Dana per Tujuan
      </p>
      <div class="flex items-center gap-2">
        <span class="text-sm" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
          belum dialokasikan {{ transactionStore.formatIDR(unallocated) }}
        </span>
        <button
          type="button"
          class="px-2.5 py-1 rounded-lg text-[11px] font-bold active:scale-95 transition"
          :class="ui.isDark ? 'bg-slate-800 text-amber-400' : 'bg-amber-50 text-amber-600'"
          @click="openCrud()">
          Tambah
        </button>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="isLoading" class="flex flex-col gap-2">
      <div
        v-for="i in 4" :key="i"
        class="h-16 rounded-xl animate-pulse"
        :class="ui.isDark ? 'bg-slate-800/60' : 'bg-slate-100'" />
    </div>

    <!-- Kosong -->
    <div
      v-else-if="!funds.length" class="py-8 text-center text-sm"
      :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
      Belum ada dana tujuan.
    </div>

    <!-- Daftar fund: alokasi BUKAN aset tambahan, hanya label pada uang
         yang sudah ada di akun (dokumen §3 Funds). -->
    <ul v-else class="flex flex-col gap-2">
      <li
        v-for="fund in funds" :key="fund.id"
        class="rounded-xl p-3 border flex flex-col gap-2"
        :class="ui.isDark ? 'bg-slate-800/40 border-slate-700' : 'bg-white border-slate-200'">
        <div class="flex items-center justify-between gap-3">
          <div class="min-w-0">
            <p class="text-sm font-bold truncate" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
              {{ fund.name }}
            </p>
            <p class="text-[11px] truncate" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
              {{ typeLabel(fund.fundType) }}
            </p>
          </div>

          <div class="flex items-center gap-2 shrink-0">
            <div class="text-right">
              <p class="text-sm font-bold" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
                {{ transactionStore.formatIDR(fund.allocatedBalance) }}
              </p>
              <p v-if="fund.targetAmount" class="text-[11px] text-amber-500">
                / {{ transactionStore.formatIDR(fund.targetAmount) }}
              </p>
            </div>
            <button
              type="button"
              class="w-7 h-7 rounded-lg flex items-center justify-center active:scale-90 transition"
              :class="ui.isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'"
              aria-label="Ubah dana"
              @click="openCrud(fund)">
              <UIcon name="i-heroicons-pencil" class="text-xs" />
            </button>
          </div>
        </div>

        <!-- Progres ke target bila fund punya target -->
        <div
          v-if="fund.targetAmount"
          class="w-full h-1.5 rounded-full overflow-hidden"
          :class="ui.isDark ? 'bg-slate-900' : 'bg-slate-200'">
          <div
            class="h-full rounded-full bg-amber-400 transition-all duration-700"
            :style="{ width: `${percent(fund.allocatedBalance, fund.targetAmount)}%` }" />
        </div>

        <button
          type="button"
          class="mt-0.5 py-1.5 rounded-lg text-[11px] font-bold active:scale-95 transition"
          :class="ui.isDark ? 'bg-slate-800 text-amber-400' : 'bg-amber-50 text-amber-600'"
          @click="openAllocate(fund.id)">
          Atur alokasi
        </button>
      </li>
    </ul>

    <p class="text-[11px] leading-relaxed" :class="ui.isDark ? 'text-slate-600' : 'text-gray-400'">
      Fund adalah tujuan penggunaan uang, bukan rekening. Menambah alokasi tidak
      menambah total aset dan tidak mencatat pengeluaran.
    </p>

    <AllocateModal ref="allocateModal" />
    <PlanningCrudModal ref="crudModal" />
  </section>
</template>

<script setup lang="ts">
import { useUIStore } from '~/stores/ui'
import { useTransactionStore } from '~/stores/useTransactionStore'
import { useNetWorth } from '~/composables/useNetWorth'
import AllocateModal from '~/components/dashboard/AllocateModal.vue'
import PlanningCrudModal from './PlanningCrudModal.vue'
import type { IFund, TFundType } from '~/services/fund.service'

const ui = useUIStore()
const transactionStore = useTransactionStore()

const { funds, unallocated, isLoading, refresh } = useNetWorth()

// Modal CRUD meminta muat ulang lewat tick bersama, supaya tab lain
// (anggaran/tujuan) juga ikut menyegarkan diri.
const refreshTick = useState<number>('planning_refresh_tick', () => 0)
watch(refreshTick, () => void refresh())

onMounted(refresh)

const crudModal = ref<{
  open: (kind: 'fund' | 'budget' | 'goal', options?: unknown) => void
} | null>(null)

const openCrud = (fund?: IFund) => {
  crudModal.value?.open(
    'fund',
    fund
      ? {
          id: fund.id,
          initial: {
            name: fund.name,
            fundType: fund.fundType,
            amountInput: fund.targetAmount ? String(fund.targetAmount) : '',
            dateInput: fund.targetDate ? fund.targetDate.slice(0, 10) : '',
          },
        }
      : {},
  )
}

const allocateModal = ref<{ open: (fundId?: string) => void } | null>(null)

const openAllocate = (fundId: string) => {
  allocateModal.value?.open(fundId)
}

// Persen dibatasi 100 untuk bar; nilai aslinya boleh melebihi.
const percent = (current: number, target: number) => {
  if (!target || target <= 0) return 0
  return Math.min(Math.round((current / target) * 100), 100)
}

const typeLabel = (type: TFundType) => {
  const map: Record<TFundType, string> = {
    living: 'Kebutuhan hidup',
    emergency: 'Dana darurat',
    sinking: 'Biaya berkala',
    wealth: 'Target kekayaan',
  }
  return map[type] ?? type
}
</script>
