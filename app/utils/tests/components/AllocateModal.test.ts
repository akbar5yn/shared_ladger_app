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
  it('membaca alokasi untuk AKUN yang dipilih, bukan alokasi pertama', () => {
    // Satu dana boleh tersebar di beberapa akun (Blu 650.000 + Cash Flow
    // 21.000). `allocations[0]` membuat status menampilkan akun yang salah.
    expect(modal).toMatch(/existingAllocation = computed/)
    const block = modal.match(/const existingAllocation = computed\([\s\S]*?\n\)/)?.[0] ?? ''
    expect(block).toBeTruthy()
    expect(block).toMatch(/find\(\(a\) => a\.accountId === accountId\.value\)/)
    expect(block).not.toMatch(/allocations\?\.\[0\]/)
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

/**
 * Regression test: kapasitas akun dan pelepasan alokasi.
 *
 * Laporan (2026-12-05): "Fitur dana apalagi di bagian Fund setelah gua pindah
 * dana darurat ke Cash Flow kenapa gk bisa."
 *
 * Arsitektur server sudah benar: satu akun hanya boleh menampung alokasi
 * sebesar saldonya, dan server menolak 650.000 pada akun bersaldo 21.000.
 * Yang salah adalah UI-nya:
 *
 *   1. Batas itu tidak pernah ditampilkan, jadi penolakan datang tiba-tiba dan
 *      terbaca sebagai bug, bukan sebagai aturan.
 *   2. `canSave` mensyaratkan nominal > 0, sehingga alokasi yang sudah ada
 *      MUSTAHIL dilepas — padahal "memindah dana" berarti menulis tujuan baru
 *      lalu mengosongkan yang lama.
 */
describe('Kapasitas akun terlihat sebelum menyimpan', () => {
  it('tipe akun membawa allocated dan available dari server', () => {
    expect(service).toMatch(/interface INetWorthAccount[\s\S]*?allocated: number/)
    expect(service).toMatch(/interface INetWorthAccount[\s\S]*?available: number/)
  })

  it('composable meneruskan accounts agar modal bisa membaca kapasitas', () => {
    expect(netWorth).toMatch(/summary\.value\?\.accounts \?\? \[\]/)
    expect(netWorth).toMatch(/\baccounts,/)
  })

  it('modal membaca kapasitas dari netWorth, bukan menebak dari saldo', () => {
    const block = modal.match(/const capacity = computed\([\s\S]*?\n\}\)/)?.[0] ?? ''
    expect(block, 'computed capacity tidak ditemukan').toBeTruthy()
    expect(block).toMatch(/netWorthAccounts\.value\.find/)
    expect(block).toMatch(/found\?\.allocated/)
    expect(block).toMatch(/found\?\.available/)
  })

  it('mengembalikan nominal sendiri saat menghitung sisa', () => {
    // Mengganti nominal alokasi yang sudah ada tidak butuh ruang tambahan —
    // ia menulis ulang baris yang sama. Tanpa ini, menaikkan 21.000 -> 21.000
    // pada akun yang tepat penuh tetap akan ditolak.
    const block = modal.match(/const availableHere = computed\([\s\S]*?\n\}\)/)?.[0] ?? ''
    expect(block).toBeTruthy()
    expect(block).toMatch(/existingAllocation\.value\?\.accountId === selectedAccount\.value\.id/)
    expect(block).toMatch(/capacity\.value\.available \+ own/)
  })

  it('menolak nominal di atas kapasitas SEBELUM mengirim ke server', () => {
    expect(modal).toMatch(/const overCapacity = computed/)
    const save = modal.match(/const save = async \(\) => \{[\s\S]*?\n\}/)?.[0] ?? ''
    expect(save).toBeTruthy()
    expect(save).toMatch(/if \(overCapacity\.value\) \{/)
  })

  it('menampilkan teralokasi dan sisa kapasitas akun', () => {
    expect(modal).toMatch(/teralokasi \{\{ transactionStore\.formatIDR\(capacity\.allocated\) \}\}/)
    // "Sisa" harus kapasitas akun, bukan batas isian dana ini — kalau memakai
    // `availableHere`, akun penuh tampil "teralokasi 650.000 / sisa 650.000".
    expect(modal).toMatch(/capacity\.available > 0/)
    expect(modal).toMatch(/sisa \{\{ transactionStore\.formatIDR\(capacity\.available\) \}\}/)
    // Akun penuh cukup dikatakan "penuh" — "penuh Rp 0" terbaca seperti salah hitung.
    expect(modal).not.toMatch(/'penuh' \}\}\s*\n\s*\{\{ transactionStore\.formatIDR\(Math\.abs/)
  })

  it('tidak pernah menampilkan NaN bila server belum mengirim kapasitas', () => {
    // Klien dan API di-deploy terpisah. Saat klien baru bertemu API lama,
    // `allocated`/`available` tidak ada — dan modal sempat menampilkan "NaN".
    const block = modal.match(/const capacity = computed\([\s\S]*?\n\}\)/)?.[0] ?? ''
    expect(block, 'computed capacity tidak ditemukan').toBeTruthy()
    expect(block).toMatch(/typeof found\?\.allocated === 'number'/)
    expect(block).toMatch(/typeof found\?\.available === 'number'/)
    expect(block).toMatch(/allocatedOnAccount\(acc\.id\)/)
  })

  it('cadangan menghitung alokasi dari daftar fund, bukan menebak', () => {
    const block = modal.match(/const allocatedOnAccount =[\s\S]*?\n\n/)?.[0] ?? ''
    expect(block, 'helper allocatedOnAccount tidak ditemukan').toBeTruthy()
    expect(block).toMatch(/fund\.allocations \?\? \[\]/)
    expect(block).toMatch(/a\.accountId === accountId/)
  })
})

/**
 * Regression test: pelepasan alokasi.
 *
 * Laporan (2026-12-05): alokasi Dana Darurat 650.000 di Blu BCA hilang menjadi
 * 0 setelah modal dibuka dan kolom nominal dikosongkan.
 *
 * Versi pertama perbaikan mengizinkan `amount === 0` sebagai "lepas". Itu
 * membuat kolom kosong — yang mudah terjadi saat mengedit — menjadi perintah
 * hapus. Pelepasan sekarang aksi tersendiri dengan konfirmasi dua langkah.
 */
describe('Alokasi bisa dilepas, tetapi tidak karena kolom kosong', () => {
  it('Simpan tetap menolak nominal nol', () => {
    const block = modal.match(/const canSave = computed\([\s\S]*?\n\)/)?.[0] ?? ''
    expect(block, 'computed canSave tidak ditemukan').toBeTruthy()
    expect(block).toMatch(/amount\.value > 0/)
    expect(block).not.toMatch(/isReleasing/)
  })

  it('save menolak nol tanpa jalur pelepas', () => {
    const save = modal.match(/const save = async \(\) => \{[\s\S]*?\n\}/)?.[0] ?? ''
    expect(save).toMatch(/if \(amount\.value <= 0\) \{/)
    expect(save).not.toMatch(/isReleasing/)
  })

  it('pelepasan lewat dialog konfirmasi, bukan klik kedua di tempat', () => {
    // Klik-kedua-di-tempat duduk tepat di bawah pemilih akun; alokasi 650.000
    // pernah hilang karena klik tak sengaja di sana.
    const block = modal.match(/const release = \(\) => \{[\s\S]*?\n\}/)?.[0] ?? ''
    expect(block, 'fungsi release tidak ditemukan').toBeTruthy()
    expect(block).toMatch(/ui\.openConfirmModal\(/)
    expect(block).toMatch(/variant: 'danger'/)
    expect(block).toMatch(/allocate\(fundId\.value!, accountId\.value!, 0\)/)
    expect(block).not.toMatch(/isConfirmingRelease/)
  })

  it('tombol lepas hanya muncul bila ada alokasi untuk dilepas', () => {
    expect(modal).toMatch(/const canRelease = computed/)
    expect(modal).toMatch(/!!existingAllocation\.value && !isSaving\.value/)
    expect(modal).toMatch(/v-if="canRelease"/)
    expect(modal).toMatch(/Lepas alokasi dari akun ini/)
  })

  it('nominal ikut akun saat akun diganti', () => {
    // Berpindah akun sambil membawa nominal akun sebelumnya adalah cara paling
    // mudah menyimpan angka yang salah.
    const block = modal.match(/watch\(accountId, \(\) => \{[\s\S]*?\n\}\)/)?.[0] ?? ''
    expect(block, 'watch accountId tidak ditemukan').toBeTruthy()
    expect(block).toMatch(/a\.accountId === accountId\.value/)
    expect(block).toMatch(/amountInput\.value = own \? formatThousands/)
  })
})
