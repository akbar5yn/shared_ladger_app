import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import {
  ALLOWED_PACKAGES,
  ALLOWED_SOURCES,
  isAllowedPackage,
  sourceBank,
  sourceLabel,
} from '../../../../constant/package.helper'

/**
 * Daftar sumber notifikasi harus sama di klien dan backend.
 *
 * Sejarah bug-nya penting:
 *
 *  #2 (lama): klien menyaring per kata kunci pendek (`bca`) sementara perangkat
 *     mengirim package (`com.bca`). Notifikasi lolos di native lalu dibuang
 *     diam-diam di JS.
 *
 *  #3 (2026-12-02): penyaringan per NAMA BANK membuat dua aplikasi BCA
 *     (`com.bca` dan `com.bcadigital.blu`) tidak bisa dibedakan, sehingga satu
 *     pemetaan membajak rekening yang lain.
 *
 * Aturan sekarang: daftar menyebut PACKAGE APLIKASI, dan pencocokan harus
 * PERSIS (`includes` akan meloloskan `com.contoh.bca`).
 */

const root = process.cwd() + '/'
const read = (p: string) => readFileSync(`${root}${p}`, 'utf8').replace(/\r\n/g, '\n')

const backendBanks = read('../shared-ledger-api/src/common/constants/banks.constant.ts')

/**
 * Semua tangkapan grup pertama. `m[1]` bertipe `string | undefined` di bawah
 * `noUncheckedIndexedAccess`, dan test ini ikut di-typecheck saat build.
 */
const captureAll = (source: string, pattern: RegExp): string[] =>
  [...source.matchAll(pattern)]
    .map((m) => m[1])
    .filter((v): v is string => typeof v === 'string')

/** Package yang didaftarkan backend, dari `packages: [...]`. */
const backendPackages = [...backendBanks.matchAll(/packages:\s*\[([^\]]+)\]/g)]
  .flatMap((m) => captureAll(m[1] ?? '', /'([^']+)'/g))

describe('Daftar sumber — klien', () => {
  it('mengenali package BCA mobile dan Blu sebagai dua sumber berbeda', () => {
    expect(ALLOWED_PACKAGES).toContain('com.bca')
    expect(ALLOWED_PACKAGES).toContain('com.bcadigital.blu')
  })

  it('mengenali paket Blu BCA dari perangkat', () => {
    // Inilah paket yang dilaporkan user: com.bcadigital.blu.
    expect(isAllowedPackage('com.bcadigital.blu')).toBe(true)
  })

  it('mengenali paket BNI Wondr', () => {
    expect(isAllowedPackage('id.co.bni.wondr')).toBe(true)
  })

  it('TIDAK meloloskan package yang hanya mirip', () => {
    // `includes('bca')` akan meloloskan ini — itu bug yang harus dicegah.
    expect(isAllowedPackage('com.contoh.bca')).toBe(false)
  })

  it('mengenali varian flavor dengan akhiran titik', () => {
    expect(isAllowedPackage('com.bca.staging')).toBe(true)
  })

  it('memberi label yang membedakan dua aplikasi BCA', () => {
    expect(sourceLabel('com.bca')).not.toBe(sourceLabel('com.bcadigital.blu'))
  })

  it('mengetahui bank pemilik package', () => {
    expect(sourceBank('com.bcadigital.blu')).toBe('bca')
    expect(sourceBank('com.bca')).toBe('bca')
  })

  it('paket tak dikenal memakai namanya sendiri sebagai label', () => {
    expect(sourceLabel('com.tidak.dikenal')).toBe('com.tidak.dikenal')
  })
})

describe('Daftar sumber — klien vs backend', () => {
  it('setiap package klien juga didaftarkan backend', () => {
    for (const pkg of ALLOWED_PACKAGES) {
      expect(backendPackages).toContain(pkg)
    }
  })

  it('klien tidak ketinggalan package yang didukung backend', () => {
    // Kalau backend menambah aplikasi dan klien tidak, notifikasinya dibuang
    // diam-diam sebelum pernah dikirim (bug #2).
    const nonTest = ALLOWED_SOURCES.filter((s) => !s.isTest).map((s) => s.pkg)
    const backendNonTest = backendPackages.filter((p) => p !== 'org.telegram.messenger')

    for (const pkg of backendNonTest) {
      expect(nonTest).toContain(pkg)
    }
  })
})
