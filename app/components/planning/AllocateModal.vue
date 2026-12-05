<template>
  <UModal
    :open="isOpen"
    :dismissible="false"
    :ui="{
      // Skala z-index: overlay 440 < modal 445 < drawer 470 < konfirmasi 480.
      // Drawer harus di atas modal karena dipakai sebagai pemilih akun.
      overlay: 'z-[440]',
      content:
        'w-[92vw] sm:max-w-md mx-auto rounded-[28px] overflow-hidden max-h-[85dvh] flex flex-col z-[445]',
    }"
    @update:open="onOpenChange">
    <template #content>
      <UCard
        :ui="{
          root: `border-none shadow-2xl flex flex-col min-h-0 ${ui.isDark ? 'bg-slate-900' : 'bg-white'}`,
          header: `px-6 py-5 border-b shrink-0 ${ui.isDark ? 'bg-slate-800/40 border-slate-800' : 'bg-gray-50 border-gray-100'}`,
          body: 'p-5 overflow-y-auto min-h-0 flex flex-col gap-4',
          footer: `px-6 py-4 border-none shrink-0 ${ui.isDark ? 'bg-slate-800/40' : 'bg-gray-50'}`,
        }">
        <template #header>
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-full flex items-center justify-center bg-amber-500/10 text-amber-500">
                <UIcon name="i-heroicons-adjustments-horizontal" class="text-xl" />
              </div>
              <div>
                <h3 class="font-bold" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
                  Atur Alokasi Dana
                </h3>
                <p class="text-xs font-medium text-gray-400">
                  Bukan pengeluaran
                </p>
              </div>
            </div>

            <button
              type="button"
              class="rounded-full bg-gray-200/50 dark:bg-slate-800 w-8 h-8 flex items-center justify-center"
              aria-label="Tutup"
              @click="requestClose()">
              <UIcon name="i-heroicons-x-mark" class="text-slate-500" />
            </button>
          </div>
        </template>

        <!-- Penjelasan inti: alokasi tidak mengubah saldo maupun total aset -->
        <div
          class="rounded-xl p-3 text-[11px] leading-relaxed"
          :class="ui.isDark ? 'bg-amber-500/10 text-amber-200' : 'bg-amber-50 text-amber-800'">
          Alokasi hanya memberi label tujuan pada uang yang sudah ada di akun.
          Saldo akun dan total kekayaan <span class="font-bold">tidak berubah</span>.
        </div>

        <!-- Fund -->
        <div>
          <p class="text-xs font-bold mb-2" :class="ui.isDark ? 'text-slate-300' : 'text-slate-600'">
            Dana tujuan
          </p>
          <button
            type="button"
            class="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border text-left active:scale-[0.99] transition"
            :class="ui.isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-gray-200'"
            @click="pickFund">
            <span class="min-w-0">
              <span
class="block text-sm font-bold truncate"
                :class="ui.isDark ? 'text-white' : 'text-slate-900'">
                {{ selectedFund?.name ?? 'Pilih dana' }}
              </span>
              <span v-if="selectedFund" class="block text-[11px] truncate text-gray-400">
                sekarang {{ transactionStore.formatIDR(selectedFund.allocatedBalance) }}
              </span>
            </span>
            <UIcon name="i-heroicons-chevron-right" class="text-slate-400 shrink-0" />
          </button>

          <!--
            Status alokasi dana ini. Tanpa ini, kolom "Dari akun" di bawah
            menampilkan akun yang diprapihatis tanpa menyatakan apakah itu
            sudah tersimpan — dan pembaca mengira dana lain ikut pindah.
          -->
          <p
            v-if="selectedFund"
            class="mt-1.5 text-[11px] leading-relaxed"
            :class="existingAllocation
              ? (ui.isDark ? 'text-emerald-400' : 'text-emerald-600')
              : (ui.isDark ? 'text-slate-500' : 'text-gray-400')">
            <template v-if="existingAllocation">
              Sudah dialokasikan {{ transactionStore.formatIDR(existingAllocation.amount) }}
              dari {{ existingAllocation.accountName }}
            </template>
            <template v-else>
              Belum ada alokasi untuk dana ini
            </template>
          </p>
        </div>

        <!-- Akun sumber -->
        <div>
          <p class="text-xs font-bold mb-2" :class="ui.isDark ? 'text-slate-300' : 'text-slate-600'">
            Dari akun
          </p>
          <button
            type="button"
            class="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border text-left active:scale-[0.99] transition"
            :class="ui.isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-gray-200'"
            @click="pickAccount">
            <span class="min-w-0">
              <span
