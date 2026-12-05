<template>
  <UModal
    :open="isOpen"
    :dismissible="false"
    :ui="{
      // Skala z-index: overlay 440 < modal 445 < drawer 470 < konfirmasi 480.
      // Drawer harus di atas modal karena dipakai sebagai pemilih dana.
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
                  Atur Dana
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

        <!--
          Dana adalah LABEL, bukan rekening (DANA-MELAYANG.md). Karena itu tidak
          ada pemilih rekening di sini: memilih rekening membuat "pindah dana"
          mustahil dan memaksa user memutuskan sesuatu yang tidak bermakna.
        -->
        <div
          class="rounded-xl p-3 text-[11px] leading-relaxed"
          :class="ui.isDark ? 'bg-amber-500/10 text-amber-200' : 'bg-amber-50 text-amber-800'">
          Dana adalah label pada uang yang sudah ada. Saldo rekening dan total
          kekayaan <span class="font-bold">tidak berubah</span>.
        </div>

        <!-- Dana tujuan -->
        <div>
          <p class="text-xs font-bold mb-2" :class="ui.isDark ? 'text-slate-300' : 'text-slate-600'">
            Dana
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
            Dana turunan (Living) tidak diisi: nilainya sisa dari dana lain.
            Dijelaskan di sini supaya jelas bahwa angkanya bukan hasil isian
            yang gagal tersimpan.
          -->
          <div
            v-if="isDerivedFund"
            class="mt-2 rounded-xl p-3 text-[11px] leading-relaxed"
            :class="ui.isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-50 text-slate-600'">
            {{ selectedFund?.name }} adalah sisa uang setelah dipotong ke dana
            darurat, sinking, dan wealth. Angkanya dihitung otomatis — ubah
            dana lain untuk mengubahnya.
          </div>

          <!--
            Rekening pilihan.
            
            Ini PREFERENSI, bukan ikatan: server memakainya lebih dulu saat
            membagi, tapi tidak menolak bila saldonya kurang — sisanya jatuh ke
            rekening lain. Tanpa pilihan ini, dua rekening ber-role `safety`
            dipecah oleh saldo terbesar dan pilihan user tidak terbaca sama
            sekali ("yang gua atur Blu malah Aladin yang kena").
          -->
          <div v-if="!isDerivedFund" class="mt-3">
            <p class="text-[11px] mb-1.5" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
              Disimpan di rekening
            </p>
            <div class="flex flex-wrap gap-1.5">
              <button
                v-for="acc in netWorthAccounts"
                :key="acc.id"
                type="button"
                class="px-2.5 py-1 rounded-lg text-[11px] font-bold border transition"
                :class="preferredAccountId === acc.id
                  ? 'bg-amber-500/15 border-amber-500 text-amber-600 dark:text-amber-400'
                  : (ui.isDark ? 'bg-slate-800 border-slate-700 text-slate-400' : 'bg-white border-gray-200 text-slate-600')"
                @click="pickPreferred(acc.id)">
                {{ acc.name }}
              </button>
            </div>
          </div>

          <!--
            Di mana uang dana ini berada menurut server. Kalau user memilih
            rekening, itu yang muncul lebih dulu.
          -->
          <div
            v-if="selectedFund?.allocations?.length"
            class="mt-2 flex flex-col gap-1">
            <p class="text-[11px]" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
              Tersimpan di
            </p>
            <p
              v-for="place in selectedFund.allocations"
              :key="place.accountId"
              class="flex items-center justify-between text-[11px]">
              <span :class="ui.isDark ? 'text-slate-400' : 'text-slate-600'">
                {{ place.accountName }}
              </span>
              <span class="font-bold figure" :class="ui.isDark ? 'text-slate-300' : 'text-slate-700'">
                {{ transactionStore.formatIDR(place.amount) }}
              </span>
            </p>
          </div>
          <p
            v-else-if="selectedFund && !isDerivedFund"
            class="mt-2 text-[11px]"
            :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
            Belum ada uang yang dialokasikan ke dana ini
          </p>
        </div>

        <!-- Nominal -->
        <UFormField
          v-if="!isDerivedFund"
          label="Nominal dana"
          :ui="{ label: labelUi }">
          <UInput
            v-model="amountInput"
            inputmode="numeric"
            placeholder="0"
            class="w-full"
            :ui="{ base: inputUi }" />
        </UFormField>

        <!--
          Dana turunan tidak punya isian: angkanya sudah final. Yang ditampilkan
          adalah angka itu sendiri supaya pengguna tetap melihat nilainya.
        -->
        <div v-else class="flex items-center justify-between py-1">
          <span class="text-xs font-bold" :class="ui.isDark ? 'text-slate-300' : 'text-slate-600'">
            Sisa untuk dipakai
          </span>
          <span class="text-sm font-bold figure" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
            {{ transactionStore.formatIDR(selectedFund?.allocatedBalance ?? 0) }}
          </span>
        </div>

        <!--
          Satu batas saja, dan hanya untuk dana terlindungi: totalnya tidak boleh
          melebihi saldo rekening. Batas per rekening dihapus justru karena ia
          yang membuat "pindah dana" mustahil.
        -->
        <p v-if="overCapacity" class="text-xs text-rose-500 font-bold">
          Melebihi saldo yang tersedia: maksimal
          {{ transactionStore.formatIDR(maxAllowed) }}.
        </p>

        <p v-if="error" class="text-xs text-rose-500 font-bold">{{ error }}</p>

        <template #footer>
          <div class="flex items-center justify-between gap-3">
            <!--
              Lepas alokasi punya aksi sendiri, dijauhkan dari kontrol yang
              sering tersentuh. Dulu kolom kosong + Simpan juga melepas, dan
              alokasi 650.000 hilang karena itu (BUG-HISTORY #41, #43).
            -->
            <button
              v-if="canRelease"
              class="text-[11px] font-medium underline underline-offset-2"
              :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'"
              :disabled="isSaving"
              @click="release">
              Lepas
            </button>
            <span v-else />

            <div class="flex items-center gap-3">
              <UButton
                color="neutral"
                variant="ghost"
                label="Batal"
                :class="ui.isDark ? 'text-slate-400' : 'text-slate-600'"
                @click="requestClose()" />
              <UButton
                v-if="!isDerivedFund"
                color="warning"
                :loading="isSaving"
                :disabled="!canSave"
                label="Simpan"
                @click="save" />
              <UButton
                v-else
                color="neutral"
                label="Tutup"
                @click="close" />
            </div>
          </div>
        </template>
      </UCard>
    </template>
  </UModal>
</template>

<script setup lang="ts">
import { useUIStore } from '~/stores/ui'
import { useTransactionStore } from '~/stores/useTransactionStore'
import { useNetWorth } from '~/composables/useNetWorth'
import { useDrawerContext } from '~/composables/drawer/useDrawerContext'
import { useNotifier } from '~/composables/useNotifier'
import { formatThousands, normalizeDigits } from '~/utils/amount'
import type { INetWorthFund } from '~/services/fund.service'

const ui = useUIStore()
const transactionStore = useTransactionStore()
const { funds, accounts: netWorthAccounts, allocate, refresh } = useNetWorth()
const { openContext } = useDrawerContext()
const { notifySuccess, notifyError } = useNotifier()

const isOpen = useState<boolean>('allocateModal_isOpen', () => false)
const isSaving = useState<boolean>('allocateModal_isSaving', () => false)
const isDirty = useState<boolean>('allocateModal_isDirty', () => false)

const fundId = ref<string | null>(null)
const amountInput = ref('')
const error = ref('')

const selectedFund = computed<INetWorthFund | null>(
  () => funds.value.find((f) => f.id === fundId.value) ?? null,
)

/**
 * Dana turunan (Living) tidak bisa diisi: nilainya sisa dari dana lain.
 *
 * Server menghitungnya dan menandainya `isDerived`. Modal menyembunyikan isian
 * dan tombol Lepas untuk dana seperti ini, dan menjelaskan angkanya — supaya
 * tidak terlihat seperti isian yang gagal tersimpan.
 */
const isDerivedFund = computed(
  () =>
    selectedFund.value?.isDerived === true ||
    selectedFund.value?.fundType === 'living',
)

/**
 * Rekening pilihan untuk dana ini.
 *
 * Disimpan sebagai `accountId` pada alokasi, tetapi server memperlakukannya
 * sebagai preferensi: kalau saldonya kurang, sisanya dibagikan ke rekening
 * lain. Jadi memilih rekening tidak pernah membuat penyimpanan gagal.
 */
const preferredAccountId = ref<string | null>(null)

const pickPreferred = (accountId: string) => {
  preferredAccountId.value =
    preferredAccountId.value === accountId ? null : accountId
  isDirty.value = true
}

const amount = computed(() => {
  const digits = amountInput.value.replace(/\D/g, '')
  return digits ? Number(digits) : 0
})

/**
 * Batas atas untuk dana ini.
 *
 * Hanya berlaku untuk dana terlindungi — hanya itu yang mengurangi uang bisa
 * dipakai. Rumusnya: kapasitas rekening − alokasi dana terlindungi LAIN.
 * Nominal yang saat ini menempel pada dana ini dikembalikan, karena mengganti
 * angkanya tidak butuh ruang tambahan.
 */
const maxAllowed = computed(() => {
  const fund = selectedFund.value
  if (!fund) return 0
  if (!fund.isProtected) return Number.MAX_SAFE_INTEGER

  const protectedElsewhere = funds.value
    .filter((f) => f.isProtected && f.id !== fund.id)
    .reduce((sum, f) => sum + f.allocatedBalance, 0)

  const capacity = netWorthAccounts.value.reduce(
    (sum, a) => sum + Math.max(0, a.balance),
    0,
  )

  return Math.max(0, capacity - protectedElsewhere)
})

const overCapacity = computed(
  () => !!selectedFund.value && amount.value > maxAllowed.value,
)

/**
 * Melepas dana TIDAK lewat kolom kosong.
 *
 * Mengosongkan kolom lalu menyimpan pernah dianggap "lepas", dan itu berbahaya:
 * satu klik menghapus alokasi 650.000 tanpa niat.
 */
const canSave = computed(
  () =>
    !!fundId.value &&
    !isSaving.value &&
    amount.value > 0 &&
    !overCapacity.value,
)

const canRelease = computed(
  () =>
    !isDerivedFund.value &&
    (selectedFund.value?.allocatedBalance ?? 0) > 0 &&
    !isSaving.value,
)

const labelUi = computed(() =>
  `font-bold text-xs ${ui.isDark ? 'text-slate-300' : 'text-slate-600'}`,
)
const inputUi = computed(() =>
  `bg-transparent text-base font-bold ${ui.isDark ? 'text-white' : 'text-slate-900'}`,
)

const open = (preselectFundId?: string) => {
  fundId.value = preselectFundId ?? null
  error.value = ''
  isDirty.value = false

  const fund = funds.value.find((f) => f.id === preselectFundId)
  amountInput.value = fund?.allocatedBalance
    ? formatThousands(String(fund.allocatedBalance))
    : ''
  // Preferensi yang tersimpan: rekening tempat dana ini paling banyak berada.
  preferredAccountId.value = fund?.allocations?.[0]?.accountId ?? null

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
    description: 'Isian dana yang belum disimpan akan hilang.',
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
      // Nominal mengikuti dana yang dipilih, bukan dana sebelumnya.
      const fund = funds.value.find((f) => f.id === value)
      amountInput.value = fund?.allocatedBalance
        ? formatThousands(String(fund.allocatedBalance))
        : ''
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
  if (!fundId.value) {
    error.value = 'Pilih dana terlebih dahulu.'
    return
  }
  if (overCapacity.value) {
    error.value = `Melebihi saldo yang tersedia (${transactionStore.formatIDR(maxAllowed.value)}).`
    return
  }
  if (amount.value <= 0) {
    error.value = 'Nominal dana harus lebih dari nol.'
    return
  }

  isSaving.value = true
  error.value = ''
  try {
    await allocate(fundId.value, amount.value, preferredAccountId.value)
    await refresh()
    notifySuccess('Dana disimpan', 'success')
    close()
  } catch (e: unknown) {
    const err = e as { data?: { message?: string }; message?: string }
    error.value = err?.data?.message ?? 'Gagal menyimpan dana.'
    notifyError('Gagal menyimpan dana', 'error')
  } finally {
    isSaving.value = false
  }
}

/**
 * Lepas dana dari semua rekening.
 *
 * Konfirmasi lewat dialog, bukan klik kedua di tempat yang sama: tombol ini
 * duduk dekat kontrol lain, dan alokasi 650.000 pernah hilang karena klik tak
 * sengaja (BUG-HISTORY #43).
 */
const release = () => {
  if (!canRelease.value) return

  const fundName = selectedFund.value?.name ?? 'dana ini'
  const total = selectedFund.value?.allocatedBalance ?? 0

  ui.openConfirmModal({
    title: 'Lepas dana?',
    description: `${transactionStore.formatIDR(total)} di ${fundName} akan berhenti dilindungi. Saldo rekening tidak berubah.`,
    confirmText: 'Lepas',
    cancelText: 'Batal',
    variant: 'danger',
    icon: 'i-heroicons-exclamation-triangle',
    onConfirm: async () => {
      isSaving.value = true
      error.value = ''
      try {
        await allocate(fundId.value!, 0)
        await refresh()
        notifySuccess('Dana dilepas', 'success')
        close()
      } catch (e: unknown) {
        const err = e as { data?: { message?: string }; message?: string }
        error.value = err?.data?.message ?? 'Gagal melepas dana.'
      } finally {
        isSaving.value = false
      }
    },
  })
}

// Dipakai halaman Perencanaan lewat tombol "Atur alokasi".
defineExpose({ open })
</script>
