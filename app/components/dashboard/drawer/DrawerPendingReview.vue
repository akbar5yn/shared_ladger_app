<template>
  <!-- Peninjauan notifikasi (dokumen §4B). Urutannya mengikuti dokumen:
       nominal, merchant, waktu, sumber, akun terdeteksi, koreksi akun,
       kategori (wajib), informasi yang bisa diedit, simpan, abaikan. -->
  <section class="flex flex-col gap-4">
    <div
v-if="!item" class="py-8 text-center text-sm"
      :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
      Notifikasi tidak ditemukan.
    </div>

    <template v-else>
      <!-- Harus jelas bahwa ini BELUM transaksi -->
      <div
        class="rounded-xl p-3 text-[11px] leading-relaxed"
        :class="ui.isDark ? 'bg-amber-500/10 text-amber-200' : 'bg-amber-50 text-amber-800'">
        Notifikasi ini <span class="font-bold">belum menjadi transaksi</span>.
        Saldo akun tidak berubah sampai kamu menekan Simpan.
      </div>

      <!-- 1. Nominal -->
      <div>
        <p
class="text-[10px] uppercase tracking-wider font-bold mb-1"
          :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
          Nominal
        </p>
        <p
class="text-2xl font-black"
          :class="item.amount === null
            ? 'text-slate-400'
            : (isIncome ? 'text-emerald-500' : 'text-rose-500')">
          {{ amountText }}
        </p>
        <p v-if="item.amount === null" class="text-[11px] text-amber-500 mt-1">
          Nominal belum terbaca. Isi manual di bawah.
        </p>
      </div>

      <!-- 2. Merchant / deskripsi -->
      <div>
        <p
class="text-[10px] uppercase tracking-wider font-bold mb-1"
          :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
          Merchant / deskripsi
        </p>
        <p class="text-sm font-bold" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
          {{ item.merchant || item.rawTitle }}
        </p>
        <p
class="text-[11px] mt-0.5 leading-relaxed"
          :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
          {{ item.rawText }}
        </p>
      </div>

      <!-- 3-5. Waktu, sumber, akun terdeteksi -->
      <dl class="flex flex-col gap-2">
        <div class="flex justify-between gap-3 text-sm">
          <dt :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">Waktu</dt>
          <dd class="font-bold" :class="ui.isDark ? 'text-slate-200' : 'text-slate-700'">
            {{ when }}
          </dd>
        </div>
        <div class="flex justify-between gap-3 text-sm">
          <dt :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">Sumber</dt>
          <dd class="font-bold truncate" :class="ui.isDark ? 'text-slate-200' : 'text-slate-700'">
            {{ item.sourceApp || item.sourcePkg }}
          </dd>
        </div>
        <div class="flex justify-between gap-3 text-sm">
          <dt :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">Akun terdeteksi</dt>
          <dd
class="font-bold truncate"
            :class="item.account ? (ui.isDark ? 'text-slate-200' : 'text-slate-700') : 'text-amber-500'">
            {{ item.account?.name ?? 'Belum cocok' }}
          </dd>
        </div>
      </dl>

      <!-- 6. Koreksi akun -->
      <div>
        <p class="text-xs font-bold mb-2" :class="ui.isDark ? 'text-slate-300' : 'text-slate-600'">
          Akun
        </p>
        <button
          type="button"
          class="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border active:scale-[0.99] transition text-left"
          :class="ui.isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-gray-200'"
          @click="pickAccount">
          <span
