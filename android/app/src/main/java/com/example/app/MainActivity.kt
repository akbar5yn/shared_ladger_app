package com.example.app

import android.content.*
import android.content.pm.PackageManager
import android.Manifest
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.PowerManager
import android.provider.Settings
import android.service.notification.NotificationListenerService
import android.util.Log
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import com.getcapacitor.*
import com.getcapacitor.annotation.CapacitorPlugin
import org.json.JSONArray
import org.json.JSONObject

// 1. PLUGIN NOTIFICATION STORAGE
@CapacitorPlugin(name = "NotificationStorage")
class NotificationStoragePlugin : Plugin() {

    /**
     * Baca antrean lokal TANPA menghapusnya.
     *
     * Sebelumnya method ini mengosongkan `pending_list` tepat setelah membaca,
     * sebelum JS sempat mengirimnya ke server. Akibatnya satu-satunya salinan
     * hilang bila upload gagal (sinyal jelek, token kedaluwarsa, API mati, app
     * di-background) — notifikasi tidak pernah muncul di Ledger dan tidak ada
     * yang mengulang. Sekarang penghapusan dilakukan per item lewat
     * `removePendingNotification` SETELAH server mengonfirmasi.
     *
     * Native juga mengirim sendiri lewat [NotificationUploader], jadi method ini
     * adalah jaring pengaman untuk sisa antrean — bukan satu-satunya jalan.
     */
    @PluginMethod
    fun getPendingNotifications(call: PluginCall) {
        val items = PendingQueue.read(context)
        val array = JSONArray()
        items.forEach { array.put(it) }

        call.resolve(JSObject().apply {
            put("data", array.toString())
            put("count", items.size)
        })
    }

    @PluginMethod
    fun removePendingNotification(call: PluginCall) {
        val id = call.getString("id")

        if (id.isNullOrEmpty()) {
            call.reject("ID is required")
            return
        }

        PendingQueue.remove(context, id)
        call.resolve()
    }

    /**
     * Kirim sisa antrean dari sisi native.
     *
     * Dipakai JS saat aplikasi dibuka, sebagai jaring pengaman kalau
     * pengiriman otomatis di listener gagal (mis. token baru masuk setelah
     * notifikasi tersimpan).
     */
    @PluginMethod
    fun flushPendingNotifications(call: PluginCall) {
        NotificationUploader.uploadQueue(context)
        call.resolve(JSObject().apply { put("remaining", PendingQueue.count(context)) })
    }
}

// 1b. PLUGIN DAFTAR APLIKASI BANK
//
// Mengembalikan aplikasi bank yang TERPASANG di perangkat, supaya user bisa
// memilih aplikasi mana yang mengirim notifikasi untuk sebuah rekening.
//
// Kenapa perlu: satu bank bisa punya beberapa aplikasi (BCA mobile `com.bca`
// dan Blu by BCA Digital `com.bcadigital.blu`). Kalau pemetaan hanya memakai
// nama bank, kedua aplikasi itu bertabrakan dan user tidak bisa mengarahkan
// masing-masing ke rekening yang berbeda.
//
// Kenapa memakai <queries>, bukan QUERY_ALL_PACKAGES: Android 11+ membatasi
// daftar paket yang bisa dilihat. Mendeklarasikan package bank yang didukung
// di <queries> (AndroidManifest) cukup untuk melihat aplikasi itu saja, dan
// tidak meminta izin "lihat semua aplikasi" yang ditolak Play Store.
@CapacitorPlugin(name = "InstalledApps")
class InstalledAppsPlugin : Plugin() {

