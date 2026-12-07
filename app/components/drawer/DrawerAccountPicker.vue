<template>
  <!-- Selector akun (dokumen §4D).
       Dipakai juga untuk MEMBETULKAN akun notifikasi yang salah cocok —
       karena itu saldo dan tipe akun ditampilkan, bukan hanya namanya. -->
  <section class="flex flex-col gap-3">
    <div class="flex items-center justify-between">
      <p
        class="text-sm font-medium"
        :class="ui.isDark ? 'text-slate-400' : 'text-gray-400'">
        Pilih Akun
      </p>
      <span class="text-sm" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
        {{ accounts.length }} akun
      </span>
    </div>

    <div
v-if="!accounts.length" class="py-8 text-center text-sm"
      :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
      Belum ada akun.
    </div>

    <button
      v-for="acc in accounts" :key="acc.id"
      type="button"
      class="flex items-center justify-between gap-3 px-3 py-3 rounded-xl border active:scale-[0.99] transition text-left"
      :class="[
        acc.id === activeId
          ? (ui.isDark ? 'bg-amber-500/10 border-amber-500/40' : 'bg-amber-50 border-amber-300')
          : (ui.isDark ? 'bg-slate-800/40 border-slate-700' : 'bg-white border-slate-200'),
      ]"
      @click="choose(acc.id)">
      <div class="min-w-0">
        <p class="text-sm font-bold truncate" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
          {{ acc.name }}
        </p>
        <p class="text-[11px] truncate" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
          {{ acc.institution || acc.accountType || 'Akun' }}
          <span v-if="acc.id === activeId"> · sedang aktif</span>
        </p>
      </div>

      <div class="text-right shrink-0">
        <p class="text-sm font-bold" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
          {{ transactionStore.formatIDR(acc.balance) }}
        </p>
        <p class="text-[10px]" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
          saldo terkonfirmasi
        </p>
      </div>
    </button>

    <p class="text-[11px] leading-relaxed" :class="ui.isDark ? 'text-slate-600' : 'text-gray-400'">
      Memilih akun di sini hanya mengubah tujuan pencatatan, bukan memindahkan uang.
    </p>
  </section>
</template>

<script setup lang="ts">
import { useUIStore } from '~/stores/ui'
import { useBankStore } from '~/stores/banks'
import { useTransactionStore } from '~/stores/useTransactionStore'
import { useDrawerContext } from '~/composables/drawer/useDrawerContext'

const ui = useUIStore()
const bankStore = useBankStore()
const transactionStore = useTransactionStore()
const { pick, payload } = useDrawerContext()

const accounts = computed(() => bankStore.accounts ?? [])
const activeId = computed(() => bankStore.activeAccountId)

// Akun dipilih untuk beberapa keperluan:
//  - mengubah akun aktif (dari tombol Ganti) — HANYA ini yang boleh mengganti,
//  - mengembalikan id ke pemanggil (mis. membetulkan akun notifikasi, atau
//    memilih tujuan pemetaan dari halaman Pengaturan).
//
// `settings-mapping` dikecualikan secara eksplisit: memilih akun sebagai TUJUAN
// notifikasi bukan permintaan untuk mengganti akun aktif, dan sebelumnya efek
// samping itu ikut terjadi.
const choose = (id: string) => {
  const forActive =
    payload.value.pickerFor === 'set-active' || !payload.value.pickerFor

  if (forActive) {
    bankStore.setActiveById(id)
  }
  pick(id)
}
</script>