class="text-sm font-bold truncate"
            :class="ui.isDark ? 'text-white' : 'text-slate-900'">
            {{ item.account?.name ?? 'Pilih akun' }}
          </span>
          <UIcon name="i-heroicons-chevron-right" class="text-slate-400 shrink-0" />
        </button>
      </div>

      <!-- 7. Kategori (WAJIB) -->
      <div>
        <div class="flex items-center justify-between mb-2">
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
          :class="draft.category ? (ui.isDark ? 'text-white' : 'text-slate-900') : 'text-amber-500 font-bold'">
          {{ draft.category || 'Pilih kategori sebelum menyimpan transaksi' }}
        </p>
      </div>

      <!-- 8-9. Informasi yang bisa diedit -->
      <div class="flex flex-col gap-3">
        <div>
          <p class="text-xs font-bold mb-1.5" :class="ui.isDark ? 'text-slate-300' : 'text-slate-600'">
            Judul transaksi
          </p>
          <input
            :value="draft.title"
            type="text"
            class="w-full h-11 px-3 rounded-xl text-sm outline-none border"
            :class="ui.isDark
              ? 'bg-slate-800 text-white border-slate-700'
              : 'bg-white text-slate-900 border-gray-200'"
            @input="updateDraft({ title: ($event.target as HTMLInputElement).value })">
        </div>
        <div>
          <p class="text-xs font-bold mb-1.5" :class="ui.isDark ? 'text-slate-300' : 'text-slate-600'">
            Nominal
          </p>
          <input
            :value="draft.amountInput ? formatThousands(draft.amountInput) : ''"
            inputmode="numeric"
            type="text"
            class="w-full h-11 px-3 rounded-xl text-sm outline-none border"
            :class="ui.isDark
              ? 'bg-slate-800 text-white border-slate-700'
              : 'bg-white text-slate-900 border-gray-200'"
            @input="onAmountChange">
        </div>
      </div>

      <p v-if="error" class="text-xs text-rose-500 font-bold">{{ error }}</p>

      <!-- 10-11. Simpan / abaikan -->
      <div class="flex flex-col gap-2">
        <button
          type="button"
          class="w-full py-2.5 rounded-xl text-sm font-bold active:scale-[0.98] transition disabled:opacity-50"
          :class="ui.isDark ? 'bg-amber-500 text-slate-950' : 'bg-amber-500 text-white'"
          :disabled="!canSave || isSaving"
          @click="save">
          {{ isSaving ? 'Menyimpan…' : 'Simpan sebagai transaksi' }}
        </button>
        <button
          type="button"
          class="w-full py-2 rounded-xl text-sm font-bold text-rose-500 active:scale-95 transition"
          :class="ui.isDark ? 'bg-rose-500/10' : 'bg-rose-50'"
          @click="ignore">
          Abaikan notifikasi
        </button>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { useUIStore } from '~/stores/ui'
import { useTransactionStore } from '~/stores/useTransactionStore'
import { useNotifications } from '~/composables/useNotifications'
import { useDrawerContext } from '~/composables/drawer/useDrawerContext'
import { useDrawerUI } from '~/composables/drawer/useDrawerUI'
import { useNotifier } from '~/composables/useNotifier'
import { formatDate, formatTime } from '~/utils/format-helper'
import { applyAmountFormat, formatThousands } from '~/utils/amount'

const ui = useUIStore()
const transactionStore = useTransactionStore()
const { items, confirm, ignore: ignoreNotification, setAccount, refresh } = useNotifications()
const { payload, openContext, reset: resetDrawerContext } = useDrawerContext()
const { closeDrawer } = useDrawerUI()
const { notifySuccess, notifyError } = useNotifier()

const isSaving = ref(false)
const error = ref('')

// Ambil dari antrean yang sudah dimuat, supaya drawer tidak memicu request
// tambahan setiap kali dibuka.
const item = computed(
  () => items.value.find((i) => i.id === payload.value.pendingNotificationId) ?? null,
)

const isIncome = computed(() => item.value?.direction === 'income')

const when = computed(() => {
  const iso = item.value?.occurredAt ?? item.value?.createdAt
  if (!iso) return '—'
  return `${formatDate(iso)} ${formatTime(iso)}`
})

// Draft disimpan di state bersama, bukan `reactive` lokal.
// Saat user memilih kategori, konteks drawer berganti ke picker sehingga
// komponen ini di-unmount; draft lokal akan hilang dan user kehilangan
// isian yang sudah diketik.
interface PendingDraft {
  id: string
  title: string
  amountInput: string
  category: string
}

const draftState = useState<PendingDraft | null>('pending_review_draft', () => null)

const emptyDraft: PendingDraft = { id: '', title: '', amountInput: '', category: '' }

const draft = computed<PendingDraft>(() => {
  const current = draftState.value
  const target = item.value
  if (!target) return emptyDraft
  // Draft milik notifikasi lain tidak boleh dipakai (mis. dibuka dari baris
  // berbeda) — mulai dari data notifikasi ini.
  if (!current || current.id !== target.id) {
    return {
      id: target.id,
      title: target.merchant || target.rawTitle,
      amountInput: target.amount ? String(target.amount) : '',
      category: target.category ?? '',
    }
  }
  return current
})

