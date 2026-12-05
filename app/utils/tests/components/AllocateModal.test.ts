import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

/**
 * Dana diatur dari HALAMAN AKUN, bukan dari daftar Dana.
 *
 * Riwayat desain ini (berubah dua kali, jadi penting):
 *
 *  1. Alokasi per rekening + server menolak bila melebihi saldo → "pindah
 *     dana" mustahil (#39-#43).
 *  2. Alokasi dilepas dari rekening, atribusi diturunkan dari saldo → pilihan
 *     user tidak terbaca (#49) dan dua dana bisa mengklaim uang yang sama
 *     (#50: Sinking 650.000 + Dana Darurat 650.000 dari rekening 650.000).
 *  3. Sekarang: per rekening LAGI, tetapi diatur dari halaman Akun. Kapasitas
 *     diperiksa di tempat uangnya berada, jadi tidak ada klaim ganda.
 *
 * Modal halaman Dana menjadi RINCIAN saja: tidak mengisi, tidak melepas.
 *
 * Test statis, karena repo ini tidak memakai @vue/test-utils. Perilaku nyata
 * diverifikasi di browser.
 */

const root = process.cwd() + '/'
const read = (p: string) => readFileSync(`${root}${p}`, 'utf8').replace(/\r\n/g, '\n')

const stripComments = (source: string): string =>
  source
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')

const modal = stripComments(read('app/components/planning/AllocateModal.vue'))
const stack = stripComments(read('app/components/accounts/AccountFundsModal.vue'))
const accountsPage = stripComments(read('app/pages/accounts/index.vue'))
const netWorth = read('app/composables/useNetWorth.ts')
const service = read('app/services/fund.service.ts')

describe('Alokasi diatur dari halaman Akun', () => {
  it('halaman Akun punya tombol "Atur dana" per rekening', () => {
    expect(accountsPage).toMatch(/openFunds\(acc\.id\)/)
    expect(accountsPage).toMatch(/Atur dana/)
  })

  it('modal akun memuat semua dana untuk satu rekening', () => {
    expect(stack).toMatch(/v-for="fund in allocatableFunds"/)
    expect(stack).toMatch(/setAllocation\(fund\.id, \{/)
  })

  it('modal akun mengirim rekening yang sedang dibuka', () => {
    expect(stack).toMatch(/accountId: accountId\.value/)
  })

  it('Living tidak diisi di modal akun', () => {
    // Living turunan: sisa dari seluruh rekening, bukan alokasi.
    expect(stack).toMatch(/f\.fundType !== 'living'/)
    expect(stack).toMatch(/tidak diisi di sini/)
  })

  it('menampilkan sisa kapasitas rekening', () => {
    expect(stack).toMatch(/availableForAll/)
    expect(stack).toMatch(/Melebihi saldo/)
  })
})

describe('Modal Dana hanya menjelaskan', () => {
  it('tidak punya isian nominal', () => {
    expect(modal).not.toMatch(/v-model="amountInput"/)
    expect(modal).not.toMatch(/label="Nominal dana"/)
  })

  it('tidak punya tombol Simpan maupun Lepas', () => {
    expect(modal).not.toMatch(/label="Simpan"/)
    expect(modal).not.toMatch(/const release =/)
  })

  it('tidak punya pemilih rekening', () => {
    // Pilihan rekening pindah ke halaman Akun; di sini hanya keterangan.
    expect(modal).not.toMatch(/pickPreferred|preferredAccountId/)
  })

  it('menampilkan rincian rekening sebagai keterangan', () => {
    expect(modal).toMatch(/Tersimpan di/)
    expect(modal).toMatch(/place\.accountName/)
  })

  it('mengarahkan user ke halaman Akun untuk mengubah', () => {
    expect(modal).toMatch(/Atur dana/)
    expect(modal).toMatch(/halaman Akun/)
  })

  it('menjelaskan Living sebagai sisa', () => {
    expect(modal).toMatch(/Sisa uang setelah dipotong ke dana darurat/)
  })
})

describe('Kontrak data', () => {
  it('alokasi membawa rekening dan nominal', () => {
    expect(service).toMatch(/allocations: INetWorthAllocation\[\]/)
    expect(service).toMatch(/accountName: string/)
  })

  it('setAllocation memakai accountId, bukan preferensi', () => {
    const block = service.match(/setAllocation\([\s\S]*?\)\s*:\s*Promise/)?.[0] ?? ''
    expect(block, 'signature setAllocation tidak ditemukan').toBeTruthy()
    expect(block).toMatch(/accountId/)
    expect(block).not.toMatch(/preferredAccountId/)
  })

  it('composable tidak lagi mengirim "preferensi"', () => {
    expect(netWorth).not.toMatch(/preferredAccountId/)
  })
})

describe('Living tetap turunan', () => {
  it('ditandai isDerived oleh server', () => {
    expect(service).toMatch(/isDerived\?: boolean/)
  })

  it('tidak punya rekening sama sekali', () => {
    const backend = read('../shared-ledger-api/src/modules/ledger/fund/fund.service.ts')
    expect(backend).toMatch(/fundType === 'living'/)
    expect(backend).toMatch(/allocations: \[\]/)
  })
})
