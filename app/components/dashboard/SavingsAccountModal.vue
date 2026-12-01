<template>
  <UModal
    :open="isOpen"
    :dismissible="false"
    :ui="{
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
              <div class="w-10 h-10 rounded-full flex items-center justify-center bg-emerald-500/10 text-emerald-500">
                <UIcon name="i-heroicons-lock-closed" class="text-xl" />
              </div>
              <div>
                <h3 class="font-bold" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
                  Jadikan rekening simpanan
                </h3>
                <p class="text-[10px] text-gray-400 font-bold uppercase tracking-widest">
                  {{ selectedAccount?.name ?? 'Akun' }}
                </p>
              </div>
            </div>

            <button
              type="button"
              class="rounded-full bg-gray-200/50 dark:bg-slate-800 w-8 h-8 flex items-center justify-center"
              aria-label="Tutup"
              @click="close()">
              <UIcon name="i-heroicons-x-mark" class="text-slate-500" />
            </button>
          </div>
        </template>

        <!--
          Penjelasan inti: nominal DIKUNCI saat konfirmasi, tidak mengikuti
          saldo. Ini yang membedakan dari "seluruh saldo otomatis" — uang yang
          masuk kemudian tidak ikut terkunci tanpa keputusan user.
        -->
        <div
          class="rounded-xl p-3 text-[11px] leading-relaxed"
          :class="ui.isDark ? 'bg-emerald-500/10 text-emerald-200' : 'bg-emerald-50 text-emerald-800'">
          Nominal yang kamu konfirmasi sekarang yang dilindungi.
          Uang yang masuk nanti <span class="font-bold">tidak otomatis terkunci</span>.
        </div>

        <!-- Ringkasan saran -->
        <div
          class="rounded-xl p-3 flex flex-col gap-1.5 text-sm"
          :class="ui.isDark ? 'bg-slate-800/60' : 'bg-slate-50'">
          <div class="flex items-center justify-between">
            <span :class="ui.isDark ? 'text-slate-400' : 'text-gray-500'">Saldo saat ini</span>
            <span class="font-bold" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
              {{ money(suggestion.current) }}
            </span>
          </div>
          <div v-if="suggestion.alreadyAllocated > 0" class="flex items-center justify-between">
            <span :class="ui.isDark ? 'text-slate-400' : 'text-gray-500'">Sudah dialokasikan</span>
            <span class="font-bold" :class="ui.isDark ? 'text-slate-300' : 'text-slate-700'">
              {{ money(suggestion.alreadyAllocated) }}
            </span>
          </div>
          <div class="flex items-center justify-between">
            <span :class="ui.isDark ? 'text-slate-400' : 'text-gray-500'">Saran dilindungi</span>
            <span class="font-bold text-emerald-500">{{ money(suggestion.suggested) }}</span>
          </div>
        </div>

        <!-- Dana tujuan: user memilih, tidak ada default diam-diam -->
        <div>
          <p class="text-xs font-bold mb-2" :class="ui.isDark ? 'text-slate-300' : 'text-slate-600'">
            Masuk ke dana
          </p>
          <div v-if="protectedFunds.length" class="flex flex-wrap gap-1.5">
            <button
              v-for="fund in protectedFunds" :key="fund.id"
              type="button"
              class="px-3 py-1.5 rounded-lg text-[11px] font-bold active:scale-95 transition"
              :class="fundId === fund.id
                ? 'bg-emerald-500 text-white'
                : (ui.isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600')"
              @click="fundId = fund.id">
              {{ fund.name }}
            </button>
          </div>
          <p v-else class="text-[11px] leading-relaxed" :class="ui.isDark ? 'text-amber-300' : 'text-amber-700'">
            Belum ada dana terlindungi. Tandai dulu satu dana sebagai
            "Dilindungi" di halaman Dana.
          </p>
        </div>

        <!-- Nominal: bisa diubah, saran hanya titik awal -->
        <UFormField label="Nominal yang dilindungi" :ui="{ label: labelUi }">
          <UInput
            v-model="amountInput"
            inputmode="numeric"
            placeholder="0"
            class="w-full"
            :ui="{ base: inputUi }" />
        </UFormField>

        <p v-if="error" class="text-xs text-rose-500 font-bold">{{ error }}</p>

        <template #footer>
          <div class="flex items-center justify-end gap-3">
            <UButton
              color="neutral"
              variant="ghost"
              label="Batal"
              :class="ui.isDark ? 'text-slate-400' : 'text-slate-600'"
              @click="close()" />
            <UButton
              color="success"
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
import { useAccountSavings } from '~/composables/useAccountSavings'
import { useNotifier } from '~/composables/useNotifier'
import { formatThousands, normalizeDigits } from '~/utils/amount'

const ui = useUIStore()
const bankStore = useBankStore()
const transactionStore = useTransactionStore()
const { savingId, suggestionFor, save: persist, protectedFunds, load, ensureFunds } =
  useAccountSavings()
const { notifySuccess, notifyError } = useNotifier()

const isOpen = useState<boolean>('savingsModal_isOpen', () => false)
const accountId = ref<string | null>(null)
const fundId = ref<string | null>(null)
const amountInput = ref('')
const error = ref('')

const selectedAccount = computed(
  () => bankStore.accounts.find((a) => a.id === accountId.value) ?? null,
)

const suggestion = computed(() =>
  accountId.value
    ? suggestionFor(accountId.value)
    : { current: 0, alreadyAllocated: 0, suggested: 0 },
)

const isSaving = computed(
  () => !!accountId.value && savingId.value === accountId.value,
)

const amount = computed(() => {
  const digits = normalizeDigits(amountInput.value)
  return digits ? Number(digits) : 0
})

const canSave = computed(
  () =>
    !!accountId.value &&
    !!fundId.value &&
    amount.value > 0 &&
    !isSaving.value,
)

const money = (v: number | undefined) => transactionStore.formatIDR(v ?? 0)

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
 * Buka untuk satu akun.
 *
 * Nominal diisi DENGAN SARAN, bukan dikosongkan: inilah kemudahan dari
 * "seluruh saldo" tanpa memaksakan keputusan. User tetap melihat angkanya dan
 * bisa mengubah sebelum menyimpan.
 */
const open = async (id: string) => {
  accountId.value = id
  error.value = ''
  amountInput.value = ''
  isOpen.value = true

  // Muat dana lebih dulu: tanpa daftar dana terlindungi, `fundId` tetap null
  // dan tombol Simpan nonaktif tanpa penjelasan.
  await Promise.all([load(), ensureFunds()])

  fundId.value = protectedFunds.value[0]?.id ?? null
  const s = suggestionFor(id)
  amountInput.value = s.suggested > 0 ? formatThousands(String(s.suggested)) : ''
}

const close = () => {
  isOpen.value = false
  accountId.value = null
  fundId.value = null
  amountInput.value = ''
  error.value = ''
}

const onOpenChange = (next: boolean) => {
  if (!next) close()
}

watch(amountInput, (raw) => {
  const digits = normalizeDigits(raw)
  const pretty = formatThousands(digits)
  if (pretty !== raw) amountInput.value = pretty
})

const save = async () => {
  if (!accountId.value || !fundId.value) {
    error.value = 'Pilih dana tujuan terlebih dahulu.'
    return
  }
  if (amount.value <= 0) {
    error.value = 'Nominal harus lebih dari nol.'
    return
  }

  error.value = ''
  try {
    await persist({
      accountId: accountId.value,
      fundId: fundId.value,
      amount: amount.value,
    })
    notifySuccess('Rekening simpanan disimpan', 'success')
    close()
  } catch (e: unknown) {
    const err = e as { data?: { message?: string }; message?: string }
    error.value = err?.data?.message ?? 'Gagal menyimpan rekening simpanan.'
    notifyError('Gagal menyimpan', 'error')
  }
}

defineExpose({ open })
</script>
