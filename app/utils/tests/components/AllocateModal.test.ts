import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

/**
 * Regression test: modal "Atur alokasi".
 *
 * Laporan (2026-12-04): "ada bug di Emergency — ketika atur alokasi dan set
 * dari akun Blu, Sinking dan Wealth ikut ke Blu juga, aneh banget."
 *
 * Datanya tidak pernah berubah: `setAllocation` hanya menulis satu pasangan
 * (akun, dana), dan Sinking/Wealth tidak punya alokasi sama sekali. Yang
 * menyesatkan adalah modalnya — `open()` selalu memprapilih AKUN AKTIF tanpa
 * memeriksa alokasi yang sudah ada, sehingga membuka Sinking pun menampilkan
 * "Dari akun: Blu BCA" dan pembacanya mengira dana itu ikut pindah.
 *
 * Perbaikannya: tampilkan alokasi yang sudah ada apa adanya, dan nyatakan
 * statusnya secara eksplisit ("Belum ada alokasi") bila memang belum ada.
 */

const root = process.cwd() + '/'
const read = (p: string) => readFileSync(`${root}${p}`, 'utf8').replace(/\r\n/g, '\n')

const stripComments = (source: string): string =>
  source
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')

const modal = stripComments(read('app/components/planning/AllocateModal.vue'))
const netWorth = read('app/composables/useNetWorth.ts')
const service = read('app/services/fund.service.ts')

describe('Modal alokasi — menampilkan apa adanya', () => {
  it('membaca alokasi yang sudah ada untuk dana terpilih', () => {
    expect(modal).toMatch(/existingAllocation = computed/)
    expect(modal).toMatch(/selectedFund\.value\?\.allocations\?\.\[0\]/)
  })

  it('memprefill akun DAN nominal dari alokasi yang ada', () => {
    const block = modal.match(/const open = \(preselectFundId[\s\S]*?\n\}/)?.[0] ?? ''
    expect(block, 'blok open tidak ditemukan').toBeTruthy()
    expect(block).toMatch(/accountId\.value = first\.accountId/)
    expect(block).toMatch(/amountInput\.value = formatThousands\(String\(first\.amount\)\)/)
  })

  it('hanya memprapilih akun aktif bila BELUM ada alokasi', () => {
    const block = modal.match(/const open = \(preselectFundId[\s\S]*?\n\}/)?.[0] ?? ''
    // Prapilihan akun aktif harus berada di cabang `else` — kalau ia berdiri
    // sendiri tanpa syarat, prapilihan terbaca sebagai alokasi yang tersimpan.
    expect(block).toMatch(/\} else \{\s*\n\s*accountId\.value = bankStore\.activeAccountId/)
  })

  it('menyatakan status alokasi secara eksplisit', () => {
    // Tanpa ini kolom "Dari akun" berdiri sendiri tanpa konteks.
    expect(modal).toMatch(/Sudah dialokasikan/)
    expect(modal).toMatch(/Belum ada alokasi untuk dana ini/)
  })
})

describe('Rincian alokasi sampai ke klien', () => {
  it('tipe fund memuat daftar alokasi per akun', () => {
    // Tanpa field ini modal hanya punya TOTAL-nya, jadi tidak bisa menampilkan
    // alokasi yang sudah ada dan hanya bisa menebak.
    expect(service).toMatch(/allocations: INetWorthAllocation\[\]/)
    expect(service).toMatch(/interface INetWorthAllocation/)
    expect(service).toMatch(/accountName: string/)
  })

  it('tidak menghitung alokasi akun non-personal/non-aktif', () => {
    // Konsisten dengan allocatedBalance: yang tidak dihitung juga tidak
    // ditampilkan, kalau tidak dua angka di layar akan berbeda.
    const backend = read('../shared-ledger-api/src/modules/ledger/net-worth/net-worth.service.ts')
    expect(backend).toMatch(/const counted = fund\.allocations\.filter/)
    expect(backend).toMatch(/allocations: counted\.map/)
  })

  it('allocate menulis SATU dana, bukan dana lain', () => {
    // Itulah jaminan melawan laporan "Sinking dan Wealth ikut ke Blu":
    // hanya `fundId` yang dikirim, tidak ada jalur yang menyentuh dana lain.
    expect(netWorth).toMatch(
      /fundService\(\)\.setAllocation\(fundId, \{ accountId, amount \}\)/,
    )
    expect(netWorth).not.toMatch(/setAllocations?\(\s*\[/)
  })
})
