import { describe, expect, it } from 'vitest'
import { readFileSync, readdirSync, type Dirent } from 'node:fs'
import { join } from 'node:path'
import {
  CATEGORIES,
  categoryIcon,
  categoryLabel,
  expenseCategories,
  incomeCategories,
} from '../../../constants/categories'

/**
 * Regression test: metadata kategori dari SATU sumber.
 *
 * Sebelum `constants/categories.ts`, label dan ikon kategori tersebar di enam
 * file dan saling bertentangan:
 *
 *   - `cafe` = "Jajan" di tiga tempat, "Kafe" di satu tempat;
 *   - `snack` = "Camilan" di satu tempat, "Jajan" di dua tempat;
 *   - `food`, `cafe`, `snack` semuanya memakai ikon `cake`;
 *   - `useManualTransaction` memakai `i-heroicons-cup-soda` — ikon itu tidak
 *     ada di set heroicons, sehingga tidak pernah tergambar. Itulah laporan
 *     "ikon jajan tidak muncul di beberapa tempat".
 */

const root = process.cwd() + '/'
const read = (p: string) => readFileSync(`${root}${p}`, 'utf8').replace(/\r\n/g, '\n')

const stripComments = (source: string): string =>
  source
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')

/** Semua berkas .ts/.vue di app/, kecuali node_modules dan hasil build. */
const listDir = (dir: string): Dirent[] => {
  try {
    return readdirSync(dir, { withFileTypes: true })
  } catch {
    return []
  }
}

const walk = (dir: string, out: string[] = []): string[] => {
  for (const e of listDir(dir)) {
    const p = join(dir, e.name)
    if (e.isDirectory()) {
      if (['node_modules', '.nuxt', 'dist', 'build', '.output'].includes(e.name)) continue
      walk(p, out)
    } else if (/\.(ts|vue)$/.test(e.name)) out.push(p)
  }
  return out
}

describe('Satu sumber metadata kategori', () => {
  it('setiap kategori punya label yang tidak kosong', () => {
    for (const c of CATEGORIES) {
      expect(c.label.trim(), `${c.key} label kosong`).not.toBe('')
    }
  })

  it('dua kategori tidak boleh punya label sama', () => {
    // Dulu `cafe` dan `snack` sama-sama "Jajan" di dua layar.
    const labels = CATEGORIES.map((c) => c.label)
    const dupes = labels.filter((l, i) => labels.indexOf(l) !== i)
    expect(dupes, `label kembar: ${dupes.join(', ')}`).toEqual([])
  })

  it('dua kategori tidak boleh punya ikon sama', () => {
    // Dulu `food`, `cafe`, `snack` semuanya `cake`.
    const icons = CATEGORIES.map((c) => c.icon)
    const dupes = icons.filter((l, i) => icons.indexOf(l) !== i)
    expect(dupes, `ikon kembar: ${dupes.join(', ')}`).toEqual([])
  })

  it('semua ikon berasal dari heroicons', () => {
    for (const c of CATEGORIES) {
      expect(c.icon, `${c.key} bukan heroicons`).toMatch(/^i-heroicons-/)
    }
  })

  it('tidak memakai ikon yang tidak ada di set heroicons', () => {
    // Diverifikasi lewat API Iconify (`api.iconify.design/heroicons.json`).
    // `cup-soda` dipakai `useManualTransaction` untuk `cafe` dan tidak pernah
    // tergambar — persis laporan "ikon jajan tidak muncul".
    //
    // Dicocokkan sebagai NAMA IKON PENUH, bukan substring: `airplane` akan
    // ikut mencocokkan `paper-airplane` yang justru valid.
    const BROKEN = [
      'i-heroicons-cup-soda',
      'i-heroicons-cup',
      'i-heroicons-airplane',
      'i-heroicons-heart-icon',
    ]
    const used = CATEGORIES.map((c) => c.icon)
    const broken = used.filter((i) => BROKEN.includes(i))

    expect(broken, `ikon tidak ada di heroicons: ${broken.join(', ')}`).toEqual([])
  })

  it('label pengeluaran dan pemasukan terpisah', () => {
    expect(expenseCategories().some((c) => c.key === 'salary')).toBe(false)
    expect(incomeCategories().some((c) => c.key === 'food')).toBe(false)
    expect(expenseCategories().some((c) => c.key === 'other')).toBe(true)
    expect(incomeCategories().some((c) => c.key === 'other')).toBe(true)
  })

  it('categoryLabel/kategoriIcon tidak pernah kosong', () => {
    for (const c of CATEGORIES) {
      expect(categoryLabel(c.key)).toBe(c.label)
      expect(categoryIcon(c.key)).toBe(c.icon)
    }
    // Kategori tidak dikenal: label = kuncinya sendiri, ikon = tag.
    expect(categoryLabel('tidak_ada')).toBe('tidak_ada')
    expect(categoryIcon('tidak_ada')).toBe('i-heroicons-tag')
    expect(categoryLabel(null)).toBe('')
    expect(categoryIcon(null)).toBe('i-heroicons-tag')
  })
})

describe('Pemilih kategori memakai sumber yang sama', () => {
  // Dibaca sebagai teks, bukan diimpor: mengimpor `useManualTransaction`
  // menarik store Pinia yang memanggil `defineStore` — auto-import Nuxt tidak
  // ada di lingkungan test, sehingga impornya gagal sebelum test berjalan.
  const manual = stripComments(read('app/composables/useManualTransaction.ts'))

  it('EXPENSE_CATEGORIES diturunkan dari CATEGORIES', () => {
    expect(manual).toMatch(
      /export const EXPENSE_CATEGORIES[\s\S]*?=\s*\n?\s*toCategoryOptions\(expenseCategories\(\)\)/,
    )
  })

  it('INCOME_CATEGORIES diturunkan dari CATEGORIES', () => {
    expect(manual).toMatch(
      /export const INCOME_CATEGORIES[\s\S]*?=\s*\n?\s*toCategoryOptions\(incomeCategories\(\)\)/,
    )
  })

  it('tidak lagi menulis daftar kategori tangan', () => {
    // Pola `{ value: 'food', ... }` adalah ciri daftar yang ditulis tangan.
    expect(manual).not.toMatch(/\{\s*value:\s*'food'/)
    expect(manual).not.toMatch(/cup-soda/)
  })

  it('expense dan income tidak tumpang tindih kecuali "other"', () => {
    const overlap = expenseCategories()
      .filter((c) => c.isIncome)
      .map((c) => c.key)
    expect(overlap).toEqual(['other'])
  })
})

describe('Tidak ada peta kategori lokal yang tersisa', () => {
  const files = walk(join(root, 'app'))

  it('hanya constants/categories.ts yang menulis label per kategori', () => {
    // Pola `food: '...'` adalah ciri peta label lokal.
    const offenders: string[] = []
    for (const f of files) {
      const rel = f.replace(/\\/g, '/')
      if (rel.endsWith('constants/categories.ts')) continue
      const src = stripComments(readFileSync(f, 'utf8'))
      if (/^\s*food:\s*['"]/.test(src) || /^\s*cafe:\s*['"]/.test(src)) {
        offenders.push(rel)
      }
    }
    expect(offenders, `peta label lokal di: ${offenders.join(', ')}`).toEqual([])
  })

  it('tidak ada yang mengimpor useIconMapper lagi', () => {
    const offenders = files.filter((f) =>
      /from\s+['"][^'"]*useIconMapper['"]/.test(readFileSync(f, 'utf8')),
    )
    expect(offenders.map((f) => f.replace(/\\/g, '/'))).toEqual([])
  })
})
