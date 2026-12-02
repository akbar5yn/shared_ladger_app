<template>
    <UModal
        v-model:open="isOpen"
        :dismissible="false"
        :ui="{
            /* Tinggi dibatasi dan isi yang scroll — pola yang sama dengan modal
               transaksi. Sebelumnya konten dibiarkan tumbuh tanpa batas, jadi
               daftar aplikasi dan form di bawahnya tidak bisa dijangkau. */
            overlay: 'z-[440]',
            content: 'w-[92vw] sm:max-w-md mx-auto rounded-[28px] overflow-hidden max-h-[85dvh] flex flex-col z-[445]',
        }">
        <template #content>
            <UCard
                :ui="{
                    root: 'border-none shadow-2xl flex flex-col min-h-0 ' + (ui.isDark ? 'bg-slate-900' : 'bg-white'),
                    header: 'px-6 py-5 border-b shrink-0 ' + (ui.isDark ? 'bg-slate-800/40 border-slate-800' : 'bg-gray-50 border-gray-100'),
                    body: 'p-5 overflow-y-auto min-h-0',
                    footer: 'px-6 py-4 border-none shrink-0 ' + (ui.isDark ? 'bg-slate-800/40' : 'bg-gray-50'),
                }">
                <template #header>
                    <div class="flex items-center justify-between">
                        <div class="flex items-center gap-3">
                            <div class="w-10 h-10 rounded-full flex items-center justify-center bg-amber-500/10 text-amber-500">
                                <UIcon name="i-heroicons-credit-card" class="text-xl" />
                            </div>
                            <div>
                                <h3 class="font-bold" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
                                    Tambah Akun
                                </h3>
                                <p class="text-xs font-medium text-gray-400">
                                    Pilih aplikasi bank yang kamu pakai
                                </p>
                            </div>
                        </div>
                        <UButton
                            color="neutral" variant="ghost" icon="i-heroicons-x-mark"
                            class="rounded-full bg-gray-200/50 dark:bg-slate-800"
                            aria-label="Tutup"
                            @click="accountManager.close()" />
                    </div>
                </template>

                <div class="flex flex-col gap-4">
                    <p class="text-xs leading-relaxed" :class="ui.isDark ? 'text-slate-400' : 'text-gray-500'">
                        Daftar ini mengikuti aplikasi bank yang terpasang di perangkat
                        dan yang didukung Ledger.
                    </p>

                    <!--
                      SATU daftar aplikasi, bukan "daftar bank" + "pilih aplikasi"
                      terpisah.

                      Tiap baris adalah APLIKASI (bukan bank), karena satu bank
                      bisa punya beberapa aplikasi — BCA mobile dan Blu by BCA
                      Digital adalah rekening berbeda.

                      Statusnya satu sumbu: sudah tertaut atau belum. Sebelumnya
                      ada tiga label bercampur (Terpasang / Sudah ada / Buat)
                      yang mencampur fakta perangkat dengan fakta data.
                    -->
                    <ul class="flex flex-col gap-2">
                        <li v-for="app in options" :key="app.packageName">
                            <div class="app-row" :class="{ 'is-linked': app.linked }">
                                <span class="app-mark" :class="{ 'is-on': app.linked }">
                                    <UIcon :name="app.linked ? 'i-heroicons-check' : 'i-heroicons-device-phone-mobile'" class="text-[16px]" />
                                </span>

                                <span class="app-body">
                                    <span class="app-name">{{ app.label }}</span>
                                    <span class="app-meta">
                                        <template v-if="app.linked">Tertaut ke {{ app.accountName }}</template>
                                        <template v-else>{{ app.packageName }}</template>
                                    </span>
                                </span>

                                <!--
                                  Aksi tunggal per baris. Tertaut = ceklis, tidak
                                  ada tombol. Belum tertaut = tombol Tautkan yang
                                  membuka form pembuatan akun.
                                -->
                                <span v-if="app.linked" class="app-done">Tertaut</span>
                                <button
                                    v-else
                                    type="button"
                                    class="app-link press"
                                    :disabled="isCreating"
                                    @click="startCreate(app)">
                                    Tautkan
                                </button>
                            </div>
                        </li>
                    </ul>

                    <!--
                      Form pembuatan: muncul setelah aplikasi dipilih, dengan nama
                      yang sudah terisi dari label aplikasi. Nama masih bisa
                      diubah (mis. "Blu BCA" → "Tabungan Blu").
                    -->
                    <div v-if="draft" class="draft">
                        <p class="draft-title">Buat akun untuk {{ draft.app.label }}</p>

                        <UInput
                            v-model="draft.name" placeholder="Nama akun" icon="i-heroicons-pencil-square"
                            class="w-full" :ui="{ base: inputUi }" />

                        <UInput
                            v-model="draft.openingBalance" placeholder="Saldo awal (opsional)"
                            inputmode="numeric" icon="i-heroicons-banknotes"
                            class="w-full" :ui="{ base: inputUi }"
                            @input="onDraftBalanceInput" />

                        <div class="flex items-center gap-2">
                            <UButton
                                color="warning" label="Buat akun" :loading="isCreating"
                                :disabled="!draft.name.trim()" class="rounded-xl font-bold flex-1"
                                @click="confirmCreate" />
                            <UButton
                                color="neutral" variant="ghost" label="Batal"
                                :class="ui.isDark ? 'text-slate-400' : 'text-slate-600'"
                                @click="draft = null" />
                        </div>
                    </div>

                    <div class="border-t pt-3" :class="ui.isDark ? 'border-slate-700' : 'border-gray-200'">
                        <p class="text-[11px] font-medium mb-2" :class="ui.isDark ? 'text-slate-400' : 'text-gray-500'">
                            Akun lain (Dana, Gopay, tunai)
                        </p>
                        <div class="flex flex-col gap-2">
                            <UInput
                                v-model="customName" placeholder="Nama akun, mis. Dana"
                                icon="i-heroicons-pencil-square"
                                class="w-full" :ui="{ base: inputUi }" />
                            <UInput
                                v-model="customOpeningBalance" placeholder="Saldo awal (opsional)"
                                inputmode="numeric" icon="i-heroicons-banknotes"
                                class="w-full" :ui="{ base: inputUi }"
                                @input="onCustomBalanceInput" />
                            <UButton
                                color="neutral" variant="soft" label="Buat akun lain" :loading="isCreating"
                                :disabled="!customName.trim()" class="rounded-xl font-bold"
                                block @click="createCustom" />
                        </div>
                    </div>
                </div>

                <template #footer>
                    <div class="flex items-center justify-between gap-3">
                        <p class="text-[11px]" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
                            {{ bankStore.accounts.length }} akun
                        </p>
                        <UButton
                            color="neutral" variant="ghost" label="Selesai"
                            :class="ui.isDark ? 'text-slate-300' : 'text-slate-600'"
                            @click="accountManager.close()" />
                    </div>
                </template>
            </UCard>
        </template>
    </UModal>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useUIStore } from '~/stores/ui'
