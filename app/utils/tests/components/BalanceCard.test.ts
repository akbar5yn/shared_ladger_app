import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

/**
 * Regression test: kartu rekening di Beranda.
 *
 * Bug (2026-12-02): "tampilan card bank di beranda berbeda ketika hanya ada 1
 * bank dan ada 2 bank, seharusnya konsisten — ambil UI yang kondisi 2 bank
 * lengkap dengan field Dilindungi dan Bisa dipakai".
 *
 * Kartu itu dulu bercabang: dengan dua akun ia menampilkan dua baris angka
 * (Dilindungi / Bisa dipakai), dengan satu akun ia runtuh jadi satu kalimat.
 * Akibatnya kartu berubah bentuk hanya karena jumlah akun bertambah, dan
 * angka "bisa dipakai" — yang justru paling dipakai — hilang pada akun
 * tunggal.
 *
 * Sekarang kedua baris selalu tampil. Yang dibungkus hanya baris peringatan
 * saldo minus.
 */

const root = process.cwd() + '/'
const read = (p: string) => readFileSync(`${root}${p}`, 'utf8').replace(/\r\n/g, '\n')

const card = read('app/components/dashboard/BalanceCard.vue')

const stripComments = (source: string): string =>
  source
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')

const template = stripComments(card.slice(0, card.indexOf('<script')))

describe('Kartu rekening — konsisten antar jumlah akun', () => {
  it('dua baris angka selalu tampil', () => {
    // Dulu: `<dl v-if="accountCount > 1">` — hanya muncul dengan >= 2 akun.
    expect(template).toMatch(/<dl class="mt-3 flex flex-col gap-2">/)
    expect(template).not.toMatch(/<dl v-if=/)
  })

  it('menampilkan Dilindungi dan Bisa dipakai', () => {
    expect(template).toMatch(/>Dilindungi di sini</)
    expect(template).toMatch(/>Bisa dipakai di sini</)
  })

  it('tidak lagi punya kalimat pengganti untuk akun tunggal', () => {
    // "Rp X di rekening ini dilindungi" adalah cabang lama yang membuat
    // kartu satu akun kehilangan angka "bisa dipakai".
    expect(template).not.toMatch(/di rekening ini dilindungi/)
    expect(template).not.toMatch(/account-meta/)
  })

  it('peringatan saldo minus tetap bersyarat', () => {
    // Satu-satunya cabang yang tersisa, dan memang bergantung data.
    expect(template).toMatch(/v-if="accountIsNegative"/)
  })

  it('bar pemisah tetap ada', () => {
    expect(template).toMatch(/class="account-split mt-4"/)
    expect(template).toMatch(/account-split-protected/)
    expect(template).toMatch(/account-split-spendable/)
  })

  it('gaya untuk kalimat pengganti ikut dihapus', () => {
    // CSS mati tidak boleh tertinggal: ia menandai adanya dua gaya untuk
    // satu hal yang sama.
    expect(card).not.toMatch(/\.account-meta/)
  })
})
