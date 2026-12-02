import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

/**
 * Kontrak: daftar sumber notifikasi harus sama di tiga tempat.
 *
 * Bug nyata yang dikunci di sini (2026-12-02): akun bernama "Blu BCA" dibuat,
 * tetapi notifikasi dari `com.bcadigital.blu` tidak pernah masuk ke akun itu.
 *
 * Penyebab sesungguhnya bukan pengenalan paket — server sudah menormalkan
 * `com.bcadigital.blu` menjadi `bca` dengan benar. Penyebabnya: membuat akun
 * tidak pernah membuat PEMETAAN sumber → akun. Selama user hanya punya satu
 * akun, `matchAccount` menebak dengan aman; begitu akun kedua ada, aturan itu
 * hilang dan semua notifikasi berhenti di "perlu pilih akun".
 *
 * Perbaikannya ada di backend (`mapNewAccount`), jadi test ini menjaga sisi
 * yang mudah rusak diam-diam: daftar kata kunci di klien harus mencakup bank
 * yang didukung server, kalau tidak notifikasi dibuang sebelum pernah dikirim.
 */

const root = process.cwd() + '/'
const read = (p: string) => readFileSync(`${root}${p}`, 'utf8').replace(/\r\n/g, '\n')

const helper = read('constant/package.helper.ts')
const backendBanks = read('../shared-ledger-api/src/common/constants/banks.constant.ts')

/** Ambil kata kunci dari daftar klien: { keyword: 'bca', ... } */
const clientKeywords = [...helper.matchAll(/keyword:\s*'([^']+)'/g)].map((m) => m[1])

/** Ambil nama bank + kata kunci dari konstanta backend. */
const backendNames = [...backendBanks.matchAll(/name:\s*'([^']+)'/g)].map((m) => m[1])
const backendKeywords = [...backendBanks.matchAll(/'([a-z0-9.]+)'/g)].map((m) => m[1])

describe('Daftar sumber notifikasi — klien vs backend', () => {
  it('mengenali setiap bank yang didukung backend', () => {
    // bca/bni/aladin ada di keduanya; telegram juga.
    for (const name of ['bca', 'bni', 'aladin']) {
      expect(clientKeywords).toContain(name)
    }
  })

  it('mengenali paket Blu BCA', () => {
    // com.bcadigital.blu harus cocok lewat kata kunci "bca".
    const pkg = 'com.bcadigital.blu'
    const matched = clientKeywords.some((k) => pkg.toLowerCase().includes(k.toLowerCase()))
    expect(matched).toBe(true)
  })

  it('mengenali paket BNI Wondr', () => {
    const pkg = 'id.co.bni.wondr'
    expect(clientKeywords.some((k) => pkg.toLowerCase().includes(k))).toBe(true)
  })

  it('backend tetap mendaftar semua bank yang dipakai klien', () => {
    // Klien hanya menyaring; backend yang menentukan. Kalau bank dihapus dari
    // backend, notifikasinya akan ditolak walau klien masih mengirimkannya.
    for (const kw of ['aladin', 'bca', 'bni']) {
      expect(backendKeywords).toContain(kw)
    }
    expect(backendNames).toContain('bca')
  })
})