// Tulis ke state bersama supaya bertahan melewati picker.
// Basisnya diambil dari state (bukan draft computed) karena saat picker
// terbuka `payload` sudah tidak memuat id notifikasi, sehingga `item` null dan
// draft computed menjadi kosong. Tanpa ini, id ikut hilang dan pilihan
// kategori yang baru diset langsung dibuang.
const updateDraft = (patch: Partial<Omit<PendingDraft, 'id'>>) => {
  const base = draftState.value ?? draft.value
  draftState.value = { ...base, ...patch }
}

// Nominal: tampilkan berformat, simpan digit murni.
const onAmountChange = (event: Event) => {
  updateDraft({ amountInput: applyAmountFormat(event) })
}

// Simpan draft lebih dulu agar id notifikasi tetap tercatat saat konteks
// berganti ke picker. Draft milik notifikasi lain tidak dipakai.
const seedDraft = () => {
  const current = draftState.value
  const targetId = item.value?.id
  if (!targetId) return
  if (!current || current.id !== targetId) {
    draftState.value = { ...draft.value }
  }
}

const amountText = computed(() => {
  const amount = draft.value.amountInput
    ? Number(draft.value.amountInput.replace(/\D/g, ''))
    : item.value?.amount
  if (!amount || amount <= 0) return '—'
  const value = transactionStore.formatIDR(amount)
  return `${isIncome.value ? '+' : '-'}${value}`
})

const amountValue = computed(() =>
  draft.value.amountInput ? Number(draft.value.amountInput.replace(/\D/g, '')) : 0,
)

// Kategori wajib, nominal wajib > 0, akun wajib ada.
const canSave = computed(
  () => !!item.value?.accountId && !!draft.value.category && amountValue.value > 0,
)

const pickAccount = () => {
  const target = item.value
  if (!target) return

  seedDraft()

  // returnTo: setelah memilih, drawer kembali ke peninjauan ini — bukan
  // tertutup. Tanpa ini user harus membuka ulang dan kehilangan konteks.
  openContext('account-picker', {
    full: true,
    payload: { pickerFor: 'pending-review' },
    returnTo: {
      context: 'pending-review',
      payload: { pendingNotificationId: target.id },
    },
    onPick: async (accountId) => {
      try {
        await setAccount(target.id, accountId)
        await refresh()
        notifySuccess('Akun notifikasi diperbarui', 'success')
      } catch {
        notifyError('Gagal mengubah akun notifikasi', 'error')
      }
    },
  })
}

const pickCategory = () => {
  const target = item.value
  if (!target) return

  seedDraft()

  openContext('category-picker', {
    full: true,
    payload: { pickerType: isIncome.value ? 'income' : 'expense' },
    returnTo: {
      context: 'pending-review',
      payload: { pendingNotificationId: target.id },
    },
    onPick: (category) => {
      updateDraft({ category })
    },
  })
}

const save = async () => {
  const target = item.value
  if (!target) return
  if (!draft.value.category) {
    error.value = 'Pilih kategori sebelum menyimpan transaksi'
    return
  }
  if (amountValue.value <= 0) {
    error.value = 'Nominal harus lebih dari nol'
    return
  }

  isSaving.value = true
  error.value = ''
  try {
    await confirm(target.id, {
      category: draft.value.category,
      title: draft.value.title.trim() || undefined,
      amount: amountValue.value,
    })
    // Draft tidak boleh terbawa ke notifikasi berikutnya.
    draftState.value = null
    // Konteks harus ikut direset: kalau tidak, drawer yang dibuka lagi masih
    // menunjuk notifikasi yang baru saja dikonfirmasi dan menampilkan
    // "Notifikasi tidak ditemukan".
    resetDrawerContext()
    notifySuccess('Transaksi tersimpan', 'success')
    closeDrawer()
  } catch (e: unknown) {
    const err = e as { data?: { message?: string }; message?: string }
    error.value = err?.data?.message ?? 'Gagal menyimpan transaksi'
    notifyError('Gagal menyimpan transaksi', 'error')
  } finally {
    isSaving.value = false
  }
}

const ignore = async () => {
  const target = item.value
  if (!target) return
  try {
    await ignoreNotification(target.id)
    draftState.value = null
    resetDrawerContext()
    notifySuccess('Notifikasi diabaikan', 'success')
    closeDrawer()
  } catch {
    notifyError('Gagal mengabaikan notifikasi', 'error')
  }
}
</script>
