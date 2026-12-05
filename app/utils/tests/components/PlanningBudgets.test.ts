import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

/**
 * Regression test: label periode layar Anggaran.
 *
 * Bug (2026-12-04): layar Anggaran menulis "November 2026" padahal menampilkan
 * anggaran Desember.
 *
 * Penyebabnya dua sumber periode berbeda dipakai di satu komponen:
 *   - label dari `metrics.period` (hasil `/advisor/overview`) -> SIKLUS GAJIAN,
 *     periodenya 28 Nov – 28 Des, jadi labelnya "November";
 *   - isi dari `budgets/usage` -> KALENDER, periodenya 1 – 31 Des.
 *
 * Anggaran selalu kalender (keputusan 2026-12-04), jadi labelnya harus datang
 * dari sumber yang sama dengan daftar anggarannya.
 */

const root = process.cwd() + '/'
const read = (p: string) => readFileSync(`${root}${p}`, 'utf8').replace(/\r\n/g, '\n')

const budgets = read('app/components/planning/PlanningBudgets.vue')
const advisor = read('app/composables/useAdvisor.ts')

const stripComments = (source: string): string =>
  source
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')

const budgetsCode = stripComments(budgets)

describe('Layar Anggaran — label periode', () => {
  it('label datang dari periode anggaran, bukan metrics', () => {
    expect(budgetsCode).toMatch(/const p = budgetPeriod\.value/)
    expect(budgetsCode).not.toMatch(/metrics\.value\?\.period/)
  })

  it('komponen tidak lagi membaca metrics', () => {
    // metrics memakai siklus gajian; selama masih di-destructure, mudah
    // kembali dipakai untuk label dan bug-nya balik diam-diam.
    expect(budgetsCode).not.toMatch(/\bmetrics\b/)
  })

  it('menampilkan "—" bila periode anggaran belum dimuat', () => {
    // Jangan jatuh ke metrics sebagai cadangan — itu persis bug-nya.
    expect(budgetsCode).toMatch(/if \(!p\) return '—'/)
  })
})

describe('useAdvisor — menyimpan periode anggaran', () => {
  it('menyimpan period dari budgets/usage', () => {
    expect(advisor).toMatch(/budgetPeriod\.value = b\?\.period \?\? null/)
  })

  it('mengembalikan budgetPeriod', () => {
    expect(advisor).toMatch(/budgetPeriod,/)
  })

  it('period bertipe sama dengan metrics.period', () => {
    // Satu tipe untuk keduanya supaya pergantian sumber tidak diam-diam
    // merusak format tanggal.
    expect(advisor).toMatch(/useState<IAdvisorMetrics\['period'\] \| null>/)
  })
})

describe('Saran anggaran dari riwayat', () => {
  const service = read('app/services/fund.service.ts')

  it('useAdvisor mengambil saran bersamaan dengan anggaran', () => {
    expect(advisor).toMatch(/budgetService\(\)\.suggestions\(\)/)
    expect(advisor).toMatch(/budgetSuggestions\.value = s\?\.suggestions \?\? \[\]/)
    expect(advisor).toMatch(/budgetSuggestions,/)
  })

  it('service punya jalur suggestions', () => {
    expect(service).toMatch(/suggestions\(months\?: number\)/)
    expect(service).toMatch(/\/budgets\/suggestions/)
  })

  it('menyimpan dasar hitungan (berapa bulan data)', () => {
    // Tanpa `monthsWithData`, UI tidak bisa menyatakan seberapa lemah saran
    // itu — saran dari 1 bulan beda jauh dengan dari 3.
    expect(service).toMatch(/monthsWithData: number/)
  })

  it('layar menampilkan saran dengan tombol Pakai', () => {
    expect(budgetsCode).toMatch(/v-for="s in suggestions"/)
    expect(budgetsCode).toMatch(/@click="applySuggestion\(s\)"/)
    expect(budgetsCode).toMatch(/\{\{ s\.monthsWithData \}\} bulan data/)
  })

  it('Pakai membuka mode BUAT, bukan ubah', () => {
    // Memberi `id` akan berubah jadi mengubah anggaran yang sudah ada — padahal
    // server hanya menyarankan kategori yang BELUM punya anggaran.
    const block =
      budgetsCode.match(/const applySuggestion[\s\S]*?\n\}/)?.[0] ?? ''
    expect(block, 'blok applySuggestion tidak ditemukan').toBeTruthy()
    expect(block).not.toMatch(/id:/)
    expect(block).toMatch(/amountInput: String\(s\.average\)/)
  })
})

