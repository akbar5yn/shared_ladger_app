<template>
  <UModal
    v-model:open="isOpen"
    :dismissible="false"
    :ui="{
      /* dvh mengikuti keyboard: modal dibatasi tinggi layar yang tersisa dan
         isinya bisa digulir, jadi semua field tetap terjangkau saat keyboard
         terbuka. Tanpa max-height + overflow, isi terpotong dan tidak bisa
         di-scroll. */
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
              <div class="w-10 h-10 rounded-full flex items-center justify-center bg-amber-500/10 text-amber-500">
                <UIcon name="i-heroicons-pencil-square" class="text-xl" />
              </div>
              <div>
                <h3 class="font-bold" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
                  Edit Transaksi
                </h3>
                <p class="text-[10px] text-gray-400 font-bold uppercase tracking-widest">
                  Perubahan ikut menyesuaikan saldo
                </p>
              </div>
            </div>
            <UButton
              color="neutral" variant="ghost" icon="i-heroicons-x-mark"
              class="rounded-full bg-gray-200/50 dark:bg-slate-800" @click="close()"
            />
          </div>
        </template>

        <div v-if="target" class="flex flex-col gap-4">
          <!-- Tipe -->
          <div class="grid grid-cols-2 gap-2">
            <button
              v-for="opt in typeOptions" :key="opt.value" type="button"
              class="py-2.5 rounded-xl font-bold text-sm border transition active:scale-[0.98]"
              :class="form.type === opt.value
                ? (opt.value === 'income'
                  ? 'bg-emerald-500/15 border-emerald-500 text-emerald-600 dark:text-emerald-400'
                  : 'bg-rose-500/15 border-rose-500 text-rose-600 dark:text-rose-400')
                : (ui.isDark ? 'bg-slate-800/40 border-slate-700 text-slate-300' : 'bg-slate-50 border-gray-200 text-slate-600')"
              @click="setType(opt.value)"
            >
              <UIcon :name="opt.icon" class="mr-1" />{{ opt.label }}
            </button>
          </div>

          <UFormField label="Nominal" :ui="{ label: labelUi }">
            <UInput
              v-model="amountInput" type="text" inputmode="numeric" placeholder="0"
              icon="i-heroicons-banknotes" class="w-full" :ui="{ base: inputUi }"
            />
            <p class="text-[11px] text-gray-400 mt-1">
              Saldo akan dikoreksi otomatis mengikuti selisih nilai ini.
            </p>
          </UFormField>

          <UFormField label="Keterangan" :ui="{ label: labelUi }">
            <UInput
              v-model="form.title" placeholder="Keterangan transaksi" icon="i-heroicons-pencil-square"
              class="w-full" :ui="{ base: inputUi }"
            />
            <p v-if="error" class="text-[11px] text-rose-500 mt-1">{{ error }}</p>
          </UFormField>

          <UFormField label="Catatan" :ui="{ label: labelUi }">
            <UInput
              v-model="form.description" placeholder="Catatan (opsional)" icon="i-heroicons-document-text"
              class="w-full" :ui="{ base: inputUi }"
            />
          </UFormField>

          <UFormField label="Tanggal" :ui="{ label: labelUi }">
            <UInput v-model="form.transactionDate" type="date" class="w-full" :ui="{ base: inputUi }" />
          </UFormField>

          <div>
            <p class="text-xs font-bold mb-2" :class="ui.isDark ? 'text-slate-300' : 'text-slate-600'">
              Kategori
            </p>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="cat in categories" :key="cat.value" type="button"
                class="flex items-center gap-1.5 py-1.5 px-3 rounded-lg text-[11px] font-bold border transition active:scale-95"
                :class="form.category === cat.value
                  ? 'bg-amber-500 text-black border-amber-500'
                  : (ui.isDark ? 'bg-slate-800/50 border-slate-700 text-slate-300' : 'bg-slate-50 border-gray-200 text-slate-600')"
                @click="form.category = form.category === cat.value ? undefined : cat.value"
              >
                <UIcon :name="cat.icon" />{{ cat.label }}
              </button>
            </div>
          </div>
        </div>

        <template #footer>
          <div class="flex items-center justify-end gap-3">
            <UButton
              color="neutral" variant="ghost" label="Batal"
              :class="ui.isDark ? 'text-slate-400' : 'text-slate-600'" @click="close()"
            />
            <UButton
              color="warning" label="Simpan Perubahan" class="px-6 font-bold rounded-xl"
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
import { useEditTransaction } from '~/composables/useEditTransaction'
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
} from '~/composables/useManualTransaction'
import type { TCategory } from '~/types/ITransaction'
import { formatThousands, normalizeDigits } from '~/utils/amount'

