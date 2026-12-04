import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

/**
 * Regression test: header Beranda berubah solid saat konten di-scroll.
 *
 * Bug yang dikunci di sini (ditemukan 2026-12-02):
 *
 *   Header tetap transparan selamanya, seberapa pun halaman di-scroll. Tidak
 *   ada error di console, jadi tidak ketahuan lewat pengujian biasa.
 *
 * Penyebabnya berlapis:
 *   1. `.dashboard-page` kehilangan `display:flex`, sehingga `.main-index`
 *      tidak punya tinggi pasti untuk menyusut. `flex:1 1 auto` jadi tidak
 *      berefek, elemen tumbuh setinggi isinya (1393px) dan tidak pernah
 *      overflow — scroller sebenarnya jadi `.glass-layer .main-slot`.
 *   2. Header hanya mendengarkan `#main-slot`, yang tidak pernah bergerak.
 *
 * Test ini mengunci dua kontrak: parent harus flex-column agar pane konten
 * benar-benar yang scroll, dan header harus mendengarkan lebih dari satu
 * kandidat sehingga bug yang sama tidak bisa diam-diam kembali.
 *
 * Catatan: test ini statis (membaca sumber), bukan render komponen, karena
 * proyek ini belum punya @vue/test-utils / environment DOM. Perilaku scroll
 * sungguhan diverifikasi di browser (lihat komentar di akhir berkas).
 */

// Akar proyek dari cwd, bukan dari kedalaman folder test ini: rantai
// '../../' berubah setiap kali test dipindah, dan diam-diam menunjuk folder
// yang salah. Vitest selalu berjalan dari akar proyek.
const root = process.cwd() + '/'

// Line ending dinormalkan ke "\n": di Windows berkas di-checkout sebagai CRLF.
const read = (relative: string) =>
  readFileSync(`${root}${relative}`, 'utf8').replace(/\r\n/g, '\n')

const dashboardPage = read('app/pages/dashboard/index.vue')
const header = read('app/components/layout/DashboardHeader.vue')

const styleBlock = (source: string, selector: string): string => {
  // Ambil isi aturan CSS untuk satu selector (cukup untuk kebutuhan test ini).
  const start = source.indexOf(`${selector} {`)
  if (start === -1) return ''
  const end = source.indexOf('}', start)
  return source.slice(start, end + 1)
}

describe('Beranda — pane yang scroll', () => {
  it('.dashboard-page tetap flex column', () => {
    // Tanpa ini `.main-index` tidak punya tinggi pasti dan `flex:1 1 auto`
    // tidak berefek, sehingga pane konten tumbuh setinggi isinya.
    const rule = styleBlock(dashboardPage, '.dashboard-page')
    expect(rule).toMatch(/display:\s*flex/)
    expect(rule).toMatch(/flex-direction:\s*column/)
  })

  it('.main-index bisa menyusut dan overflow', () => {
    const rule = styleBlock(dashboardPage, '.main-index')
    expect(rule).toMatch(/flex:\s*1 1 auto/)
    expect(rule).toMatch(/min-height:\s*0/)
    expect(rule).toMatch(/overflow-y:\s*auto/)
  })
})

describe('DashboardHeader — deteksi scroll', () => {
  it('tidak hanya bergantung pada satu selector', () => {
    // Pendengar tunggal ke #main-slot adalah penyebab bug ini tidak ketahuan.
    expect(header).toMatch(/findScrollers/)
    expect(header).toMatch(/\.glass-layer \.main-slot/)
  })

  it('hanya elemen yang benar-benar bisa scroll yang menentukan state', () => {
    // Layout wrapper tidak pernah bergerak; kalau ia ikut menentukan,
    // header akan selalu kembali transparan.
    expect(header).toMatch(/scrollHeight\s*<=\s*el\.clientHeight/)
  })

  it('melepas listener saat unmount', () => {
    expect(header).toMatch(/removeEventListener\('scroll'/)
  })
})

describe('DashboardHeader — setelah pindah halaman', () => {
  // Bug (2026-12-02): header transparan ketika kembali ke Beranda dari
  // halaman lain, walau halamannya sudah di-scroll.
  //
  // Header dipasang di LAYOUT, jadi tidak pernah remount. Pane yang ia
  // dengarkan (`<main id="main-slot">`) dimiliki HALAMAN dan menjadi node
  // baru setiap ganti route. Tanpa pemasangan ulang, listener tetap menempel
  // pada elemen yang sudah dilepas dari DOM: scroll halaman baru tidak
  // mengubah apa pun, dan header membeku pada state terakhirnya.
  it('memasang ulang listener setiap kali route berubah', () => {
    expect(header).toMatch(/watch\(\s*\(\) => route\.fullPath/)
    expect(header).toMatch(/await nextTick\(\)/)
    expect(header).toMatch(/attach\(\)/)
  })

  it('memakai useRoute, bukan hanya onMounted', () => {
    // onMounted hanya sekali seumur hidup layout; itu persis yang membuat
    // bug ini tidak terlihat pada muat pertama.
    expect(header).toMatch(/useRoute\(\)/)
    expect(header).toMatch(/onMounted\(\(\) => \{[\s\S]*?attach\(\)/)
  })
})

/**
 * Verifikasi perilaku di browser (manual, bukan CI):
 *
 *   scrollTop 0    -> header tidak punya class is-scrolled, background
 *                     transparan, border transparan
 *   scroll 500     -> is-scrolled aktif, background = warna permukaan,
 *                     borderBottom = hairline
 *   kembali ke 0   -> transparan lagi
 *   tema terang    -> menghasilkan permukaan terang, bukan gelap
 */