    @PluginMethod
    fun getInstalledApps(call: PluginCall) {
        try {
            // Package yang didukung dikirim dari JS, bukan ditulis ulang di
            // sini: daftar bank hidup di satu tempat (banks.constant + klien),
            // dan plugin ini hanya menjawab "mana yang terpasang".
            val array = call.getArray("packages")
            val candidates = ArrayList<String>()
            if (array != null) {
                for (i in 0 until array.length()) {
                    array.optString(i)?.takeIf { it.isNotEmpty() }?.let { candidates.add(it) }
                }
            }

            val pm = context.packageManager
            val result = JSArray()

            for (pkg in candidates) {
                try {
                    val info = pm.getApplicationInfo(pkg, 0)
                    val item = JSObject()
                    item.put("packageName", pkg)
                    item.put("label", pm.getApplicationLabel(info).toString())
                    // Versi debug/release dianggap terpasang juga.
                    item.put("enabled", info.enabled)
                    result.put(item)
                } catch (_: PackageManager.NameNotFoundException) {
                    // Tidak terpasang: lewati. Ini jalur normal, bukan error.
                }
            }

            call.resolve(JSObject().apply { put("apps", result) })
        } catch (e: Exception) {
            call.reject("Gagal membaca daftar aplikasi: ${e.message}")
        }
    }

    /**
     * Cari aplikasi TERPASANG yang cocok dengan kata kunci.
     *
     * Berbeda dari `getInstalledApps`: method ini menanya SEMUA aplikasi di
     * perangkat, bukan hanya daftar package yang kita tebak di kode. Karena
     * itu ia bisa menemukan bank yang belum pernah masuk registry — persis
     * kebutuhan "tambah aplikasi bank yang belum terdaftar".
     *
     * Pencocokan berdasar LABEL maupun package name, huruf kecil semua, jadi
     * mengetik "aladin" menemukan "Bank Aladin" apa pun package aslinya.
     *
     * Mengandalkan izin QUERY_ALL_PACKAGES (lihat AndroidManifest). Tanpa izin
     * itu, `getInstalledApplications` hanya mengembalikan aplikasi yang
     * dideklarasikan di `<queries>` — dan kita sengaja tidak memakai itu lagi,
     * karena menebak daftar package justru penyebab bug ini.
     */
    @PluginMethod
    fun searchInstalledApps(call: PluginCall) {
        try {
            val query = (call.getString("query") ?: "").trim().lowercase()
            val result = JSArray()

            if (query.isNotEmpty()) {
                val pm = context.packageManager
                // Batas hasil: mengetik satu huruf bisa ratusan aplikasi, dan
                // daftar sepanjang itu tidak terbaca di modal.
                val limit = 30
                var count = 0

                for (info in pm.getInstalledApplications(PackageManager.GET_META_DATA)) {
                    if (count >= limit) break

                    val label = pm.getApplicationLabel(info).toString()
                    val matches = label.lowercase().contains(query) ||
                        info.packageName.lowercase().contains(query)

                    if (matches) {
                        val item = JSObject()
                        item.put("packageName", info.packageName)
                        item.put("label", label)
                        item.put("enabled", info.enabled)
                        result.put(item)
                        count++
                    }
                }
            }

            call.resolve(JSObject().apply { put("apps", result) })
        } catch (e: Exception) {
            call.reject("Gagal mencari aplikasi: ${e.message}")
        }
    }

    /**
     * Simpan daftar package yang boleh ditangkap untuk user ini.
     *
     * Ini yang menggantikan hardcode di listener. Klien memanggilnya dengan
     * hasil endpoint `allowed-packages` (yaitu package yang sudah ditautkan),
     * sehingga listener menangkap aplikasi yang benar-benar dipilih user —
     * bukan daftar yang ditulis mati di kode.
     *
     * Ditulis ke SharedPreferences yang sama dengan yang dibaca listener;
     * keduanya memakai kunci dari `NotificationPrefs`.
     */
    @PluginMethod
    fun saveAllowedPackages(call: PluginCall) {
        try {
            val array = call.getArray("packages")
            val values = ArrayList<String>()
            if (array != null) {
                for (i in 0 until array.length()) {
                    array.optString(i)
                        ?.trim()
                        ?.lowercase()
                        ?.takeIf { it.isNotEmpty() }
                        ?.let { values.add(it) }
                }
            }

            // Satu package per baris: mudah dibaca listener tanpa parser JSON,
            // dan tidak ada escaping yang bisa salah.
            NotificationPrefs.open(context)
                .edit()
                .putString(NotificationPrefs.KEY_ALLOWED_PACKAGES, values.joinToString("\n"))
                .apply()

            call.resolve(JSObject().apply { put("count", values.size) })
        } catch (e: Exception) {
            call.reject("Gagal menyimpan daftar izin: ${e.message}")
        }
    }

