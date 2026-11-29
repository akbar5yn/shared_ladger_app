<template>
  <!-- Selector kategori (dokumen §4C).
       TIDAK ada kategori yang dipilih otomatis atas nama user: daftar
       ditampilkan, user menekan salah satu, baru nilainya dipakai. -->
  <section class="flex flex-col gap-3">
    <div class="flex items-center justify-between">
      <p
        class="text-sm uppercase tracking-widest font-bold"
        :class="ui.isDark ? 'text-slate-400' : 'text-gray-400'">
        Pilih Kategori
      </p>
      <span class="text-sm" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
        {{ typeLabel }}
      </span>
    </div>

    <!-- Pencarian: berguna saat kategori bertambah banyak -->
    <div class="relative">
      <UIcon
        name="i-heroicons-magnifying-glass"
        class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
      <input
        v-model="query"
        type="search"
        placeholder="Cari kategori"
        class="w-full h-11 pl-10 pr-3 rounded-xl text-sm outline-none border"
        :class="ui.isDark
          ? 'bg-slate-800 text-white border-slate-700 placeholder:text-slate-500'
          : 'bg-white text-slate-900 border-gray-200 placeholder:text-gray-400'">
    </div>

    <!-- Terpakai terakhir: mempercepat input berulang -->
    <div v-if="recentOptions.length" class="flex flex-col gap-1">
      <p
class="text-[10px] uppercase tracking-wider font-bold"
        :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
        Terakhir dipakai
      </p>
      <div class="flex flex-wrap gap-1.5">
        <button
          v-for="opt in recentOptions" :key="opt.value"
          type="button"
          class="flex items-center gap-1 py-1.5 px-2.5 rounded-lg font-bold text-[11px] active:scale-95 transition"
          :class="ui.isDark ? 'bg-slate-800 text-slate-200' : 'bg-slate-100 text-slate-700'"
          @click="choose(opt.value)">
          <UIcon v-if="opt.icon" :name="opt.icon" class="shrink-0" />
          {{ opt.label }}
        </button>
      </div>
    </div>

    <!-- Daftar lengkap -->
    <div class="flex flex-col gap-1">
      <p
class="text-[10px] uppercase tracking-wider font-bold"
        :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
        Semua kategori
      </p>

      <button
        v-for="opt in filteredOptions" :key="opt.value"
        type="button"
        class="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border active:scale-[0.99] transition text-left"
        :class="ui.isDark ? 'bg-slate-800/40 border-slate-700' : 'bg-white border-slate-200'"
        @click="choose(opt.value)">
        <span class="flex items-center gap-2 min-w-0">
          <UIcon v-if="opt.icon" :name="opt.icon" class="shrink-0 text-slate-400" />
          <span class="text-sm font-bold truncate" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
            {{ opt.label }}
          </span>
        </span>
        <UIcon name="i-heroicons-chevron-right" class="text-slate-400 shrink-0" />
      </button>

      <p
v-if="!filteredOptions.length" class="py-4 text-center text-sm"
        :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
        Tidak ada kategori yang cocok.
      </p>
    </div>

    <!-- Kelola kategori: jalan ke halaman pengaturan -->
    <button
      type="button"
      class="mt-1 py-2 rounded-xl text-sm font-bold active:scale-95 transition"
      :class="ui.isDark ? 'bg-slate-800 text-amber-400' : 'bg-amber-50 text-amber-600'"
      @click="manage">
      Kelola kategori
    </button>
  </section>
</template>

<script setup lang="ts">
import { useUIStore } from '~/stores/ui'
import { useDrawerContext } from '~/composables/drawer/useDrawerContext'
import { useManualTransaction } from '~/composables/useManualTransaction'

const ui = useUIStore()
const { payload, pick } = useDrawerContext()
const { EXPENSE_CATEGORIES, INCOME_CATEGORIES } = useManualTransaction()

const query = ref('')

const isIncome = computed(() => payload.value.pickerType === 'income')

const typeLabel = computed(() => (isIncome.value ? 'Pemasukan' : 'Pengeluaran'))

const options = computed(() =>
  isIncome.value ? INCOME_CATEGORIES : EXPENSE_CATEGORIES,
)

const filteredOptions = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return options.value
  return options.value.filter((o) => o.label.toLowerCase().includes(q))
})

// "Terakhir dipakai" disimpan lokal supaya tidak perlu endpoint baru.
const recent = useState<string[]>('recent_categories', () => [])

const recentOptions = computed(() =>
  recent.value
    .map((v) => options.value.find((o) => o.value === v))
    .filter((o): o is NonNullable<typeof o> => !!o)
    .slice(0, 4),
)

const choose = (value: string) => {
  recent.value = [value, ...recent.value.filter((v) => v !== value)].slice(0, 8)
  pick(value)
}

const router = useRouter()
const manage = () => {
  void router.push('/settings')
}
</script>
