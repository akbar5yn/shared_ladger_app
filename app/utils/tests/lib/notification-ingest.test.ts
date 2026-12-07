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
const queue = stripComments(
  read('android/app/src/main/java/com/example/app/PendingQueue.kt'),
)
const uploader = stripComments(
  read('android/app/src/main/java/com/example/app/NotificationUploader.kt'),
)
const observer = stripComments(read('app/composables/useBankObserver.ts'))
const apiBase = stripComments(read('app/composables/useApiBase.ts'))

describe('Antrean lokal tidak hilang sebelum terkirim', () => {
  it('getPendingNotifications tidak menghapus antrean', () => {
    // Ini bug utamanya: satu baris `remove("pending_list")` menghapus
    // satu-satunya salinan sebelum sempat diunggah.
    const block =
      mainActivity.match(/fun getPendingNotifications[\s\S]*?\n {4}\}/)?.[0] ?? ''
    expect(block, 'getPendingNotifications tidak ditemukan').toBeTruthy()
    expect(block).not.toMatch(/remove\(/)
  })

  it('penghapusan hanya lewat PendingQueue.remove per id', () => {
    expect(mainActivity).toMatch(/PendingQueue\.remove\(context, id\)/)
    expect(queue).toMatch(/it\.optString\("id"\) != id/)
  })

  it('antrean rusak tidak memblokir seluruh antrean', () => {
    // Satu baris cacat tidak boleh membuat semua notifikasi hilang.
    expect(queue).toMatch(/catch \(e: Exception\)/)
    expect(queue).toMatch(/return emptyList\(\)/)
  })

  it('antrean punya batas, dan membuang yang tertua', () => {
    // Sekarang tidak dikosongkan saat dibaca, jadi bisa menumpuk.
    expect(queue).toMatch(/NotificationPrefs\.MAX_PENDING/)
    expect(queue).toMatch(/items\.removeAt\(0\)/)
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

  it('meminta rebind untuk aksi itu, bukan startForegroundService', () => {
    const block =
      bootReceiver.match(/fun onReceive[\s\S]*?\n {4}\}/)?.[0] ?? ''
    expect(block).toBeTruthy()
    // startForegroundService ditolak Android 12+ dari background, dan listener
    // ini memang dipasang sistem — bukan di-start sendiri.
    expect(bootReceiver).toMatch(/requestRebind\(context, action\)/)
    expect(bootReceiver).toMatch(/NotificationListenerService\.requestRebind/)
    expect(bootReceiver).not.toMatch(/startForegroundService/)
  })


  it('gagal menyalakan dari background tidak membuat app crash', () => {
    // Android 12+ bisa menolak rebind dari background.
    expect(bootReceiver).toMatch(/catch \(e: Exception\)/)
  })

  it('manifest mendaftarkan MY_PACKAGE_REPLACED', () => {
    const manifest = read('android/app/src/main/AndroidManifest.xml')
    expect(manifest).toMatch(/MY_PACKAGE_REPLACED/)
  })
})

/**
 * "Clear All" di Recents.
 *
 * Listener TIDAK dibunuh oleh ini — Android mengelolanya. Yang membuat
 * notifikasi berhenti justru kode yang mencoba memulihkannya: `onTaskRemoved`
 * memanggil setExactAndAllowWhileIdle tanpa try/catch (SecurityException di
 * Android 12+), dan `BootReceiver` menyalakan foreground service dari
 * background (ditolak). Keduanya sudah dihapus.
 */
describe('Clear All di Recents tidak mematikan penangkapan', () => {
  it('onTaskRemoved tidak memakai AlarmManager', () => {
    const block =
      listener.match(/override fun onTaskRemoved[\s\S]*?\n {4}\}/)?.[0] ?? ''
    expect(block, 'onTaskRemoved tidak ditemukan').toBeTruthy()
    expect(block).not.toMatch(/AlarmManager/)
    expect(block).not.toMatch(/setExact/)
  })

  it('onDestroy tidak memaksa start dari background', () => {
    const block =
      listener.match(/override fun onDestroy[\s\S]*?\n {4}\}/)?.[0] ?? ''
    expect(block).toBeTruthy()
    expect(block).not.toMatch(/startForegroundService/)
    expect(block).not.toMatch(/sendBroadcast/)
  })

  it('listener tidak dipanggil sebagai foreground service', () => {
    // startForeground dari service yang tidak di-start lewat
    // startForegroundService membuat sistem membunuhnya saat Clear All.
    expect(listener).not.toMatch(/startForeground\(/)
  })

  it('manifest tidak lagi menandai listener sebagai foreground service', () => {
    const manifest = read('android/app/src/main/AndroidManifest.xml')
    const service = manifest.match(/<service[\s\S]*?AppNotificationListener[\s\S]*?<\/service>/)?.[0] ?? ''
    expect(service, 'deklarasi service tidak ditemukan').toBeTruthy()
    expect(service).not.toMatch(/foregroundServiceType/)
    expect(service).toMatch(/BIND_NOTIFICATION_LISTENER_SERVICE/)
  })

  it('kartu status guard bisa ditutup pengguna', () => {
    // setOngoing(true) membuatnya mustahil dihilangkan, dan itulah yang
    // membuat "Clear All" terasa merusak aplikasi. Kartu status sekarang
    // dipasang guard, jadi kontrak ini diperiksa di sana.
    const guard = stripComments(
      read('android/app/src/main/java/com/example/app/NotificationGuardService.kt'),
    )
    expect(guard).toMatch(/setOngoing\(false\)/)
  })
})

