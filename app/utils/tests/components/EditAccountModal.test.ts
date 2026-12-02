import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

/**
 * Regression test: aturan edit, hapus, dan koreksi saldo akun.
 *
 * Dua keputusan produk yang saling terpisah (2026-12-02):
 *
 * 1. HAPUS akun yang sudah punya transaksi BOLEH, dan transaksinya ikut
 *    terhapus. Sebelumnya diblokir (server 400 + tombol disabled) karena
 *    `Transaction.accountId` opsional tanpa onDelete — menghapus akun tanpa
 *    menyentuh transaksinya meninggalkan riwayat yatim. Karena itu sekarang
 *    transaksinya ikut dihapus, dan konfirmasinya menyebut JUMLAHnya.
 *
 * 2. SALDO bisa diperbaiki lewat penyesuaian. Endpoint `reconcile` sudah ada
 *    di server; yang belum ada jalurnya di UI, sehingga salah catat tidak bisa
 *    diperbaiki. Saldo tetap tidak ditulis langsung — selisihnya dicatat
 *    sebagai transaksi adjustment supaya punya jejak.
 *
 * Test ini mengunci hal-hal yang mudah rusak diam-diam.
 */

// Akar proyek dari cwd, bukan dari kedalaman folder test ini: rantai
// '../../' berubah setiap kali test dipindah, dan diam-diam menunjuk folder
// yang salah. Vitest selalu berjalan dari akar proyek.
const root = process.cwd() + '/'
const read = (relative: string) =>
  readFileSync(`${root}${relative}`, 'utf8').replace(/\r\n/g, '\n')

const modal = read('app/components/accounts/EditAccountModal.vue')
const manager = read('app/composables/useAccountManager.ts')
const service = read('app/services/transaction.service.ts')
const types = read('app/types/ITransaction.ts')

const stripComments = (source: string): string =>
  source
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')

const modalCode = stripComments(modal)
const modalTemplate = stripComments(modal.slice(0, modal.indexOf('<script')))

describe('Tipe akun', () => {
  it('membawa jumlah transaksi dari server', () => {
    expect(types).toMatch(/transactionCount\?:\s*number/)
  })
})

describe('Service akun', () => {
  it('punya jalur hapus akun', () => {
    expect(service).toMatch(/deleteAccount/)
    expect(service).toMatch(/method:\s*'DELETE'/)
  })

  it('punya jalur ubah metadata akun', () => {
    expect(service).toMatch(/updateAccount/)
    expect(service).toMatch(/method:\s*'PATCH'/)
  })

  it('membuka envelope pada respons rekonsiliasi', () => {
    // `apiFetch` mengembalikan `{success, data}`. Tanpa unwrap, UI membaca
    // `delta` dari objek envelope dan selalu mendapat undefined.
    expect(service).toMatch(/unwrap<\{ delta: number \}>/)
  })
})

describe('Composable akun', () => {
  it('meneruskan pesan kegagalan server saat hapus gagal', () => {
    expect(manager).toMatch(/removeAccount/)
    expect(manager).toMatch(/err\?\.data\?\.message/)
  })

  it('menyediakan jalur nonaktifkan', () => {
    expect(manager).toMatch(/setActive/)
    expect(manager).toMatch(/isActive/)
  })

  it('reconcile mengembalikan delta, bukan sekadar berhasil/gagal', () => {
    expect(manager).toMatch(/return res\?\.delta \?\? 0/)
    expect(manager).toMatch(/return null/)
  })

  it('tidak mengirim saldo saat mengubah metadata', () => {
    // Saldo dihitung server dari mutasi; mengubahnya langsung akan membuat
    // angka menyimpang dari ledger.
    const block = manager.match(/const updateMeta[\s\S]*?\n {4}\}/)?.[0] ?? ''
    expect(block).toBeTruthy()
    expect(block).not.toMatch(/balance/)
  })
})

