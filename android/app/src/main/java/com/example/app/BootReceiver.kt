package com.example.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import android.util.Log

/**
 * Menyalakan listener kembali setelah HP reboot, atau setelah sistem
 * membunuhnya.
 *
 * Dua aksi yang ditangani:
 *
 *  - `BOOT_COMPLETED` — HP baru menyala.
 *  - `com.example.app.RESTART_SERVICE` — dikirim oleh
 *    `AppNotificationListener.onDestroy()`/`onTaskRemoved()`.
 *
 * Aksi kedua dulu TIDAK ditangani: receiver hanya memeriksa BOOT_COMPLETED,
 * sehingga broadcast restart sampai dan diabaikan. Akibatnya listener yang
 * dibunuh sistem tidak pernah hidup lagi sampai app dibuka manual — gejalanya
 * "notifikasi berhenti masuk sendiri".
 */
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val action = intent.action ?: return

        when (action) {
            Intent.ACTION_BOOT_COMPLETED,
            Intent.ACTION_MY_PACKAGE_REPLACED,
            "com.example.app.RESTART_SERVICE",
            -> startListener(context, action)

            else -> Log.d("APP_NOTIF", "Aksi diabaikan: $action")
        }
    }

    private fun startListener(context: Context, reason: String) {
        Log.d("APP_NOTIF", "🚀 Menyalakan listener ($reason)")

        val serviceIntent = Intent(context, AppNotificationListener::class.java)

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(serviceIntent)
            } else {
                context.startService(serviceIntent)
            }
        } catch (e: Exception) {
            // Di Android 12+ startForegroundService dari background bisa
            // ditolak. Itu bukan kegagalan permanen: listener tetap akan
            // dipasang sistem saat app dibuka, dan onListenerDisconnected
            // meminta rebind sendiri.
            Log.w("APP_NOTIF", "Tidak bisa menyalakan listener dari background: ${e.message}")
        }
    }
}