import { useBankStore } from '~/stores/banks'
import { useAccountManager } from '~/composables/useAccountManager'
import { useNotificationSources } from '~/composables/useNotificationSources'
import { suggestedAccountName, type IBankAppOption } from '~/composables/bankAppOptions'
import { applyAmountFormat, formatThousands, parseAmount } from '~/utils/amount'

const ui = useUIStore()
const bankStore = useBankStore()
const accountManager = useAccountManager()
// Destructuring di top-level supaya ref (isOpen/isCreating) auto-unwrap di template
const { isOpen, isCreating } = accountManager

const customName = ref('')
const customOpeningBalance = ref('')

/** Aplikasi yang sedang dibuatkan akun. */
const draft = ref<{ app: IBankAppOption; name: string; openingBalance: string } | null>(null)

const { refresh: refreshSources, appOptions, setMapping } = useNotificationSources()

/**
 * Daftar aplikasi untuk ditampilkan.
 *
 * `appOptions` menggabungkan aplikasi terpasang dengan yang didukung, lalu
 * menandai mana yang sudah punya akun. `hasAccount` inilah yang membuat baris
 * tidak bisa ditekan dua kali.
 */
const options = computed(() => appOptions(bankStore.accounts ?? []))

watch(isOpen, (open) => {
    if (!open) return
    draft.value = null
    customName.value = ''
    customOpeningBalance.value = ''
    void refreshSources()
})

