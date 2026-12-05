import { fundService, type IFundAllocation } from '~/services/fund.service'
import { transactionService } from '~/services/transaction.service'
import { useNetWorth } from './useNetWorth'
import { useBankStore } from '~/stores/banks'
import { useBuffer } from './useBuffer'

/**
 * Mode rekening penyimpanan (Cara B, dengan kemudahan Cara A).
 *
 * Spec §8.3: user menandai akun sebagai rekening simpanan, lalu aplikasi
 * MENYARANKAN nominalnya = saldo saat ini, dan user mengonfirmasi SEKALI.
 *
 * Dua keputusan yang menentukan, keduanya disengaja:
 *
 * 1. Nilai yang dilindungi DIPATOK saat konfirmasi, tidak mengikuti saldo.
 *    Kalau mengikuti saldo, gaji yang masuk bulan depan akan otomatis
 *    "terkunci" tanpa user memutuskan apa pun — itu risiko Cara A yang
 *    membuatnya ditolak.
 *
 * 2. Mekanismenya MEMAKAI ULANG alokasi dana yang sudah ada, bukan membuat
 *    field baru. Alokasi adalah satu-satunya sumber kebenaran Protected Money
 *    (`Fund.isProtected` + `FundAllocation.amount`). Kalau mode akun punya
 *    perhitungan sendiri, dua angka bisa berbeda di layar yang sama — persis
 *    masalah yang sedang dibereskan di revamp ini.
 */
export const useAccountSavings = () => {
  const bankStore = useBankStore()
  const { funds, refresh: refreshNetWorth } = useNetWorth()
  const { load: loadBuffer } = useBuffer()

  const allocations = useState<IFundAllocation[]>('savings_allocations', () => [])
  const isLoading = useState<boolean>('savings_loading', () => false)
  const savingId = useState<string | null>('savings_savingId', () => null)

  const load = async () => {
    isLoading.value = true
    try {
      allocations.value = (await fundService().allocations()) ?? []
    } catch (e) {
      console.error('Gagal memuat alokasi', e)
      allocations.value = []
    } finally {
      isLoading.value = false
    }
  }

  /**
   * Pastikan daftar dana sudah termuat.
   *
   * `funds` berasal dari /net-worth, yang belum tentu sudah dimuat saat
   * halaman Akun dibuka. Tanpa ini, daftar dana terlindungi kosong, user
   * tidak bisa memilih tujuan, dan tombol Simpan tetap nonaktif tanpa
   * penjelasan — persis yang terjadi saat verifikasi pertama.
   */
  const ensureFunds = async () => {
    if (funds.value.length > 0) return
    await refreshNetWorth()
  }

  /**
   * Saran nominal untuk sebuah akun.
   *
   * `current` = saldo akun sekarang. `alreadyAllocated` = yang sudah
   * dialokasikan dari akun ini ke dana MANA PUN, supaya sarannya tidak
   * menyarankan uang yang sama dua kali. `suggested` = sisa yang belum
   * dialokasikan, dibatasi >= 0.
   */
  const suggestionFor = (accountId: string) => {
    const account = bankStore.accounts.find((a) => a.id === accountId)
    const current = account?.balance ?? 0
    const alreadyAllocated = allocations.value
      .filter((a) => a.accountId === accountId)
      .reduce((sum, a) => sum + a.amount, 0)

    return {
      current,
      alreadyAllocated,
      suggested: Math.max(0, current - alreadyAllocated),
    }
  }

  const isSavingsAccount = (role?: string) => role === 'safety'

  /**
   * Simpan mode simpanan untuk satu akun.
   *
   * Dua langkah, keduanya sudah ada di sistem:
   *  1. PATCH akun -> role `safety` (penanda)
   *  2. POST alokasi -> nominalnya masuk ke dana terlindungi
   *
   * Dana tujuan wajib dipilih user; kalau belum ada dana terlindungi, kita
   * pakai yang pertama dan beri tahu. Nominal default = saran, tetapi user
   * selalu bisa mengubahnya — tidak ada yang dipatok diam-diam.
   */
  const save = async (input: {
    accountId: string
    fundId: string
    amount: number
  }) => {
    savingId.value = input.accountId
    try {
      await transactionService().updateAccount(input.accountId, {
        role: 'safety',
      })
      // `accountId` tidak ikut: dana adalah label pada uang yang sudah ada,
      // bukan sub-rekening (DANA-MELAYANG.md). Menandai akun sebagai `safety`
      // di atas sudah cukup untuk membuat atribusi mendahulukannya.
      await fundService().setAllocation(input.fundId, {
        amount: input.amount,
      })

      await refreshAfterChange()
    } finally {
      savingId.value = null
    }
  }

  /**
   * Lepas mode simpanan.
   *
   * Hanya melepas PENANDA (role kembali `none`). Alokasi TIDAK dihapus:
   * uang yang sudah dilindungi tetap terlindungi sampai user memindahkannya
   * sendiri dari halaman Dana. Menghapus alokasi diam-diam akan mengubah
   * angka "Bisa dipakai" tanpa persetujuan.
   */
  const release = async (accountId: string) => {
    savingId.value = accountId
    try {
      await transactionService().updateAccount(accountId, { role: 'none' })
      await refreshAfterChange()
    } finally {
      savingId.value = null
    }
  }

  // Akun diambil ulang lewat jalur yang sudah dipakai Beranda, supaya chip
  // role dan saldo di kartu akun ikut berubah tanpa muat ulang halaman.
  const refreshAfterChange = async () => {
    const res = await transactionService().getAccount()
    if (res?.success) bankStore.setAccounts(res.data)

    await Promise.all([refreshNetWorth(), load(), loadBuffer()])
  }

  // Dana yang boleh dipakai sebagai tujuan uang terlindungi.
  const protectedFunds = computed(() =>
    funds.value.filter((f) => f.isProtected),
  )

  return {
    allocations,
    isLoading,
    savingId,
    load,
    ensureFunds,
    suggestionFor,
    isSavingsAccount,
    save,
    release,
    protectedFunds,
  }
}
