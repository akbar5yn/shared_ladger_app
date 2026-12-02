/**
 * Berapa persen pemasukan yang sudah terpakai oleh pengeluaran.
 *
 * Kenapa ada: tampilan "Efisiensi Saldo" dulu membagi pengeluaran dengan
 * SALDO akun, bukan dengan pemasukan. Saldo adalah sisa, jadi rasionya
 * melewati 100% begitu pengeluaran lebih dari separuh pemasukan — dan
 * `Math.min(100, …)` menyembunyikannya menjadi "100% terpakai".
 *
 * Data aktual yang melaporkan bug ini:
 *   2.731.400 pengeluaran / 4.175.735 pemasukan = 65%
 *   versi lama: 2.731.400 / 1.444.335 saldo = 189% → di-clamp jadi 100%
 *
 * Aturan:
 *  - transfer dan adjustment bukan pengeluaran (transfer antar akun sendiri,
 *    adjustment koreksi saldo)
 *  - tanpa pemasukan hasilnya `null`, bukan 0% — menampilkan angka berarti
 *    mengarang dasar pembanding yang tidak ada
 *  - TIDAK di-clamp: pengeluaran di atas pemasukan harus terlihat
 */

export type TRatioTxn = {
  type: 'income' | 'expense' | 'transfer' | 'adjustment'
  amount: number | string
}

const sumBy = (transactions: TRatioTxn[], type: TRatioTxn['type']): number =>
  transactions
    .filter((t) => t.type === type)
    .reduce((sum, t) => sum + Number(t.amount ?? 0), 0)

export const spendRatio = (transactions: TRatioTxn[]): number | null => {
  const income = sumBy(transactions, 'income')
  const expense = sumBy(transactions, 'expense')

  if (income <= 0) return null

  return Math.round((expense / income) * 100)
}

/** Argumen pendamping untuk `Intl.NumberFormat('id-ID')` → "Rp 4.175.735". */
export const formatIDRPlain = (value: number): string =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(value ?? 0)
