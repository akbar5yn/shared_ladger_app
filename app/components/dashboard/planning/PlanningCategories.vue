<template>
  <section class="flex flex-col gap-3">
    <div class="flex items-center justify-between">
      <div class="min-w-0">
        <p
          class="text-sm uppercase tracking-widest font-bold"
          :class="ui.isDark ? 'text-slate-400' : 'text-gray-400'">
          Kebutuhan Pokok
        </p>
        <p class="text-[11px] mt-0.5" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
          Dipakai menghitung sisa uang sampai gajian
        </p>
      </div>
      <button
        v-if="hasCustom"
        type="button"
        class="text-[11px] font-bold text-amber-500 active:opacity-60 shrink-0"
        @click="reset">
        Kembalikan awal
      </button>
    </div>

    <div v-if="isLoading" class="flex flex-col gap-2">
      <div
        v-for="i in 6" :key="i"
        class="h-11 rounded-xl animate-pulse"
        :class="ui.isDark ? 'bg-slate-800/60' : 'bg-slate-100'" />
    </div>

    <ul v-else class="flex flex-col gap-1.5">
      <li
        v-for="row in visibleRows" :key="row.category"
        class="rounded-xl px-3 py-2 flex items-center justify-between gap-3 border"
        :class="ui.isDark ? 'bg-slate-800/40 border-slate-700' : 'bg-white border-slate-200'">
        <div class="flex items-center gap-2 min-w-0">
          <UIcon :name="icon(row.category)" class="text-base shrink-0" :class="muted" />
          <span class="text-sm truncate" :class="ui.isDark ? 'text-slate-200' : 'text-slate-700'">
            {{ label(row.category) }}
          </span>
        </div>

        <!--
          Tombol, bukan checkbox: satu ketukan, dan status langsung terbaca
          dari warna + teks. `aria-pressed` supaya pembaca layar tahu
          keadaan sebenarnya.
        -->
        <button
          type="button"
          class="shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-bold active:scale-95 transition"
          :class="row.isEssential
            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
            : (ui.isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-500')"
          :aria-pressed="row.isEssential"
          :disabled="saving === row.category"
          @click="toggle(row)">
          {{ row.isEssential ? 'Pokok' : 'Tidak wajib' }}
        </button>
      </li>
    </ul>

    <p class="text-[11px] leading-relaxed" :class="ui.isDark ? 'text-slate-600' : 'text-gray-400'">
      Hanya pengeluaran yang ditandai pokok dipakai untuk memperkirakan
      kebutuhan sampai pemasukan berikutnya. Sisanya dianggap pengeluaran
      tidak wajib.
    </p>
  </section>
</template>

<script setup lang="ts">
import { useUIStore } from '~/stores/ui'
import { useBuffer } from '~/composables/useBuffer'
import {
  categoryConfigService,
  type ICategoryConfig,
} from '~/services/category-config.service'
import type { TCategory } from '~/types/ITransaction'

const ui = useUIStore()
const { load: loadBuffer } = useBuffer()

/**
 * Hanya kategori PENGELUARAN.
 *
 * "Kebutuhan pokok" hanya bermakna untuk uang keluar. Menawarkan Gaji/Income
 * atau Transfer sebagai "pokok" tidak punya arti dan hanya membingungkan —
 * sebelumnya daftar ini menampilkan semua kategori dari server.
 */
const EXPENSE_CATEGORIES: TCategory[] = [
  'food',
  'grocery',
  'transport',
  'bill',
  'cafe',
  'shopping',
  'snack',
  'other',
]

const rows = ref<ICategoryConfig[]>([])
const isLoading = ref(true)
const saving = ref<TCategory | null>(null)

// Urutan & isi mengikuti daftar pengeluaran aplikasi, supaya kategori yang
// sama tampil dengan nama yang sama di sini dan di form transaksi.
const visibleRows = computed(() =>
  EXPENSE_CATEGORIES.map((category) =>
    rows.value.find((r) => r.category === category),
  ).filter((r): r is ICategoryConfig => Boolean(r)),
)

const muted = computed(() => (ui.isDark ? 'text-slate-400' : 'text-slate-500'))

// Label & ikon mengikuti daftar yang sudah dipakai aplikasi, supaya kategori
// yang sama tidak punya dua nama di layar berbeda.
const LABELS: Record<string, string> = {
  food: 'Makan/Minum',
  grocery: 'Belanja Harian',
  transport: 'Transportasi',
  bill: 'Cicilan/Tagihan',
  cafe: 'Jajan',
  snack: 'Camilan',
  shopping: 'Belanja',
  investment: 'Investasi',
  transfer: 'Transfer',
  salary: 'Gaji/Income',
  other: 'Lainnya',
}

const ICONS: Record<string, string> = {
  food: 'i-heroicons-cake',
  grocery: 'i-heroicons-shopping-bag',
  transport: 'i-heroicons-truck',
  bill: 'i-heroicons-credit-card',
  cafe: 'i-heroicons-cake',
  snack: 'i-heroicons-cake',
  shopping: 'i-heroicons-shopping-bag',
  investment: 'i-heroicons-chart-bar-square',
  transfer: 'i-heroicons-paper-airplane',
  salary: 'i-heroicons-banknotes',
  other: 'i-heroicons-ellipsis-horizontal-circle',
}

const label = (c: string) => LABELS[c] ?? c
const icon = (c: string) => ICONS[c] ?? 'i-heroicons-tag'

const hasCustom = computed(() =>
  visibleRows.value.some((r) => r.isConfigured),
)

const load = async () => {
  isLoading.value = true
  try {
    rows.value = await categoryConfigService().list()
  } catch (e) {
    console.error('Gagal memuat klasifikasi kategori', e)
  } finally {
    isLoading.value = false
  }
}

const toggle = async (row: ICategoryConfig) => {
  if (saving.value) return
  saving.value = row.category
  const next = !row.isEssential
  try {
    await categoryConfigService().set(row.category, next)
    // Perbarui di tempat dulu supaya tombol langsung berubah, lalu muat ulang
    // agar `isConfigured` benar.
    row.isEssential = next
    row.isConfigured = true
    // Angka survival di Beranda bergantung pada klasifikasi ini.
    await loadBuffer()
  } catch (e) {
    console.error('Gagal menyimpan klasifikasi kategori', e)
  } finally {
    saving.value = null
  }
}

const reset = async () => {
  try {
    await categoryConfigService().reset()
    await load()
    await loadBuffer()
  } catch (e) {
    console.error('Gagal mengembalikan klasifikasi awal', e)
  }
}

onMounted(load)
</script>
