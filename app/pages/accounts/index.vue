<template>
  <div class="accounts-page flex flex-col gap-4">
    <PageHeader
      eyebrow="Lokasi"
      title="Akun"
      subtitle="Di mana uang kamu berada.">
      <template #action>
        <div class="flex items-center gap-2">
          <!-- Pilih akun aktif lewat drawer, bukan harus menggeser kartu di
               Beranda satu per satu. -->
          <button
            type="button"
            class="px-3 py-1.5 rounded-full text-sm font-bold active:scale-95 transition"
            :class="ui.isDark ? 'bg-slate-800 text-slate-200' : 'bg-slate-100 text-slate-700'"
            @click="openAccountPicker">
            Akun aktif
          </button>
          <button
            type="button"
            class="px-3 py-1.5 rounded-full text-sm font-bold active:scale-95 transition"
            :class="ui.isDark ? 'bg-amber-500 text-slate-950' : 'bg-amber-500 text-white'"
            @click="accountManager.open()">
            Tambah
          </button>
        </div>
      </template>
    </PageHeader>

    <main class="flex-1 min-h-0 overflow-y-auto px-4 pb-32">
      <!-- Loading -->
      <div v-if="bankStore.isLoading" class="flex flex-col gap-2">
        <div
          v-for="i in 3" :key="i"
          class="h-20 rounded-2xl animate-pulse"
          :class="ui.isDark ? 'bg-slate-800/60' : 'bg-slate-100'" />
      </div>

      <!-- Kosong -->
      <div
        v-else-if="!accounts.length"
        class="py-10 flex flex-col items-center gap-3 text-center">
        <UIcon name="i-heroicons-banknotes" class="text-4xl text-slate-300" />
        <p class="text-sm" :class="ui.isDark ? 'text-slate-400' : 'text-gray-500'">
          Belum ada akun. Tambahkan rekening bank, tunai, atau e-wallet.
        </p>
        <button
          type="button"
          class="px-4 py-2 rounded-xl text-sm font-bold active:scale-95 transition"
          :class="ui.isDark ? 'bg-amber-500 text-slate-950' : 'bg-amber-500 text-white'"
          @click="accountManager.open()">
          + Buat Akun
        </button>
      </div>

      <!-- Daftar akun -->
      <ul v-else class="flex flex-col gap-2">
        <li
          v-for="acc in accounts" :key="acc.id"
          class="rounded-2xl p-4 border flex items-start justify-between gap-3"
          :class="ui.isDark ? 'bg-slate-800/40 border-slate-700' : 'bg-white border-slate-200'">
          <div class="min-w-0">
            <p class="text-sm font-bold truncate" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
              {{ acc.name }}
            </p>
            <p class="text-[11px] truncate" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
              {{ acc.institution || typeLabel(acc.accountType) }}
              <span v-if="acc.role && acc.role !== 'none'">· {{ roleLabel(acc.role) }}</span>
            </p>
            <p
              v-if="acc.ownerScope === 'business'"
              class="text-[10px] font-bold mt-1 inline-block px-1.5 py-0.5 rounded"
              :class="ui.isDark ? 'bg-indigo-500/15 text-indigo-300' : 'bg-indigo-50 text-indigo-600'">
              Bisnis — tidak dihitung di net worth pribadi
            </p>
          </div>

          <div class="text-right shrink-0">
            <p class="text-sm font-black" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
              {{ transactionStore.formatIDR(acc.balance) }}
            </p>
            <p class="text-[10px]" :class="acc.balance < 0 ? 'text-rose-500' : (ui.isDark ? 'text-slate-500' : 'text-gray-400')">
              {{ acc.isActive ? 'Aktif' : 'Nonaktif' }}
            </p>
          </div>
        </li>
      </ul>

      <p
        class="mt-4 text-[11px] leading-relaxed"
        :class="ui.isDark ? 'text-slate-600' : 'text-gray-400'">
        Saldo dihitung server dari saldo awal + seluruh transaksi terkonfirmasi.
        Notifikasi yang belum ditinjau tidak mengurangi saldo ini.
      </p>
    </main>

    <CreateAccountModal />
  </div>
</template>

<script setup lang="ts">
import PageHeader from '~/components/ui/PageHeader.vue'
import { useUIStore } from '~/stores/ui'
import { useBankStore } from '~/stores/banks'
import { useTransactionStore } from '~/stores/useTransactionStore'
import { useAccountManager } from '~/composables/useAccountManager'
import { useDrawerContext } from '~/composables/drawer/useDrawerContext'
import CreateAccountModal from '~/components/dashboard/CreateAccountModal.vue'
import type { TAccountType } from '~/types/ITransaction'
import type { TAccountRole } from '~/services/fund.service'

definePageMeta({ middleware: ['auth'], layout: 'default' })

const ui = useUIStore()
const bankStore = useBankStore()
const transactionStore = useTransactionStore()
const accountManager = useAccountManager()
const { openContext } = useDrawerContext()

const accounts = computed(() => bankStore.accounts ?? [])

// Picker akun di drawer (dokumen §4D) untuk mengubah akun aktif.
const openAccountPicker = () => {
  openContext('account-picker', {
    payload: { pickerFor: 'set-active' },
    full: true,
  })
}

const typeLabel = (t?: TAccountType) => {
  const map: Record<string, string> = {
    bank: 'Bank',
    cash: 'Tunai',
    e_wallet: 'E-wallet',
    investment: 'Investasi',
    business: 'Bisnis',
    other: 'Lainnya',
  }
  return t ? (map[t] ?? t) : 'Akun'
}

const roleLabel = (r?: TAccountRole) => {
  const map: Record<string, string> = {
    operational: 'Operasional',
    safety: 'Keamanan',
    wealth: 'Kekayaan',
  }
  return r ? (map[r] ?? r) : ''
}
</script>

<style scoped>
.accounts-page {
  position: relative;
  height: 100%;
  min-height: 0;
  padding-top: 6rem;
}
</style>
