<template>
  <UModal
    v-model:open="isOpen"
    :ui="{
      overlay: 'z-[440]',
      content:
        'w-[92vw] sm:max-w-md mx-auto rounded-[28px] overflow-hidden max-h-[85dvh] flex flex-col z-[445]',
    }">
    <template #content>
      <UCard
        :ui="{
          root: `border-none shadow-2xl flex flex-col min-h-0 ${ui.isDark ? 'bg-slate-900' : 'bg-white'}`,
          header: `px-6 py-5 border-b shrink-0 ${ui.isDark ? 'bg-slate-800/40 border-slate-800' : 'bg-gray-50 border-gray-100'}`,
          body: 'p-5 overflow-y-auto min-h-0 flex flex-col gap-4',
          footer: `px-6 py-4 border-none shrink-0 ${ui.isDark ? 'bg-slate-800/40' : 'bg-gray-50'}`,
        }">
        <template #header>
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <p class="text-[11px] font-bold uppercase tracking-wide text-amber-500">
                Rincian dana
              </p>
              <h3 class="font-bold truncate" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
                {{ selectedFund?.name ?? 'Dana' }}
              </h3>
            </div>
            <button
              type="button"
              class="rounded-full bg-gray-200/50 dark:bg-slate-800 w-8 h-8 flex items-center justify-center shrink-0"
              aria-label="Tutup"
              @click="close">
              <UIcon name="i-heroicons-x-mark" class="text-slate-500" />
            </button>
          </div>
        </template>

        <div v-if="selectedFund" class="flex flex-col gap-4">
          <div>
            <p class="text-[11px]" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
              {{ isDerivedFund ? 'Sisa untuk dipakai' : 'Total dana' }}
            </p>
            <p class="text-2xl font-bold figure" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
              {{ transactionStore.formatIDR(selectedFund.allocatedBalance) }}
            </p>
          </div>

          <!--
            Living adalah SISA: nilainya dihitung dari total saldo dikurangi
            dana terlindungi. Dijelaskan supaya angkanya tidak terlihat seperti
            isian yang gagal tersimpan.
          -->
          <div
            v-if="isDerivedFund"
            class="rounded-xl p-3 text-[11px] leading-relaxed"
            :class="ui.isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-50 text-slate-600'">
            Sisa uang setelah dipotong ke dana darurat, sinking, dan wealth.
            Angkanya otomatis — ubah dana lain untuk mengubahnya.
          </div>

          <!--
            Di mana uang dana ini berada.
            
            Alokasi diatur dari HALAMAN AKUN, karena rekening adalah tempat
            uangnya dan kapasitasnya juga rekening. Di sini hanya keterangan:
            itu yang membuat dua dana tidak bisa mengklaim uang yang sama
            (BUG-HISTORY #49/#50).
          -->
          <div v-if="selectedFund.allocations.length" class="flex flex-col gap-1">
            <p class="text-[11px]" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
              Tersimpan di
            </p>
            <p
              v-for="place in selectedFund.allocations"
              :key="place.accountId"
              class="flex items-center justify-between text-sm">
              <span :class="ui.isDark ? 'text-slate-400' : 'text-slate-600'">
                {{ place.accountName }}
              </span>
              <span class="font-bold figure" :class="ui.isDark ? 'text-slate-300' : 'text-slate-700'">
                {{ transactionStore.formatIDR(place.amount) }}
              </span>
            </p>
          </div>
          <p
            v-else-if="!isDerivedFund"
            class="text-[11px]"
            :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
            Belum ada uang yang dialokasikan ke dana ini.
          </p>

          <p
            v-if="!isDerivedFund"
            class="text-[11px] leading-relaxed rounded-xl p-3"
            :class="ui.isDark ? 'bg-amber-500/10 text-amber-200' : 'bg-amber-50 text-amber-800'">
            Untuk mengubah nominalnya, buka halaman Akun dan pilih "Atur dana"
            pada rekening yang menyimpan uang ini. Di sanalah kapasitasnya
            diperiksa, sehingga tidak ada uang yang diklaim dua kali.
          </p>
        </div>

        <template #footer>
          <div class="flex items-center justify-end">
            <UButton
              color="neutral"
              variant="ghost"
              label="Tutup"
              :class="ui.isDark ? 'text-slate-400' : 'text-slate-600'"
              @click="close" />
          </div>
        </template>
      </UCard>
    </template>
  </UModal>
</template>

<script setup lang="ts">
import { useUIStore } from '~/stores/ui'
import { useTransactionStore } from '~/stores/useTransactionStore'
import { useNetWorth } from '~/composables/useNetWorth'
import type { INetWorthFund } from '~/services/fund.service'

const ui = useUIStore()
const transactionStore = useTransactionStore()
const { funds } = useNetWorth()

const isOpen = useState<boolean>('fundDetail_isOpen', () => false)
const fundId = ref<string | null>(null)

const selectedFund = computed<INetWorthFund | null>(
  () => funds.value.find((f) => f.id === fundId.value) ?? null,
)

/** Living adalah sisa, bukan alokasi tersimpan. */
const isDerivedFund = computed(
  () =>
    selectedFund.value?.isDerived === true ||
    selectedFund.value?.fundType === 'living',
)

const open = (preselectFundId?: string) => {
  fundId.value = preselectFundId ?? null
  isOpen.value = true
}

const close = () => {
  isOpen.value = false
}

defineExpose({ open })
</script>
