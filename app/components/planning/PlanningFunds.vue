<template>
  <section class="flex flex-col gap-3">
    <div class="flex items-center justify-between">
      <p
        class="text-sm font-medium"
        :class="ui.isDark ? 'text-slate-400' : 'text-gray-400'">
        Dana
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

              <!--
                Living tidak punya target: ia uang panas, bukan tabungan menuju
                angka. Yang mengukurnya adalah WAKTU, dan hitungannya sudah ada
                di Beranda (BufferCard) — di sini hanya ditunjuk, tidak dihitung
                ulang, mengikuti aturan "satu angka, satu tempat".

                Emergency/Sinking/Wealth tetap menampilkan target, karena
                ketiganya memang menabung menuju sesuatu.
              -->
              <p
                v-if="!isLiving(fund) && fund.targetAmount"
                class="text-[11px] text-amber-500">
                / {{ transactionStore.formatIDR(fund.targetAmount) }}
              </p>
              <p
                v-else-if="isLiving(fund) && daysRemaining !== null"
                class="text-[11px] text-amber-500">
                {{ daysRemaining }} hari lagi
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

        <!--
          Progres ke target — hanya untuk yang BENAR-BENAR punya target.

          Living dikecualikan meski datanya masih menyimpan angka target lama:
          ia bukan menabung menuju angka, jadi bar-nya tidak punya arti dan
          berhenti di 0% sampai alokasi ditekan.
        -->
        <div
          v-if="fund.targetAmount && !isLiving(fund)"
          class="w-full h-1.5 rounded-full overflow-hidden"
          :class="ui.isDark ? 'bg-slate-900' : 'bg-slate-200'">
          <div
            class="h-full rounded-full bg-amber-400 transition-all duration-700"
            :style="{ width: `${percent(fund.allocatedBalance, fund.targetAmount)}%` }" />
        </div>

        <!--
          Protected Money. Ini kontrol yang menentukan apakah uang pada dana
          ini boleh dipakai untuk pengeluaran harian.

          Living tidak punya toggle: ia SELALU uang yang bisa dipakai, jadi
          menawarkan tombolnya berarti menawarkan keadaan yang mustahil.
        -->
        <button
          v-if="!isLiving(fund)"
          type="button"
          class="mt-0.5 flex items-center justify-between gap-2 py-1.5 px-2 rounded-lg text-[11px] font-bold active:scale-[0.98] transition"
          :class="fund.isProtected
            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
            : (ui.isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-500')"
          :aria-pressed="fund.isProtected"
          :disabled="togglingId === fund.id"
          @click="toggleProtected(fund)">
          <span class="flex items-center gap-1.5">
            <UIcon
              :name="fund.isProtected ? 'i-heroicons-lock-closed' : 'i-heroicons-lock-open'"
              class="text-sm" />
            {{ fund.isProtected ? 'Dilindungi — tidak dipakai harian' : 'Bisa dipakai harian' }}
          </span>
          <span
            class="w-8 h-4 rounded-full p-0.5 flex items-center transition-colors"
            :class="fund.isProtected ? 'bg-emerald-500 justify-end' : (ui.isDark ? 'bg-slate-700 justify-start' : 'bg-slate-300 justify-start')">
            <span class="w-3 h-3 rounded-full bg-white block" />
          </span>
        </button>
        <p
          v-else
          class="flex items-center gap-1.5 text-[11px] font-bold text-amber-500">
          <UIcon name="i-heroicons-shopping-bag" class="text-sm" />
          Bisa dipakai harian
        </p>

        <!--
          Living berbeda sifat dari tiga dana lain: ia SISA, bukan pos yang
          diisi. Menjelaskannya di kartu menghindari pertanyaan "kenapa angkanya
          begini" dan "kenapa tidak bisa diubah".
        -->
        <p
          v-if="isLiving(fund)"
          class="text-[11px] leading-relaxed"
          :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
          Sisa uangmu setelah dipotong ke dana darurat, sinking, dan wealth.
          Angkanya otomatis — ubah dana lain untuk mengubahnya.
        </p>

        <!--
          Living tidak bisa diatur: mengubahnya berarti mengubah dana lain.
          Tombolnya diganti keterangan supaya tidak ada jalan buntu yang
          membingungkan.
        -->
        <button
          v-if="!isLiving(fund)"
          type="button"
          class="py-1.5 rounded-lg text-[11px] font-bold active:scale-95 transition"
          :class="ui.isDark ? 'bg-slate-800 text-amber-400' : 'bg-amber-50 text-amber-600'"
          @click="openAllocate(fund.id)">
          Atur alokasi
        </button>
      </li>
    </ul>

    <p class="text-[11px] leading-relaxed" :class="ui.isDark ? 'text-slate-600' : 'text-gray-400'">
      Dana bukan rekening: ini label pada uang yang sudah ada di akun. Menandai
      dana sebagai terlindungi membuat uangnya tidak ikut dihitung sebagai uang
      yang bisa dipakai harian — saldo akun tidak berubah.
    </p>

    <AllocateModal ref="allocateModal" />
    <PlanningCrudModal ref="crudModal" />
  </section>
</template>

<script setup lang="ts">
import { useUIStore } from '~/stores/ui'
import { useTransactionStore } from '~/stores/useTransactionStore'
import { useNetWorth } from '~/composables/useNetWorth'
import AllocateModal from '~/components/planning/AllocateModal.vue'
import PlanningCrudModal from '~/components/planning/PlanningCrudModal.vue'
import { fundService } from '~/services/fund.service'
import { useBuffer } from '~/composables/useBuffer'
import type { INetWorthFund, TFundType } from '~/services/fund.service'

const ui = useUIStore()
const transactionStore = useTransactionStore()

const { funds: rawFunds, unallocated, isLoading, refresh } = useNetWorth()

/**
 * Living di paling atas.
 *
 * Urutannya karena membaca: Living adalah angka yang paling sering dilihat
 * ("berapa yang boleh kupakai"), sedangkan dana lain menjawab "berapa yang
 * sudah kusisihkan". Urutan dari server (createdAt) menaruhnya paling bawah.
 */
const funds = computed(() =>
  [...rawFunds.value].sort(
    (a, b) => Number(b.fundType === 'living') - Number(a.fundType === 'living'),
  ),
)

// Modal CRUD meminta muat ulang lewat tick bersama, supaya tab lain
// (anggaran/tujuan) juga ikut menyegarkan diri.
const refreshTick = useState<number>('planning_refresh_tick', () => 0)
watch(refreshTick, () => void refresh())

onMounted(refresh)

const crudModal = ref<{
  open: (kind: 'fund' | 'budget' | 'goal', options?: unknown) => void
} | null>(null)

const openCrud = (fund?: INetWorthFund) => {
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

// Menandai protected TIDAK mengubah saldo atau alokasi: hanya klasifikasi.
// Karena itu cukup PATCH satu field, lalu muat ulang angka buffer di Beranda.
const togglingId = ref<string | null>(null)
const { survival, load: loadBuffer } = useBuffer()

const toggleProtected = async (fund: INetWorthFund) => {
  if (togglingId.value) return
  togglingId.value = fund.id
  try {
    await fundService().update(fund.id, { isProtected: !fund.isProtected })
    await refresh()
    // Angka Protected/Bisa dipakai di Beranda ikut berubah.
    await loadBuffer()
  } catch (e) {
    console.error('Gagal mengubah status perlindungan dana', e)
  } finally {
    togglingId.value = null
  }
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

/**
 * Living adalah uang panas: tidak punya target dan tidak pakai bar.
 *
 * Dipecah jadi fungsi supaya tiga tempat (teks target, bar, dan
 * keterangan sisa hari) tidak bisa berbeda pendapat.
 */
const isLiving = (fund: INetWorthFund) => fund.fundType === 'living'

// Sisa hari sampai gaji berikutnya — dihitung sekali di /buffer/survival,
// di sini hanya ditampilkan. Menghitung ulang akan menghasilkan angka yang
// bisa berbeda dengan Beranda saat datanya belum segar.
const daysRemaining = computed(() => survival.value?.survival?.daysRemaining ?? null)

onMounted(() => {
  // Hanya memuat bila belum ada: state-nya bersama dengan Beranda, jadi
  // membuka tab ini dari Beranda tidak memicu permintaan kedua.
  if (!survival.value) void loadBuffer()
})
</script>
