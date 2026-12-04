<template>
  <UModal
    v-model:open="isOpen"
    :dismissible="false"
    :ui="{
      overlay: 'z-[440]',
      content: 'w-[92vw] sm:max-w-md mx-auto rounded-[28px] overflow-hidden max-h-[85dvh] flex flex-col z-[445]',
    }"
  >
    <template #content>
      <UCard
        :ui="{
          root: `border-none shadow-2xl flex flex-col min-h-0 ${ui.isDark ? 'bg-slate-900' : 'bg-white'}`,
          header: `px-6 py-5 border-b shrink-0 ${ui.isDark ? 'bg-slate-800/40 border-slate-800' : 'bg-gray-50 border-gray-100'}`,
          body: 'p-5 overflow-y-auto min-h-0',
          footer: `px-6 py-4 border-none shrink-0 ${ui.isDark ? 'bg-slate-800/40' : 'bg-gray-50'}`,
        }"
      >
        <template #header>
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-full flex items-center justify-center bg-indigo-500/10 text-indigo-500">
                <UIcon name="i-heroicons-arrows-right-left" class="text-xl" />
              </div>
              <div>
                <h3 class="font-bold" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
                  Pindah Dana
                </h3>
                <p class="text-xs font-medium text-gray-400">
                  Antar akun sendiri
                </p>
              </div>
            </div>
            <UButton
              color="neutral" variant="ghost" icon="i-heroicons-x-mark"
              class="rounded-full bg-gray-200/50 dark:bg-slate-800" @click="close()"
            />
          </div>
        </template>

        <div class="flex flex-col gap-4">
          <!-- Tidak dihitung sebagai pemasukan/pengeluaran. -->
          <div
            class="rounded-xl p-3 text-xs leading-relaxed"
            :class="ui.isDark ? 'bg-indigo-500/10 text-indigo-300' : 'bg-indigo-50 text-indigo-700'"
          >
            Pindah dana tidak dihitung sebagai pemasukan atau pengeluaran, jadi
            laporan bulananmu tetap benar.
          </div>

          <!--
            Popup pilihan akun WAJIB punya z-index sendiri.

            USelect merender daftar pilihan lewat portal ke <body> tanpa
            z-index sama sekali, sedangkan overlay modal ini dinaikkan ke
            z-[440]. Akibatnya daftar terlihat (ia digambar setelah overlay)
            tetapi seluruhnya tertutup overlay, jadi tidak satu pun opsi bisa
            diklik — "dari akun" dan "ke akun" tidak bisa dipilih.

            z-[460] menaruhnya di atas overlay (440) dan konten (445), tetap
            di bawah toast (600).
          -->
          <UFormField label="Dari akun" :ui="{ label: labelUi }">
            <USelect
              v-model="form.fromAccountId" :items="accountOptions"
              placeholder="Pilih akun asal" class="w-full"
              :ui="{ base: inputUi, content: popupUi }"
            />
          </UFormField>

          <UFormField label="Ke akun" :ui="{ label: labelUi }">
            <USelect
              v-model="form.toAccountId" :items="accountOptions"
              placeholder="Pilih akun tujuan" class="w-full"
              :ui="{ base: inputUi, content: popupUi }"
            />
            <p v-if="sameAccount" class="text-xs text-rose-500 mt-1">
              Akun asal dan tujuan tidak boleh sama.
            </p>
          </UFormField>

          <UFormField label="Nominal" :ui="{ label: labelUi }">
            <UInput
              v-model="amountInput" type="text" inputmode="numeric" placeholder="0"
              icon="i-heroicons-banknotes" class="w-full" :ui="{ base: inputUi }"
            />
            <p class="text-xs text-gray-400 mt-1">{{ formattedAmount }}</p>
          </UFormField>

          <UFormField label="Catatan (opsional)" :ui="{ label: labelUi }">
            <UInput
              v-model="form.description" placeholder="Misal: dana darurat"
              icon="i-heroicons-pencil-square" class="w-full" :ui="{ base: inputUi }"
            />
          </UFormField>

          <p v-if="error" class="text-xs text-rose-500">{{ error }}</p>
        </div>

        <template #footer>
          <div class="flex items-center justify-end gap-3">
            <UButton
              color="neutral" variant="ghost" label="Batal"
              :class="ui.isDark ? 'text-slate-400' : 'text-slate-600'" @click="close()"
            />
            <UButton
              color="warning" label="Pindahkan" class="px-6 font-bold rounded-xl"
              :loading="isSaving" :disabled="!canSave" @click="submit"
            />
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
import { useNotifier } from '~/composables/useNotifier'
import { useBankObserver } from '~/composables/useBankObserver'
import { useSummary } from '~/composables/useSummary'
import { transactionService } from '~/services/transaction.service'
import { useTransferModal } from '~/composables/useTransferModal'
import { formatThousands, normalizeDigits } from '~/utils/amount'

