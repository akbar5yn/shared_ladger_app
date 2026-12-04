<template>
  <UModal
    v-model:open="isOpen"
    :dismissible="false"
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
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-full flex items-center justify-center bg-amber-500/10 text-amber-500">
                <UIcon name="i-heroicons-pencil-square" class="text-xl" />
              </div>
              <div>
                <h3 class="font-bold" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
                  Kelola akun
                </h3>
                <p class="text-xs font-medium text-gray-400">
                  {{ account?.name ?? 'Akun' }}
                </p>
              </div>
            </div>

            <button
              type="button"
              class="rounded-full bg-gray-200/50 dark:bg-slate-800 w-8 h-8 flex items-center justify-center"
              aria-label="Tutup"
              @click="isOpen = false">
              <UIcon name="i-heroicons-x-mark" class="text-slate-500" />
            </button>
          </div>
        </template>

        <div class="flex flex-col gap-4">
          <!--
            Saldo tidak bisa diubah langsung: saldo dihitung server dari saldo
            awal + mutasi, jadi menulis angka bebas akan membuatnya menyimpang
            dari ledger. Koreksinya lewat penyesuaian, yang mencatat selisih
            sebagai transaksi adjustment — punya jejak, dan tidak mencemari
            laporan pemasukan/pengeluaran.
          -->
          <div
            class="rounded-xl p-3 border"
            :class="ui.isDark ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-gray-200'">
            <div class="flex items-center justify-between gap-3">
              <div class="min-w-0">
                <p class="text-sm font-medium" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
                  Saldo
                </p>
                <p class="text-[11px] text-gray-400">Dihitung dari mutasi</p>
              </div>
              <p class="text-lg font-bold figure" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
                {{ transactionStore.formatIDR(account?.balance) }}
              </p>
            </div>

            <div class="flex gap-2 mt-3">
              <UInput
                v-model="targetBalance" placeholder="Saldo seharusnya"
                inputmode="numeric" class="flex-1 min-w-0"
                :ui="{ base: inputUi }" @input="onBalanceInput" />
              <UButton
                color="warning" label="Terapkan"
                class="px-4 font-bold rounded-xl shrink-0"
                :loading="isCreating" :disabled="!canReconcile"
                @click="applyBalance" />
            </div>

            <p
              v-if="balanceNote"
              class="text-[11px] mt-2 leading-relaxed"
              :class="ui.isDark ? 'text-slate-400' : 'text-gray-500'">
              {{ balanceNote }}
            </p>
          </div>

          <UFormField label="Nama akun" :ui="{ label: labelUi }">
            <UInput
              v-model="name" placeholder="Misal: BCA, Dana, Dompet"
              class="w-full" :ui="{ base: inputUi }" />
          </UFormField>

          <UFormField label="Bank / institusi" :ui="{ label: labelUi }">
            <UInput
              v-model="institution" placeholder="Opsional"
              class="w-full" :ui="{ base: inputUi }" />
          </UFormField>

          <p v-if="nameError" class="text-xs text-rose-500">{{ nameError }}</p>

          <!-- Status akun. Ini jalan keluar untuk akun yang punya riwayat. -->
          <div
            class="flex items-center justify-between gap-3 rounded-xl p-3 border"
            :class="ui.isDark ? 'border-slate-700' : 'border-gray-200'">
            <div class="min-w-0">
              <p class="text-sm font-medium" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
                Akun aktif
              </p>
              <p class="text-[11px] text-gray-400 leading-relaxed">
                Nonaktif menyembunyikan akun dari pilihan tanpa menghapus riwayat.
              </p>
            </div>
            <USwitch v-model="active" />
          </div>

          <!--
            Konsekuensi hapus ditulis apa adanya. Angka transaksinya penting:
            inilah yang ikut terhapus, dan user harus tahu sebelum menekan.
          -->
          <div
            class="rounded-xl p-3 text-[11px] leading-relaxed border"
            :class="hasHistory
              ? (ui.isDark ? 'bg-rose-500/10 border-rose-500/30 text-rose-200' : 'bg-rose-50 border-rose-200 text-rose-800')
              : (ui.isDark ? 'bg-slate-800/60 border-slate-700 text-slate-300' : 'bg-slate-50 border-gray-200 text-slate-600')">
            <template v-if="hasHistory">
              Menghapus akun ini ikut menghapus {{ transactionCount }} transaksi
              beserta riwayatnya. Tidak bisa dibatalkan.
            </template>
            <template v-else>
              Akun ini belum punya transaksi, jadi bisa dihapus permanen.
            </template>
          </div>
        </div>

        <template #footer>
          <div class="flex flex-col gap-2">
            <div class="flex items-center justify-end gap-3">
              <UButton
                color="neutral" variant="ghost" label="Batal"
                :class="ui.isDark ? 'text-slate-400' : 'text-slate-600'"
                @click="isOpen = false" />
              <UButton
                color="warning" label="Simpan" class="px-6 font-bold rounded-xl"
                :loading="isCreating" :disabled="!canSave" @click="save" />
            </div>

            <!--
              Tombol selalu aktif. Yang membatasi adalah konfirmasi di
              belakangnya, yang menyebut jumlah transaksi yang ikut terhapus.
            -->
            <button
              type="button"
              class="w-full py-2 rounded-xl text-xs font-bold transition text-rose-500 active:scale-[0.99] disabled:opacity-40"
              :disabled="isCreating"
              @click="confirmDelete">
              Hapus akun ini
            </button>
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
import { useAccountManager } from '~/composables/useAccountManager'
import { applyAmountFormat, formatThousands, parseAmount } from '~/utils/amount'
import type { IDataAccount } from '~/types/ITransaction'

