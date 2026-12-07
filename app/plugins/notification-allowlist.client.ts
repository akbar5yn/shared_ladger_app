import { useAuthStore } from '~/stores/auth'
import { useNotificationSources } from '~/composables/useNotificationSources'

/**
 * Sinkronkan daftar izin notifikasi ke perangkat saat aplikasi dibuka.
 *
 * Kenapa ini ada: `allowed_packages` hanya ditulis saat pengguna membuka
 * halaman Pengaturan atau modal Tambah Akun — satu-satunya dua tempat yang
 * memanggil `useNotificationSources().refresh()`.
 *
 * Akibatnya, setelah memasang aplikasi dan langsung membuka Beranda, daftar
 * izin di perangkat masih KOSONG. Listener native lalu membuang setiap
 * notifikasi karena `isAllowedPackage()` mengembalikan false untuk semua
 * package:
 *
 *     if (!isAllowed) { Log.d(tag, "⛔ FILTERED OUT: $pkg"); return }
 *
 * Itulah sebabnya notifikasi "tidak pernah muncul sama sekali" pada instalasi
 * baru, dan baru mulai masuk setelah pengguna kebetulan membuka Pengaturan.
 *
 * Dijalankan SETELAH sesi pulih (butuh token untuk memanggil server) dan tidak
 * menunggu: kegagalan sinkronisasi tidak boleh menahan aplikasi, dan percobaan
 * berikutnya terjadi saat aplikasi dibuka lagi.
 */
export default defineNuxtPlugin(() => {
  const auth = useAuthStore()

  if (!import.meta.client) return

  // Token belum tentu siap pada saat plugin ini jalan (restoreSession berjalan
  // di plugin lain). Tunggu sampai sesi terhidrasi, lalu sinkronkan sekali.
  watch(
    () => auth.isLoggedIn && !!auth.token,
    async (ready) => {
      if (!ready) return

      try {
        await useNotificationSources().refresh()
      } catch (e) {
        // Bukan kegagalan fatal: pemetaan tetap tersimpan di server, dan
        // daftar perangkat akan disegarkan lagi pada pembukaan berikutnya.
        console.error('Gagal menyinkronkan daftar izin notifikasi', e)
      }
    },
    { immediate: true },
  )
})
