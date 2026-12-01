<template>
  <!-- Filter (dokumen §4G). Nilai dikembalikan ke pemanggil lewat onPick;
       drawer tidak menyimpan state filter sendiri supaya halaman pemilik
       tetap jadi satu-satunya sumber kebenaran. -->
  <section class="flex flex-col gap-4">
    <div class="flex items-center justify-between">
      <p
        class="text-sm uppercase tracking-widest font-bold"
        :class="ui.isDark ? 'text-slate-400' : 'text-gray-400'">
        Filter
      </p>
      <button
        type="button"
        class="text-sm font-bold text-amber-500 active:scale-95 transition"
        @click="reset">
        Atur ulang
      </button>
    </div>

    <!-- Tipe transaksi -->
    <div class="flex flex-col gap-1.5">
      <p
class="text-[10px] uppercase tracking-wider font-bold"
        :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
        Tipe
      </p>
      <div class="flex flex-wrap gap-1.5">
        <button
          v-for="opt in types" :key="opt.value"
          type="button"
          class="px-3 py-1.5 rounded-full text-sm font-bold active:scale-95 transition"
          :class="draft.type === opt.value
            ? (ui.isDark ? 'bg-amber-500 text-slate-950' : 'bg-amber-500 text-white')
            : (ui.isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600')"
          @click="draft.type = opt.value">
          {{ opt.label }}
        </button>
      </div>
    </div>

    <!-- Rentang tanggal -->
    <div class="flex flex-col gap-1.5">
      <p
class="text-[10px] uppercase tracking-wider font-bold"
        :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
        Rentang tanggal
      </p>
      <div class="grid grid-cols-2 gap-2">
        <input
          v-model="draft.from"
          type="date"
          class="h-11 px-3 rounded-xl text-sm outline-none border"
          :class="ui.isDark
            ? 'bg-slate-800 text-white border-slate-700'
            : 'bg-white text-slate-900 border-gray-200'">
        <input
          v-model="draft.to"
          type="date"
          class="h-11 px-3 rounded-xl text-sm outline-none border"
          :class="ui.isDark
            ? 'bg-slate-800 text-white border-slate-700'
            : 'bg-white text-slate-900 border-gray-200'">
      </div>
    </div>

    <!-- Rentang nominal -->
    <div class="flex flex-col gap-1.5">
      <p
class="text-[10px] uppercase tracking-wider font-bold"
        :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
        Nominal (Rp)
      </p>
      <div class="grid grid-cols-2 gap-2">
        <!--
          Nominal memakai input teks + format ribuan, bukan type="number".

          `type="number"` menampilkan "1000000" apa adanya dan tidak bisa
          diformat (atribut value selalu digit murni), sehingga filter ini
          satu-satunya input nominal yang berbeda dari input lain di aplikasi.
        -->
        <input
          :value="minInput"
          inputmode="numeric"
          type="text"
          placeholder="Min"
          class="h-11 px-3 rounded-xl text-sm outline-none border"
          :class="ui.isDark
            ? 'bg-slate-800 text-white border-slate-700 placeholder:text-slate-500'
            : 'bg-white text-slate-900 border-gray-200 placeholder:text-gray-400'"
          @input="onMinInput">
        <input
          :value="maxInput"
          inputmode="numeric"
          type="text"
          placeholder="Maks"
          class="h-11 px-3 rounded-xl text-sm outline-none border"
          :class="ui.isDark
            ? 'bg-slate-800 text-white border-slate-700 placeholder:text-slate-500'
            : 'bg-white text-slate-900 border-gray-200 placeholder:text-gray-400'"
          @input="onMaxInput">
      </div>
    </div>

    <button
      type="button"
      class="w-full py-2.5 rounded-xl text-sm font-bold active:scale-[0.98] transition"
      :class="ui.isDark ? 'bg-amber-500 text-slate-950' : 'bg-amber-500 text-white'"
      @click="apply">
      Terapkan filter
    </button>
  </section>
</template>

<script setup lang="ts">
import { useUIStore } from '~/stores/ui'
import { useDrawerContext } from '~/composables/drawer/useDrawerContext'
import { applyAmountFormat, formatThousands, parseAmount } from '~/utils/amount'

const ui = useUIStore()
const { payload, pick } = useDrawerContext()

const types = [
  { value: 'all', label: 'Semua' },
  { value: 'income', label: 'Masuk' },
  { value: 'expense', label: 'Keluar' },
  { value: 'transfer', label: 'Pindah' },
] as const

type FilterType = (typeof types)[number]['value']

interface FilterState {
  type: FilterType
  from: string
  to: string
  min: number | null
  max: number | null
}

const current = (payload.value.filter ?? {}) as Partial<FilterState>

// Salinan lokal: perubahan baru berlaku saat "Terapkan" ditekan.
const draft = reactive<FilterState>({
  type: current.type ?? 'all',
  from: current.from ?? '',
  to: current.to ?? '',
  min: current.min ?? null,
  max: current.max ?? null,
})

const reset = () => {
  draft.type = 'all'
  draft.from = ''
  draft.to = ''
  draft.min = null
  draft.max = null
}

// Nilai yang DITAMPILKAN di input (sudah berformat). Kosong tetap kosong,
// bukan "0", supaya placeholder bisa terlihat.
const minInput = computed(() =>
  draft.min === null ? '' : formatThousands(String(draft.min)),
)
const maxInput = computed(() =>
  draft.max === null ? '' : formatThousands(String(draft.max)),
)

// Format di tempat lalu simpan digit murninya. Kolom yang dikosongkan kembali
// menjadi null — bukan 0 — supaya batas itu benar-benar dianggap tidak diisi.
const onMinInput = (e: Event) => {
  const digits = applyAmountFormat(e)
  draft.min = digits ? parseAmount(digits) : null
}

const onMaxInput = (e: Event) => {
  const digits = applyAmountFormat(e)
  draft.max = digits ? parseAmount(digits) : null
}

// Filter dikirim sebagai JSON string lewat jalur `pick` yang sama.
const apply = () => {
  pick(JSON.stringify({ ...draft }))
}
</script>
