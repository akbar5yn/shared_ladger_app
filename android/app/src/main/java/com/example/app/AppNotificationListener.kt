package com.example.app

import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.*
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import android.util.Log
import androidx.core.app.NotificationCompat
import java.text.SimpleDateFormat
import java.util.*
import android.app.Notification

class AppNotificationListener : NotificationListenerService() {

    private val tag = "APP_NOTIF"
    private val channelId = "notif_service_v1"
    private var lastText: String = ""
    private var lastPostTime: Long = 0

    // Helper biar SharedPreferences gak ngetik panjang terus
    private val prefs by lazy { NotificationPrefs.open(this) }

    override fun onCreate() {
        super.onCreate()
        Log.d(tag, "🔥 Servis onCreate: Memulai sistem pemantauan...")
        showStatusNotification()
    }

    private fun processAndBroadcast(sbn: StatusBarNotification) {
        val postTime = sbn.postTime

        val extras = sbn.notification.extras ?: return
        val title = extras.getCharSequence("android.title")?.toString() ?: "No Title"
        val text = extras.getCharSequence("android.text")?.toString() ?: ""
        val pkg = sbn.packageName ?: ""

        if (text == lastText && postTime == lastPostTime) return
        lastText = text
        lastPostTime = postTime

        saveToGudang(title, text, pkg, postTime)

        incrementDailyCount()
        showStatusNotification()

        Handler(Looper.getMainLooper()).post {
            val intent = Intent("com.example.app.NOTIFICATION_RECEIVED").apply {
                putExtra("title", title)
                putExtra("text", text)
                putExtra("pkg", pkg)
                putExtra("timestamp", postTime)
            }
            sendBroadcast(intent)
        }
        Log.i(tag, "✅ Berhasil Proses: $pkg")

        // Kirim ke server SEKARANG, dari native.
        //
        // Dulu pengiriman hanya dilakukan WebView, sehingga notifikasi baru
        // sampai ke Ledger saat aplikasi dibuka — dan kalau antrean sempat
        // dikosongkan, isinya hilang. Sekarang native mengirim sendiri, jadi
        // Ledger menerima notifikasi walau aplikasi tertutup.
        //
        // Dijalankan di thread background: NetworkOnMainThreadException kalau
        // tidak, dan listener tidak boleh tertahan menunggu jaringan.
        Thread {
            try {
                NotificationUploader.uploadQueue(this)
            } catch (e: Exception) {
                Log.w(tag, "Gagal kirim ke server: ${e.javaClass.simpleName}")
            }
        }.start()
    }

    private fun getDailyCount(): Int {
        val today = SimpleDateFormat("yyyy-MM-dd", Locale.getDefault()).format(Date())
        val savedDate = prefs.getString("last_count_date", "")
        var currentCount = prefs.getInt("daily_count", 0)

        if (today != savedDate) {
            currentCount = 0
            prefs.edit().putString("last_count_date", today).putInt("daily_count", 0).apply()
        }
        return currentCount
    }

    private fun incrementDailyCount() {
        val currentCount = getDailyCount() + 1
        prefs.edit().putInt("daily_count", currentCount).apply()
    }

    /**
     * Notifikasi status, BUKAN foreground service.
     *
     * Sebelumnya method ini memanggil `startForeground()`. Itu salah konsep:
     * `NotificationListenerService` dikelola sistem — ia dipasang saat izin
     * diberikan dan dijalankan ulang sendiri setelah reboot, jadi tidak perlu
     * (dan tidak boleh) dipaksa menjadi foreground service.
     *
     * Akibat memaksanya justru sebaliknya dari yang diinginkan: memanggil
     * `startForeground` dari dalam service yang tidak pernah di-start lewat
     * `startForegroundService` membuat sistem menganggapnya service biasa yang
     * gagal naik kelas, dan service itu ikut dibunuh saat pengguna menekan
     * "Clear All" di Recents.
     *
     * Sekarang ia hanya MEMASANG notifikasi biasa. Notifikasi itu yang memberi
     * tahu pengguna bahwa penangkapan aktif, tanpa mengubah cara sistem
     * mengelola service-nya.
     */
    private fun showStatusNotification() {
        Log.d(tag, "Membangun notifikasi status...")
        val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            if (!manager.areNotificationsEnabled()) {
                Log.e(tag, "❌ ERROR: Notifikasi aplikasi Shared Ledger di-BLOCK total oleh sistem!")
            }
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = manager.getNotificationChannel(channelId)
            if (channel != null && channel.importance == NotificationManager.IMPORTANCE_NONE) {
                Log.e(tag, "❌ ERROR: Channel $channelId di-set ke SILENT/NONE oleh user!")
            }

            manager.createNotificationChannel(
                NotificationChannel(
                    channelId,
                    "Layanan Pencatat Transaksi",
                    NotificationManager.IMPORTANCE_LOW,
                ).apply {
                    description = "Status penangkapan notifikasi bank"
                    setShowBadge(false)
                },
            )
        }