    /** Baca kembali daftar izin, untuk verifikasi di UI. */
    @PluginMethod
    fun getAllowedPackages(call: PluginCall) {
        try {
            val raw = NotificationPrefs.open(context)
                .getString(NotificationPrefs.KEY_ALLOWED_PACKAGES, "") ?: ""

            val values = JSArray()
            raw.split("\n")
                .map { it.trim() }
                .filter { it.isNotEmpty() }
                .forEach { values.put(it) }

            call.resolve(JSObject().apply { put("packages", values) })
        } catch (e: Exception) {
            call.reject("Gagal membaca daftar izin: ${e.message}")
        }
    }
}

// 2. MAIN ACTIVITY
class MainActivity : BridgeActivity() {

    private val tag = "APP_NOTIF"

    private val receiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            val title = (intent?.getStringExtra("title") ?: "").replace("\"", "\\\"")
            val text = (intent?.getStringExtra("text") ?: "").replace("\"", "\\\"")
            val pkg = intent?.getStringExtra("pkg") ?: ""
            val postTime = intent?.getLongExtra("timestamp", 0L) ?: 0L
            val id = "$pkg-$postTime"

            // Mengirim data ke WebView via CustomEvent.
            // `timestamp` WAJIB ikut: sebelumnya hanya id/title/text/pkg yang
            // dikirim, sehingga JS menerima undefined dan server memakai waktu
            // ingest sebagai transactionDate. Akibatnya jam transaksi bisa
            // meleset berjam-jam (mis. notifikasi tertahan saat HP tidur) dan
            // jendela pencocokan transfer 6 jam jadi tidak akurat.
            val jsCode = """
                window.dispatchEvent(new CustomEvent('onBankNotification', { 
                    detail: { id: "$id", title: "$title", text: "$text", pkg: "$pkg", timestamp: $postTime } 
                }));
            """.trimIndent()
            
            bridge?.webView?.evaluateJavascript(jsCode, null)
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        registerPlugin(NotificationStoragePlugin::class.java)
        registerPlugin(InstalledAppsPlugin::class.java)
        super.onCreate(savedInstanceState)

        requestPostNotificationPermission()
        checkBatteryOptimization()
        checkNotificationPermission()

