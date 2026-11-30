
import type { IDataTransaction, IDataTransactionResponse, IDynamicOption, IMonthlyAdvisorData } from '~/types/ITransaction';

interface CapStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}

export const useTransactionStore = defineStore('transaction', {
  state: () => ({
    // TIDAK ADA `actualBalance` di sini.
    // Field itu dulu punya empat penulis yang saling bertabrakan (overwrite
    // server, overwrite akun yang salah, aritmetika lokal, aritmetika
    // advisor) sehingga saldo yang tampil bisa berbeda dari saldo terhitung.
    // Satu-satunya sumber saldo sekarang: Account.balance dari server
    // (BalanceService), dibaca lewat bankStore.currentAccount.balance.
    expense: 0 as number,
    income: 0 as number,
    history: [] as IDataTransaction[],
    pendingOfTransactions: [] as IDataTransaction[],
    allCategoryOptions: [] as IDynamicOption[],
    advisorData: null as IMonthlyAdvisorData | null,
    // Flag loading khusus fetch summary/advisor saat ganti akun (swipe).
    isSummaryLoading: false as boolean,
  }),

  getters: {
    // SECTION getter setelah implement service
    formatIDR:
      () =>
        (val: number | undefined): string => {
          return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0,
          }).format(val ?? 0)
        },


  },

  actions: {
    async rehydrate() {
      const { $capStorage } = useNuxtApp()
      const capStorage = $capStorage as CapStorage
      const data = await capStorage.getItem('transaction_store')
      if (data) {
        const parsed = JSON.parse(data)
        // Pastikan history selalu array (data lama/persisted bisa non-array).
        if (parsed && !Array.isArray(parsed.history)) {
          parsed.history = []
        }
        if (parsed && !Array.isArray(parsed.pendingOfTransactions)) {
          parsed.pendingOfTransactions = []
        }
        this.$patch(parsed)
      }
    },

    async saveToDisk() {
      try {
        const { $capStorage } = useNuxtApp()
        const capStorage = $capStorage as CapStorage
        const dataToSave = JSON.stringify({
          history: this.history,
          pendingOfTransactions: this.pendingOfTransactions,
        })
        await capStorage.setItem('transaction_store', dataToSave)
      } catch (e) {
        console.error('❌ Gagal simpan ke disk:', e)
      }
    },

    async removePending(id: string | number) {
      this.pendingOfTransactions = this.pendingOfTransactions.filter(
        (t) => t.id !== id
      )
    },

    // SECTION action setelah implement service 

    async setPendingTransaction(payload: IDataTransactionResponse) {
      this.pendingOfTransactions = payload.data.transactions
      this.allCategoryOptions = payload.data.allCategoryOptions
      await this.saveToDisk()
      console.log(this.pendingOfTransactions, 'cekkk')
    },

    // Set riwayat transaksi terkonfirmasi dari backend (page History).
    setHistory(transactions: IDataTransaction[]) {
      this.history = Array.isArray(transactions) ? transactions : []
      this.saveToDisk()
    },

    // Tambah satu transaksi pending (dari event realtime) tanpa duplikat.
    addPending(tx: IDataTransaction) {
      if (!tx?.id) return
      if (this.pendingOfTransactions.some((t) => t.id === tx.id)) return
      this.pendingOfTransactions.unshift(tx)
      this.saveToDisk()
    },

    // setActualBalance / updateActualBalance sudah dihapus (defect D1-D3).
    // Keduanya menulis saldo lokal yang tidak pernah menjadi sumber kebenaran
    // dan bisa berbeda dari saldo terhitung server. Saldo hanya dibaca dari
    // bankStore.currentAccount.balance yang berasal dari BalanceService.


    async confirmTransaction(tx: IDataTransaction) {
      const index = this.pendingOfTransactions.findIndex(
        (t) => t.id === tx.id
      )

      if (index !== -1) {
        this.pendingOfTransactions.splice(index, 1)
      }

      const confirmedTx: IDataTransaction = {
        ...tx,
        status: 'confirmed',
      }

      this.history.unshift(confirmedTx)
      // Saldo TIDAK digeser di sini: server menghitungnya dari ledger dan
      // mengirim `ledger:updated` lewat socket. Aritmetika lokal dulu membuat
      // angka berbeda dari server setelah beberapa operasi.
      await this.saveToDisk()
    },

    async setMonthlyAdvisor(payload: IMonthlyAdvisorData) {
      // Hanya menyimpan hasil analisis. Baris ini SEBELUMNYA memanggil
      // updateActualBalance(payload.income, 'income'), yang menambah seluruh
      // income bulan ke saldo pada SETIAP refresh advisor — tanpa mengurangi
      // pengeluaran. Akibatnya saldo terus membengkak. Saldo dihitung server
      // (BalanceService), jadi klien tidak boleh mengaritmetikanya di sini.
      this.advisorData = payload
    },

    setSummaryLoading(status: boolean) {
      this.isSummaryLoading = status
    },
  },

})
