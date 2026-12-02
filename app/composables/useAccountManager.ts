import { transactionService } from '~/services/transaction.service'
import { useBankObserver } from '~/composables/useBankObserver'
import { useBankStore } from '~/stores/banks'
import { isProductionBuild } from '~/utils/app-env'
import type { TAccountType, TOwnerScope } from '~/types/ITransaction'

// Daftar bank yang didukung backend (nama akun harus mengandung keyword ini,
// cek detectBank di backend: aladin, bca, bni, telegram).
export interface ISupportedBank {
    name: string // keyword untuk backend (account.name)
    label: string // teks yang ditampilkan ke user
    icon: string
    // Sumber testing (telegram). Disembunyikan di build production karena
    // notifikasi chat bisa dipakai memalsukan transaksi. Backend juga menolak
    // ingest dari bank ini saat NODE_ENV=production.
    isTest?: boolean
}

const ALL_BANKS: ISupportedBank[] = [
    { name: 'telegram', label: 'Telegram', icon: 'i-heroicons-paper-airplane', isTest: true },
    { name: 'aladin', label: 'Aladin', icon: 'i-heroicons-banknotes' },
    { name: 'bca', label: 'BCA', icon: 'i-heroicons-building-library' },
    { name: 'bni', label: 'BNI', icon: 'i-heroicons-building-office-2' },
]

// Production: tanpa sumber testing. Staging/dev: tetap ada untuk pengujian.
export const SUPPORTED_BANKS: ISupportedBank[] = ALL_BANKS.filter(
    (bank) => !(bank.isTest && isProductionBuild),
)

// Nama yang cocok dengan sumber testing (dipakai untuk menolak input manual).
const isTestBankName = (name: string): boolean =>
    ALL_BANKS.some(
        (bank) => bank.isTest && name.toLowerCase().includes(bank.name),
    )

export const useAccountManager = () => {
    const isOpen = useState<boolean>('accountManager_isOpen', () => false)
    const isCreating = useState<boolean>('accountManager_isCreating', () => false)
    const { notifyError } = useNotifier()

    const bankStore = useBankStore()
    const { getAccount } = useBankObserver()
    const { createAccount } = transactionService()

    const open = () => { isOpen.value = true }
    const close = () => { isOpen.value = false }

    // Cek apakah akun untuk bank tertentu sudah dibuat (case-insensitive match).
    const isCreated = (name: string): boolean =>
        bankStore.accounts.some((a) => a.name.toLowerCase().includes(name.toLowerCase()))

    /**
     * Buat akun.
     *
     * Mengembalikan `true` bila akun benar-benar tersimpan. Kegagalan
     * DILAPORKAN, bukan ditelan: sebelumnya semua error di-catch tanpa pesan
     * sehingga form terlihat "bersih" padahal tidak ada apa pun yang terjadi,
     * dan user mengira kolomnya belum diisi lengkap.
     */
    const createOne = async (
        name: string,
        options: { openingBalance?: number; accountType?: TAccountType; ownerScope?: TOwnerScope } = {},
    ): Promise<boolean> => {
        // Jaga-jaga: di production nama sumber testing tidak boleh dibuat,
        // termasuk lewat input "Akun Lainnya".
        if (isProductionBuild && isTestBankName(name)) {
            notifyError('Sumber ini tidak tersedia di production', 'error')
            return false
        }

        // `isCreating` adalah satu-satunya sumber state loading untuk tombol
        // "Buat akun". Tanpa ini tombolnya tidak pernah menampilkan spinner:
        // permintaan berjalan tanpa ada tanda apa pun di layar.
        isCreating.value = true
        try {
            await createAccount({
                name,
                ...options,
            })
            return true
        } catch (e: unknown) {
            const err = e as { data?: { message?: string }; message?: string }
            console.error('Create account error', e)
            notifyError(err?.data?.message ?? 'Gagal membuat akun', 'error')
            return false
        } finally {
            await refreshAccount()
            isCreating.value = false
        }
    }

    /**
     * Rekonsiliasi saldo akun: server mencatat selisih sebagai adjustment.
     *
     * Mengembalikan `delta` yang tercatat (0 bila saldo sudah cocok) atau
     * `null` bila gagal, supaya UI bisa menyebut apa yang berubah.
     */
    const reconcile = async (accountId: string, actualBalance: number, note?: string) => {
        isCreating.value = true
        try {
            const res = await transactionService().reconcileAccount(accountId, actualBalance, note)
            await refreshAccount()
            return res?.delta ?? 0
        } catch (e) {
            console.error('Reconcile error', e)
            notifyError('Gagal menyesuaikan saldo', 'error')
            return null
        } finally {
            isCreating.value = false
        }
    }

    const refreshAccount = async () => {
        await getAccount()
        // Saldo tidak lagi disalin ke store lokal. Dulu baris ini menulis
        // accounts[0] — akun pertama, bukan akun aktif — sehingga saldo yang
        // ditampilkan bisa milik akun yang salah. Sumbernya kini langsung
        // bankStore.currentAccount.balance.
        bankStore.updateActiveId()
    }

    const createSelected = async (names: string[]) => {
        isCreating.value = true
        try {
            for (const name of names) {
                await createOne(name)
            }
        } finally {
            isCreating.value = false
        }
    }

    /**
     * Ubah nama / institusi akun. Saldo tidak pernah dikirim dari sini:
     * saldo dihitung server dari mutasi, jadi koreksi nominal harus lewat
     * `reconcile` agar ada jejak transaksi adjustment.
     */
    const updateMeta = async (
        accountId: string,
        payload: { name?: string; institution?: string },
    ) => {
        isCreating.value = true
        try {
            await transactionService().updateAccount(accountId, payload)
            await refreshAccount()
            return true
        } catch (e) {
            console.error('Update account error', e)
            notifyError('Gagal menyimpan perubahan akun', 'error')
            return false
        } finally {
            isCreating.value = false
        }
    }

    /**
     * Nyalakan/matikan akun.
     *
     * Ini jalan keluar untuk akun yang sudah punya riwayat: akun nonaktif
     * hilang dari daftar pilihan tanpa menghapus satu transaksi pun.
     */
    const setActive = async (accountId: string, isActive: boolean) => {
        isCreating.value = true
        try {
            await transactionService().updateAccount(accountId, { isActive })
            await refreshAccount()
            return true
        } catch (e) {
            console.error('Toggle account error', e)
            notifyError('Gagal mengubah status akun', 'error')
            return false
        } finally {
            isCreating.value = false
        }
    }

    /**
     * Hapus akun BESERTA riwayatnya.
     *
     * Server ikut menghapus transaksi akun ini. Karena itu pemanggil wajib
     * menampilkan dialog konfirmasi yang menyebut JUMLAH transaksinya dulu —
     * angka itu diambil dari `transactionCount` akun.
     */
    const removeAccount = async (accountId: string) => {
        isCreating.value = true
        try {
            await transactionService().deleteAccount(accountId)
            await refreshAccount()
            return true
        } catch (e: unknown) {
            const err = e as { data?: { message?: string }; message?: string }
            console.error('Delete account error', e)
            notifyError(err?.data?.message ?? 'Gagal menghapus akun', 'error')
            return false
        } finally {
            isCreating.value = false
        }
    }

    return {
        isOpen,
        isCreating,
        open,
        close,
        isCreated,
        createOne,
        createSelected,
        refreshAccount,
        reconcile,
        updateMeta,
        setActive,
        removeAccount,
        SUPPORTED_BANKS,
    }
}