        // Jaga proses tetap hidup lewat service terpisah (bukan listener).
        startGuardService()
    }

    /**
     * Minta izin POST_NOTIFICATIONS (Android 13+).
     *
     * Manifest sudah mendeklarasikannya, tetapi izin itu RUNTIME: tanpa
     * diminta, notifikasi aplikasi tidak bisa tampil sama sekali. Sebelumnya
     * tidak ada kode yang memintanya — ketahuan saat notifikasi status
     * penghitung transaksi tidak pernah muncul di perangkat baru.
     */
    private fun requestPostNotificationPermission() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) return

        val granted = ContextCompat.checkSelfPermission(
            this,
            Manifest.permission.POST_NOTIFICATIONS,
        ) == PackageManager.PERMISSION_GRANTED

        if (!granted) {
            Log.d(tag, "Meminta izin POST_NOTIFICATIONS")
            ActivityCompat.requestPermissions(
                this,
                arrayOf(Manifest.permission.POST_NOTIFICATIONS),
                REQUEST_POST_NOTIFICATIONS,
            )
        }
    }

    /**
     * Nyalakan [NotificationGuardService].
     *
     * Dipanggil dari ACTIVITY (aplikasi sedang di foreground), jadi
     * `startForegroundService` di sini SAH — berbeda dengan memanggilnya dari
     * BroadcastReceiver, yang ditolak Android 12+.
     *
     * Service ini terpisah dari `AppNotificationListener` dengan sengaja:
     * listener dikelola sistem dan tidak boleh dipaksa menjadi foreground
     * service (BUG-HISTORY #56), sementara proses aplikasi tetap perlu
     * prioritas agar tidak dibunuh saat pengguna menekan "Clear All".
     */
    private fun startGuardService() {
        NotificationGuardService.start(this)
    }

    private fun checkNotificationPermission() {
        val enabled = Settings.Secure.getString(contentResolver, "enabled_notification_listeners")
        if (enabled == null || !enabled.contains(packageName)) {
            Log.d(tag, "⚠️ Izin belum aktif, ke Settings...")
            startActivity(Intent("android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS"))
        }
    }

    private fun checkBatteryOptimization() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
            if (!pm.isIgnoringBatteryOptimizations(packageName)) {
                startActivity(Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS).apply {
                    data = Uri.parse("package:$packageName")
                })
            }
        }
    }

    private fun isListenerEnabled(): Boolean {
        val enabledListeners = Settings.Secure.getString(contentResolver, "enabled_notification_listeners")
        val myComponentName = ComponentName(this, AppNotificationListener::class.java).flattenToString()
        return enabledListeners != null && enabledListeners.contains(myComponentName)
    }

    /**
     * Apakah penangkapan BENAR-BENAR berjalan.
     *
     * Bukan sekadar "izin masih tercatat". `enabled_notification_listeners`
     * tetap berisi nama komponen kita walau Android sudah melepas service-nya
     * — dan itulah akar bug "notifikasi berhenti masuk sendiri":
     * `isNotificationRunning()` lama mengembalikan `true` terus, sehingga
     * `onResume()` tidak pernah meminta rebind (BUG-HISTORY #62).
     *
     * Kebenarannya hanya bisa diketahui dari listener itu sendiri, lewat denyut
     * yang ia tulis selama hidup.
     */
    private fun isListenerAlive(): Boolean = NotificationPrefs.isListenerAlive(this)

    /**
     * Minta Android memasang ulang listener.
     *
     * `requestRebind` hanya berguna bila listener memang terlepas; kalau masih
     * terpasang, panggilan ini tidak berbahaya. Itu sebabnya kita bisa
     * memanggilnya berdasarkan denyut tanpa risiko menggandakan service.
     */
    private fun requestListenerRebind(reason: String) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.N) return
        Log.d(tag, "🔄 Meminta rebind listener ($reason)")
        try {
            NotificationListenerService.requestRebind(
                ComponentName(this, AppNotificationListener::class.java),
            )
        } catch (e: Exception) {
            Log.w(tag, "Rebind ditolak: ${e.message}")
        }
    }

    override fun onResume() {
        super.onResume()

        if (isListenerEnabled() && !isListenerAlive()) {
            // Izin aktif tetapi tidak ada denyut: listener dilepas sistem
            // (Doze, optimasi baterai, atau dibunuh saat idle). Ini jalur yang
            // sebelumnya tidak pernah dieksekusi.
            Log.w(tag, "⚠️ Izin aktif tetapi listener tidak berdenyut. Rebind.")
            requestListenerRebind("denyut hilang")
        } else if (isListenerEnabled()) {
            Log.d(tag, "✅ Listener berdenyut, penangkapan berjalan.")
        }
    }

    override fun onStart() {
        super.onStart()
        val filter = IntentFilter("com.example.app.NOTIFICATION_RECEIVED")
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            registerReceiver(receiver, filter, Context.RECEIVER_EXPORTED)
        } else {
            registerReceiver(receiver, filter)
        }
    }

    override fun onStop() {
        super.onStop()
        try { unregisterReceiver(receiver) } catch (e: Exception) { }
    }

    private companion object {
        /** Kode permintaan izin runtime Android 13+. */
        const val REQUEST_POST_NOTIFICATIONS = 9001
    }
}