class="block text-sm font-bold truncate"
                :class="ui.isDark ? 'text-white' : 'text-slate-900'">
                {{ selectedAccount?.name ?? 'Pilih akun' }}
              </span>
              <span v-if="selectedAccount" class="block text-[11px] truncate text-gray-400">
                saldo {{ transactionStore.formatIDR(selectedAccount.balance) }}
              </span>
            </span>
            <UIcon name="i-heroicons-chevron-right" class="text-slate-400 shrink-0" />
          </button>

          <!--
            Kapasitas akun, dinyatakan SEBELUM user menekan simpan.

            Server menolak alokasi yang melebihi saldo akun — aritmatikanya
            benar, tapi selama angka ini tidak terlihat penolakannya terasa
            seperti bug ("pindah dana darurat ke Cash Flow gak bisa"). Dengan
            "sisa" terpampang, batasnya jelas dan bisa dipahami.
          -->
          <div
            v-if="selectedAccount"
            class="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
            <span :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
              teralokasi {{ transactionStore.formatIDR(capacity.allocated) }}
            </span>
            <span
              class="font-bold figure"
              :class="availableHere > 0
                ? (ui.isDark ? 'text-emerald-400' : 'text-emerald-600')
                : 'text-rose-500'">
              {{ availableHere > 0 ? 'sisa' : 'penuh' }}
              {{ transactionStore.formatIDR(Math.abs(availableHere)) }}
            </span>
          </div>
        </div>

        <!-- Nominal -->
        <UFormField label="Nominal alokasi" :ui="{ label: labelUi }">
          <UInput
            v-model="amountInput"
            inputmode="numeric"
            placeholder="0"
            class="w-full"
            :ui="{ base: inputUi }" />
        </UFormField>

        <p v-if="overCapacity" class="text-xs text-rose-500 font-bold">
          Melebihi sisa akun ini ({{ transactionStore.formatIDR(availableHere) }}).
          Pilih akun lain atau kurangi nominalnya.
        </p>
        <p v-else-if="isReleasing" class="text-xs text-amber-500 font-bold">
          Nominal 0 akan melepas alokasi dana ini dari akun tersebut.
        </p>

        <p v-if="error" class="text-xs text-rose-500 font-bold">{{ error }}</p>

        <template #footer>
          <div class="flex items-center justify-end gap-3">
            <UButton
              color="neutral"
              variant="ghost"
              label="Batal"
              :class="ui.isDark ? 'text-slate-400' : 'text-slate-600'"
              @click="requestClose()" />
            <UButton
              color="warning"
              :loading="isSaving"
              :disabled="!canSave"
              :label="isReleasing ? 'Lepas alokasi' : 'Simpan alokasi'"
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
import { useDrawerContext } from '~/composables/drawer/useDrawerContext'
import { useNotifier } from '~/composables/useNotifier'
import { formatThousands, normalizeDigits } from '~/utils/amount'
import type { INetWorthFund } from '~/services/fund.service'

const ui = useUIStore()
const bankStore = useBankStore()
const transactionStore = useTransactionStore()
const { funds, accounts: netWorthAccounts, allocate, refresh } = useNetWorth()
const { openContext } = useDrawerContext()
const { notifySuccess, notifyError } = useNotifier()

const isOpen = useState<boolean>('allocateModal_isOpen', () => false)
const isSaving = useState<boolean>('allocateModal_isSaving', () => false)
const isDirty = useState<boolean>('allocateModal_isDirty', () => false)

const fundId = ref<string | null>(null)
const accountId = ref<string | null>(null)
const amountInput = ref('')
const error = ref('')

const selectedFund = computed<INetWorthFund | null>(
  () => funds.value.find((f) => f.id === fundId.value) ?? null,
)
const selectedAccount = computed(
  () => bankStore.accounts.find((a) => a.id === accountId.value) ?? null,
)

/**
 * Kapasitas alokasi akun terpilih.
 *
 * `netWorth.accounts` hanya memuat akun personal — akun bisnis tidak pernah
 * bisa menampung alokasi dana, jadi angka nol adalah jawaban yang benar.
 */
const capacity = computed(() => {
  const acc = selectedAccount.value
  if (!acc) return { allocated: 0, available: 0 }
  const found = netWorthAccounts.value.find((a) => a.id === acc.id)
  return found
    ? { allocated: found.allocated, available: found.available }
    : { allocated: 0, available: acc.balance ?? 0 }
})

const amount = computed(() => {
  const digits = amountInput.value.replace(/\D/g, '')
  return digits ? Number(digits) : 0
})

/**
 * Sisa kapasitas akun untuk dana ini.
 *
 * `account.available` sudah dikurangi alokasi dana LAIN. Nominal yang saat ini
 * menempel pada dana ini di akun ini dikembalikan, karena mengganti angkanya
 * tidak butuh ruang tambahan — ia hanya menulis ulang baris yang sama.
 */
const availableHere = computed(() => {
  if (!selectedAccount.value) return 0
  const own =
    existingAllocation.value?.accountId === selectedAccount.value.id
      ? existingAllocation.value.amount
      : 0
  return capacity.value.available + own
})

/** true bila nominal melebihi kapasitas akun — ditolak sebelum dikirim. */
const overCapacity = computed(
  () => !!selectedAccount.value && amount.value > availableHere.value,
)

/** true bila pengguna sedang mengosongkan alokasi yang sudah ada. */
const isReleasing = computed(
  () => amount.value === 0 && !!existingAllocation.value,
)