describe('EditAccountModal — hapus', () => {
  it('mengizinkan hapus pada akun yang punya riwayat', () => {
    // Sebelumnya ada gerbang `isDeletable` yang mematikan tombol bila
    // `transactionCount > 0`, sehingga akun bertransaksi mustahil dihapus.
    expect(modalCode).not.toMatch(/isDeletable/)
    expect(modalCode).not.toMatch(/Hapus tidak tersedia/)
    expect(modalTemplate).toMatch(/:disabled="isCreating"/)
  })

  it('menyebut jumlah transaksi yang ikut terhapus', () => {
    expect(modalCode).toMatch(/beserta \$\{count\} transaksi/)
    expect(modalTemplate).toMatch(/ikut menghapus \{\{ transactionCount \}\} transaksi/)
  })

  it('menanyakan konfirmasi sebelum menghapus', () => {
    expect(modalCode).toMatch(/openConfirmModal/)
    expect(modalCode).toMatch(/variant:\s*'danger'/)
  })
})

describe('EditAccountModal — perbarui saldo', () => {
  it('punya input saldo seharusnya dan tombol Terapkan', () => {
    expect(modalTemplate).toMatch(/placeholder="Saldo seharusnya"/)
    expect(modalTemplate).toMatch(/label="Terapkan"/)
  })

  it('memakai reconcile, bukan menulis saldo langsung', () => {
    expect(modalCode).toMatch(/accountManager\.reconcile\(/)
    expect(modalCode).not.toMatch(/openingBalance:/)
  })

  it('menyebut bahwa selisih dicatat sebagai penyesuaian', () => {
    expect(modalCode).toMatch(/dicatat sebagai penyesuaian saldo/)
  })

  it('menolak angka yang sama dengan saldo sekarang', () => {
    expect(modalCode).toMatch(/parseAmount\(raw\) !== account\.value\?\.balance/)
  })

  // `parseAmount('')` menghasilkan 0, sama seperti mengetik "0". Karena itu
  // kolom kosong harus dibedakan dari kolom berisi nol lewat string aslinya —
  // bukan lewat hasilnya. Versi lama memakai `value > 0`, yang membuat saldo
  // 0 mustahil diset walau akun memang bisa kosong.
  it('mengizinkan tujuan saldo0', () => {
    // Disaring ke blok canReconcile saja: `transactionCount.value > 0` di
    // bagian lain berkas tidak ada hubungannya dengan saldo.
    const block =
      modalCode.match(/const canReconcile = computed\(\(\) => \{[\s\S]*?\n\}\)/)?.[0] ?? ''

    expect(block, 'blok canReconcile tidak ditemukan').toBeTruthy()
    expect(block).toMatch(/if \(!raw\) return false/)
    expect(block).not.toMatch(/> 0/)
  })

  it('mereset input dan catatan setiap kali modal dibuka', () => {
    // Kalau tidak, catatan hasil penyesuaian akun sebelumnya tertinggal dan
    // terbaca sebagai milik akun yang sedang dibuka.
    const openBlock = modalCode.match(/const open = \(id: string\) => \{[\s\S]*?\n\}/)?.[0] ?? ''
    expect(openBlock).toBeTruthy()
    expect(openBlock).toMatch(/targetBalance\.value = ''/)
    expect(openBlock).toMatch(/balanceNote\.value = ''/)
  })
})

/**
 * Verifikasi browser (wajib setelah perubahan ini):
 *
 *  1. Buka Kelola akun pada akun berriwayat → tombol "Hapus akun ini" aktif,
 *     peringatan menyebut jumlah transaksi.
 *  2. Tekan → dialog "beserta N transaksi" → akun dan transaksinya hilang
 *     bersama, tidak ada sisa di halaman Transaksi.
 *  3. Isi "Saldo seharusnya" berbeda → Terapkan → saldo berubah dan muncul
 *     "Selisih Rp X dicatat sebagai penyesuaian saldo".
 */
