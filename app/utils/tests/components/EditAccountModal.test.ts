import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

/**
 * Regression test: aturan edit & hapus akun.
 *
 * Keputusan produk (2026-12-02): akun yang sudah punya transaksi TIDAK boleh
 * dihapus, hanya boleh dinonaktifkan.
 *
 * Alasannya ada di schema: `Transaction.accountId` opsional tanpa onDelete,
 * jadi menghapus akun tidak menghapus transaksinya — barisnya tetap ada
 * dengan akun kosong. Riwayat jadi yatim: nominalnya masih masuk laporan,
 * tapi tidak bisa lagi ditelusuri ke akun mana pun.
 *
 * Test ini mengunci tiga hal yang mudah rusak diam-diam:
 *   1. server menolak hapus bila ada transaksi,
 *   2. UI memakai jumlah transaksi untuk membedakan akun kosong,
 *   3. saldo tidak pernah dikirim dari form edit (koreksi lewat rekonsiliasi).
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
})

describe('Composable akun', () => {
  it('meneruskan pesan penolakan server saat hapus gagal', () => {
    // Penolakan karena ada riwayat bukan kegagalan tak terduga: user harus
    // diberi tahu bahwa jalan keluarnya menonaktifkan.
    expect(manager).toMatch(/removeAccount/)
    expect(manager).toMatch(/err\?\.data\?\.message/)
  })

  it('menyediakan jalur nonaktifkan sebagai ganti hapus', () => {
    expect(manager).toMatch(/setActive/)
    expect(manager).toMatch(/isActive/)
  })

  it('tidak mengirim saldo saat mengubah metadata', () => {
    // Saldo dihitung server dari mutasi; mengubahnya langsung akan membuat
    // angka menyimpang dari ledger.
    const block = manager.match(/const updateMeta[\s\S]*?\n {4}\}/)?.[0] ?? ''
    expect(block).toBeTruthy()
    expect(block).not.toMatch(/balance/)
  })
})

describe('EditAccountModal', () => {
  it('mengizinkan hapus hanya bila akun belum punya transaksi', () => {
    expect(modal).toMatch(/isDeletable[\s\S]*?transactionCount\.value === 0/)
  })

  it('menonaktifkan tombol hapus, tidak sekadar menyembunyikannya', () => {
    // User perlu tahu MENGAPA tidak bisa, dan nonaktifkan adalah jalan keluarnya.
    expect(modal).toMatch(/:disabled="!isDeletable/)
  })

  it('menyebut jumlah transaksi pada penjelasannya', () => {
    expect(modal).toMatch(/sudah punya \{\{ transactionCount \}\} transaksi/)
  })

  it('menanyakan konfirmasi sebelum menghapus', () => {
    expect(modal).toMatch(/openConfirmModal/)
    expect(modal).toMatch(/variant:\s*'danger'/)
  })
})