/**
 * Daya tahan proses.
 *
 * Menghapus `startForeground` dari listener itu BENAR, tetapi tanpa pengganti
 * proses aplikasi kehilangan prioritas dan dibunuh Android saat idle. Yang
 * benar: foreground service TERPISAH, di-start dari Activity.
 */
describe('Guard service menjaga proses, terpisah dari listener', () => {
  const guard = stripComments(
    read('android/app/src/main/java/com/example/app/NotificationGuardService.kt'),
  )

  it('ada service terpisah untuk menjaga proses', () => {
    expect(guard).toMatch(/class NotificationGuardService\s*:\s*Service\(\)/)
    expect(guard).toMatch(/startForeground\(/)
  })

  it('di-start dari Activity, bukan dari receiver', () => {
    // startForegroundService dari BroadcastReceiver ditolak Android 12+.
    expect(mainActivity).toMatch(/NotificationGuardService\.start\(this\)/)
    expect(bootReceiver).not.toMatch(/NotificationGuardService/)
  })

  it('listener tetap bukan foreground service', () => {
    // Pemisahan ini yang mencegah bug #56 terulang.
    expect(listener).not.toMatch(/startForeground\(/)
    expect(guard).not.toMatch(/NotificationListenerService/)
  })

  it('manifest mendeklarasikan guard dengan tipe specialUse', () => {
    const manifest = read('android/app/src/main/AndroidManifest.xml')
    const block =
      manifest.match(/<service[\s\S]*?NotificationGuardService[\s\S]*?<\/service>/)?.[0] ?? ''
    expect(block, 'deklarasi guard tidak ditemukan').toBeTruthy()
    expect(block).toMatch(/foregroundServiceType="specialUse"/)
    expect(block).toMatch(/PROPERTY_SPECIAL_USE_FGS_TYPE/)
  })
})

describe('Izin runtime yang selama ini tidak pernah diminta', () => {
  it('POST_NOTIFICATIONS diminta saat aplikasi dibuka', () => {
    // Manifest saja tidak cukup di Android 13+: izin ini runtime.
    //
    // Diperiksa pada onCreate, bukan sekadar keberadaan fungsi — versi lemah
    // dari test ini tetap hijau walau pemanggilannya dihapus.
    const block =
      mainActivity.match(/override fun onCreate[\s\S]*?\n {4}\}/)?.[0] ?? ''
    expect(block, 'onCreate tidak ditemukan').toBeTruthy()
    expect(block).toMatch(/requestPostNotificationPermission\(\)/)
    expect(mainActivity).toMatch(/Manifest\.permission\.POST_NOTIFICATIONS/)
    expect(mainActivity).toMatch(/ActivityCompat\.requestPermissions/)
  })

  it('tidak mendeklarasikan izin yang tidak dipakai', () => {
    // Buang komentar dulu: dokumentasi menyebut nama izin ini untuk menjelaskan
    // kenapa ia TIDAK dipakai, dan memeriksa teks mentah akan salah menandai.
    const manifest = read('android/app/src/main/AndroidManifest.xml').replace(
      /<!--[\s\S]*?-->/g,
      '',
    )
    // Tidak ada kode yang menjadwalkan alarm.
    expect(manifest).not.toMatch(/SCHEDULE_EXACT_ALARM/)
    expect(manifest).not.toMatch(/USE_EXACT_ALARM/)
  })
})

/**
 * Akar "notifikasi tidak pernah muncul sama sekali".
 *
 * Daftar izin perangkat hanya ditulis dari halaman Pengaturan dan modal Tambah
 * Akun. Pada instalasi baru yang langsung membuka Beranda, daftar itu kosong
 * dan listener membuang SEMUA notifikasi.
 */
describe('Daftar izin disinkronkan saat aplikasi dibuka', () => {
  const plugin = read('app/plugins/notification-allowlist.client.ts')

  it('ada plugin yang menyinkronkan allowlist saat boot', () => {
    expect(plugin).toMatch(/useNotificationSources\(\)\.refresh\(\)/)
  })

  it('menunggu sesi siap sebelum memanggil server', () => {
    // Tanpa token, permintaan gagal dan daftar izin tidak pernah terisi.
    expect(plugin).toMatch(/auth\.isLoggedIn && !!auth\.token/)
  })

  it('kegagalan sinkronisasi tidak menahan aplikasi', () => {
    expect(plugin).toMatch(/try \{/)
    expect(plugin).toMatch(/catch/)
  })
})

/**
 * Daftar izin yang ditulis ke perangkat harus berisi PACKAGE, bukan kunci
 * pemetaan mentah.
 *
 * Pemetaan bisa tersimpan sebagai kunci lama (`telegram`), sementara listener
 * membandingkan dengan package asli (`org.telegram.messenger`). Menulis kunci
 * mentah membuat aplikasi itu tidak pernah cocok — gejalanya "notifikasi
 * Telegram ada, tapi tidak masuk ke aplikasi".
 */
describe('Daftar izin ditulis sebagai package', () => {
  const sources = read('app/composables/useNotificationSources.ts')

  it('sync memakai endpoint allowed-packages, bukan mappings mentah', () => {
    const block = sources.match(/const syncAllowedToDevice[\s\S]*?\n {2}\}/)?.[0] ?? ''
    expect(block, 'syncAllowedToDevice tidak ditemukan').toBeTruthy()
    expect(block).toMatch(/allowedPackages\(\)/)
    // Kunci mentah tidak boleh ditulis langsung.
    expect(block).not.toMatch(/mappings\.value\.map\(\(m\) => m\.sourcePkg\)/)
  })

  it('tidak menghapus izin perangkat saat server mengembalikan kosong', () => {
    // Permintaan yang gagal tidak boleh mengosongkan daftar yang sudah ada.
    const block = sources.match(/const syncAllowedToDevice[\s\S]*?\n {2}\}/)?.[0] ?? ''
    expect(block).toMatch(/!packages\.length && mappings\.value\.length/)
  })
})

