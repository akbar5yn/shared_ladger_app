package com.example.app

import android.content.*
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.PowerManager
import android.provider.Settings
import android.service.notification.NotificationListenerService
import android.util.Log
import com.getcapacitor.*
import com.getcapacitor.annotation.CapacitorPlugin
import org.json.JSONArray
import org.json.JSONObject

// 1. PLUGIN NOTIFICATION STORAGE
@CapacitorPlugin(name = "NotificationStorage")
class NotificationStoragePlugin : Plugin() {

    @PluginMethod
    fun getPendingNotifications(call: PluginCall) {
        val prefs = context.getSharedPreferences("BankNotifications", Context.MODE_PRIVATE)
        val data = prefs.getString("pending_list", "[]") ?: "[]"

        val ret = JSObject().apply {
            put("data", data)
            put("count", if (data == "[]" || data.isEmpty()) 0 else 1) // Simple count logic
        }

        if (data != "[]" && data.isNotEmpty()) {
            prefs.edit().remove("pending_list").apply()
        }
        
        call.resolve(ret)
    }

    @PluginMethod
    fun removePendingNotification(call: PluginCall) {
        val id = call.getString("id")
        val prefs = context.getSharedPreferences("BankNotifications", Context.MODE_PRIVATE)

        if (id.isNullOrEmpty()) {
            call.reject("ID is required")
            return
        }

        val existingData = prefs.getString("pending_list", "[]") ?: "[]"

        val jsonArray = JSONArray(existingData)
        val newArray = JSONArray()

        for (i in 0 until jsonArray.length()) {
            val item = jsonArray.getJSONObject(i)

            if (item.getString("id") != id) {
                newArray.put(item)
            }
        }

        prefs.edit()
            .putString("pending_list", newArray.toString())
            .apply()

        call.resolve()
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
        super.onCreate(savedInstanceState)
        // val serviceIntent = Intent(this, AppNotificationListener::class.java)
        // try {
        //     if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        //         startForegroundService(serviceIntent)
        //     } else {
        //         startService(serviceIntent)
        //     }
        // } catch (e: Exception) {
        //     Log.e(tag, "Gagal pancing servis di onCreate: ${e.message}")
        // }
        checkBatteryOptimization()
        checkNotificationPermission()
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

    private fun isNotificationRunning(): Boolean {
        val enabledListeners = Settings.Secure.getString(contentResolver, "enabled_notification_listeners")
        val myComponentName = ComponentName(this, AppNotificationListener::class.java).flattenToString()
        return enabledListeners != null && enabledListeners.contains(myComponentName)
    }

    override fun onResume() {
        super.onResume()
        val component = ComponentName(this, AppNotificationListener::class.java)
        // if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
        //     NotificationListenerService.requestRebind(component)
        //     Log.d(tag, "🔄 Meminta Re-bind Servis...")
        // }
        val isRunning = isNotificationRunning()
        if(!isRunning){
            Log.d(tag, "⚠️ Servis mati, mencoba menghidupkan kembali...")
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                NotificationListenerService.requestRebind(component)
                Log.d(tag, "🔄 Meminta Re-bind Servis...aa")
            }
            val intent = Intent(this, AppNotificationListener::class.java)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                startForegroundService(intent)
            } else {
                startService(intent)
            }
        } else {
            Log.d(tag, "✅ Servis sudah berjalan, tidak perlu rebind. $isRunning")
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
}