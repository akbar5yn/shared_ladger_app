import { describe, expect, it } from 'vitest'
import { accountMatchesApp, mapInstalledApps, suggestedAccountName } from '../../../composables/bankAppOptions'

/**
 * Guard untuk pemisahan dua urusan yang dulu tercampur (2026-12-02).
 *
 * Laporan aslinya:
 *   - "listing akun itu cerminan dari akun bank yang terinstall; contoh gua baru
 *     hapus BCA, harusnya di listing modal nggak ada"
 *   - "kalau dilepaskan notifikasi dari akun yang ditautkan, nggak bakal nyentuh
 *     state yang ada di modal"
 *
 * Jadi modal Tambah Akun harus cermin APLIKASI TERPASANG, dan penyambungan
 * notifikasi (urusan Pengaturan) tidak boleh mengubah daftar itu.
 */

const INSTALLED = [
  { packageName: 'com.bcadigital.blu', label: 'Blu by BCA Digital' },
  { packageName: 'com.bca', label: 'BCA mobile' },
  { packageName: 'id.co.bni.wondr', label: 'BNI (Wondr)' },
]

const accounts = [
  { id: 'acc-blu', name: 'Blu BCA' },
  { id: 'acc-bca', name: 'BCA' },
]

const labelFor = (pkg: string) => pkg
const bankFor = (pkg: string) => (pkg.includes('bca') ? 'bca' : null)

describe('mapInstalledApps — modal = cermin aplikasi terpasang', () => {
  it('hanya menampilkan aplikasi yang dilaporkan perangkat', () => {
    const blu = { packageName: 'com.bcadigital.blu', label: 'Blu by BCA Digital' }
    const rows = mapInstalledApps([blu], [], [], labelFor, bankFor)

    // BCA dan BNI tidak terpasang, jadi tidak muncul — inilah keluhan
    // "gua baru hapus BCA, harusnya di listing modal nggak ada".
    expect(rows.map((r) => r.packageName)).toEqual(['com.bcadigital.blu'])
  })

  it('mengosongkan daftar bila perangkat tidak melaporkan apa pun', () => {
    expect(mapInstalledApps([], [], accounts, labelFor, bankFor)).toEqual([])
  })

  it('menandai aplikasi yang akunnya sudah dibuat', () => {
    const rows = mapInstalledApps(INSTALLED, [], accounts, labelFor, bankFor)

    expect(rows.find((r) => r.packageName === 'com.bcadigital.blu')?.hasAccount).toBe(true)
    expect(rows.find((r) => r.packageName === 'com.bcadigital.blu')?.accountName).toBe('Blu BCA')
    expect(rows.find((r) => r.packageName === 'id.co.bni.wondr')?.hasAccount).toBe(false)
  })

  it('melepas sambungan TIDAK mengubah apakah akun sudah ada', () => {
    // Inilah keluhan "nggak bakal nyentuh state yang ada di modal".
    const mappings = [{ sourcePkg: 'com.bcadigital.blu', account: { name: 'Blu BCA' } }]

    const connected = mapInstalledApps(INSTALLED, mappings, accounts, labelFor, bankFor)
    const disconnected = mapInstalledApps(INSTALLED, [], accounts, labelFor, bankFor)

    const before = connected.find((r) => r.packageName === 'com.bcadigital.blu')
    const after = disconnected.find((r) => r.packageName === 'com.bcadigital.blu')

    expect(before?.hasAccount).toBe(true)
    expect(after?.hasAccount).toBe(true)
    expect(after?.accountName).toBe('Blu BCA')

    // Yang berubah hanya status sambungan, bukan isi daftar modal.
    expect(before?.connectedTo).toBe('Blu BCA')
    expect(after?.connectedTo).toBeNull()
  })
})

describe('suggestedAccountName', () => {
  it('membuang bagian "by ..." yang tidak perlu jadi nama akun', () => {
    expect(suggestedAccountName('Blu by BCA Digital')).toBe('Blu')
  })

  it('membuang isi tanda kurung', () => {
    expect(suggestedAccountName('BNI (Wondr)')).toBe('BNI')
  })
})

describe('accountMatchesApp', () => {
  it('mencocokkan "Blu BCA" dengan label "Blu by BCA Digital"', () => {
    expect(accountMatchesApp('Blu BCA', 'Blu by BCA Digital')).toBe(true)
  })

  it('TIDAK mencocokkan potongan yang terlalu pendek', () => {
    // "BC" tidak boleh dianggap mewakili BCA maupun BNI.
    expect(accountMatchesApp('BC', 'BCA mobile')).toBe(false)
    expect(accountMatchesApp('BI', 'BNI (Wondr)')).toBe(false)
  })

  it('mengembalikan false untuk nama kosong', () => {
    expect(accountMatchesApp('', 'BCA mobile')).toBe(false)
    expect(accountMatchesApp('BCA', '')).toBe(false)
  })
})