/**
 * Guard service harus bertahan dari "Clear All".
 *
 * Tanpa `onTaskRemoved`, service ikut mati bersama task, proses kehilangan
 * prioritas, listener terlepas, dan notifikasi berhenti masuk sampai aplikasi
 * dibuka lagi.
 */
describe('Guard service bertahan dari Clear All', () => {
  const guard = stripComments(
    read('android/app/src/main/java/com/example/app/NotificationGuardService.kt'),
  )

  it('menangani onTaskRemoved dan menyalakan ulang dirinya', () => {
    const block = guard.match(/override fun onTaskRemoved[\s\S]*?\n {4}\}/)?.[0] ?? ''
    expect(block, 'onTaskRemoved tidak ditemukan').toBeTruthy()
    expect(block).toMatch(/NotificationGuardService::class\.java/)
    expect(block).toMatch(/startForegroundService|startService/)
  })

  it('memakai START_STICKY agar sistem menyalakannya lagi', () => {
    expect(guard).toMatch(/START_STICKY/)
  })
})

/**
 * Pengiriman dari native, supaya notifikasi masuk walau aplikasi tertutup.
 *
 * Sebelumnya hanya WebView yang mengirim, jadi notifikasi baru sampai ke
 * Ledger saat aplikasi dibuka — dan listener sudah menangkapnya berjam-jam
 * sebelumnya.
 */
