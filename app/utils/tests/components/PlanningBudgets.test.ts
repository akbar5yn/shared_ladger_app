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