const canSave = computed(
  () =>
    !!fundId.value &&
    !!accountId.value &&
    !isSaving.value &&
    (isReleasing.value || (amount.value > 0 && !overCapacity.value)),
)

const labelUi = computed(() =>
  `font-bold text-xs ${ui.isDark ? 'text-slate-300' : 'text-slate-600'}`,
)
const inputUi = computed(
  () =>
    `h-11 rounded-xl text-sm border ${
      ui.isDark
        ? 'bg-slate-800 text-white border-slate-700'
        : 'bg-white text-slate-900 border-gray-200'
    } focus:ring-0 focus-visible:ring-0`,
)

/**
 * Alokasi yang sudah ada untuk dana yang sedang dipilih.
 *
 * Sebelumnya `open()` selalu memprapilih AKUN AKTIF berapa pun kondisinya,
 * sehingga membuka "Atur alokasi" Sinking (yang tidak punya alokasi) pun
 * menampilkan "Dari akun: Blu BCA" — terbaca seolah Sinking ikut pindah ke
 * Blu, padahal datanya tidak pernah berubah.
 */
const existingAllocation = computed(
  () => selectedFund.value?.allocations?.[0] ?? null,
)

const open = (preselectFundId?: string) => {
  fundId.value = preselectFundId ?? null
  amountInput.value = ''
  error.value = ''
  isDirty.value = false

  const fund = funds.value.find((f) => f.id === preselectFundId)
  const first = fund?.allocations?.[0]

  if (first) {
    // Sudah ada alokasi: tampilkan apa adanya, termasuk akun dan nominalnya.
    // Menggantinya dengan akun aktif akan menimpa data yang benar.
    accountId.value = first.accountId
    amountInput.value = formatThousands(String(first.amount))
  } else {
    // Belum ada alokasi: akun aktif hanya PRAPILIHAN, bukan kenyataan.
    // Statusnya dinyatakan terpisah di template supaya tidak terbaca sebagai
    // alokasi yang sudah tersimpan.
    accountId.value = bankStore.activeAccountId || null
  }

  isOpen.value = true
}

const close = () => {
  isDirty.value = false
  isOpen.value = false
}

const requestClose = () => {
  if (!isDirty.value) {
    close()
    return
  }

  ui.openConfirmModal({
    title: 'Buang perubahan?',
    description: 'Isian alokasi yang belum disimpan akan hilang.',
    confirmText: 'Buang',
    cancelText: 'Lanjut mengisi',
    variant: 'danger',
    icon: 'i-heroicons-exclamation-triangle',
    onConfirm: close,
  })
}

const onOpenChange = (next: boolean) => {
  if (next) return
  requestClose()
}

// Pilih dana lewat drawer, bukan dropdown sempit.
// `aboveModal: true` karena drawer ini dipakai dari DALAM modal: tanpa itu
// drawer tertutup backdrop modal dan tidak bisa diklik.
const pickFund = () => {
  openContext('fund-picker', {
    full: true,
    aboveModal: true,
    onPick: (value) => {
      fundId.value = value
      isDirty.value = true
    },
  })
}

const pickAccount = () => {
  openContext('account-picker', {
    full: true,
    aboveModal: true,
    onPick: (value) => {
      accountId.value = value
      isDirty.value = true
    },
  })
}

watch(amountInput, (raw) => {
  // Format ribuan saat mengetik, simpan digit murni di model.
  const digits = normalizeDigits(raw)
  const pretty = formatThousands(digits)
  if (pretty !== raw) amountInput.value = pretty
  if (digits) isDirty.value = true
})

const save = async () => {
  if (!fundId.value || !accountId.value) {
    error.value = 'Pilih dana dan akun terlebih dahulu.'
    return
  }
  if (overCapacity.value) {
    error.value = `Melebihi sisa akun ${selectedAccount.value?.name ?? ''} (${transactionStore.formatIDR(availableHere.value)}).`
    return
  }
  // Nol hanya sah sebagai PELEPASAN alokasi yang sudah ada. Tanpa ini, satu-
  // satunya cara menghapus alokasi adalah menabrak 400 dari server — dan
  // alokasi jadi mustahil dilepas dari UI sama sekali.
  if (amount.value <= 0 && !isReleasing.value) {
    error.value = 'Nominal alokasi harus lebih dari nol.'
    return
  }

  isSaving.value = true
  error.value = ''
  try {
    await allocate(fundId.value, accountId.value, amount.value)
    await refresh()
    notifySuccess('Alokasi dana disimpan', 'success')
    close()
  } catch (e: unknown) {
    const err = e as { data?: { message?: string }; message?: string }
    error.value = err?.data?.message ?? 'Gagal menyimpan alokasi.'
    notifyError('Gagal menyimpan alokasi', 'error')
  } finally {
    isSaving.value = false
  }
}

// Dipakai halaman Perplanan lewat tombol "Atur alokasi".
defineExpose({ open })
</script>