describe('Native mengirim sendiri, tanpa WebView', () => {
  it('listener memanggil uploader setelah menyimpan', () => {
    const block =
      listener.match(/private fun processAndBroadcast[\s\S]*?\n {4}\}/)?.[0] ?? ''
    expect(block, 'processAndBroadcast tidak ditemukan').toBeTruthy()
    expect(block).toMatch(/NotificationUploader\.uploadQueue\(this\)/)
  })

  it('pengiriman tidak di main thread', () => {
    // HttpURLConnection di main thread = NetworkOnMainThreadException.
    const block =
      listener.match(/private fun processAndBroadcast[\s\S]*?\n {4}\}/)?.[0] ?? ''
    expect(block).toMatch(/Thread \{/)
  })

  it('hanya item yang terkirim dihapus dari antrean', () => {
    const block =
      uploader.match(/fun uploadQueue[\s\S]*?\n {4}\}/)?.[0] ?? ''
    expect(block, 'uploadQueue tidak ditemukan').toBeTruthy()
    expect(block).toMatch(/is Result\.Delivered -> \{[\s\S]*?PendingQueue\.remove/)
  })

  it('kegagalan menahan item, bukan menghapusnya', () => {
    const block =
      uploader.match(/fun uploadQueue[\s\S]*?\n {4}\}/)?.[0] ?? ''
    expect(block).toMatch(/is Result\.RetryLater ->/)
    expect(block).toMatch(/return/)
  })

  it('409 dianggap sudah terkirim (idempoten)', () => {
    // Server mengembalikan item yang sudah ada; aman dihapus dari antrean.
    expect(uploader).toMatch(/409 -> Result\.Delivered/)
  })

  /**
   * Kunci tanpa prefiks.
   *
   * `@capacitor/preferences` di Android menulis ke file `CapacitorStorage`
   * dengan nama kunci APA ADANYA. Test lama justru mengunci
   * `CapacitorStorage.auth_token`, sehingga ia "lulus" sambil native tidak
   * pernah menemukan token yang ditulis JS. Akibat nyata: setiap notifikasi
   * berhenti di antrean dengan alasan "token belum ada", walau pengguna sudah
   * login.
   *
   * Diverifikasi di perangkat:
   *   <string name="auth_token">eyJhbGciOiJIUzI1NiIs...</string>
   *   <string name="api_base">https://stg-ledger-api...</string>
   */
  it('token dibaca dengan kunci TANPA prefiks', () => {
    expect(uploader).toMatch(/KEY_TOKEN\s*=\s*"auth_token"/)
  })

  it('apiBase dibaca dengan kunci TANPA prefiks', () => {
    expect(uploader).toMatch(/KEY_API_BASE\s*=\s*"api_base"/)
  })

  it('tidak memakai prefiks CapacitorStorage pada nama kunci', () => {
    // Prefiks hanya milik nama FILE, bukan nama kunci.
    expect(uploader).not.toMatch(/"CapacitorStorage\.(auth_token|api_base)"/)
  })

  it('nama file SharedPreferences adalah CapacitorStorage', () => {
    expect(uploader).toMatch(/PREFS_FILE\s*=\s*"CapacitorStorage"/)
    expect(uploader).toMatch(/getSharedPreferences\(PREFS_FILE/)
  })

  it('tanpa token, item ditahan bukan dibuang', () => {
    expect(uploader).toMatch(/token belum ada/)
  })
})

/**
 * apiBase harus PERSISTEN.
 *
 * Sebelumnya hanya disimpan di variabel modul JavaScript. Native tidak bisa
 * membacanya, jadi tanpa ini pengiriman native tidak akan pernah tahu alamat
 * server dan diam-diam jatuh ke jalur lama.
 */
describe('apiBase tersedia untuk native', () => {
  it('setApiBase menulis ke Preferences', () => {
    expect(apiBase).toMatch(/Preferences\.set/)
    expect(apiBase).toMatch(/API_BASE_KEY/)
  })

  it('kunci sama dengan yang dibaca NotificationUploader.kt', () => {
    expect(apiBase).toMatch(/API_BASE_KEY = 'api_base'/)
    expect(uploader).toMatch(/KEY_API_BASE\s*=\s*"api_base"/)
  })
})

/**
 * Listener yang mati tanpa jejak.
 *
 * Gejala nyata di perangkat: izin akses notifikasi masih tercatat aktif, tetapi
 * listener sudah dilepas sistem. Aplikasi selalu menyimpulkan "sudah berjalan"
 * sehingga TIDAK PERNAH meminta rebind, dan notifikasi berhenti masuk sampai
 * izin dimatikan-menyalikan manual.
 *
 * Satu-satunya penanda jujur adalah denyut dari listener itu sendiri.
 */
