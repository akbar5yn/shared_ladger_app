package com.example.app

import android.content.Context
import android.util.Log
import org.json.JSONArray
import org.json.JSONObject

/**
 * Satu-satunya pintu ke antrean notifikasi lokal (`pending_list`).
 *
 * Sebelumnya kunci ini dibaca dan ditulis di empat tempat berbeda dengan cara
 * masing-masing. Akibatnya ada penulisan yang menggabungkan string secara
 * manual (`dropLast(1) + ...`), yang rusak kalau antrean kosong atau berisi
 * escape, dan ada pembacaan yang menghapus antrean sebelum sempat dikirim
 * (BUG-HISTORY #52).
 *
 * Semua akses sekarang lewat sini, memakai JSONArray yang sesungguhnya.
 */
object PendingQueue {

    private const val TAG = "APP_NOTIF"
    private const val KEY = "pending_list"

    private fun prefs(context: Context) = NotificationPrefs.open(context)

    /**
     * Baca antrean. TIDAK menghapus apa pun.
     *
     * Antrean yang rusak dikembalikan sebagai daftar kosong, bukan melempar:
     * satu baris cacat tidak boleh membuat seluruh antrean tidak bisa dikirim
     * selamanya.
     */
    fun read(context: Context): List<JSONObject> {
        val raw = prefs(context).getString(KEY, "[]") ?: "[]"
        val array = try {
            JSONArray(raw)
        } catch (e: Exception) {
            Log.w(TAG, "Antrean rusak, dimulai dari kosong")
            return emptyList()
        }

        val items = ArrayList<JSONObject>(array.length())
        for (i in 0 until array.length()) {
            array.optJSONObject(i)?.let { items.add(it) }
        }
        return items
    }

    fun count(context: Context): Int = read(context).size

    /** Simpan daftar apa adanya. */
    fun write(context: Context, items: List<JSONObject>) {
        val array = JSONArray()
        items.forEach { array.put(it) }
        prefs(context).edit().putString(KEY, array.toString()).apply()
    }

    /**
     * Tambahkan satu notifikasi.
     *
     * `postTime` dipakai sebagai kunci anti-duplikat: listener bisa menerima
     * notifikasi yang sama lebih dari sekali (mis. update dari aplikasi bank).
     *
     * Kalau antrean penuh, yang TERTUA dibuang lebih dulu — notifikasi terbaru
     * yang paling mungkin masih relevan.
     */
    fun add(context: Context, item: JSONObject): Boolean {
        val postTime = item.optLong("timestamp", 0L)
        val items = read(context).toMutableList()

        if (postTime > 0 && items.any { it.optLong("timestamp", 0L) == postTime }) {
            return false
        }

        items.add(item)

        while (items.size > NotificationPrefs.MAX_PENDING) {
            items.removeAt(0)
        }

        write(context, items)
        return true
    }

    /** Hapus satu item berdasarkan id. */
    fun remove(context: Context, id: String) {
        val remaining = read(context).filter { it.optString("id") != id }
        write(context, remaining)
    }

    fun clear(context: Context) {
        prefs(context).edit().remove(KEY).apply()
    }
}
