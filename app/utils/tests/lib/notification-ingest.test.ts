import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

/**
 * Guard untuk "notifikasi ingest tidak jalan, harus reset izin dulu".
 *
 * Tiga cacat yang saling menutupi:
 *
 *  1. Antrean lokal DIHAPUS saat dibaca, sebelum JS sempat mengunggahnya.
 *     Upload yang gagal (sinyal, token, API mati) menghilangkan satu-satunya
 *     salinan — tidak muncul di Ledger dan tidak pernah diulang.
 *  2. Listener yang dilepas sistem tidak pernah meminta rebind, sementara
 *     izinnya masih tercatat aktif — jadi tidak ada yang menyadari ia mati.
 *     Inilah sebab mematikan-menyalakan izin "memperbaiki": Android membuat
 *     ulang service-nya.
 *  3. `onDestroy` mengirim broadcast RESTART_SERVICE, tetapi receiver-nya hanya
 *     menangani BOOT_COMPLETED — broadcast itu sampai lalu diabaikan.
 *
 * Test statis: perilakunya hidup di Kotlin, tidak bisa dijalankan di Vitest.
 * Verifikasi nyata = `gradlew assembleStagingDebug` (sudah lolos) + uji di
 * perangkat.
 */

const root = process.cwd() + '/'
const read = (p: string) => readFileSync(`${root}${p}`, 'utf8').replace(/\r\n/g, '\n')

const stripComments = (source: string): string =>
  source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')

const mainActivity = stripComments(
  read('android/app/src/main/java/com/example/app/MainActivity.kt'),
)
const listener = stripComments(
  read('android/app/src/main/java/com/example/app/AppNotificationListener.kt'),
)
const bootReceiver = stripComments(
  read('android/app/src/main/java/com/example/app/BootReceiver.kt'),
)
const observer = stripComments(read('app/composables/useBankObserver.ts'))

describe('Antrean lokal tidak hilang sebelum terkirim', () => {
  it('getPendingNotifications tidak menghapus antrean', () => {
    // Ini bug utamanya: satu baris `remove("pending_list")` menghapus
    // satu-satunya salinan sebelum sempat diunggah.
    const block =
      mainActivity.match(/fun getPendingNotifications[\s\S]*?\n {4}\}/)?.[0] ?? ''
    expect(block, 'getPendingNotifications tidak ditemukan').toBeTruthy()
    expect(block).not.toMatch(/remove\(/)
  })

  it('penghapusan hanya lewat removePendingNotification per id', () => {
    expect(mainActivity).toMatch(/fun removePendingNotification/)
    expect(mainActivity).toMatch(/optString\("id"\) != id/)
  })

  it('antrean rusak tidak memblokir seluruh antrean', () => {
    // Satu baris cacat tidak boleh membuat semua notifikasi hilang.
    const block =
      mainActivity.match(/fun removePendingNotification[\s\S]*?\n {4}\}/)?.[0] ?? ''
    expect(block).toMatch(/try \{/)
  })

  it('JS menghapus item hanya setelah server mengonfirmasi', () => {
    const block =
      observer.match(/const checkPendingData[\s\S]*?\n {2}\}/)?.[0] ?? ''
    expect(block, 'checkPendingData tidak ditemukan').toBeTruthy()
    expect(block).toMatch(/if \(res\?\.id && item\.id\)/)
    expect(block).toMatch(/removePendingNotification\(\{ id: item\.id \}\)/)
  })

  it('JSON rusak di sisi JS tidak melempar', () => {
    const block =
      observer.match(/const checkPendingData[\s\S]*?\n {2}\}/)?.[0] ?? ''
    expect(block).toMatch(/try \{\s*const parsed = JSON\.parse/)
    expect(block).toMatch(/Array\.isArray\(parsed\)/)
  })

  it('antrean punya batas, dan membuang yang tertua', () => {
    // Sekarang tidak dikosongkan saat dibaca, jadi bisa menumpuk.
    expect(listener).toMatch(/NotificationPrefs\.MAX_PENDING/)
    expect(listener).toMatch(/array\.remove\(0\)/)
  })
})

describe('Listener yang terputus meminta rebind sendiri', () => {
  it('menangani onListenerDisconnected', () => {
    expect(listener).toMatch(/override fun onListenerDisconnected\(\)/)
  })

  it('meminta rebind, bukan hanya mencatat log', () => {
    const block =
      listener.match(/override fun onListenerDisconnected[\s\S]*?\n {4}\}/)?.[0] ?? ''
    expect(block, 'onListenerDisconnected tidak ditemukan').toBeTruthy()
    expect(block).toMatch(/NotificationListenerService\.requestRebind/)
  })
})

describe('Broadcast restart benar-benar ditangani', () => {
  it('receiver menangani RESTART_SERVICE, bukan hanya BOOT_COMPLETED', () => {
    expect(bootReceiver).toMatch(/com\.example\.app\.RESTART_SERVICE/)
    expect(bootReceiver).toMatch(/Intent\.ACTION_BOOT_COMPLETED/)
  })

  it('menyalakan listener untuk aksi itu', () => {
    const block =
      bootReceiver.match(/fun onReceive[\s\S]*?\n {4}\}/)?.[0] ?? ''
    expect(block).toBeTruthy()
    expect(block).toMatch(/startListener\(context, action\)/)
  })

  it('gagal menyalakan dari background tidak membuat app crash', () => {
    // Android 12+ bisa menolak startForegroundService dari background.
    expect(bootReceiver).toMatch(/catch \(e: Exception\)/)
  })

  it('manifest mendaftarkan MY_PACKAGE_REPLACED', () => {
    const manifest = read('android/app/src/main/AndroidManifest.xml')
    expect(manifest).toMatch(/MY_PACKAGE_REPLACED/)
  })
})
