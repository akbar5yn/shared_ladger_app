<template>
  <div class="transactions-page flex flex-col gap-4">
    <PageHeader
      eyebrow="Catatan"
      title="Transaksi"
      subtitle="Hanya transaksi yang sudah terkonfirmasi.">
      <template #action>
        <!--
          `shrink-0` + `whitespace-nowrap` di kedua tombol: keadaan yang
          dibungkus (wrap) sama sekali. PageHeader sudah menahan slot aksi
          dari penyusutan; baris ini menambah pengaman kedua agar teks satu
          kata seperti "Muat ulang" tidak pernah pecah jadi dua baris.
          Berat 500, bukan 700 — tombol bukan judul.
        -->
        <div class="flex items-center gap-2 shrink-0">
          <button
            type="button"
            class="px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap active:scale-95 transition-colors"
            :class="hasFilter
              ? (ui.isDark ? 'bg-amber-500 text-slate-950' : 'bg-amber-500 text-white')
              : (ui.isDark ? 'bg-slate-800 text-slate-200' : 'bg-slate-100 text-slate-700')"
            @click="openFilter">
            Filter
            <UIcon v-if="hasFilter" name="i-heroicons-check-badge" class="text-xs" />
          </button>
          <button
            type="button"
            class="px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap active:scale-95 transition-colors"
            :class="ui.isDark ? 'bg-slate-800 text-slate-200' : 'bg-slate-100 text-slate-700'"
            @click="reload">
            Muat ulang
          </button>
        </div>
      </template>
    </PageHeader>

    <!-- Ringkasan filter aktif, supaya hasil tidak terasa "hilang" -->
    <div v-if="hasFilter" class="px-4">
      <div
        class="rounded-xl px-3 py-2 text-[11px] flex items-center justify-between gap-2"
        :class="ui.isDark ? 'bg-slate-800/50 text-slate-400' : 'bg-slate-50 text-gray-500'">
        <span class="truncate">{{ filterSummary }}</span>
        <button type="button" class="font-bold text-amber-500 shrink-0" @click="clearFilter">
          Hapus
        </button>
      </div>
    </div>

    <main class="flex-1 min-h-0 overflow-y-auto px-4 pb-32">
      <!-- Konten riwayat dipakai ulang apa adanya: total, efisiensi saldo,
           baris per tanggal, dan aksi detail/edit. -->
      <DrawerHistory />
    </main>
  </div>
</template>

<script setup lang="ts">
import PageHeader from '~/components/ui/PageHeader.vue'
import { useUIStore } from '~/stores/ui'
import DrawerHistory from '~/components/dashboard/drawer/DrawerHistory.vue'
import { useHistoryLoader } from '~/composables/drawer/useHistoryLoader'
import { useDrawerContext } from '~/composables/drawer/useDrawerContext'
import { formatThousands } from '~/utils/amount'

definePageMeta({ middleware: ['auth'], layout: 'default' })

const ui = useUIStore()
const { loadHistory } = useHistoryLoader()
const { openContext } = useDrawerContext()

interface FilterState {
  type: 'all' | 'income' | 'expense' | 'transfer'
  from: string
  to: string
  min: number | null
  max: number | null
}

const filter = ref<FilterState | null>(null)

const hasFilter = computed(() => {
  const f = filter.value
  if (!f) return false
  return f.type !== 'all' || !!f.from || !!f.to || f.min !== null || f.max !== null
})

const filterSummary = computed(() => {
  const f = filter.value
  if (!f) return ''
  const parts: string[] = []
  if (f.type !== 'all') {
    parts.push(
      f.type === 'income' ? 'Masuk' : f.type === 'expense' ? 'Keluar' : 'Pindah',
    )
  }
  // Tanggal dibaca sebagai "5 Des", bukan "2026-12-05".
  const readable = (iso: string) =>
    new Date(iso).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'Asia/Jakarta',
    })
  if (f.from) parts.push(`dari ${readable(f.from)}`)
  if (f.to) parts.push(`sampai ${readable(f.to)}`)
  // Nominal diformat ribuan seperti seluruh angka lain di aplikasi;
  // "min 1000000" adalah angka satu-satunya yang tampil mentah.
  if (f.min !== null) parts.push(`min ${formatThousands(String(f.min))}`)
  if (f.max !== null) parts.push(`maks ${formatThousands(String(f.max))}`)
  return parts.join(' · ') || 'Semua transaksi'
})

// Filter diterapkan setelah drawer mengembalikan nilainya.
const openFilter = () => {
  openContext('filter', {
    payload: { filter: filter.value ?? {} },
    full: true,
    onPick: (raw) => {
      try {
        filter.value = JSON.parse(raw) as FilterState
      } catch {
        filter.value = null
      }
    },
  })
}

const clearFilter = () => {
  filter.value = null
}

const reload = () => {
  void loadHistory()
}
</script>

<style scoped>
.transactions-page {
  position: relative;
  height: 100%;
  min-height: 0;
  padding-top: 6rem;
}
</style>
