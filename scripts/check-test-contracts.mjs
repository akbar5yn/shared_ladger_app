import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

/**
 * Penjaga dokumentasi test.
 *
 * Kenapa ada: perubahan besar pernah menghapus perilaku yang sudah dijaga test
 * tanpa ada yang membaca test-nya, dan tanpa ada catatan kenapa baris itu
 * ditulis begitu. Dokumen saja tidak cukup — harus ada yang GAGAL kalau
 * dokumennya tertinggal.
 *
 * Yang diperiksa:
 *  1. Setiap file test punya baris di TEST-CONTRACTS.md.
 *  2. Setiap file test punya komentar header (alasan test itu ada).
 *  3. Setiap baris di TEST-CONTRACTS.md masih menunjuk file yang ada.
 */

const ROOT = process.cwd()
const TESTS_DIR = join(ROOT, 'app/utils/tests')
const CONTRACTS = join(ROOT, 'TEST-CONTRACTS.md')

const walk = (dir) => {
  const out = []
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) out.push(...walk(full))
    else if (entry.endsWith('.test.ts')) out.push(full)
  }
  return out
}

const read = (p) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n')

const problems = []

// --- 1. Dokumentasi ada dan bisa dibaca -------------------------------
let contracts
try {
  contracts = read(CONTRACTS)
} catch {
  console.error('TEST-CONTRACTS.md tidak ada. Buat dulu sebelum menjalankan ini.')
  process.exit(1)
}

// Baris tabel yang menyebut path test, mis. `| `lib/amount` |`
const documented = new Set(
  [...contracts.matchAll(/\|\s*`((?:lib|components)\/[a-z0-9-]+)`/gi)].map((m) => m[1]),
)

// --- 2. Setiap test terdaftar -----------------------------------------
const files = walk(TESTS_DIR).map((full) =>
  relative(TESTS_DIR, full).replace(/\\/g, '/').replace(/\.test\.ts$/, ''),
)

for (const id of files) {
  if (!documented.has(id)) {
    problems.push(
      `${id}.test.ts tidak punya baris di TEST-CONTRACTS.md — tambahkan kontraknya.`,
    )
  }
}

// --- 3. Setiap baris menunjuk file yang ada ---------------------------
for (const id of documented) {
  if (!files.includes(id)) {
    problems.push(
      `TEST-CONTRACTS.md menyebut ${id}, tetapi app/utils/tests/${id}.test.ts tidak ada.`,
    )
  }
}

// --- 4. Setiap test punya header (alasan test itu ada) ----------------
//
// Header boleh berada setelah `import` — yang penting ia muncul SEBELUM test
// pertama, supaya pembaca bertemu alasannya sebelum detailnya.
const headerless = []
for (const full of walk(TESTS_DIR)) {
  const src = read(full)
  const firstTest = src.search(/^\s*(describe|it)\(/m)
  const upToFirstTest = firstTest === -1 ? src : src.slice(0, firstTest)

  const hasHeader =
    upToFirstTest.includes('/**') || /^\s*\/\/.*$/m.test(upToFirstTest)

  if (!hasHeader) {
    headerless.push(relative(TESTS_DIR, full).replace(/\\/g, '/'))
  }
}

if (headerless.length) {
  problems.push(
    `Test tanpa komentar header (jelaskan kontrak yang dijaga): ${headerless.join(', ')}`,
  )
}

// --- Laporan ----------------------------------------------------------
if (problems.length) {
  console.error('\nTest documentation check FAILED:\n')
  for (const p of problems) console.error('  ✗ ' + p)
  console.error(
    `\n${problems.length} masalah. Lihat TEST-CONTRACTS.md bagian "Rules for a new test file".\n`,
  )
  process.exit(1)
}

console.log(
  `Test documentation OK — ${files.length} file test, semuanya terdaftar dan berheader.`,
)
