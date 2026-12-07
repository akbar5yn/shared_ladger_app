package com.example.app

import android.content.Context
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Kunci penyimpanan yang dipakai lintas proses.
 *
 * Listener berjalan di proses terpisah dari UI, jadi keduanya harus memakai
 * nama file dan kunci yang PERSIS sama. Sebelumnya nama-nama ini ditulis ulang
 * di beberapa tempat, dan salah ketik satu kunci berarti fitur mati diam-diam.
 */
object NotificationPrefs {
    /** File SharedPreferences bersama listener dan plugin. */
    const val FILE = "BankNotifications"

    /**
     * Daftar package yang boleh ditangkap, satu package per baris.
     *
     * Ditulis plugin (dari data server) dan dibaca listener. Ini yang
     * menggantikan daftar hardcode di listener.
     */
    const val KEY_ALLOWED_PACKAGES = "allowed_packages"

    /**
     * Batas jumlah notifikasi yang ditahan di antrean lokal.
     *
     * Antrean TIDAK lagi dikosongkan saat dibaca (dulu begitu, dan notifikasi
     * hilang permanen kalau upload gagal). Karena itu isinya bisa menumpuk
     * kalau app lama tidak dibuka, jadi perlu batas: yang tertua dibuang lebih
     * dulu supaya notifikasi terbaru tetap selamat.
     */
    const val MAX_PENDING = 200

    /** Denyut terakhir listener, dalam epoch millis. */
    const val KEY_HEARTBEAT = "listener_heartbeat"

    /** Penghitung notifikasi hari ini beserta tanggalnya. */
    const val KEY_DAILY_COUNT = "daily_count"
    const val KEY_LAST_COUNT_DATE = "last_count_date"

    /** Seberapa sering listener menulis denyut. */
    const val HEARTBEAT_INTERVAL_MS = 60_000L

    /**
     * Umur maksimum denyut sebelum listener dianggap mati.
     *
     * Sepuluh menit = sepuluh kali interval. Longgar dengan sengaja: Doze
     * menunda timer, dan menyimpulkan "mati" terlalu cepat akan memicu rebind
     * yang tidak perlu pada listener yang sebenarnya sehat.
     */
    const val HEARTBEAT_STALE_MS = 10 * 60_000L

    fun open(context: Context) =
        context.getSharedPreferences(FILE, Context.MODE_PRIVATE)

    /**
     * Tulis denyut. Dipanggil listener selagi ia benar-benar terpasang.
     *
     * Ini satu-satunya cara jujur menanyakan "apakah penangkapan masih jalan".
     * Memeriksa `enabled_notification_listeners` TIDAK cukup: izin tetap
     * tercatat aktif walau service-nya sudah dilepas sistem — itulah yang
     * membuat aplikasi mengira semuanya baik-baik saja padahal notifikasi
     * berhenti masuk (BUG-HISTORY #62).
     */
    fun heartbeat(context: Context) {
        open(context).edit().putLong(KEY_HEARTBEAT, System.currentTimeMillis()).apply()
    }

    fun clearHeartbeat(context: Context) {
        open(context).edit().remove(KEY_HEARTBEAT).apply()
    }

    /** Apakah listener menulis denyut dalam [HEARTBEAT_STALE_MS] terakhir. */
    fun isListenerAlive(context: Context): Boolean {
        val last = open(context).getLong(KEY_HEARTBEAT, 0L)
        if (last <= 0L) return false
        return System.currentTimeMillis() - last <= HEARTBEAT_STALE_MS
    }

    private fun today(): String =
        SimpleDateFormat("yyyy-MM-dd", Locale.getDefault()).format(Date())

    /**
     * Jumlah notifikasi hari ini, dengan reset otomatis saat tanggal berganti.
     *
     * Sebelumnya pembacaan tanggal hanya ada di listener, sementara notifikasi
     * status milik guard service membaca `daily_count` mentah — akibatnya
     * angka kemarin tetap terpampang hari ini (gejala "nyangkut di 5").
     */
    fun dailyCount(context: Context): Int {
        val prefs = open(context)
        if (prefs.getString(KEY_LAST_COUNT_DATE, "") != today()) return 0
        return prefs.getInt(KEY_DAILY_COUNT, 0)
    }

    fun incrementDailyCount(context: Context): Int {
        val prefs = open(context)
        val next = if (prefs.getString(KEY_LAST_COUNT_DATE, "") == today()) {
            prefs.getInt(KEY_DAILY_COUNT, 0) + 1
        } else {
            1
        }
        prefs.edit()
            .putString(KEY_LAST_COUNT_DATE, today())
            .putInt(KEY_DAILY_COUNT, next)
            .apply()
        return next
    }
}