        val count = getDailyCount()
        val contentText =
            if (count > 0) "$count transaksi tercatat hari ini"
            else "Siap mencatat transaksi otomatis"

        val notification = NotificationCompat.Builder(this, channelId)
            .setContentTitle("${getString(R.string.app_name)} aktif")
            .setContentText(contentText)
            .setSmallIcon(android.R.drawable.stat_notify_sync)
            // Bisa ditutup pengguna: ini keterangan, bukan penjaga proses.
            // `setOngoing(true)` dulu membuatnya mustahil dihilangkan, dan
            // itulah yang membuat "Clear All" terasa merusak aplikasi.
            .setOngoing(false)
            .setAutoCancel(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setCategory(NotificationCompat.CATEGORY_STATUS)
            .build()

        try {
            manager.notify(STATUS_NOTIFICATION_ID, notification)
        } catch (e: Exception) {
            Log.e(tag, "Gagal memasang notifikasi status: ${e.message}")
        }
    }

    private companion object {
        /** Id notifikasi status; sama dengan yang diperiksa onNotificationRemoved. */
        const val STATUS_NOTIFICATION_ID = 250201
    }

    /**
     * Simpan satu notifikasi ke antrean lokal.
     *
     * Antrean TIDAK lagi dihapus saat dibaca (BUG-HISTORY #52), jadi isinya
     * bisa menumpuk kalau aplikasi lama tidak dibuka. Batas dan pembuangan yang
     * tertua ditangani [PendingQueue].
     */
    private fun saveToGudang(title: String, text: String, pkg: String, postTime: Long) {
        val item = org.json.JSONObject().apply {
            put("id", "$pkg-$postTime")
            put("title", title)
            put("text", text)
            put("pkg", pkg)
            // Kunci HARUS sama dengan yang dibaca klien (BANK_NOTIFICATION_KEYS
            // di useBankObserver: timestamp/time/postTime). Sebelumnya di sini
            // ditulis "time" sementara klien hanya membaca "timestamp", sehingga
            // jam kejadian hilang dan transaksi tercatat pada jam unggah.
            put("timestamp", postTime)
            put("time", postTime)
        }

        PendingQueue.add(this, item)
    }

    /**
     * Daftar package yang boleh ditangkap, DIBACA DARI STORAGE.
     *
     * Sebelumnya daftar ini hardcode: `listOf("bca", "aladin", "telegram")`.
     * Akibatnya aplikasi bank lain tidak akan pernah tertangkap, sekalipun
     * user menautkannya di aplikasi — dan itu sumber kebingungan "sudah
     * ditautkan tapi notifikasi tidak masuk".
     *
     * Sekarang daftarnya ditulis klien (lihat InstalledAppsPlugin.saveAllowedPackages)
     * dari data server, jadi satu sumber kebenaran: pemetaan per user.
     *
     * Kalau belum ada tautan sama sekali, TIDAK ADA yang ditangkap. Itu
     * disengaja: menangkap semua notifikasi HP tanpa izin user adalah perilaku
     * yang tidak boleh terjadi.
     */
    private fun allowedPackages(): Set<String> {
        val raw = prefs.getString(NotificationPrefs.KEY_ALLOWED_PACKAGES, "") ?: ""
        if (raw.isBlank()) return emptySet()

        return raw
            .split("\n")
            .map { it.trim().lowercase() }
            .filter { it.isNotEmpty() }
            .toSet()
    }

    /**
     * Cocokkan package notifikasi dengan daftar tautan.
     *
     * Dicocokkan PERSIS (atau varian flavor dengan akhiran titik), bukan
     * `contains`: dulu `contains("bca")` membuat `com.bcadigital.blu` dan
     * `com.bca` dianggap sama, padahal keduanya rekening berbeda.
     */
    private fun isAllowedPackage(pkg: String): Boolean {
        val value = pkg.lowercase()
        return allowedPackages().any { allowed ->
            value == allowed || value.startsWith("$allowed.")
        }
    }

    override fun onNotificationPosted(sbn: StatusBarNotification) {
        val pkg = sbn.packageName ?: return
        Log.d(tag, "🔔 Ada Notif Masuk dari: $pkg")

        val isAllowed = isAllowedPackage(pkg)

        // 🔥 LOG SEMUA NOTIF MASUK (DEBUG MODE)
        Log.d(tag, "📦 INCOMING NOTIF:")
        Log.d(tag, "   ➜ Package : $pkg")
        Log.d(tag, "   ➜ Allowed  : $isAllowed")
        Log.d(tag, "   ➜ Title    : ${sbn.notification.extras.getCharSequence("android.title")}")
        Log.d(tag, "   ➜ Text     : ${sbn.notification.extras.getCharSequence("android.text")}")

        if (!isAllowed) {
            Log.d(tag, "⛔ FILTERED OUT: $pkg")
            return
        }

        Log.d(tag, "✅ PASSED FILTER: $pkg")

        if ((sbn.notification.flags and Notification.FLAG_GROUP_SUMMARY) != 0) return

        val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
        val wl = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "App:NotifWakeLock")
        wl.acquire(3000)

