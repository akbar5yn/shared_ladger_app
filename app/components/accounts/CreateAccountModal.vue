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

                <!--
                  SATU form untuk dua jalur.

                  Sebelumnya ada dua form yang hampir identik — satu untuk
                  aplikasi terpilih, satu untuk "akun lain" — masing-masing
                  berisi nama lalu saldo awal. Dua form sejajar membuat user
                  tidak tahu mana yang dipakai, dan keduanya punya kolom yang
                  sama persis. Sekarang hanya ada satu; "akun lain" cukup
                  membuka form yang sama tanpa nama terisi.
                -->
                <div class="flex flex-col gap-4">
                    <!-- Pencarian: menanya perangkat SEKARANG, bukan membaca
                         daftar tersimpan. Ini jalan keluarnya untuk aplikasi
                         yang terpasang tapi deteksinya kelihatan basi. -->
                    <UInput
                        v-model="query" placeholder="Cari aplikasi"
                        icon="i-heroicons-magnifying-glass"
                        class="w-full" :ui="{ base: inputUi }" />

                    <p v-if="canDetectInstalled" class="text-xs leading-relaxed -mt-2" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
                        Daftar mengikuti aplikasi yang terpasang di perangkat
                    </p>

                    <!--
                      Daftar = CERMIN APLIKASI TERPASANG. Kalau aplikasi banknya
                      dihapus dari HP, barisnya hilang. Menyambungkan notifikasi
                      adalah urusan Pengaturan dan tidak mengubah daftar ini.
                    -->
                    <ul v-if="rows.length" class="flex flex-col gap-2">
                        <li v-for="app in rows" :key="app.packageName">
                            <div class="app-row" :class="{ 'is-linked': app.hasAccount }">
                                <span class="app-mark" :class="{ 'is-on': app.hasAccount }">
                                    <UIcon :name="app.hasAccount ? 'i-heroicons-check' : 'i-heroicons-device-phone-mobile'" class="text-[16px]" />
                                </span>

                                <span class="app-body">
                                    <span class="app-name">{{ app.label }}</span>
                                    <span class="app-meta">
                                        {{ app.hasAccount ? app.accountName : app.packageName }}
                                    </span>
                                </span>

                                <span v-if="app.hasAccount" class="app-done">Sudah ada</span>
                                <button
                                    v-else
                                    type="button"
                                    class="app-link press"
                                    :disabled="isCreating"
                                    @click="startCreate(app)">
                                    Buat akun
                                </button>
                            </div>
                        </li>
                    </ul>

                    <p v-else-if="!query.trim() && canDetectInstalled" class="text-xs leading-relaxed" :class="ui.isDark ? 'text-slate-400' : 'text-gray-500'">
                        Tidak ada aplikasi bank yang terpasang di perangkat ini
                    </p>
                    <p v-else-if="!query.trim()" class="text-xs leading-relaxed" :class="ui.isDark ? 'text-slate-400' : 'text-gray-500'">
                        Deteksi aplikasi hanya tersedia di aplikasi Android
                    </p>

                    <!--
                      Form bersama. Judulnya menyebut jalurnya supaya jelas
                      sedang membuat apa.
                    -->
                    <div v-if="draft" class="draft">
                        <p class="draft-title">
                            {{ draft.app ? `Buat akun untuk ${draft.app.label}` : 'Akun baru' }}
                        </p>

                        <UInput
                            v-model="draft.name" placeholder="Nama akun" icon="i-heroicons-pencil-square"
                            class="w-full" :ui="{ base: inputUi }" />

                        <UInput
                            v-model="draft.openingBalance" placeholder="Saldo awal (opsional)"
                            inputmode="numeric" icon="i-heroicons-banknotes"
                            class="w-full" :ui="{ base: inputUi }"
                            @input="onBalanceInput" />

                        <p v-if="formError" class="text-[11px] leading-relaxed text-rose-500">
                            {{ formError }}
                        </p>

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

                    <!-- Jalur kedua, sengaja tenang: satu baris, bukan form
                         kedua yang berdiri sejajar dengan daftar. -->
                    <div v-else class="border-t pt-3" :class="ui.isDark ? 'border-slate-700' : 'border-gray-200'">
                        <button
                            type="button"
                            class="other-link press"
                            :disabled="isCreating"
                            @click="startCustom">
                            <UIcon name="i-heroicons-plus" class="text-[16px]" />
                            <span>Akun lain</span>
                            <span class="other-hint">Dana, Gopay, tunai</span>
                        </button>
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
import { sourceBank, sourceLabel } from '../../../constant/package.helper'
import type { IInstalledApp } from '~/services/installedApps'

const ui = useUIStore()
const bankStore = useBankStore()
const accountManager = useAccountManager()
// Destructuring di top-level supaya ref (isOpen/isCreating) auto-unwrap di template
const { isOpen, isCreating } = accountManager

/** Kata kunci pencarian aplikasi. */
const query = ref('')

/** Hasil pencarian yang belum ada di daftar utama (deteksinya tadi basi). */
const extra = ref<IInstalledApp[]>([])

/** Galat pembuatan akun terakhir; dikosongkan tiap kali form dibuka. */
const formError = ref('')

/**
 * SATU form untuk dua jalur.
 *
 * `app` null berarti jalur "akun lain" (Dana, Gopay, tunai) — tidak ada nama
 * yang disarankan. Sebelumnya jalur ini berupa form terpisah dengan field yang
 * sama persis, sehingga layar menampilkan dua form sejajar.
 */
const draft = ref<{ app: IBankAppOption | null; name: string; openingBalance: string } | null>(null)

