import { Capacitor, registerPlugin } from '@capacitor/core'

// Interface untuk pemakaian di useBankObserver (pending notification queue).
export interface NotificationStoragePlugin {
    /**
     * Baca antrean lokal. TIDAK menghapusnya — item dihapus satu per satu lewat
     * `removePendingNotification` setelah server mengonfirmasi, supaya
     * notifikasi tidak hilang saat upload gagal.
     */
    getPendingNotifications(): Promise<{ data?: string; count?: number }>
    removePendingNotification(options: { id: string }): Promise<void>
    /**
     * Minta native mengirim sisa antrean.
     *
     * Jalur utama pengiriman sekarang ada di native (jalan walau aplikasi
     * tertutup). Ini jaring pengaman untuk kasus yang tidak bisa ditangani
     * di sana — misalnya notifikasi tersimpan sebelum user login, sehingga
     * belum ada token saat listener mencoba mengirim.
     */
    flushPendingNotifications(): Promise<{ remaining?: number }>
}

/**
 * Penangkapan notifikasi hanya ada di build Android. Di web plugin ini ada
 * sebagai proxy yang SELALU melempar "not implemented on web", jadi setiap
 * pemanggilan harus dicek dulu — kalau tidak, halaman membanjiri console
 * dengan error setiap dimuat.
 */
export const isNotificationStorageAvailable = (): boolean => {
    try {
        return Capacitor.isNativePlatform()
    } catch {
        return false
    }
}

// Daftarkan plugin sekali saja. Pemanggil pakai getter ini supaya
// registerPlugin tidak dipanggil berulang (yang memunculkan warning Capacitor).
let plugin: NotificationStoragePlugin | null = null

export const notificationStorage = (): NotificationStoragePlugin => {
    if (!plugin) {
        plugin = registerPlugin<NotificationStoragePlugin>('NotificationStorage')
    }
    return plugin
}
