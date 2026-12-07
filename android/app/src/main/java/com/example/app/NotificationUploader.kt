package com.example.app

import android.content.Context
import android.util.Log
import org.json.JSONObject
import java.io.OutputStreamWriter
import java.net.HttpURLConnection
import java.net.URL

/**
 * Pengiriman notifikasi ke server LANGSUNG dari native.
 *
 * Kenapa ini ada: `AppNotificationListener` sudah menangkap notifikasi walau
 * aplikasi tertutup, tetapi pengirimannya dulu hanya dilakukan WebView
 * (`useBankObserver`). Akibatnya notifikasi hanya sampai ke Ledger saat
 * aplikasi dibuka — dan sebelum antrean diperbaiki, salinannya bahkan hilang
 * lebih dulu.
 *
 * Sekarang native mengirim sendiri, jadi Ledger menerima notifikasi dalam
 * hitungan detik tanpa aplikasi perlu berjalan. Antrean tetap dipakai sebagai
 * cadangan: item hanya dihapus setelah server mengonfirmasi, dan JS tetap
 * mencoba mengirim sisa antrean saat aplikasi dibuka. Server idempoten lewat
 * `notificationId`, jadi dua jalur itu tidak pernah menghasilkan baris ganda.
 *
 * Batasan yang disengaja:
 *  - Tidak ada retry berulang di sini. Sinyal jelek atau token kedaluwarsa
 *    berarti item DIBIARKAN di antrean; jalur JS yang menyelesaikannya nanti.
 *  - Tidak ada logging isi notifikasi (bisa memuat OTP, dokumen §10).
 */
object NotificationUploader {

    private const val TAG = "APP_NOTIF"
    private const val PATH = "/notifications/ingest"
    private const val TIMEOUT_MS = 10_000

    /**
     * Kunci Preferences Capacitor.
     *
     * `@capacitor/preferences` di Android menulis ke SharedPreferences bernama
     * `CapacitorStorage` dengan **nama kunci apa adanya** — BUKAN dengan
     * prefiks. Sebelumnya konstanta ini memakai `CapacitorStorage.auth_token`,
     * sehingga native tidak pernah menemukan token yang ditulis JS. Akibatnya
     * setiap notifikasi berhenti di antrean dengan alasan "token belum ada",
     * walau pengguna sudah login (BUG-HISTORY #62).
     *
     * Dibuktikan langsung di perangkat:
     *
     *     <string name="auth_token">eyJhbGciOiJIUzI1NiIs...</string>
     *     <string name="api_base">https://stg-ledger-api...</string>
     *
     * Keduanya tanpa prefiks.
     */
    private const val PREFS_FILE = "CapacitorStorage"
    private const val KEY_TOKEN = "auth_token"
    private const val KEY_API_BASE = "api_base"

    /** Hasil satu percobaan kirim. */
    sealed class Result {
        /** Server menerima (201/200, atau 409 karena sudah ada). */
        object Delivered : Result()

        /**
         * Tidak bisa dikirim sekarang. Item harus DIBIARKAN di antrean.
         * `reason` hanya untuk log, bukan untuk user.
         */
        data class RetryLater(val reason: String) : Result()
    }

    private fun prefs(context: Context) =
        context.getSharedPreferences(PREFS_FILE, Context.MODE_PRIVATE)

    private fun token(context: Context): String? =
        prefs(context).getString(KEY_TOKEN, null)?.takeIf { it.isNotBlank() }

    private fun apiBase(context: Context): String? =
        prefs(context).getString(KEY_API_BASE, null)
            ?.trim()
            ?.takeIf { it.isNotEmpty() }
            ?.removeSuffix("/")

    /**
     * Kirim satu notifikasi.
     *
     * `id`, `title`, `text`, `pkg`, `timestamp` adalah bentuk yang sudah ditulis
     * `saveToGudang`, jadi tidak ada parsing ulang di sana-sini.
     */
    fun upload(context: Context, item: JSONObject): Result {
        val id = item.optString("id")
        val pkg = item.optString("pkg")

        if (id.isBlank() || pkg.isBlank()) {
            return Result.RetryLater("id/pkg kosong")
        }

        val token = token(context)
            ?: return Result.RetryLater("token belum ada (belum login)")

        val base = apiBase(context)
            ?: return Result.RetryLater("api_base belum di-set")

        val body = JSONObject().apply {
            put("notificationId", id)
            put("sourcePkg", pkg)
            put("sourceApp", pkg)
            put("title", item.optString("title"))
            put("text", item.optString("text"))
            // Epoch ms dari perangkat, bukan waktu server: jam kejadian harus
            // jam notifikasi muncul (BUG-HISTORY #4).
            val ts = item.optLong("timestamp", 0L)
            if (ts > 0) put("occurredAt", ts)
        }

        return try {
            val conn = (URL("$base$PATH").openConnection() as HttpURLConnection).apply {
                requestMethod = "POST"
                connectTimeout = TIMEOUT_MS
                readTimeout = TIMEOUT_MS
                doOutput = true
                setRequestProperty("Content-Type", "application/json; charset=utf-8")
                setRequestProperty("Accept", "application/json")
                setRequestProperty("Authorization", "Bearer $token")
            }

            try {
                OutputStreamWriter(conn.outputStream, "UTF-8").use { it.write(body.toString()) }

                when (val code = conn.responseCode) {
                    in 200..299 -> Result.Delivered
                    // Sudah pernah diterima: idempoten, aman dihapus dari antrean.
                    409 -> Result.Delivered
                    401, 403 -> Result.RetryLater("token ditolak ($code)")
                    else -> Result.RetryLater("HTTP $code")
                }
            } finally {
                conn.disconnect()
            }
        } catch (e: Exception) {
            // Offline, DNS gagal, timeout. Bukan kesalahan permanen.
            Result.RetryLater(e.javaClass.simpleName)
        }
    }

    /**
     * Kirim seluruh antrean. Dipakai listener setelah menyimpan item baru, dan
     * saat aplikasi dibuka sebagai jaring pengaman.
     *
     * Hanya item yang berhasil dihapus dari antrean.
     */
    fun uploadQueue(context: Context) {
        val list = PendingQueue.read(context)
        if (list.isEmpty()) return

        for (item in list) {
            val id = item.optString("id")
            if (id.isBlank()) continue

            when (val result = upload(context, item)) {
                is Result.Delivered -> {
                    PendingQueue.remove(context, id)
                    Log.d(TAG, "☁️ Terkirim ke server: $id")
                }
                is Result.RetryLater -> {
                    // Berhenti pada kegagalan pertama: kemungkinan besar
                    // penyebabnya sama untuk item berikutnya (mis. offline),
                    // dan mengulang 200 kali hanya membuang baterai.
                    Log.d(TAG, "⏸️ Ditahan di antrean: ${result.reason}")
                    return
                }
            }
        }
    }
}
