<template>
  <UModal
    :open="isOpen"
    :dismissible="false"
    :ui="{
      /* Tinggi dibatasi (dvh mengikuti keyboard) dan isi bisa digulir, supaya
         semua field tetap terjangkau saat keyboard terbuka. */
      overlay: 'z-[440]',
      content: 'w-[92vw] sm:max-w-md mx-auto rounded-[28px] overflow-hidden max-h-[85dvh] flex flex-col z-[445]',
    }"
    @update:open="onOpenChange"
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
                <UIcon name="i-heroicons-plus-circle" class="text-xl" />
              </div>
              <div>
                <h3 class="font-bold" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
                  Tambah Transaksi
                </h3>
                <p class="text-xs font-medium text-gray-400">
                  Catat pemasukan atau pengeluaran
                </p>
              </div>
            </div>
            <UButton
              color="neutral" variant="ghost" icon="i-heroicons-x-mark"
              class="rounded-full bg-gray-200/50 dark:bg-slate-800" @click="requestClose()"
            />
          </div>
        </template>

        <div class="flex flex-col gap-4">
          <!-- Tipe: income / expense -->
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

          <!-- Nominal -->
          <UFormField label="Nominal" :ui="{ label: labelUi }">
            <UInput
              v-model="amountInput" type="text" inputmode="numeric" placeholder="0"
              icon="i-heroicons-banknotes" class="w-full" :ui="{ base: inputUi }"
            />
            <p class="text-[11px] text-gray-400 mt-1">
              {{ formattedAmount }}
            </p>
          </UFormField>

          <!-- Judul -->
          <UFormField label="Keterangan" :ui="{ label: labelUi }">
            <UInput
              v-model="form.title" placeholder="Misal: Gaji bulan ini, Makan siang"
              icon="i-heroicons-pencil-square" class="w-full" :ui="{ base: inputUi }"
            />
            <p v-if="error" class="text-[11px] text-rose-500 mt-1">{{ error }}</p>
          </UFormField>

          <!-- Tanggal -->
          <UFormField label="Tanggal" :ui="{ label: labelUi }">
            <UInput v-model="form.transactionDate" type="date" class="w-full" :ui="{ base: inputUi }" />
          </UFormField>

          <!-- Kategori -->
          <div>
            <div class="flex items-center justify-between mb-2">
              <p class="text-xs font-bold" :class="ui.isDark ? 'text-slate-300' : 'text-slate-600'">
                Kategori (opsional)
              </p>
              <!-- Buka selector kategori di drawer: daftar lebih lengkap dan
                   bisa dicari, tanpa memenuhi modal. -->
              <button
                type="button"
                class="text-[11px] font-bold text-amber-500 active:scale-95 transition"
                @click="openCategoryPicker">
                Lihat semua
              </button>
            </div>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="cat in categories" :key="cat.value" type="button"
                class="flex items-center gap-1.5 py-1.5 px-3 rounded-lg text-[11px] font-bold border transition active:scale-95"
                :class="form.category === cat.value
                  ? 'bg-amber-500 text-black border-amber-500'
                  : (ui.isDark ? 'bg-slate-800/50 border-slate-700 text-slate-300' : 'bg-slate-50 border-gray-200 text-slate-600')"
                @click="toggleCategory(cat.value)"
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
              :class="ui.isDark ? 'text-slate-400' : 'text-slate-600'" @click="requestClose()"
            />
            <UButton
              color="warning" label="Simpan" class="px-8 font-bold rounded-xl"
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
import { useManualTransaction } from '~/composables/useManualTransaction'
import { useDrawerContext } from '~/composables/drawer/useDrawerContext'
import type { TCategory } from '~/types/ITransaction'
import { formatThousands, normalizeDigits } from '~/utils/amount'
import { manualTransactionDate } from '~/utils/transaction-time'

const ui = useUIStore()
const bankStore = useBankStore()

const {
  isOpen, isSaving, defaultType, requestClose, markDirty, save,
  EXPENSE_CATEGORIES, INCOME_CATEGORIES,
} = useManualTransaction()

