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
            Saldo tidak bisa diubah dari sini. Saldo dihitung server dari saldo
            awal + mutasi; mengubahnya langsung akan membuat angka menyimpang
            dari ledger. Koreksi nominal punya jalurnya sendiri (rekonsiliasi)
            supaya selisihnya tercatat sebagai transaksi adjustment.
          -->
          <div
            class="rounded-xl p-3 text-xl font-bold figure"
            :class="ui.isDark ? 'bg-slate-800/60 text-white' : 'bg-slate-50 text-slate-900'">
            {{ transactionStore.formatIDR(account?.balance) }}
            <p class="text-xs font-normal text-gray-400 mt-1">
              Saldo dihitung dari mutasi. Koreksi lewat penyesuaian saldo.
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

          <div
            class="rounded-xl p-3 text-[11px] leading-relaxed border"
            :class="isDeletable
              ? (ui.isDark ? 'bg-rose-500/10 border-rose-500/30 text-rose-200' : 'bg-rose-50 border-rose-200 text-rose-800')
              : (ui.isDark ? 'bg-slate-800/60 border-slate-700 text-slate-300' : 'bg-slate-50 border-gray-200 text-slate-600')">
            <template v-if="isDeletable">
              Akun ini belum punya transaksi, jadi bisa dihapus permanen.
            </template>
            <template v-else>
              Akun ini sudah punya {{ transactionCount }} transaksi, jadi tidak
              bisa dihapus. Nonaktifkan saja agar riwayatnya tetap utuh.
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
              Hapus hanya untuk akun kosong. Tombolnya dinonaktifkan, bukan
              disembunyikan: user perlu tahu mengapa, dan nonaktifkan adalah
              jalan keluarnya.
            -->
            <button
              type="button"
              class="w-full py-2 rounded-xl text-xs font-bold transition"
              :class="isDeletable
                ? 'text-rose-500 active:scale-[0.99]'
                : (ui.isDark ? 'text-slate-600' : 'text-slate-300')"
              :disabled="!isDeletable || isCreating"
              @click="confirmDelete">
              {{ isDeletable ? 'Hapus akun ini' : 'Hapus tidak tersedia (punya riwayat)' }}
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

const { isCreating } = accountManager

const account = computed<IDataAccount | null>(
  () => bankStore.accounts.find((a) => a.id === accountId.value) ?? null,
)

const transactionCount = computed(() => account.value?.transactionCount ?? 0)

// Akun boleh dihapus hanya bila belum punya riwayat.
const isDeletable = computed(() => !!account.value && transactionCount.value === 0)

const canSave = computed(() => name.value.trim().length > 0)

/** Buka modal untuk satu akun, dengan nilai saat ini sebagai titik awal. */
const open = (id: string) => {
  const found = bankStore.accounts.find((a) => a.id === id)
  if (!found) return

  accountId.value = id
  name.value = found.name
  institution.value = found.institution ?? ''
  active.value = found.isActive !== false
  nameError.value = ''
  isOpen.value = true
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
  if (!account.value || !isDeletable.value) return

  const target = account.value
  ui.openConfirmModal({
    title: 'Hapus akun?',
    description: `Akun "${target.name}" belum punya transaksi. Menghapusnya permanen dan tidak bisa dibatalkan.`,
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
