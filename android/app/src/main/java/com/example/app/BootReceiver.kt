package com.example.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import android.service.notification.NotificationListenerService
import android.util.Log
import android.content.ComponentName

/**
 * Menjaga listener tetap terpasang setelah perangkat menyala atau setelah
 * aplikasi diperbarui.
 *
 * `NotificationListenerService` DIKELOLA ANDROID: selama izin akses notifikasi
 * masih diberikan, sistem memasangnya sendiri saat boot dan setelah update
 * aplikasi. Karena itu handler ini tidak "menyalakan" service dengan
 * `startForegroundService` — panggilan itu ditolak di Android 12+ ketika
 * dilakukan dari background, dan sudah tidak diperlukan.
 *
 * Yang dilakukan: meminta rebind. Itu cara yang benar untuk memastikan sistem
 * memasang ulang listener tanpa melanggar aturan start-dari-background.
 *
 * Riwayat: sebelumnya receiver ini memanggil `startForegroundService` untuk
 * aksi `com.example.app.RESTART_SERVICE`. Setelah "Clear All" di Recents,
 * panggilan itu gagal dan tidak ada yang memulihkan listener — gejalanya
 * "notifikasi berhenti masuk sampai aplikasi dibuka lagi".
 */
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val action = intent.action ?: return

        when (action) {
            Intent.ACTION_BOOT_COMPLETED,
            Intent.ACTION_MY_PACKAGE_REPLACED,
            "com.example.app.RESTART_SERVICE",
            -> requestRebind(context, action)

            else -> Log.d("APP_NOTIF", "Aksi diabaikan: $action")
        }
    }

    private fun requestRebind(context: Context, reason: String) {
        Log.d("APP_NOTIF", "🔄 Meminta rebind listener ($reason)")

        // requestRebind hanya ada sejak Android N.
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.N) return

        try {
            NotificationListenerService.requestRebind(
                ComponentName(context, AppNotificationListener::class.java),
            )
        } catch (e: Exception) {
            // Bukan kegagalan permanen: sistem akan memasang listener saat
            // aplikasi dibuka, dan onListenerDisconnected juga meminta rebind.
            Log.w("APP_NOTIF", "Rebind ditolak: ${e.message}")
        }
    }
}