        try {
            processAndBroadcast(sbn)
        } finally {
            if (wl.isHeld) wl.release()
        }
    }

    /**
     * Dipanggil Android saat listener dilepas dari sistem — sering terjadi
     * tanpa membunuh proses: app dioptimasi baterai, masuk Doze, atau user
     * membuka Settings.
     *
     * Inilah sebab gejala "kadang harus reset izin dulu": listener berhenti
     * menerima notifikasi, tetapi izinnya masih tercatat aktif, jadi
     * `isNotificationRunning()` di MainActivity tetap melaporkan "berjalan" dan
     * tidak ada yang meminta rebind. Mematikan-menyalakan izin di Settings
     * "memperbaiki" karena Android membuat ulang service-nya — bukan karena
     * izinnya rusak.
     */
    override fun onListenerDisconnected() {
        super.onListenerDisconnected()
        Log.w(tag, "🔌 Listener TERPUTUS dari sistem. Meminta rebind...")
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            NotificationListenerService.requestRebind(
                ComponentName(this, AppNotificationListener::class.java)
            )
        }
    }

    override fun onListenerConnected() {
        super.onListenerConnected()
        Log.d(tag, "🚀 Listener TERHUBUNG: Android mengizinkan akses notifikasi.")
        showStatusNotification()
        // Handler(Looper.getMainLooper()).postDelayed({ scanActiveNotifications() }, 1000)
        Handler(Looper.getMainLooper()).postDelayed({
            activeNotifications?.forEach { sbn ->
                val pkg = sbn.packageName ?: ""
                if (isAllowedPackage(pkg)) {
                    processAndBroadcast(sbn)
                }
            }
        }, 1000)
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int = START_STICKY

    /**
     * Dipanggil saat pengguna menggeser aplikasi dari daftar Recents.
     *
     * Inilah jalur yang sebelumnya rusak: "Clear All" di Recents TIDAK membunuh
     * `NotificationListenerService` — Android memasangnya sendiri — tetapi
     * handler ini memaksa memulai ulang service lewat AlarmManager dengan
     * `setExactAndAllowWhileIdle`. Di Android 12+ panggilan itu bisa melempar
     * `SecurityException` (izin SCHEDULE_EXACT_ALARM tidak dijamin diberikan),
     * dan karena tidak ada try/catch, pengecualian itu naik ke sistem dan
     * membuat proses aplikasi dianggap bermasalah — persis gejala "setelah
     * Clear All, notifikasi tidak masuk lagi".
     *
     * Sekarang: tidak ada alarm. Bila listener memang terlepas, Android
     * memanggil `onListenerDisconnected()` dan rebind diminta dari sana. Yang
     * perlu dilakukan di sini hanyalah memastikan notifikasi status tetap ada.
     */
    override fun onTaskRemoved(rootIntent: Intent?) {
        Log.d(tag, "⚠️ Aplikasi dihapus dari Recents. Listener tetap dipasang sistem.")
        showStatusNotification()
        super.onTaskRemoved(rootIntent)
    }

    /**
     * Dipanggil saat sistem membunuh service.
     *
     * Restart TIDAK dilakukan dari sini: Android sendiri yang memasang ulang
     * listener karena izinnya masih aktif, dan `onListenerDisconnected()`
     * menangani kasus ketika ia terlepas. Memaksa start dari background justru
     * ditolak di Android 12+ dan menambah risiko proses dianggap nakal.
     */
    override fun onDestroy() {
        Log.d(tag, "💀 Servis dihentikan sistem. Menunggu dipasang ulang oleh Android.")
        super.onDestroy()
    }

    override fun onNotificationRemoved(sbn: StatusBarNotification?, rankingMap: RankingMap?, reason: Int) {
        super.onNotificationRemoved(sbn, rankingMap, reason)

        // Notifikasi status kita sendiri dihapus (swipe, Clear All, atau sistem).
        // Ini TIDAK memengaruhi penangkapan: listener dikelola sistem, bukan
        // dijaga oleh notifikasi ini. Dipasang ulang supaya keterangannya tidak
        // hilang diam-diam.
        if (sbn?.id == STATUS_NOTIFICATION_ID) {
            val reasonText = when (reason) {
                REASON_CLICK -> "Diklik user"
                REASON_CANCEL -> "Dihapus/Swipe user"
                REASON_CANCEL_ALL -> "Clear All"
                REASON_ERROR -> "Error Sistem"
                REASON_PACKAGE_CHANGED -> "App Update/Changed"
                REASON_USER_STOPPED -> "User paksa stop"
                REASON_PROFILE_TURNED_OFF -> "Profil dimatikan"
                REASON_CHANNEL_BANNED -> "Channel diblokir"
                else -> "Alasan kode: $reason"
            }
            Log.d(tag, "Notifikasi status dihapus ($reasonText). Memasang ulang.")
            showStatusNotification()
        }
    }
}