const ui = useUIStore()
const bankStore = useBankStore()
const transactionStore = useTransactionStore()
const accountManager = useAccountManager()

const isOpen = useState<boolean>('editAccountModal_isOpen', () => false)
const accountId = useState<string>('editAccountModal_accountId', () => '')

const name = ref('')
const institution = ref('')
const active = ref(true)
const nameError = ref('')

// Saldo seharusnya, dalam format ribuan yang diedit user.
const targetBalance = ref('')
// Hasil penyesuaian terakhir; kosong bila belum ada atau belum cocok.
const balanceNote = ref('')

const { isCreating } = accountManager

const account = computed<IDataAccount | null>(
  () => bankStore.accounts.find((a) => a.id === accountId.value) ?? null,
)

const transactionCount = computed(() => account.value?.transactionCount ?? 0)

// Akun dengan riwayat tetap boleh dihapus — konsekuensinya (riwayat ikut
// terhapus) yang disebut di dialog konfirmasi.
const hasHistory = computed(() => transactionCount.value > 0)

const canSave = computed(() => name.value.trim().length > 0)

/**
 * Boleh diterapkan bila kolomnya terisi dan angkanya berbeda dari saldo
 * sekarang.
 *
 * Nol SAH sebagai tujuan — akun memang bisa kosong. Karena `parseAmount('')`
 * juga menghasilkan 0, kolom kosong harus dibedakan dari kolom berisi "0"
 * lewat string aslinya, bukan lewat hasilnya.
 */
const canReconcile = computed(() => {
  const raw = targetBalance.value.trim()
  if (!raw) return false
  return parseAmount(raw) !== account.value?.balance
})

/** Buka modal untuk satu akun, dengan nilai saat ini sebagai titik awal. */
const open = (id: string) => {
  const found = bankStore.accounts.find((a) => a.id === id)
  if (!found) return

  accountId.value = id
  name.value = found.name
  institution.value = found.institution ?? ''
  active.value = found.isActive !== false
  nameError.value = ''
  targetBalance.value = ''
  balanceNote.value = ''
  isOpen.value = true
}

const onBalanceInput = (event: Event) => {
  targetBalance.value = formatThousands(applyAmountFormat(event))
}

/**
 * Samakan saldo dengan kenyataan.
 *
 * Server mencatat selisihnya sebagai transaksi adjustment, jadi angkanya
 * berubah punya jejak dan tidak masuk hitungan pemasukan/pengeluaran.
 */
const applyBalance = async () => {
  if (!account.value || !canReconcile.value) return

  const target = account.value
  const delta = await accountManager.reconcile(
    target.id,
    parseAmount(targetBalance.value),
  )

  if (delta === null) return

  balanceNote.value =
    delta === 0
      ? 'Saldo sudah cocok, tidak ada yang berubah.'
      : `Selisih ${transactionStore.formatIDR(Math.abs(delta))} dicatat sebagai penyesuaian saldo.`
  targetBalance.value = ''
}

const save = async () => {
  if (!account.value || !canSave.value) return

  nameError.value = ''
  const ok = await accountManager.updateMeta(account.value.id, {
    name: name.value.trim(),
    institution: institution.value.trim(),
  })

  // Nama unik per user ditegakkan server; kegagalan nama sudah diberi pesan
  // umum oleh updateMeta, dan field ini yang perlu diperbaiki dulu.
  if (!ok) {
    nameError.value = 'Periksa lagi nama akun (harus unik dan tidak kosong).'
    return
  }

  if (active.value !== (account.value.isActive !== false)) {
    await accountManager.setActive(account.value.id, active.value)
  }

  isOpen.value = false
}

const confirmDelete = () => {
  if (!account.value) return

  const target = account.value
  const count = transactionCount.value

  ui.openConfirmModal({
    title: 'Hapus akun?',
    description:
      count > 0
        ? `Akun "${target.name}" beserta ${count} transaksi akan dihapus permanen. Tidak bisa dibatalkan.`
        : `Akun "${target.name}" belum punya transaksi. Menghapusnya permanen dan tidak bisa dibatalkan.`,
    confirmText: 'Hapus',
    cancelText: 'Batal',
    variant: 'danger',
    icon: 'i-heroicons-trash',
    onConfirm: async () => {
      const ok = await accountManager.removeAccount(target.id)
      if (ok) isOpen.value = false
    },
  })
}

defineExpose({ open })

const labelUi = computed(
  () => `font-bold text-xs ${ui.isDark ? 'text-slate-300' : 'text-slate-600'}`,
)

const inputUi = computed(
  () =>
    `h-11 rounded-xl text-sm border ${ui.isDark ? 'bg-slate-800 text-white border-slate-700' : 'bg-white text-slate-900 border-gray-200'} focus:ring-0 focus-visible:ring-0`,
)
</script>
