import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

/**
 * Regression test: kartu Living di halaman Dana.
 *
 * Laporan (2026-12-04): "Living tidak penting Target Nominal karena Living
 * tidak punya target — ini uang berkala/panas. Kalau pakai bar progress dia
 * harus ada value pembanding, tapi value pembandingnya dari mana?"
 *
 * Jawabannya: pembanding yang benar untuk uang panas adalah WAKTU (sisa hari
 * sampai gaji berikutnya), bukan angka statis. Dan hitungannya sudah ada di
 * Beranda (BufferCard), jadi di sini hanya ditunjuk — bukan dihitung ulang,
 * mengikuti aturan "satu angka, satu tempat".
 *
 * Emergency/Sinking/Wealth tetap memakai target + bar: ketiganya memang
 * menabung menuju sesuatu, sehingga bar-nya jujur.
 */

const root = process.cwd() + '/'
const read = (p: string) => readFileSync(`${root}${p}`, 'utf8').replace(/\r\n/g, '\n')

const stripComments = (source: string): string =>
  source
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')

const funds = read('app/components/planning/PlanningFunds.vue')
const fundsCode = stripComments(funds)
const fundsTemplate = stripComments(funds.slice(0, funds.indexOf('<script')))

const crud = stripComments(read('app/components/planning/PlanningCrudModal.vue'))

describe('Living tidak punya target', () => {
  it('kartu Living tidak menampilkan bar progres', () => {
    // `v-if` bar harus mengecualikan Living, meski datanya masih menyimpan
    // angka target lama (Rp2.000.000) yang tidak pernah dihapus.
    expect(fundsTemplate).toMatch(/v-if="fund\.targetAmount && !isLiving\(fund\)"/)
  })

  it('kartu Living tidak menampilkan baris target', () => {
    // Baris "/ Rp ..." hanya untuk yang bukan Living.
    expect(fundsTemplate).toMatch(/v-if="!isLiving\(fund\) && fund\.targetAmount"/)
  })

  it('kartu Living menampilkan sisa hari dari siklus gajian', () => {
    expect(fundsTemplate).toMatch(/v-else-if="isLiving\(fund\) && daysRemaining !== null"/)
    expect(fundsTemplate).toMatch(/\{\{ daysRemaining \}\} hari lagi/)
  })

  it('angka sisa hari diambil dari /buffer/survival, bukan dihitung ulang', () => {
    // Menghitung ulang akan menghasilkan angka berbeda dengan Beranda saat
    // datanya belum segar — melanggar aturan "satu angka, satu tempah".
    expect(fundsCode).toMatch(/survival\.value\?\.survival\?\.daysRemaining/)
    expect(fundsCode).toMatch(/onMounted\(\(\) =>/)
    expect(fundsCode).toMatch(/if \(!survival\.value\) void loadBuffer\(\)/)
  })

  it('isLiving memeriksa fundType, bukan nama dana', () => {
    // Nama bisa diedit user; tipe tidak.
    expect(fundsCode).toMatch(/fund\.fundType === 'living'/)
  })

  it('modal Tambah/Ubah Dana menyembunyikan kolom Nominal untuk Living', () => {
    expect(crud).toMatch(/config\.kind === 'fund' && isLivingFund/)
    expect(crud).toMatch(/const isLivingFund = computed\([\s\S]{0,120}fundType === 'living'/)
  })

  it('modal Dana menyembunyikan tanggal target untuk Living', () => {
    // Tenggat hanya bermakna untuk dana yang menabung menuju angka. Living
    // diukur oleh waktu, dan tenggatnya sudah dihitung dari siklus gajian.
    expect(crud).toMatch(/v-if="config\.kind !== 'budget' && !isLivingFund"/)
  })

  it('Living tampil paling atas di halaman Dana', () => {
    // Angka yang paling sering dibaca: berapa yang boleh dipakai.
    expect(fundsCode).toMatch(/sort\([\s\S]{0,140}fundType === 'living'/)
  })

  it('Living tidak menawarkan toggle kunci', () => {
    // Living SELALU uang yang bisa dipakai, jadi toggle-nya menawarkan
    // keadaan yang mustahil.
    expect(fundsTemplate).toMatch(/v-if="!isLiving\(fund\)"[\s\S]{0,700}toggleProtected/)
    expect(fundsTemplate).toMatch(/v-else[\s\S]{0,200}Bisa dipakai harian/)
  })

  it('Emergency/Sinking/Wealth tetap boleh punya target', () => {
    // Tidak ada pengecualian untuk tipe lain — hanya Living yang disembunyikan.
    expect(fundsTemplate).toMatch(/v-if="fund\.targetAmount && !isLiving\(fund\)"/)
  })
})
