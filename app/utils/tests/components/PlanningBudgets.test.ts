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