// Menutup lewat backdrop / Escape / tombol X harus melewati penjaga isian.
// `v-model:open` sebelumnya langsung mematikan modal tanpa konfirmasi.
const onOpenChange = (next: boolean) => {
  if (next) return
  requestClose()
}

const typeOptions = [
  { value: 'expense' as const, label: 'Pengeluaran', icon: 'i-heroicons-arrow-up-circle' },
  { value: 'income' as const, label: 'Pemasukan', icon: 'i-heroicons-arrow-down-circle' },
]

const today = () => new Date().toISOString().slice(0, 10)

const form = reactive({
  type: 'expense' as 'income' | 'expense',
  title: '',
  amount: 0,
  category: undefined as TCategory | undefined,
  transactionDate: today(),
})

/**
 * Tanggal transaksi dari pilihan user, dengan JAM yang sebenarnya.
 *
 * Input `<input type="date">` hanya membawa tanggal. Versi lama menempelkan
 * `T12:00:00` ke semuanya, sehingga transaksi pukul 20.00 tercatat 12.00.
 * Aturannya ada di `manualTransactionDate` (app/utils) supaya bisa diuji.
 */
const resolveTransactionDate = (): string =>
  manualTransactionDate(form.transactionDate)

// Nominal diketik sebagai teks supaya bisa pakai titik ribuan.
const amountInput = ref('')
const error = ref('')

// Setiap perubahan pada form menandai isian belum disimpan (penjaga §5).
//
// `suppressDirty` WAJIB. Reset form saat modal dibuka juga memicu watcher ini,
// sehingga modal langsung dianggap "ada perubahan" padahal user belum mengetik
// apa pun. Akibatnya klik apa pun di luar modal memunculkan "Buang perubahan?"
// yang tidak masuk akal — dilaporkan berulang kali.
let suppressDirty = false

watch(
  form,
  () => {
    if (isOpen.value && !suppressDirty) markDirty()
  },
  { deep: true },
)

const formattedAmount = computed(() => {
  if (!form.amount) return 'Masukkan nominal dalam rupiah'
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(form.amount)
})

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
  // Kategori lama belum tentu ada di daftar tipe baru.
  form.category = undefined
}

const toggleCategory = (value: TCategory) => {
  form.category = form.category === value ? undefined : value
}

// Selector kategori di drawer (dokumen §4C). Nilainya dikembalikan lewat
// onPick, jadi modal tidak perlu memuat daftar kategori sendiri.
const { openContext } = useDrawerContext()

const openCategoryPicker = () => {
  openContext('category-picker', {
    payload: {
      pickerType: form.type,
      pickerFor: 'manual-transaction',
    },
    full: true,
    // Dipakai dari dalam modal: drawer harus tampil di atas modal.
    aboveModal: true,
    onPick: (value) => {
      form.category = value as TCategory
      markDirty()
    },
  })
}

// Sinkronkan input teks -> angka memakai helper bersama (satu sumber format
// untuk seluruh aplikasi, supaya input nominal tidak berbeda antar layar).
watch(amountInput, (raw) => {
  const digits = normalizeDigits(raw)
  form.amount = digits ? Number(digits) : 0
  const pretty = formatThousands(digits)
  if (pretty !== raw) amountInput.value = pretty
})

// Reset saat modal dibuka, memakai tipe default dari tombol yang ditekan.
watch(isOpen, (open) => {
  if (!open) return
  // Nilai awal bukan "perubahan user": jangan tandai dirty.
  suppressDirty = true
  form.type = defaultType.value
  form.title = ''
  form.amount = 0
  form.category = undefined
  form.transactionDate = today()
  amountInput.value = ''
  error.value = ''
  nextTick(() => {
    suppressDirty = false
  })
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
  if (!bankStore.activeAccountId) {
    error.value = 'Pilih akun dompet dulu'
    return
  }

  error.value = ''
  await save({
    title: form.title.trim(),
    amount: form.amount,
    type: form.type,
    category: form.category,
    transactionDate: resolveTransactionDate(),
  })
}
</script>
