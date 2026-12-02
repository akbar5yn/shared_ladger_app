<template>
    <UModal
v-model:open="isOpen" :dismissible="false" :ui="{
        overlay: 'z-[440]',
        content: 'w-[92vw] sm:max-w-md mx-auto rounded-[28px] overflow-hidden z-[445]',
    }">
        <template #content>
            <UCard
:ui="{
                root: `border-none shadow-2xl ${ui.isDark ? 'bg-slate-900' : 'bg-white'}`,
                header: `px-6 py-5 border-b ${ui.isDark
                    ? 'bg-slate-800/40 border-slate-800'
                    : 'bg-gray-50 border-gray-100'
                    }`,
                body: 'p-5',
                footer: `px-6 py-4 border-none ${ui.isDark ? 'bg-slate-800/40' : 'bg-gray-50'
                    }`,
            }">
                <template #header>
                    <div class="flex items-center justify-between">
                        <div class="flex items-center gap-3">
                            <div
                                class="w-10 h-10 rounded-full flex items-center justify-center bg-amber-500/10 text-amber-500">
                                <UIcon name="i-heroicons-credit-card" class="text-xl" />
                            </div>
                            <div>
                                <h3 class="font-bold" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
                                    Buat Akun Dompet
                                </h3>
                                <p class="text-xs font-medium text-gray-400">
                                    Pilih bank / dompet digital
                                </p>
                            </div>
                        </div>
                        <UButton
color="neutral" variant="ghost" icon="i-heroicons-x-mark"
                            class="rounded-full bg-gray-200/50 dark:bg-slate-800" @click="accountManager.close()" />
                    </div>
                </template>

                <div class="flex flex-col gap-3">
                    <p class="text-xs text-gray-500 dark:text-slate-400">
                        Pilih dompet yang ingin kamu hubungkan. Akun yang sudah dibuat akan otomatis
                        menangkap notifikasi transaksi dari aplikasi terkait.
                    </p>

                    <button
v-for="bank in accountManager.SUPPORTED_BANKS" :key="bank.name" type="button"
                        class="w-full flex items-center justify-between gap-3 p-4 rounded-2xl border transition active:scale-[0.98]"
                        :class="[
                            accountManager.isCreated(bank.name)
                                ? (ui.isDark ? 'bg-slate-800/40 border-slate-700' : 'bg-slate-50 border-gray-200')
                                : 'border-amber-300 dark:border-amber-500/40 hover:border-amber-400 bg-amber-50/40 dark:bg-amber-500/5'
                        ]" :disabled="accountManager.isCreated(bank.name)"
                        @click="accountManager.createOne(bank.name)">
                        <span class="flex items-center gap-3">
                            <UIcon
:name="bank.icon" class="text-xl"
                                :class="ui.isDark ? 'text-white' : 'text-slate-800'" />
                            <span class="font-bold" :class="ui.isDark ? 'text-white' : 'text-slate-900'">{{ bank.label
                            }}</span>
                        </span>

                        <span
v-if="accountManager.isCreated(bank.name)"
                            class="text-[11px] font-bold text-emerald-500 flex items-center gap-1">
                            <UIcon name="i-heroicons-check-circle" class="text-base" /> Aktif
                        </span>
                        <UButton
v-else size="xs" color="warning" label="Buat" :loading="isCreating"
                            class="rounded-xl font-bold" @click.stop="accountManager.createOne(bank.name)" />
                    </button>

                    <div
                        class="mt-1 pt-3 border-t border-dashed border-slate-200 dark:border-slate-700 flex flex-col gap-2">
                        <p class="text-[11px] font-medium text-slate-400">
                            Akun Lainnya (Dana, Gopay, dll)
                        </p>
                        <div class="flex items-center gap-2">
                            <UInput
v-model="customName" placeholder="Misal: Dana, Gopay, OVO"
                                icon="i-heroicons-pencil-square" :ui="{
                                    base: `h-10 rounded-xl text-md border border-gray-800 focus:border-gray-500 ring-0 focus:ring-0 transition-all focus-visible:ring-0 ${ui.isDark ? 'bg-slate-800 text-white' : 'bg-white text-slate-900'
                                        }`,
                                }" class="flex-1" @keyup.enter="createCustom" />
                        </div>

                        <!-- Saldo awal: penting agar angka dasar tidak mulai dari 0
                             dan net worth bisa diukur (skill-ladger.md §3). -->
                        <UInput