const {
    refresh: refreshSources,
    searchInstalled,
    installedApps,
    canDetectInstalled,
    mappings,
} = useNotificationSources()

/**
 * Daftar yang ditampilkan = aplikasi TERPASANG di perangkat.
 *
 * `hasAccount` hanya menandai akunnya sudah dibuat atau belum. Penyambungan
 * notifikasi tidak ikut menentukan isi daftar, jadi melepas sambungan di
 * Pengaturan tidak membuat baris/akun hilang dari sini.
 */
const installedOptions = computed(() => installedApps(bankStore.accounts ?? []))

/**
 * Baris yang tampil.
 *
 * Tanpa kata kunci: semua aplikasi terpasang. Dengan kata kunci: hasil saring
 * dari daftar utama, DITAMBAH hasil pencarian langsung ke perangkat yang belum
 * ada di daftar — inilah yang membuat aplikasi terpasang tetap bisa ditemukan
 * walau deteksi awalnya terlewat.
 */
const rows = computed<IBankAppOption[]>(() => {
    const q = query.value.trim().toLowerCase()
    const base = q
        ? installedOptions.value.filter(
              (a) =>
                  a.label.toLowerCase().includes(q) ||
                  a.packageName.toLowerCase().includes(q),
          )
        : installedOptions.value

    const known = new Set(base.map((a) => a.packageName))

    const found = extra.value
        .filter((d) => !known.has(d.packageName))
        .map((device) => {
            const label = device.label || sourceLabel(device.packageName)
            const mapping = mappings.value.find((m) => m.sourcePkg === device.packageName)
            const match = (bankStore.accounts ?? []).find((a) =>
                accountMatches(a.name, label),
            )

            return {
                packageName: device.packageName,
                label,
                installed: true,
                mappedTo: mapping?.account?.name ?? null,
                conflict: false,
                bank: sourceBank(device.packageName) ?? '',
                hasAccount: !!match,
                accountName: match?.name ?? null,
                connectedTo: mapping?.account?.name ?? null,
            } satisfies IBankAppOption
        })

    return [...base, ...found]
})

// Cocokkan nama akun dengan label aplikasi, dipakai untuk baris hasil pencarian.
const accountMatches = (accountName: string, label: string): boolean => {
    const a = accountName.trim().toLowerCase()
    const b = suggestedAccountName(label).toLowerCase()
    if (!a || !b) return false
    if (a === b) return true
    if (Math.min(a.length, b.length) < 3) return false
    return a.includes(b) || b.includes(a)
}

watch(isOpen, (open) => {
    if (!open) return
    draft.value = null
    query.value = ''
    extra.value = []
    formError.value = ''
    void refreshSources()
})

// Tanya perangkat saat user mengetik. Debounce ringan supaya tidak menembak
// plugin setiap karakter.
let searchTimer: ReturnType<typeof setTimeout> | null = null
watch(query, (q) => {
    if (searchTimer) clearTimeout(searchTimer)
    if (!q.trim()) {
        extra.value = []
        return
    }
    searchTimer = setTimeout(async () => {
        const found = await searchInstalled(q)
        extra.value = found
    }, 250)
})

onUnmounted(() => {
    if (searchTimer) clearTimeout(searchTimer)
})

const inputUi =
    'h-10 rounded-xl text-sm border ' +
    (ui.isDark
        ? 'bg-slate-800 text-white border-slate-700'
        : 'bg-white text-slate-900 border-gray-200')

const onBalanceInput = (event: Event) => {
    if (draft.value) {
        draft.value.openingBalance = formatThousands(applyAmountFormat(event))
    }
}

/** Buka form untuk satu aplikasi, dengan nama yang sudah disarankan. */
const startCreate = (app: IBankAppOption) => {
    formError.value = ''
    draft.value = {
        app,
        name: suggestedAccountName(app.label),
        openingBalance: '',
    }
}

/** Buka form yang sama tanpa aplikasi — jalur "akun lain". */
const startCustom = () => {
    formError.value = ''
    draft.value = { app: null, name: '', openingBalance: '' }
}

/**
 * Buat akun.
 *
 * TIDAK menyambungkan notifikasi: penyambungan urusan Pengaturan, supaya
 * melepas sambungan di sana tidak mengubah daftar ini.
 *
 * Kegagalan TIDAK ditelan. Sebelumnya semua error di-catch tanpa pesan, lalu
 * kolom nama dikosongkan — user melihat form terbersihkan dan mengira
 * pembuatannya berhasil (atau mengira kolom saldo yang kurang).
 */
const confirmCreate = async () => {
    if (!draft.value) return

    const name = draft.value.name.trim()
    if (!name) return

    const balance = parseAmount(draft.value.openingBalance)
    const openingBalance = balance > 0 ? balance : undefined

    const ok = await accountManager.createOne(name, { openingBalance })

    if (!ok) {
        // Form dan kolomnya dibiarkan apa adanya supaya bisa langsung diperbaiki.
        formError.value = 'Akun gagal dibuat. Periksa nama — nama yang sama sudah dipakai.'
        return
    }

    draft.value = null
    formError.value = ''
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

.app-mark.is-on {
    background: var(--accent-fill);
    color: var(--accent-ink);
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

/* Form bersama. Satu panel, dipakai kedua jalur. */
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

/* Jalur kedua: satu baris tenang, bukan form kedua. */
.other-link {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 0;
    text-align: start;
    color: var(--ink-2);
    font-size: 13px;
    font-weight: 500;
    line-height: 20px;
}

.other-hint {
    margin-left: auto;
    font-size: 11px;
    font-weight: 400;
    color: var(--ink-3);
}
</style>
