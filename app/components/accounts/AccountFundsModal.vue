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
                Atur dana
              </p>
              <h3 class="font-bold truncate" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
                {{ account?.name ?? 'Rekening' }}
              </h3>
              <p class="text-xs text-gray-400">
                Saldo {{ transactionStore.formatIDR(account?.balance ?? 0) }}
                · sisa <span class="font-bold">{{ transactionStore.formatIDR(availableForAll) }}</span>
              </p>
            </div>
            <button
              type="button"
              class="rounded-full bg-gray-200/50 dark:bg-slate-800 w-8 h-8 flex items-center justify-center shrink-0"
              aria-label="Tutup"
              @click="isOpen = false">
              <UIcon name="i-heroicons-x-mark" class="text-slate-500" />
            </button>
          </div>
        </template>

        <!--
          Kenapa di sini, bukan di halaman Dana.

          Rekening adalah tempat uangnya. Menetapkan dana dari sini membuat
          kapasitas bisa diperiksa saat itu juga: total semua dana di rekening
          ini tidak boleh melebihi saldonya. Itu yang mencegah dua dana
          mengklaim uang yang sama (BUG-HISTORY #49/#50).
        -->
        <p class="text-[11px] leading-relaxed" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
          Bagi uang di rekening ini ke dana. Totalnya tidak boleh melebihi saldo.
          Uang tidak berpindah — hanya diberi tujuan.
        </p>

        <div v-if="isLoading" class="flex flex-col gap-2">
          <div
            v-for="i in 3" :key="i"
            class="h-12 rounded-xl animate-pulse"
            :class="ui.isDark ? 'bg-slate-800/60' : 'bg-slate-100'" />
        </div>

        <div v-else class="flex flex-col gap-3">
          <div
            v-for="fund in allocatableFunds"
            :key="fund.id"
            class="flex items-center gap-3">
            <div class="min-w-0 flex-1">
              <p class="text-sm font-bold truncate" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
                {{ fund.name }}
              </p>
              <p class="text-[11px] truncate" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
                {{ fund.allocatedBalance > 0
                  ? `sekarang ${transactionStore.formatIDR(fund.allocatedBalance)}`
                  : 'belum diisi' }}
              </p>
            </div>
            <UInput
              v-model="inputs[fund.id]"
              inputmode="numeric"
              placeholder="0"
              class="w-32"
              :ui="{ base: inputUi }" />
          </div>

          <p
            v-if="livingFund"
            class="text-[11px] leading-relaxed rounded-xl p-3"
            :class="ui.isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-50 text-slate-600'">
            {{ livingFund.name }} tidak diisi di sini: ia sisa dari seluruh
            rekening setelah dipotong ke dana di atas.
            Sekarang {{ transactionStore.formatIDR(livingFund.allocatedBalance) }}.
          </p>

          <p v-if="overCapacity" class="text-xs font-bold text-rose-500">
            Melebihi saldo: maksimal {{ transactionStore.formatIDR(availableForAll) }}
            untuk semua dana di rekening ini.
          </p>

          <p v-if="error" class="text-xs font-bold text-rose-500">{{ error }}</p>
        </div>

        <template #footer>
          <div class="flex items-center justify-end gap-3">
            <UButton
              color="neutral"
              variant="ghost"
              label="Batal"
              :class="ui.isDark ? 'text-slate-400' : 'text-slate-600'"
              @click="isOpen = false" />
            <UButton
              color="warning"
              :loading="isSaving"
              :disabled="!canSave"
              label="Simpan"
              @click="save" />
          </div>
        </template>
      </UCard>
    </template>
  </UModal>
</template>

<script setup lang="ts">
import { useUIStore } from '~/stores/ui'
import { useBankStore } from '~/stores/banks'
import { useTransactionStore } from '~/stores/useTransactionStore'
import { useNetWorth } from '~/composables/useNetWorth'
import { useNotifier } from '~/composables/useNotifier'
import { formatThousands, normalizeDigits } from '~/utils/amount'
import { fundService } from '~/services/fund.service'
import type { INetWorthFund } from '~/services/fund.service'

const ui = useUIStore()
const bankStore = useBankStore()
const transactionStore = useTransactionStore()
const { funds, refresh } = useNetWorth()
const { notifySuccess, notifyError } = useNotifier()

const isOpen = ref(false)
const isSaving = ref(false)
const isLoading = ref(false)
const error = ref('')
const accountId = ref<string | null>(null)
const inputs = ref<Record<string, string>>({})

const account = computed(
  () => bankStore.accounts.find((a) => a.id === accountId.value) ?? null,
)

/** Living tidak diisi: ia turunan, sisa dari seluruh rekening. */
const livingFund = computed(() =>
  funds.value.find((f) => f.fundType === 'living'),
)

const allocatableFunds = computed<INetWorthFund[]>(() =>
  funds.value.filter((f) => f.fundType !== 'living'),
)

const amountOf = (fundId: string) => {
  const digits = (inputs.value[fundId] ?? '').replace(/\D/g, '')
  return digits ? Number(digits) : 0
}

const totalInput = computed(() =>
  allocatableFunds.value.reduce((sum, f) => sum + amountOf(f.id), 0),
)

const availableForAll = computed(() => account.value?.balance ?? 0)
const overCapacity = computed(() => totalInput.value > availableForAll.value)

const canSave = computed(
  () => !!account.value && !isSaving.value && !overCapacity.value,
)

const inputUi = computed(
  () =>
    `text-right bg-transparent text-sm font-bold ${ui.isDark ? 'text-white' : 'text-slate-900'}`,
)

/**
 * Buka pengaturan untuk satu rekening.
 *
 * Isian diisi dari alokasi yang SUDAH ada di rekening ini — bukan dari total
 * dana, karena satu dana boleh tersebar di beberapa rekening.
 */
const open = async (id: string) => {
  accountId.value = id
  error.value = ''
  isOpen.value = true
  isLoading.value = true

  try {
    await refresh()
    const next: Record<string, string> = {}

    for (const fund of allocatableFunds.value) {
      const here = fund.allocations.find((a) => a.accountId === id)
      if (here?.amount) next[fund.id] = formatThousands(String(here.amount))
    }

    inputs.value = next
  } finally {
    isLoading.value = false
  }
}

/**
 * Simpan semua dana untuk rekening ini.
 *
 * Satu permintaan per dana yang berubah. Server tetap memeriksa kapasitas
 * sendiri, jadi UI yang salah hitung tidak bisa meloloskan alokasi berlebih.
 */
const save = async () => {
  if (!accountId.value || !account.value) return

  isSaving.value = true
  error.value = ''

  try {
    const changed = allocatableFunds.value.filter((fund) => {
      const here = fund.allocations.find((a) => a.accountId === accountId.value)
      return (here?.amount ?? 0) !== amountOf(fund.id)
    })

    for (const fund of changed) {
      await fundService().setAllocation(fund.id, {
        accountId: accountId.value,
        amount: amountOf(fund.id),
      })
    }

    await refresh()
    notifySuccess('Dana disimpan', 'success')
    isOpen.value = false
  } catch (e: unknown) {
    const err = e as { data?: { message?: string }; message?: string }
    error.value = err?.data?.message ?? 'Gagal menyimpan dana.'
    notifyError('Gagal menyimpan dana', 'error')
  } finally {
    isSaving.value = false
  }
}

// Format ribuan saat mengetik.
watch(
  inputs,
  (value) => {
    for (const key of Object.keys(value)) {
      const digits = normalizeDigits(value[key] ?? '')
      const pretty = formatThousands(digits)
      if (pretty !== value[key]) inputs.value[key] = pretty
    }
  },
  { deep: true },
)

defineExpose({ open })
</script>