const inputUi =
    'h-10 rounded-xl text-sm border ' +
    (ui.isDark
        ? 'bg-slate-800 text-white border-slate-700'
        : 'bg-white text-slate-900 border-gray-200')

const onDraftBalanceInput = (event: Event) => {
    if (draft.value) {
        draft.value.openingBalance = formatThousands(applyAmountFormat(event))
    }
}

const onCustomBalanceInput = (event: Event) => {
    customOpeningBalance.value = formatThousands(applyAmountFormat(event))
}

/** Buka form untuk satu aplikasi, dengan nama yang sudah disarankan. */
const startCreate = (app: IBankAppOption) => {
    draft.value = {
        app,
        name: suggestedAccountName(app.label),
        openingBalance: '',
    }
}

/**
 * Buat akun untuk aplikasi yang dipilih, lalu petakan aplikasinya sekaligus.
 *
 * Pemetaan butuh id akun, jadi harus setelah createOne selesai. Kalau pemetaan
 * gagal, akun sudah terlanjur jadi — user diberi tahu, bukan dibiarkan
 * mengira semuanya berhasil.
 */
const confirmCreate = async () => {
    if (!draft.value) return

    const name = draft.value.name.trim()
    if (!name) return

    const balance = parseAmount(draft.value.openingBalance)
    const packageName = draft.value.app.packageName

    await accountManager.createOne(name, {
        openingBalance: balance > 0 ? balance : undefined,
    })

    const created = bankStore.accounts.find(
        (a) => a.name.toLowerCase() === name.toLowerCase(),
    )

    draft.value = null

    if (created) {
        try {
            await setMapping(packageName, created.id)
        } catch (e) {
            console.error('Gagal memetakan aplikasi', e)
        }
    }

    await refreshSources()
}

const createCustom = async () => {
    const name = customName.value.trim()
    if (!name) return

    const openingBalance = parseAmount(customOpeningBalance.value)

    await accountManager.createOne(name, {
        openingBalance: openingBalance > 0 ? openingBalance : undefined,
    })

    customName.value = ''
    customOpeningBalance.value = ''
}
</script>

<style scoped lang="scss">
/* Satu baris per aplikasi. Satu ikon, satu label, satu aksi. */
.app-row {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px;
    text-align: start;
    border-radius: 12px;
    border: 1px solid var(--line);
    background: var(--surface);
}

.app-row.is-linked {
    opacity: 0.7;
}

/* Aksi per baris: satu tombol, bukan seluruh baris bisa ditekan. */
.app-link {
    flex-shrink: 0;
    padding: 6px 12px;
    border-radius: 8px;
    background: var(--accent-fill);
    color: var(--accent-ink);
    font-size: 12px;
    font-weight: 600;
    line-height: 20px;
    white-space: nowrap;
}

.app-done {
    flex-shrink: 0;
    font-size: 12px;
    font-weight: 500;
    line-height: 20px;
    color: var(--pos);
    white-space: nowrap;
}

.app-mark {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    flex-shrink: 0;
    border-radius: 8px;
    background: var(--raised);
    color: var(--ink-2);
}

.app-body {
    display: flex;
    flex-direction: column;
    gap: 0;
    min-width: 0;
    flex: 1;
}

.app-name {
    font-size: 14px;
    font-weight: 500;
    line-height: 20px;
    color: var(--ink);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.app-meta {
    font-size: 11px;
    font-weight: 400;
    line-height: 16px;
    color: var(--ink-3);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.app-mark.is-on {
    background: var(--accent-fill);
    color: var(--accent-ink);
}

.draft {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px;
    border-radius: 12px;
    background: var(--raised);
}

.draft-title {
    font-size: 12px;
    font-weight: 500;
    line-height: 16px;
    color: var(--ink-2);
}
</style>
