import { describe, expect, it } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

/**
 * Regression test: animasi di CSS global.
 *
 * Bug (2026-12-02): "loading button simpan pakai icon loading rounded full
 * tapi animasinya gak muter".
 *
 * Penyebabnya tabrakan nama `@keyframes`:
 *
 *   - Tailwind: `@keyframes spin { to { transform: rotate(1turn) } }`
 *     dipakai `.animate-spin`, yang dipakai ikon loading Nuxt UI.
 *   - `login_style.css`: `@keyframes spin` yang HANYA mengubah variabel
 *     `--angle` (untuk efek conic-gradient), tidak memutar elemen sama sekali.
 *
 * Keduanya berada di bundel yang sama, dan definisi `login_style.css` datang
 * LEBIH AKHIR sehingga menang. `.animate-spin` lalu menjalankan animasi pada
 * variabel yang tidak dipakai ikon — ikon tampil utuh tapi diam.
 *
 * Aturannya: nama keyframes milik proyek tidak boleh memakai nama yang
 * dipakai Tailwind.
 */

const root = process.cwd() + '/'
const read = (p: string) => readFileSync(`${root}${p}`, 'utf8').replace(/\r\n/g, '\n')

const cssDir = `${root}app/assets/css`
const cssFiles = readdirSync(cssDir)
  .filter((f) => f.endsWith('.css'))
  .map((f) => join('app/assets/css', f))

/** Nama keyframes yang didefinisikan Tailwind dan dipakai utilitasnya. */
const TAILWIND_KEYFRAMES = ['spin', 'pulse', 'bounce', 'ping']

describe('Tabrakan @keyframes', () => {
  it('tidak ada keyframes proyek yang memakai nama milik Tailwind', () => {
    for (const file of cssFiles) {
      const source = read(file)
      for (const name of TAILWIND_KEYFRAMES) {
        // Hanya mendefinisikan, bukan sekadar memakai (`animation: spin`).
        expect(
          source,
          `${file} tidak boleh mendefinisikan @keyframes ${name}`,
        ).not.toMatch(new RegExp(`@keyframes\\s+${name}\\s*\\{`))
      }
    }
  })

  it('login_style.css tetap punya keyframes untuk efek sudutnya', () => {
    // Diganti nama menjadi angleSpin, bukan dihapus: efek conic-gradient di
    // halaman login bergantung padanya.
    const source = read('app/assets/css/login_style.css')
    expect(source).toMatch(/@keyframes\s+angleSpin\s*\{/)
    expect(source).toMatch(/--angle:\s*360deg/)
  })

  it('semua pemakaian ikut berganti nama', () => {
    const source = read('app/assets/css/login_style.css')
    const uses = [...source.matchAll(/animation:\s*([a-zA-Z-]+)/g)].map((m) => m[1])

    expect(uses.length).toBeGreaterThan(0)
    for (const name of uses) {
      expect(
        TAILWIND_KEYFRAMES,
        `login_style.css masih memakai keyframes Tailwind: ${name}`,
      ).not.toContain(name)
    }
  })

  it('utilitas Tailwind untuk spinner tetap ada di CSS yang dibangun', () => {
    // Nuxt UI memakai `animate-spin` pada ikon leading saat `loading`.
    // Kalau kelas ini tidak dihasilkan Tailwind, ikonnya tampil tapi diam.
    //
    // Diperiksa dari sumbernya: Tailwind v4 menurunkan utilitas dari string
    // literal di sumber yang dipindai, jadi kelasnya harus muncul di berkas
    // CSS proyek maupun di paket Nuxt UI.
    const projectCss = cssFiles.map(read).join('\n')
    const uiDist = `${root}node_modules/@nuxt/ui/dist`
    const uiPackage = readdirSync(uiDist, { recursive: true })
      .filter((f): f is string => typeof f === 'string' && /\.(mjs|js|css)$/.test(f))
      .map((f) => readFileSync(join(uiDist, f), 'utf8'))
      .join('\n')

    expect(
      projectCss.includes('animate-spin') || uiPackage.includes('animate-spin'),
      'tidak ada sumber yang menyebut animate-spin',
    ).toBe(true)
  })
})
