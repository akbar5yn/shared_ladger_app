<template>
  <!-- Modal CRUD untuk Dana, Anggaran, dan Tujuan.
       Satu modal untuk ketiganya karena bentuk isiannya sama (nama, nominal,
       tanggal) dan perbedaannya hanya label + field yang relevan. Memecahnya
       jadi tiga salinan hanya menggandakan bug. -->
  <UModal
    :open="isOpen"
    :dismissible="false"
    :ui="{
      // Overlay 440: di bawah drawer (470) supaya picker bisa tampil di atas
      // modal, dan di bawah peringatan konfirmasi (480).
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
                <UIcon :name="config.icon" class="text-xl" />
              </div>
              <div>
                <h3 class="font-bold" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
                  {{ isEditing ? `Ubah ${config.noun}` : `Tambah ${config.noun}` }}
                </h3>
                <p class="text-xs font-medium text-gray-400">
                  {{ config.eyebrow }}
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
          Nama. TIDAK untuk Anggaran: anggaran diidentifikasi oleh kategorinya,
          dan `save()` tidak pernah mengirim `form.name` untuk anggaran — jadi
          kolom ini dulu muncul, user mengisinya, lalu hilang tanpa bekas.
        -->
        <div v-if="config.kind !== 'budget'">
          <p class="text-xs font-bold mb-1.5" :class="ui.isDark ? 'text-slate-300' : 'text-slate-600'">
            Nama
          </p>
          <input
            :value="form.name"
            type="text"
            maxlength="80"
            placeholder="Mis. Dana Pendidikan"
            class="w-full h-11 px-3 rounded-xl text-sm outline-none border"
            :class="inputClass"
            @input="form.name = ($event.target as HTMLInputElement).value">
        </div>

        <!-- Tipe fund (hanya untuk Dana) -->
        <div v-if="config.kind === 'fund'">
          <p class="text-xs font-bold mb-1.5" :class="ui.isDark ? 'text-slate-300' : 'text-slate-600'">
            Tipe dana
          </p>
          <div class="grid grid-cols-2 gap-1.5">
            <button
              v-for="opt in fundTypes" :key="opt.value"
              type="button"
              class="px-3 py-2 rounded-xl text-[11px] font-bold border active:scale-[0.98] transition text-left"
              :class="form.fundType === opt.value
                ? (ui.isDark ? 'bg-amber-500/15 border-amber-500/40 text-amber-300' : 'bg-amber-50 border-amber-300 text-amber-700')
                : (ui.isDark ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-white border-gray-200 text-slate-600')"
              @click="form.fundType = opt.value">
              {{ opt.label }}
            </button>
          </div>
        </div>

        <!-- Kategori (hanya untuk Anggaran) -->
        <div v-if="config.kind === 'budget'">
          <div class="flex items-center justify-between mb-1.5">
            <p class="text-xs font-bold" :class="ui.isDark ? 'text-slate-300' : 'text-slate-600'">
              Kategori <span class="text-rose-500">*</span>
            </p>
            <button
              type="button"
              class="text-[11px] font-bold text-amber-500 active:scale-95 transition"
              @click="pickCategory">
              Pilih
            </button>
          </div>
          <p
            class="text-sm"
            :class="form.category
              ? (ui.isDark ? 'text-white' : 'text-slate-900')
              : 'text-amber-500 font-bold'">
            {{ form.category ? categoryLabel(form.category) : 'Pilih kategori' }}
          </p>
        </div>

        <!--
          Nominal. TIDAK untuk Living.

          Living adalah uang panas — masuk tiap gaji, keluar tiap hari — bukan
          tabungan menuju suatu angka. Kolom target untuknya mengundang angka
          karangan yang tidak bisa dipbandingkan dengan apa pun, dan bar-nya
          berhenti di 0% sampai user menekan "Atur alokasi". Yang mengukur
          Living adalah WAKTU (sisa hari sampai gaji berikutnya), dan angkanya
          sudah tampil di Beranda — jadi tidak dihitung ulang di sini.

          Emergency, Sinking dan Wealth tetap punya target: ketiganya memang
          "menabung menuju sesuatu", sehingga bar-nya jujur.
        -->
        <div v-if="!(config.kind === 'fund' && isLivingFund)">
          <p class="text-xs font-bold mb-1.5" :class="ui.isDark ? 'text-slate-300' : 'text-slate-600'">
            {{ config.amountLabel }}
          </p>
          <input
            :value="form.amountInput"
            inputmode="numeric"
            type="text"
            placeholder="0"
            class="w-full h-11 px-3 rounded-xl text-sm outline-none border"
            :class="inputClass"
            @input="onAmountInput">
          <p v-if="config.kind !== 'budget'" class="text-[11px] mt-1" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
            Boleh dikosongkan bila belum ada target.
          </p>
        </div>

        <!-- Tanggal target — tidak untuk Living: ia diukur oleh waktu (sisa
             hari sampai gajian), bukan oleh tenggat yang ditentukan user. -->
        <div v-if="config.kind !== 'budget' && !isLivingFund">
          <p class="text-xs font-bold mb-1.5" :class="ui.isDark ? 'text-slate-300' : 'text-slate-600'">
            {{ config.dateLabel }}
          </p>
          <input
            :value="form.dateInput"
            type="date"
            class="w-full h-11 px-3 rounded-xl text-sm outline-none border"
            :class="inputClass"
            @input="form.dateInput = ($event.target as HTMLInputElement).value">
          <p class="text-[11px] mt-1" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
            Boleh dikosongkan.
          </p>
        </div>

        <!-- Catatan: anggaran berlaku untuk bulan yang sedang dilihat -->
        <p
          v-if="config.kind === 'budget'"
          class="rounded-xl p-3 text-[11px] leading-relaxed"
          :class="ui.isDark ? 'bg-amber-500/10 text-amber-200' : 'bg-amber-50 text-amber-800'">
          Anggaran berlaku untuk {{ budgetMonthLabel }}. Satu kategori hanya
          punya satu anggaran per periode.
        </p>

        <p v-if="error" class="text-xs text-rose-500 font-bold">{{ error }}</p>

        <template #footer>
          <div class="flex items-center gap-3">
            <!--
              Hapus untuk ketiga jenis. Anggaran dulu dikecualikan dari kondisi ini,
              padahal `requestDelete` sudah menanganinya dan backend punya
              `DELETE /budgets/:id` — akibatnya anggaran tidak bisa dihapus sama
              sekali dari aplikasi.
            -->
            <UButton
              v-if="isEditing"
              color="error"
              variant="soft"
              label="Hapus"
              :loading="isDeleting"
              @click="requestDelete" />
            <div class="flex-1" />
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
              :label="isEditing ? 'Simpan' : 'Tambah'"
              @click="save" />
          </div>
        </template>
      </UCard>
    </template>
  </UModal>
</template>

<script setup lang="ts">
import { useUIStore } from '~/stores/ui'
import { useDrawerContext } from '~/composables/drawer/useDrawerContext'
import { useNotifier } from '~/composables/useNotifier'
import { useManualTransaction } from '~/composables/useManualTransaction'
import { applyAmountFormat, formatThousands } from '~/utils/amount'
import {
  currentMonthBounds,
  endOfMonthJakarta,
  startOfMonthJakarta,
  type IMonthBounds,
} from '~/utils/period'
import {
  budgetService,
  fundService,
  goalService,
  type TFundType,
} from '~/services/fund.service'

type TKind = 'fund' | 'budget' | 'goal'

interface IConfig {
  kind: TKind
  noun: string
  eyebrow: string
  icon: string
  amountLabel: string
  dateLabel: string
}

const ui = useUIStore()
const { openContext } = useDrawerContext()
const { notifySuccess, notifyError } = useNotifier()
const { EXPENSE_CATEGORIES } = useManualTransaction()

const isOpen = useState<boolean>('crudModal_isOpen', () => false)
const isSaving = useState<boolean>('crudModal_isSaving', () => false)
const isDeleting = useState<boolean>('crudModal_isDeleting', () => false)
const isDirty = useState<boolean>('crudModal_isDirty', () => false)
const error = ref('')

const editId = ref<string | null>(null)
const config = ref<IConfig>({
  kind: 'fund',
  noun: 'dana',
  eyebrow: 'Dana tujuan',
  icon: 'i-heroicons-banknotes',
  amountLabel: 'Target nominal',
  dateLabel: 'Tanggal target',
})

const form = reactive({
  name: '',
  fundType: 'living' as TFundType,
  category: '',
  amountInput: '',
  dateInput: '',
})

const fundTypes: { value: TFundType; label: string }[] = [
  { value: 'living', label: 'Kebutuhan hidup' },
  { value: 'emergency', label: 'Dana darurat' },
  { value: 'sinking', label: 'Biaya berkala' },
  { value: 'wealth', label: 'Target kekayaan' },
]

const isEditing = computed(() => !!editId.value)

/**
 * Periode anggaran yang sedang dibuat/diubah.
 *
 * Diisi oleh `open()` dari bulan yang sedang dilihat; `null` = bulan berjalan
 * (mis. modal dibuka dari tempat lain).
 */
const budgetBounds = ref<IMonthBounds | null>(null)

/** Label periode untuk catatan di bawah form anggaran. */
const budgetMonthLabel = computed(() => {
  const b = budgetBounds.value
  if (!b) return ''
  // `start` dinyatakan sebagai UTC yang mewakili tengah malam WIB, jadi
  // membacanya dengan zona Asia/Jakarta menghasilkan tanggal 1 yang benar.
  return b.start.toLocaleDateString('id-ID', {
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  })
})

const inputClass = computed(() =>
  ui.isDark
    ? 'bg-slate-800 text-white border-slate-700'
    : 'bg-white text-slate-900 border-gray-200',
)

const amount = computed(() => {
  const digits = form.amountInput.replace(/\D/g, '')
  return digits ? Number(digits) : 0
})

/**
 * Living tidak punya target nominal maupun tenggat.
 *
 * Ia diukur oleh WAKTU (sisa hari sampai gajian) dan nilainya turunan, jadi
 * kedua isian itu hanya akan menghasilkan angka yang tidak dibandingkan dengan
 * apa pun.
 */
const isLivingFund = computed(
  () => config.value.kind === 'fund' && form.fundType === 'living',
)

const categoryLabel = (value: string) =>
  EXPENSE_CATEGORIES.find((c) => c.value === value)?.label ?? value

// Kategori wajib untuk anggaran; nominal wajib untuk anggaran.
const canSave = computed(() => {
  if (isSaving.value) return false
  if (!form.name.trim() && config.value.kind !== 'budget') return false
  if (config.value.kind === 'budget') return !!form.category && amount.value > 0
  return true
})

const emitRefresh = () => {
  const bus = useState<number>('planning_refresh_tick', () => 0)
  bus.value += 1
}

const onAmountInput = (e: Event) => {
  // `applyAmountFormat` memformat elemen input di tempat dan mengembalikan
  // DIGIT murninya.
  //
  // Yang disimpan ke state adalah versi TERFORMAT, bukan digit murni.
  // Sebelumnya `form.amountInput = digits`, sehingga setiap render ulang
  // menulis "1000000" kembali ke input dan menimpa hasil format — persis
  // keluhan "input rupiah belum format 1.000.000". `amount` di bawah sudah
  // membuang non-digit, jadi menyimpan versi terformat tetap aman.
  const digits = applyAmountFormat(e)
  form.amountInput = formatThousands(digits)
  isDirty.value = true
}

const pickCategory = () => {
  isDirty.value = true
  // Tanpa returnTo: pemanggilnya modal, bukan drawer. Picker menggantikan isi
  // drawer lalu drawer tertutup, dan modal di bawahnya tetap terbuka.
  openContext('category-picker', {
    full: true,
    aboveModal: true,
    payload: { pickerType: 'expense' },
    onPick: (value) => {
      form.category = value
    },
  })
}

const open = (
  kind: TKind,
  options: {
    id?: string
    initial?: Partial<typeof form>
    /** Bulan/tahun yang sedang dilihat di layar Anggaran (untuk anggaran). */
    month?: number
    year?: number
  } = {},
) => {
  editId.value = options.id ?? null
  error.value = ''
  isDirty.value = false

  // Periode anggaran mengikuti bulan yang SEDANG DILIHAT, bukan bulan
  // berjalan. Tanpa ini, menekan "Tambah" saat membuka November membuat
  // anggaran untuk Desember — bulan yang sedang tampil di layar tidak
  // pernah tersentuh.
  budgetBounds.value =
    options.month && options.year
      ? {
          year: options.year,
          month: options.month,
          start: startOfMonthJakarta(options.year, options.month),
          end: endOfMonthJakarta(options.year, options.month),
        }
      : currentMonthBounds()

  config.value =
    kind === 'fund'
      ? {
          kind,
          noun: 'dana',
          eyebrow: 'Dana tujuan',
          icon: 'i-heroicons-banknotes',
          amountLabel: 'Target nominal',
          dateLabel: 'Tanggal target',
        }
      : kind === 'budget'
        ? {
            kind,
            noun: 'anggaran',
            eyebrow: 'Batas pengeluaran',
            icon: 'i-heroicons-chart-pie',
            amountLabel: 'Nominal anggaran',
            dateLabel: 'Tanggal',
          }
        : {
            kind,
            noun: 'tujuan',
            eyebrow: 'Tujuan finansial',
            icon: 'i-heroicons-flag',
            amountLabel: 'Target nominal',
            dateLabel: 'Tenggat',
          }

  form.name = options.initial?.name ?? ''
  form.fundType = (options.initial?.fundType as TFundType) ?? 'living'
  form.category = options.initial?.category ?? ''
  // Nilai awal saat EDIT juga diformat: tanpa ini, membuka dana yang sudah punya
  // target menampilkan digit mentah di kolom yang sama.
  form.amountInput = formatThousands(options.initial?.amountInput ?? '')
  form.dateInput = options.initial?.dateInput ?? ''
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
    description: 'Isian yang belum disimpan akan hilang.',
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

const save = async () => {
  error.value = ''
  isSaving.value = true
  try {
    if (config.value.kind === 'fund') {
      const payload = {
        name: form.name.trim(),
        fundType: form.fundType,
        ...(amount.value > 0 ? { targetAmount: amount.value } : {}),
        ...(form.dateInput ? { targetDate: form.dateInput } : {}),
      }
      if (editId.value) await fundService().update(editId.value, payload)
      else await fundService().create(payload)
    } else if (config.value.kind === 'budget') {
      // Periode mengikuti bulan yang sedang dilihat (diisi `open()`), bukan
      // selalu bulan berjalan. Membuka November lalu menekan "Tambah" harusnya
      // menghasilkan anggaran November — bukan melompat ke Desember.
      //
      // Batasnya menurut kalender JAKARTA: `getUTCMonth()` membuat pembuatan
      // pada 00.00–06.59 WIB tanggal 1 terbaca sebagai bulan sebelumnya.
      const { start, end } = budgetBounds.value ?? currentMonthBounds()
      if (editId.value) {
        await budgetService().update(editId.value, { amount: amount.value })
      } else {
        await budgetService().create({
          category: form.category,
          periodStart: start.toISOString(),
          periodEnd: end.toISOString(),
          amount: amount.value,
        })
      }
    } else {
      const payload = {
        name: form.name.trim(),
        ...(amount.value > 0 ? { targetAmount: amount.value } : {}),
        ...(form.dateInput ? { targetDate: form.dateInput } : {}),
      }
      if (editId.value) await goalService().update(editId.value, payload)
      else
        await goalService().create({
          ...payload,
          targetAmount: amount.value,
        })
    }

    notifySuccess(
      isEditing.value ? 'Perubahan disimpan' : 'Berhasil ditambahkan',
      'success',
    )
    emitRefresh()
    close()
  } catch (e: unknown) {
    const err = e as { data?: { message?: string }; message?: string }
    error.value = err?.data?.message ?? 'Gagal menyimpan.'
    notifyError('Gagal menyimpan', 'error')
  } finally {
    isSaving.value = false
  }
}

const requestDelete = () => {
  if (!editId.value) return
  ui.openConfirmModal({
    title: `Hapus ${config.value.noun}?`,
    description: 'Tindakan ini tidak dapat dibatalkan.',
    confirmText: 'Hapus',
    cancelText: 'Batal',
    variant: 'danger',
    icon: 'i-heroicons-trash',
    onConfirm: async () => {
      isDeleting.value = true
      try {
        if (config.value.kind === 'fund') await fundService().remove(editId.value!)
        else if (config.value.kind === 'budget')
          await budgetService().remove(editId.value!)
        else await goalService().remove(editId.value!)

        notifySuccess('Berhasil dihapus', 'success')
        emitRefresh()
        close()
      } catch {
        notifyError('Gagal menghapus', 'error')
      } finally {
        isDeleting.value = false
      }
    },
  })
}

defineExpose({ open })
</script>
