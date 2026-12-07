package com.example.app

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import android.util.Log
import androidx.core.app.NotificationCompat

/**
 * Menjaga proses aplikasi tetap punya prioritas.
 *
 * Kenapa service ini ada, dan kenapa TERPISAH dari
 * `AppNotificationListener`:
 *
 *  - `NotificationListenerService` dikelola Android. Ia tidak pernah di-start
 *    lewat `startForegroundService`, jadi memanggil `startForeground()` di
 *    dalamnya membuat sistem memperlakukannya sebagai service biasa yang gagal
 *    naik kelas — dan ikut dibunuh saat pengguna menekan "Clear All".
 *    (BUG-HISTORY #56)
 *  - Tetapi menghapus panggilan itu menghilangkan satu-satunya hal yang membuat
 *    proses aplikasi dianggap penting. Tanpa pengganti, Android membunuh proses
 *    saat idle, listener ikut terlepas, dan notifikasi berhenti masuk tanpa
 *    pola.
 *  - Karena itu: foreground service KECIL yang tugasnya hanya menjaga proses.
 *    Di-start dari Activity (aplikasi di foreground), sehingga
 *    `startForegroundService` sah dipakai.
 *
 * Ia tidak menyentuh notifikasi bank sama sekali — penangkapan tetap milik
 * listener. Notifikasi yang ditampilkan service ini hanya status.
 */
class NotificationGuardService : Service() {

    private val tag = "APP_NOTIF"

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        Log.d(tag, "🛡️ Guard service berjalan")
        startAsForeground()
        // START_STICKY: sistem menyalakan ulang setelah membunuhnya.
        return START_STICKY
    }

    /**
     * Dipanggil saat aplikasi digeser dari daftar Recents.
     *
     * Tanpa handler ini, service ikut mati dan proses kehilangan prioritas —
     * listener lalu terlepas dan notifikasi berhenti masuk. Gejalanya persis
     * "setelah Clear All, notifikasi hilang lalu tidak masuk lagi".
     *
     * Menyalakan ulang dari sini SAH karena ini service yang sudah berjalan,
     * bukan start dari background seperti pada BroadcastReceiver.
     */
    override fun onTaskRemoved(rootIntent: Intent?) {
        Log.d(tag, "⚠️ Aplikasi dihapus dari Recents. Guard service memulai ulang.")

        try {
            val restart = Intent(applicationContext, NotificationGuardService::class.java)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                applicationContext.startForegroundService(restart)
            } else {
                applicationContext.startService(restart)
            }
        } catch (e: Exception) {
            Log.w(tag, "Gagal memulai ulang guard: ${e.message}")
        }

        super.onTaskRemoved(rootIntent)
    }

    private fun startAsForeground() {
        val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            manager.createNotificationChannel(
                NotificationChannel(
                    CHANNEL_ID,
                    "Status penangkapan notifikasi",
                    NotificationManager.IMPORTANCE_LOW,
                ).apply {
                    description = "Menjaga pencatatan notifikasi bank tetap aktif"
                    setShowBadge(false)
                },
            )
        }

        val notification = buildNotification()

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                startForeground(
                    NOTIFICATION_ID,
                    notification,
                    ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE,
                )
            } else {
                startForeground(NOTIFICATION_ID, notification)
            }
        } catch (e: Exception) {
            // Android 12+ bisa menolak bila izin/tipe tidak diterima. Bukan
            // kegagalan fatal: listener tetap dikelola sistem.
            Log.e(tag, "Gagal start foreground guard: ${e.message}")
            stopSelf()
        }
    }

    private fun buildNotification(): Notification {
        val openApp = PendingIntent.getActivity(
            this,
            0,
            Intent(this, MainActivity::class.java),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )

        // Angka HARUS dibaca lewat helper yang sadar tanggal.
        //
        // Sebelumnya baris ini membaca `daily_count` mentah, sementara reset
        // tanggal hanya dilakukan listener. Akibatnya angka kemarin tetap
        // terpampang hari ini — itulah "notifikasi nyangkut di 5"
        // (BUG-HISTORY #62).
        val count = NotificationPrefs.dailyCount(this)
        val text =
            if (count > 0) "$count transaksi tercatat hari ini"
            else "Siap mencatat transaksi otomatis"

        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("${getString(R.string.app_name)} aktif")
            .setContentText(text)
            .setSmallIcon(android.R.drawable.stat_notify_sync)
            // Tidak `setOngoing(true)`: pengguna boleh menutupnya. Selama
            // service hidup, notifikasi ini hanya keterangan.
            .setOngoing(false)
            .setContentIntent(openApp)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setCategory(NotificationCompat.CATEGORY_STATUS)
            .build()
    }

    override fun onDestroy() {
        Log.d(tag, "Guard service dihentikan")
        super.onDestroy()
    }

    companion object {
        private const val CHANNEL_ID = "notif_guard_v1"
        private const val NOTIFICATION_ID = 250202

        /**
         * Perbarui teks kartu status yang sudah terpasang.
         *
         * Dipanggil listener setiap kali menerima notifikasi, supaya angka
         * "N transaksi tercatat hari ini" ikut naik. Tidak menyalakan service
         * baru: kalau guard belum jalan, permintaan ini diabaikan dan kartu
         * akan muncul saat aplikasi dibuka.
         */
        fun refresh(context: Context) {
            val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            val count = NotificationPrefs.dailyCount(context)
            val text =
                if (count > 0) "$count transaksi tercatat hari ini"
                else "Siap mencatat transaksi otomatis"

            val notification = NotificationCompat.Builder(context, CHANNEL_ID)
                .setContentTitle("${context.getString(R.string.app_name)} aktif")
                .setContentText(text)
                .setSmallIcon(android.R.drawable.stat_notify_sync)
                .setOngoing(false)
                .setContentIntent(
                    PendingIntent.getActivity(
                        context,
                        0,
                        Intent(context, MainActivity::class.java),
                        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
                    ),
                )
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .setCategory(NotificationCompat.CATEGORY_STATUS)
                .build()

            try {
                // Hanya memperbarui kartu yang SUDAH ada. `notify` dengan id
                // yang sama tidak memasang kartu baru, jadi aman dipanggil
                // walau guard belum sempat berjalan.
                manager.notify(NOTIFICATION_ID, notification)
            } catch (e: Exception) {
                Log.w("APP_NOTIF", "Gagal memperbarui kartu status: ${e.message}")
            }
        }

        /**
         * Nyalakan service dari Activity.
         *
         * Dipisah ke companion supaya `MainActivity` tidak perlu tahu detail
         * Intent, dan supaya try/catch-nya ada di satu tempat.
         */
        fun start(context: Context) {
            try {
                val intent = Intent(context, NotificationGuardService::class.java)
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    context.startForegroundService(intent)
                } else {
                    context.startService(intent)
                }
            } catch (e: Exception) {
                Log.w("APP_NOTIF", "Gagal menyalakan guard: ${e.message}")
            }
        }

        fun stop(context: Context) {
            context.stopService(Intent(context, NotificationGuardService::class.java))
        }
    }
}