const ui = useUIStore()
const bankStore = useBankStore()
const transactionStore = useTransactionStore()
const { notifySuccess, notifyError } = useNotifier()
const { getAccount } = useBankObserver()
const { getSummary, getAdvisor } = useSummary()
const { isOpen } = useTransferModal()

const isSaving = useState<boolean>('transferModal_isSaving', () => false)

const form = reactive({
  fromAccountId: '',
  toAccountId: '',
  description: '',
})

const amountInput = ref('')
const amount = ref(0)
const error = ref('')

const accountOptions = computed(() =>
  bankStore.accounts.map((a) => ({
    label: `${a.name} · ${transactionStore.formatIDR(a.balance)}`,
    value: a.id,
  })),
)

const sameAccount = computed(
  () => !!form.fromAccountId && form.fromAccountId === form.toAccountId,
)

const canSave = computed(
  () => !!form.fromAccountId && !!form.toAccountId && !sameAccount.value && amount.value > 0,
)

const formattedAmount = computed(() =>
  amount.value
    ? transactionStore.formatIDR(amount.value)
    : 'Masukkan nominal dalam rupiah',
)

const labelUi = computed(
  () => `font-bold text-xs ${ui.isDark ? 'text-slate-300' : 'text-slate-600'}`,
)

const inputUi = computed(
  () =>
    `h-11 rounded-xl text-sm border ${ui.isDark ? 'bg-slate-800 text-white border-slate-700' : 'bg-white text-slate-900 border-gray-200'} focus:ring-0 focus-visible:ring-0`,
)

// The select list is portalled outside this modal, so it must outrank the
// modal's own overlay (z-440). See `--z-popup` in main.css.
const popupUi = computed(
  () =>
    `z-[460] ${ui.isDark ? 'bg-slate-800 text-white ring-slate-700' : 'bg-white text-slate-900 ring-gray-200'}`,
)

const close = () => {
  isOpen.value = false
}

// Reset form tiap kali modal dibuka, dengan akun aktif sebagai default asal.
watch(isOpen, (open) => {
  if (!open) return

  const active = bankStore.activeAccountId
  const other = bankStore.accounts.find((a) => a.id !== active)

  form.fromAccountId = active || bankStore.accounts[0]?.id || ''
  form.toAccountId = other?.id || ''
  form.description = ''
  amountInput.value = ''
  amount.value = 0
  error.value = ''
})

watch(amountInput, (raw) => {
  const digits = normalizeDigits(raw)
  amount.value = digits ? Number(digits) : 0
  const pretty = formatThousands(digits)
  if (pretty !== raw) amountInput.value = pretty
})

const submit = async () => {
  if (sameAccount.value) {
    error.value = 'Akun asal dan tujuan tidak boleh sama'
    return
  }
  if (amount.value <= 0) {
    error.value = 'Nominal harus lebih dari 0'
    return
  }

  isSaving.value = true
  error.value = ''

  try {
    await transactionService().transfer({
      fromAccountId: form.fromAccountId,
      toAccountId: form.toAccountId,
      amount: amount.value,
      description: form.description.trim() || undefined,
    })

    // Saldo server yang menentukan; muat ulang, jangan hitung sendiri.
    await getAccount()
    if (bankStore.activeAccountId) {
      await getSummary(bankStore.activeAccountId)
      await getAdvisor(bankStore.activeAccountId)
    }

    notifySuccess('Dana berhasil dipindahkan', 'success')
    close()
  } catch (e) {
    console.error('Transfer error', e)
    notifyError('Gagal memindahkan dana', 'error')
  } finally {
    isSaving.value = false
  }
}
</script>