describe('Navigasi bulan & perbandingan', () => {
  it('punya tombol bulan sebelumnya dan berikutnya', () => {
    expect(budgetsCode).toMatch(/aria-label="Bulan sebelumnya"/)
    expect(budgetsCode).toMatch(/aria-label="Bulan berikutnya"/)
    expect(budgetsCode).toMatch(/@click="goPrevious"/)
    expect(budgetsCode).toMatch(/@click="goNext"/)
  })

  it('tombol bulan berikutnya tidak melewati bulan berjalan', () => {
    // Tanpa ini, menekan › terus akan menampilkan bulan yang belum terjadi.
    const block = budgetsCode.match(/const goNext[\s\S]*?\n\}/)?.[0] ?? ''
    expect(block).toBeTruthy()
    expect(block).toMatch(/canGoNext\.value/)
  })

  it('perbandingan mengembalikan null bila bulan lalu tidak punya anggaran', () => {
    // Membandingkan dengan nol menghasilkan "lebih banyak Rp X" yang seolah
    // nyata, padahal hanya berarti bulan lalu tidak mencatatnya.
    const block = budgetsCode.match(/const spentDelta[\s\S]*?\n\}/)?.[0] ?? ''
    expect(block).toBeTruthy()
    expect(block).toMatch(/if \(!now \|\| !before\) return null/)
  })

  it('perbandingan memakai terpakai, bukan anggaran', () => {
    const block = budgetsCode.match(/const spentDelta[\s\S]*?\n\}/)?.[0] ?? ''
    expect(block).toMatch(/now\.spent - before\.spent/)
  })

  it('menyembunyikan saran saat melihat bulan lampau', () => {
    expect(budgetsCode).toMatch(/if \(budgetMonth\.value\) return \[\]/)
  })

  it('saring saran yang sudah tampil di daftar utama', () => {
    // Daftar utama kini menampilkan kategori ber-riwayat tanpa anggaran, dan
    // saran juga menargetkan kategori tanpa anggaran — tanpa saringan ini satu
    // kategori muncul dua kali.
    expect(budgetsCode).toMatch(/budgetSuggestions\.value\.filter\(\(s\) => !listed\.has\(s\.category\)\)/)
  })

  it('baris tanpa anggaran tetap bisa membuka form dengan saran terisi', () => {
    const block = budgetsCode.match(/const openCrud[\s\S]*?\n\}/)?.[0] ?? ''
    expect(block).toBeTruthy()
    // budgetId null = baris tampil karena riwayat; id tidak boleh dikirim.
    expect(block).toMatch(/\.\.\.\(budget\?\.budgetId \? \{ id: budget\.budgetId \} : \{\}\)/)
    expect(block).toMatch(/suggested\?\.average/)
  })

  it('meneruskan bulan yang sedang dilihat ke modal', () => {
    // Tanpa ini modal membuat anggaran untuk bulan BERJALAN, sehingga menekan
    // "Tambah" di November menghasilkan anggaran Desember.
    const block = budgetsCode.match(/const openCrud[\s\S]*?\n\}/)?.[0] ?? ''
    expect(block).toMatch(/month: viewed\.month/)
    expect(block).toMatch(/year: viewed\.year/)
    expect(block).toMatch(/budgetMonth\.value \?\? currentMonth\.value/)
  })
})

describe('Bar — tetap tampil tanpa anggaran', () => {
  it('bar dirender untuk semua baris, bukan hanya yang beranggaran', () => {
    // Dulu wadah bar dibungkus `v-if="b.hasBudget"`, jadi bulan tanpa anggaran
    // tidak punya visual sama sekali ("di November tidak ada grafiknya").
    expect(budgetsCode).not.toMatch(/<div\s+v-if="b\.hasBudget"[\s\S]{0,120}h-1\.5/)
    expect(budgetsCode).toMatch(/:style="\{ width: `\$\{barWidth\(b\)\}%` \}"/)
  })

  it('barWidth punya dua cabang: terhadap anggaran dan terhadap total', () => {
    const block = budgetsCode.match(/const barWidth[\s\S]*?\n\}/)?.[0] ?? ''
    expect(block).toBeTruthy()
    expect(block).toMatch(/if \(b\.hasBudget\) return Math\.min\(b\.usagePercent/)
    expect(block).toMatch(/b\.spent \/ total/)
  })

  it('warna bar tanpa anggaran netral, bukan aksen', () => {
    // Aksen menyiratkan capaian/pelebihan. Tanpa target, memakai aksen akan
    // terbaca seolah ada yang dilanggar.
    const at = budgetsCode.indexOf(':class="b.hasBudget')
    expect(at, 'kondisi warna bar tidak ditemukan').toBeGreaterThan(-1)

    const block = budgetsCode.slice(at, at + 320)
    expect(block).toMatch(/bg-rose-500/)
    expect(block).toMatch(/bg-amber-400/)
    expect(block).toMatch(/bg-slate-400/)
  })

  it('catatan kaki menjelaskan kedua makna bar', () => {
    expect(budgetsCode).toMatch(/Bar kuning menunjukkan pemakaian anggaran/)
    expect(budgetsCode).toMatch(/porsi terhadap total pengeluaran/)
  })
})

describe('Perpindahan bulan tidak menggeser angka lain', () => {
  it('setBudgetMonth hanya memengaruhi budgets/usage', () => {
    // `overview()` dipakai AdvisorInsight dan DrawerAdvisor. Menggeser bulan
    // untuk mereka akan membuat Beranda ikut berpindah bulan.
    expect(advisor).toMatch(/budgetService\(\)\.usage\(bm\?\.month, bm\?\.year\)/)
    expect(advisor).toMatch(/advisorService\(\)\.overview\(\)/)
    expect(advisor).toMatch(/const setBudgetMonth = async/)
  })

  it('bulan sebelumnya dihitung menurut kalender Jakarta', () => {
    // Kalau memakai UTC, tepat tanggal 1 dini hari WIB bulannya melompat.
    expect(advisor).toMatch(/previousMonthOf = \(current: TMonth \| null\)/)
    expect(advisor).toMatch(/jakartaParts\(new Date\(\)\)/)
  })

  it('menyimpan anggaran bulan sebelumnya untuk perbandingan', () => {
    expect(advisor).toMatch(/budgetService\(\)\.usage\(prev\?\.month, prev\?\.year\)/)
    expect(advisor).toMatch(/previousBudgets\.value = pb\?\.budgets \?\? \[\]/)
    expect(advisor).toMatch(/previousBudgets,/)
  })
})
