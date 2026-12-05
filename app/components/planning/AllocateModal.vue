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
            <template v-else-if="selectedFund?.allocations?.length">
              Dana ini sudah dialokasikan dari akun lain, belum dari akun ini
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
            "Sisa" adalah kapasitas yang benar-benar tersisa di akun ini untuk
            dana LAIN — bukan batas isian dana ini. Server menolak alokasi yang
            melebihi saldo akun, dan selama angka itu tidak terlihat penolakannya
            terasa seperti bug ("pindah dana darurat ke Cash Flow gak bisa").
            Menampilkan batas isian di baris ini pernah menghasilkan
            "teralokasi 650.000 / sisa 650.000" pada akun yang sudah penuh.
          -->
          <div
            v-if="selectedAccount"
            class="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
            <span :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
              teralokasi {{ transactionStore.formatIDR(capacity.allocated) }}
            </span>
            <span
              class="font-bold figure"
              :class="capacity.available > 0
                ? (ui.isDark ? 'text-emerald-400' : 'text-emerald-600')
                : 'text-rose-500'">
              <template v-if="capacity.available > 0">
                sisa {{ transactionStore.formatIDR(capacity.available) }}
              </template>
              <template v-else>
                penuh
              </template>
            </span>
          </div>

          <!--
            Lepas alokasi punya aksi sendiri, dijauhkan dari kontrol yang sering
            tersentuh. Dulu kolom kosong + Simpan juga melepas, dan alokasi
            650.000 hilang karena itu.
          -->
          <button
            v-if="canRelease"
            class="mt-2 text-[11px] font-medium underline underline-offset-2"
            :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'"
            :disabled="isSaving"
            @click="release">
            Lepas alokasi dari akun ini
          </button>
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
          Melebihi batas akun ini: maksimal
          {{ transactionStore.formatIDR(availableHere) }} untuk dana ini.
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
              label="Simpan alokasi"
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
 *
 * Bila server belum mengirim `allocated`/`available` (klien dan API di-deploy
 * terpisah), angkanya dihitung sendiri dari daftar alokasi yang pasti ada.
 * Tanpa cadangan ini modal menampilkan "NaN" — persis yang terjadi di staging
 * saat klien baru bertemu API lama.
 */
const allocatedOnAccount = (accountId: string) =>
  funds.value.reduce((sum, fund) => {
    const own = (fund.allocations ?? [])
      .filter((a) => a.accountId === accountId)
      .reduce((s, a) => s + a.amount, 0)
    return sum + own
  }, 0)

const capacity = computed(() => {
  const acc = selectedAccount.value
  if (!acc) return { allocated: 0, available: 0 }

  const found = netWorthAccounts.value.find((a) => a.id === acc.id)
  const allocated =
    typeof found?.allocated === 'number'
      ? found.allocated
      : allocatedOnAccount(acc.id)
  const available =
    typeof found?.available === 'number'
      ? found.available
      : (acc.balance ?? 0) - allocated

  return { allocated, available }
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

/**
 * Melepas alokasi TIDAK lewat kolom kosong.
 *
 * Mengosongkan kolom lalu menyimpan pernah dianggap "lepas", dan itu berbahaya:
 * satu klik menghapus alokasi 650.000 tanpa niat. Pelepasan punya tombolnya
 * sendiri dan berdialog.
 */
const canSave = computed(
  () =>
    !!fundId.value &&
    !!accountId.value &&
    !isSaving.value &&
    amount.value > 0 &&
    !overCapacity.value,
)

const canRelease = computed(
  () => !!existingAllocation.value && !isSaving.value,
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
  () =>
    selectedFund.value?.allocations?.find((a) => a.accountId === accountId.value) ??
    null,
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
  // Kolom kosong / nol pada aksi Simpan adalah isian tidak sah. Melepas
  // alokasi punya tombolnya sendiri (`release`) supaya tidak pernah terjadi
  // karena kolom tidak sengaja dikosongkan.
  if (amount.value <= 0) {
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

/**
 * Lepas alokasi dana ini dari akun terpilih.
 *
 * Konfirmasi lewat dialog, bukan klik kedua di tempat yang sama. Tombol ini
 * duduk persis di bawah pemilih akun, dan di sana klik kedua mudah terjadi
 * tanpa niat — alokasi 650.000 pernah hilang seperti itu. Dialog memindahkan
 * keputusan ke tempat yang tidak bisa tersentuh tanpa sadar.
 */
const release = () => {
  if (!canRelease.value) return

  const amount = existingAllocation.value?.amount ?? 0
  const accountName = selectedAccount.value?.name ?? 'akun ini'

  ui.openConfirmModal({
    title: 'Lepas alokasi?',
    description: `${transactionStore.formatIDR(amount)} akan berhenti dilindungi oleh dana ini di ${accountName}. Saldo rekening tidak berubah.`,
    confirmText: 'Lepas',
    cancelText: 'Batal',
    variant: 'danger',
    icon: 'i-heroicons-exclamation-triangle',
    onConfirm: async () => {
      isSaving.value = true
      error.value = ''
      try {
        await allocate(fundId.value!, accountId.value!, 0)
        await refresh()
        notifySuccess('Alokasi dilepas', 'success')
        close()
      } catch (e: unknown) {
        const err = e as { data?: { message?: string }; message?: string }
        error.value = err?.data?.message ?? 'Gagal melepas alokasi.'
      } finally {
        isSaving.value = false
      }
    },
  })
}

// Nominal harus ikut akun, bukan nominal akun sebelumnya. Tanpa ini, berpindah
// dari Blu (650.000) ke akun lain membawa 650.000 sebagai isian yang siap
// tersimpan.
watch(accountId, () => {
  const own = selectedFund.value?.allocations?.find(
    (a) => a.accountId === accountId.value,
  )
  amountInput.value = own ? formatThousands(String(own.amount)) : ''
})

// Dipakai halaman Perplanan lewat tombol "Atur alokasi".
defineExpose({ open })

</script>
