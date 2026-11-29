import { useDrawerUI } from '~/composables/drawer/useDrawerUI'

/**
 * Tombol Back Android (dokumen §5 "Support Android Back behavior").
 *
 * Sebelumnya tidak ada penanganan sama sekali: menekan Back menutup aplikasi
 * walaupun drawer sedang terbuka atau modal sedang tampil. Aturannya sekarang:
 *
 *   1. Modal terbuka   -> tutup modal itu.
 *   2. Drawer terbuka  -> tutup drawer.
 *   3. Selain itu      -> biarkan (keluar / kembali ke halaman sebelumnya).
 *
 * Prioritasnya mengikuti yang paling atas secara visual. Listener hanya
 * dipasang di platform native; di web tidak ada tombol Back perangkat.
 */
export const useAndroidBack = () => {
  const { isOpen, closeDrawer } = useDrawerUI()

  // Pemilik modal mendaftarkan penutupnya di sini, urut dari atas.
  const modalClosers = useState<(() => boolean)[]>('android_back_closers', () => [])

  /**
   * Daftarkan penutup modal. Mengembalikan fungsi untuk melepas.
   * `closer` mengembalikan true bila modal memang sedang terbuka dan berhasil
   * ditutup — supaya Back tidak "termakan" saat modal tertutup.
   */
  const registerModalCloser = (closer: () => boolean) => {
    modalClosers.value = [...modalClosers.value, closer]
    return () => {
      modalClosers.value = modalClosers.value.filter((c) => c !== closer)
    }
  }

  const handleBack = (): boolean => {
    // Modal paling atas menang lebih dulu.
    for (let i = modalClosers.value.length - 1; i >= 0; i--) {
      if (modalClosers.value[i]?.()) return true
    }

    if (isOpen.value) {
      closeDrawer()
      return true
    }

    return false
  }

  const init = async () => {
    const { Capacitor } = await import('@capacitor/core')
    if (!Capacitor.isNativePlatform()) return

    const { App } = await import('@capacitor/app')
    await App.addListener('backButton', () => {
      // Kalau tidak ada yang ditutup, biarkan sistem menangani (keluar/turun
      // halaman). `canGoBack` diserahkan ke perilaku default Capacitor.
      handleBack()
    })
  }

  return { init, handleBack, registerModalCloser }
}
