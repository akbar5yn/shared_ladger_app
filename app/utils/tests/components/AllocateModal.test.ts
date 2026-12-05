import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

/**
 * Modal "Atur Dana" — DANA-MELAYANG.md.
 *
 * Riwayat yang membawa ke desain ini:
 *
 *  #37 "Sinking dan Wealth ikut ke Blu" — modal memprapilih akun aktif.
 *  #39 "pindah dana darurat gak bisa" — batas per rekening tidak terlihat.
 *  #40 Modal menampilkan NaN — klien baru bertemu API lama.
 *  #41 Alokasi 650.000 hilang — kolom kosong dianggap perintah hapus.
 *  #42 Status menyebut akun yang salah — `allocations[0]`.
 *  #43 Terhapus lagi — konfirmasi dua klik di tempat.
 *
 * Semua itu turunan dari satu keputusan: alokasi diikat ke rekening. Sekarang
 * dana adalah label pada uang yang sudah ada, dan "uangnya di mana" diturunkan
 * dari saldo — jadi modalnya tidak lagi memilih rekening sama sekali.
 *
 * Test ini bersifat statis (membaca sumber), karena repo ini memang tidak
 * memakai @vue/test-utils. Perilaku nyata diverifikasi di browser.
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
const savings = read('app/composables/useAccountSavings.ts')

describe('Dana tidak lagi memilih rekening', () => {
  it('modal tidak punya pemilih akun', () => {
    // Inti keputusan: pemilih rekening inilah yang membuat "pindah dana"
    // mustahil (#39) dan memaksa user memutuskan hal yang tidak bermakna.
    expect(modal).not.toMatch(/pickAccount/)
    expect(modal).not.toMatch(/Pilih akun/)
    expect(modal).not.toMatch(/Dari akun/)
  })

  it('rekening adalah PREFERENSI, bukan ikatan', () => {
    // Sebelumnya `accountId` wajib dan server menolak bila saldonya kurang —
    // itu yang membuat "pindah dana" mustahil. Sekarang opsional: server
    // memakainya lebih dulu, lalu meneruskan sisanya ke rekening lain.
    expect(netWorth).toMatch(/preferredAccountId\?: string \| null/)
    expect(netWorth).toMatch(/preferredAccountId \? \{ accountId: preferredAccountId \} : \{\}/)
  })

  it('pilihan rekening dikirim bersama nominal', () => {
    const save = modal.match(/const save = async \(\) => \{[\s\S]*?\n\}/)?.[0] ?? ''
    expect(save).toMatch(/allocate\(fundId\.value, amount\.value, preferredAccountId\.value\)/)
  })

  it('service klien menerima accountId sebagai opsional', () => {
    const block = service.match(/setAllocation\([\s\S]*?\)\s*:\s*Promise/)?.[0] ?? ''
    expect(block, 'signature setAllocation tidak ditemukan').toBeTruthy()
    expect(block).toMatch(/accountId\?: string/)
  })

  it('mode rekening simpanan memakai role, bukan alokasi per akun', () => {
    // Menandai akun `safety` membuat atribusi mendahulukannya saat tidak ada
    // pilihan eksplisit.
    expect(savings).toMatch(/role: 'safety'/)
    expect(savings).toMatch(/setAllocation\(input\.fundId, \{\s*amount: input\.amount,?\s*\}\)/)
  })
})

describe('Di mana uang dana ini berada', () => {
  it('menampilkan rincian rekening sebagai keterangan, bukan isian', () => {
    expect(modal).toMatch(/Tersimpan di/)
    expect(modal).toMatch(/selectedFund\?\.allocations/)
    expect(modal).toMatch(/place\.accountName/)
    expect(modal).toMatch(/place\.amount/)
  })

  it('menyatakan bila belum ada uang yang dialokasikan', () => {
    expect(modal).toMatch(/Belum ada uang yang dialokasikan ke dana ini/)
  })

  it('tipe fund memuat daftar alokasi per akun', () => {
    expect(service).toMatch(/allocations: INetWorthAllocation\[\]/)
    expect(service).toMatch(/interface INetWorthAllocation/)
    expect(service).toMatch(/accountName: string/)
  })
})

describe('Satu batas, bukan batas per rekening', () => {
  it('batas hanya berlaku untuk dana terlindungi', () => {
    const block = modal.match(/const maxAllowed = computed\([\s\S]*?\n\}\)/)?.[0] ?? ''
    expect(block, 'computed maxAllowed tidak ditemukan').toBeTruthy()
    expect(block).toMatch(/if \(!fund\.isProtected\) return Number\.MAX_SAFE_INTEGER/)
  })

  it('dihitung dari kapasitas dikurangi dana terlindungi LAIN', () => {
    const block = modal.match(/const maxAllowed = computed\([\s\S]*?\n\}\)/)?.[0] ?? ''
    expect(block).toMatch(/f\.isProtected && f\.id !== fund\.id/)
    expect(block).toMatch(/Math\.max\(0, capacity - protectedElsewhere\)/)
  })

  it('menolak nominal di atas batas sebelum mengirim', () => {
    expect(modal).toMatch(/const overCapacity = computed/)
    const save = modal.match(/const save = async \(\) => \{[\s\S]*?\n\}/)?.[0] ?? ''
    expect(save).toMatch(/if \(overCapacity\.value\) \{/)
  })

  it('pesan penolakan menyebut angka batasnya', () => {
    expect(modal).toMatch(/Melebihi saldo yang tersedia: maksimal/)
  })
})

describe('Melepas dana', () => {
  it('Simpan menolak nominal nol', () => {
    const block = modal.match(/const canSave = computed\([\s\S]*?\n\)/)?.[0] ?? ''
    expect(block, 'computed canSave tidak ditemukan').toBeTruthy()
    expect(block).toMatch(/amount\.value > 0/)
  })

  it('pelepasan lewat dialog konfirmasi, bukan klik kedua di tempat', () => {
    const block = modal.match(/const release = \(\) => \{[\s\S]*?\n\}/)?.[0] ?? ''
    expect(block, 'fungsi release tidak ditemukan').toBeTruthy()
    expect(block).toMatch(/ui\.openConfirmModal\(/)
    expect(block).toMatch(/variant: 'danger'/)
    expect(block).toMatch(/allocate\(fundId\.value!, 0\)/)
    expect(block).not.toMatch(/isConfirmingRelease/)
  })

  it('tombol lepas hanya muncul bila ada dana untuk dilepas', () => {
    expect(modal).toMatch(/const canRelease = computed/)
    expect(modal).toMatch(/allocatedBalance \?\? 0\) > 0/)
  })
})

describe('Nominal mengikuti dana yang dipilih', () => {
  it('open() mengisi nominal dari dana terpilih', () => {
    const block = modal.match(/const open = \(preselectFundId[\s\S]*?\n\}/)?.[0] ?? ''
    expect(block, 'blok open tidak ditemukan').toBeTruthy()
    expect(block).toMatch(/fund\?\.allocatedBalance/)
    expect(block).toMatch(/formatThousands/)
  })

  it('mengganti dana memuat ulang nominalnya, bukan nominal dana lama', () => {
    const block = modal.match(/const pickFund = \(\) => \{[\s\S]*?\n\}/)?.[0] ?? ''
    expect(block, 'blok pickFund tidak ditemukan').toBeTruthy()
    expect(block).toMatch(/amountInput\.value = fund\?\.allocatedBalance/)
  })
})

describe('Living adalah sisa, bukan isian', () => {
  it('mengenali dana turunan dari server maupun dari tipe', () => {
    const block = modal.match(/const isDerivedFund = computed\([\s\S]*?\n\)/)?.[0] ?? ''
    expect(block, 'computed isDerivedFund tidak ditemukan').toBeTruthy()
    expect(block).toMatch(/selectedFund\.value\?\.isDerived === true/)
    // Cadangan: kalau API belum mengirim `isDerived`, tipe fund sudah cukup.
    expect(block).toMatch(/fundType === 'living'/)
  })

  it('menjelaskan bahwa angkanya sisa dari dana lain', () => {
    expect(modal).toMatch(/adalah sisa uang setelah dipotong ke dana/)
    expect(modal).toMatch(/diubah otomatis|dihitung otomatis/)
  })

  it('tidak menampilkan isian nominal untuk dana turunan', () => {
    expect(modal).toMatch(/v-if="!isDerivedFund"\s*\n\s*label="Nominal dana"/)
  })

  it('tidak menawarkan Lepas untuk dana turunan', () => {
    const block = modal.match(/const canRelease = computed\([\s\S]*?\n\)/)?.[0] ?? ''
    expect(block).toBeTruthy()
    expect(block).toMatch(/!isDerivedFund\.value/)
  })

  it('mengganti tombol Simpan dengan Tutup', () => {
    expect(modal).toMatch(/v-if="!isDerivedFund"[\s\S]{0,260}label="Simpan"/)
    expect(modal).toMatch(/v-else[\s\S]{0,120}label="Tutup"/)
  })

  it('kartu Dana menjelaskan Living dan menyembunyikan tombol atur', () => {
    const funds = stripComments(read('app/components/planning/PlanningFunds.vue'))
    expect(funds).toMatch(/Sisa uangmu setelah dipotong ke dana darurat/)
    expect(funds).toMatch(/v-if="!isLiving\(fund\)"[\s\S]{0,600}Atur alokasi/)
  })
})

describe('Tidak pernah menampilkan NaN', () => {
  it('nominal kosong berarti 0, bukan NaN', () => {
    // Klien dan API di-deploy terpisah; bentuk data harus dianggap tidak pasti
    // (#40). Setiap angka yang ditampilkan berasal dari string digit yang sudah
    // dijamin ada.
    expect(modal).toMatch(/return digits \? Number\(digits\) : 0/)
  })

  it('kapasitas dihitung dengan Math.max(0, …) sehingga tidak pernah negatif', () => {
    const block = modal.match(/const maxAllowed = computed\([\s\S]*?\n\}\)/)?.[0] ?? ''
    expect(block).toMatch(/Math\.max\(0, a\.balance\)/)
  })
})