v-model="customOpeningBalance" placeholder="Saldo awal (opsional), mis. 500.000"
                            inputmode="numeric" icon="i-heroicons-banknotes" :ui="{
                                base: `h-10 rounded-xl text-md border border-gray-800 focus:border-gray-500 ring-0 focus:ring-0 transition-all focus-visible:ring-0 ${ui.isDark ? 'bg-slate-800 text-white' : 'bg-white text-slate-900'
                                    }`,
                            }" class="w-full" @input="onOpeningBalanceInput" />

                        <UButton
color="warning" label="Buat Akun" :loading="isCreating" :disabled="!customName.trim()"
                            class="rounded-xl font-bold h-10" block @click="createCustom" />

                        <!--
                          Pilih aplikasi yang mengirim notifikasi untuk akun ini.

                          Sebelumnya pemetaan hanya bisa diatur di Pengaturan,
                          setelah akun dibuat — dan karena satu bank bisa punya
                          beberapa aplikasi (BCA mobile vs Blu), pemetaan
                          otomatis dari nama akun justru berisiko salah.

                          Aplikasi terpilih disimpan SETELAH akun berhasil
                          dibuat, karena pemetaan butuh id akun.
                        -->
                        <SourcePicker
                            v-model="selectedSources"
                            :options="sourceOptions"
                            :is-loading="sourcesLoading"
                            :can-detect-installed="canDetectInstalled"
                        />

                        <p class="text-[11px] text-slate-400 leading-relaxed">
                            Akun tanpa aplikasi terpilih tetap bisa dibuat, tetapi
                            notifikasinya tidak akan otomatis masuk ke akun ini.
                        </p>
                    </div>
                </div>

                <template #footer>
                    <div class="flex items-center justify-between gap-3">
                        <p class="text-[10px] text-gray-400">
                            {{ bankStore.accounts.length }} akun aktif
                        </p>
                        <UButton
color="neutral" variant="ghost" label="Selesai"
                            :class="ui.isDark ? 'text-slate-300' : 'text-slate-600'" @click="accountManager.close()" />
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
import { applyAmountFormat, formatThousands, parseAmount } from '~/utils/amount'
import SourcePicker from './SourcePicker.vue'

const ui = useUIStore()
const bankStore = useBankStore()
const accountManager = useAccountManager()
// Destructuring di top-level supaya ref (isOpen/isCreating) auto-unwrap di template
const { isOpen, isCreating } = accountManager

const customName = ref('')
const customOpeningBalance = ref('')
const selectedSources = ref<string[]>([])

/**
 * Daftar aplikasi untuk dipilih.
 *
 * `optionsFor('')` dipakai sebelum akun ada: semua pilihan muncul, dan
 * aplikasi yang sudah menunjuk akun lain ditandai konflik (tidak bisa dipilih).
 */
const {
  isLoading: sourcesLoading,
  canDetectInstalled,
  refresh: refreshSources,
  optionsFor,
  setMappings,
} = useNotificationSources()

const sourceOptions = computed(() => optionsFor(''))

// Muat sekali saat modal dibuka: daftar aplikasi terpasang tidak berubah
// selama modal terbuka.
watch(isOpen, (open) => {
    if (open) void refreshSources()
})

// Format ribuan saat mengetik, model menyimpan string berformat (parseAmount
// yang membacanya jadi angka). Helper bersama agar tidak berbeda dari input
// nominal lain.
const onOpeningBalanceInput = (event: Event) => {
    customOpeningBalance.value = formatThousands(applyAmountFormat(event))
}

const createCustom = async () => {
    const name = customName.value.trim()
    if (!name) return

    const openingBalance = parseAmount(customOpeningBalance.value)

    await accountManager.createOne(name, {
        openingBalance: openingBalance > 0 ? openingBalance : undefined,
    })

    // Petakan aplikasi yang dipilih ke akun yang BARU dibuat. Butuh id akun,
    // jadi harus setelah createOne selesai.
    const created = bankStore.accounts.find(
        (a) => a.name.toLowerCase() === name.toLowerCase(),
    )

    if (created && selectedSources.value.length) {
        try {
            await setMappings(selectedSources.value, created.id)
        } catch (e) {
            // Akun sudah jadi; pemetaan bisa diulang di Pengaturan. Jangan
            // sampai user mengira akunnya gagal dibuat.
            console.error('Gagal menyimpan pemilihan aplikasi', e)
        }
    }

    customName.value = ''
    customOpeningBalance.value = ''
    selectedSources.value = []
}
</script>