describe('Liveness listener diukur dari denyut, bukan dari izin', () => {
  const prefs = stripComments(
    read('android/app/src/main/java/com/example/app/NotificationPrefs.kt'),
  )

  it('ada kunci dan ambang denyut', () => {
    expect(prefs).toMatch(/KEY_HEARTBEAT\s*=\s*"listener_heartbeat"/)
    expect(prefs).toMatch(/HEARTBEAT_STALE_MS/)
  })

  it('menyediakan pembacaan liveness', () => {
    expect(prefs).toMatch(/fun isListenerAlive\(/)
  })

  it('listener menulis denyut saat hidup dan saat menerima notifikasi', () => {
    expect(listener).toMatch(/NotificationPrefs\.heartbeat\(this\)/)
    expect(listener).toMatch(/startHeartbeat\(\)/)
  })

  it('listener menghapus denyut saat berhenti', () => {
    const block = listener.match(/override fun onDestroy[\s\S]*?\n {4}\}/)?.[0] ?? ''
    expect(block, 'onDestroy tidak ditemukan').toBeTruthy()
    expect(block).toMatch(/clearHeartbeat/)
  })

  it('MainActivity meminta rebind berdasarkan denyut, bukan izin', () => {
    const block = mainActivity.match(/override fun onResume[\s\S]*?\n {4}\}/)?.[0] ?? ''
    expect(block, 'onResume tidak ditemukan').toBeTruthy()
    expect(block).toMatch(/isListenerAlive\(\)/)
    expect(block).toMatch(/requestListenerRebind/)
  })

  it('MainActivity tidak lagi memakai pemeriksaan izin saja', () => {
    // `isNotificationRunning()` lama hanya membaca Settings.Secure.
    expect(mainActivity).not.toMatch(/isNotificationRunning/)
  })

  it('tidak memanggil startForegroundService pada listener', () => {
    // Listener dikelola sistem; panggilan ini ditolak dan membuat proses
    // dianggap nakal.
    expect(mainActivity).not.toMatch(/startForegroundService\(intent\)/)
  })
})

/**
 * Satu pemilik kartu status.
 *
 * Dulu listener memasang kartu (id 250201) dan guard memasang kartu kedua
 * (id 250202) dengan teks yang sama. Pengguna melihat dua notifikasi kembar
 * dengan angka yang sama.
 */
describe('Kartu status hanya dimiliki guard service', () => {
  const guard = stripComments(
    read('android/app/src/main/java/com/example/app/NotificationGuardService.kt'),
  )

  it('listener tidak memasang notifikasi sendiri', () => {
    expect(listener).not.toMatch(/manager\.notify\(/)
  })

  it('listener meminta guard memperbarui kartu', () => {
    expect(listener).toMatch(/NotificationGuardService\.refresh\(this\)/)
  })

  it('guard menyediakan refresh()', () => {
    expect(guard).toMatch(/fun refresh\(context: Context\)/)
  })
})

/**
 * Penghitung harian harus sadar tanggal di SEMUA pembaca.
 *
 * Guard dulu membaca `daily_count` mentah, sementara reset tanggal hanya
 * dilakukan listener. Angka kemarin tetap terpampang hari ini — itulah
 * "notifikasi nyangkut di angka yang sama".
 */
describe('Penghitung harian sadar tanggal', () => {
  const prefs = stripComments(
    read('android/app/src/main/java/com/example/app/NotificationPrefs.kt'),
  )
  const guard = stripComments(
    read('android/app/src/main/java/com/example/app/NotificationGuardService.kt'),
  )

  it('helper dailyCount mereset saat tanggal berganti', () => {
    const block = prefs.match(/fun dailyCount\([\s\S]*?\n {4}\}/)?.[0] ?? ''
    expect(block, 'dailyCount tidak ditemukan').toBeTruthy()
    expect(block).toMatch(/KEY_LAST_COUNT_DATE/)
  })

  it('guard memakai helper, bukan membaca kunci mentah', () => {
    expect(guard).toMatch(/NotificationPrefs\.dailyCount/)
    expect(guard).not.toMatch(/getInt\("daily_count"/)
  })
})