const ui = useUIStore()
const { isOpen, isSaving, target, close, save } = useEditTransaction()

const typeOptions = [
  { value: 'expense' as const, label: 'Pengeluaran', icon: 'i-heroicons-arrow-up-circle' },
  { value: 'income' as const, label: 'Pemasukan', icon: 'i-heroicons-arrow-down-circle' },
]

const form = reactive({
  type: 'expense' as 'income' | 'expense',
  title: '',
  description: '',
  amount: 0,
  category: undefined as TCategory | undefined,
  transactionDate: '',
})

const amountInput = ref('')
const error = ref('')

const categories = computed(() =>
  form.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES,
)

const labelUi = computed(() =>
  `font-bold text-xs ${ui.isDark ? 'text-slate-300' : 'text-slate-600'}`,
)

const inputUi = computed(() =>
  `h-11 rounded-xl text-sm border ${ui.isDark ? 'bg-slate-800 text-white border-slate-700' : 'bg-white text-slate-900 border-gray-200'} focus:ring-0 focus-visible:ring-0`,
)

const canSave = computed(() => form.title.trim().length > 0 && form.amount > 0)

const setType = (type: 'income' | 'expense') => {
  form.type = type
  // Kategori lama belum tentu ada pada daftar tipe baru.
  if (!categories.value.some((c) => c.value === form.category)) {
    form.category = undefined
  }
}

// Isi form dari transaksi yang dipilih setiap modal dibuka.
watch(
  () => [isOpen.value, target.value?.id] as const,
  ([open]) => {
    if (!open || !target.value) return
    const t = target.value

    // Transfer/adjustment tidak bisa diedit lewat form ini (bukan
    // income/expense); abaikan supaya tipe form tetap valid.
    form.type = t.type === 'income' || t.type === 'expense' ? t.type : 'expense'
    form.title = t.title ?? ''
    form.description = t.description ?? ''
    form.amount = Number(t.amount) || 0
    form.category = (t.category ?? undefined) as TCategory | undefined
    form.transactionDate = new Date(t.transactionDate ?? t.createdAt)
      .toISOString()
      .slice(0, 10)

    amountInput.value = form.amount ? form.amount.toLocaleString('id-ID') : ''
    error.value = ''
  },
  { immediate: true },
)

watch(amountInput, (raw) => {
  const digits = normalizeDigits(raw)
  form.amount = digits ? Number(digits) : 0
  const pretty = formatThousands(digits)
  if (pretty !== raw) amountInput.value = pretty
})

const submit = async () => {
  if (!form.title.trim()) {
    error.value = 'Keterangan wajib diisi'
    return
  }
  if (form.amount <= 0) {
    error.value = 'Nominal harus lebih dari 0'
    return
  }

  error.value = ''
  await save({
    title: form.title.trim(),
    description: form.description.trim() || undefined,
    amount: form.amount,
    type: form.type,
    category: form.category,
    transactionDate: form.transactionDate
      ? new Date(`${form.transactionDate}T12:00:00`).toISOString()
      : undefined,
  })
}
</script>
