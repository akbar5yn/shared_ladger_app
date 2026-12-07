// todo 1. add some syncTransactionsTask

import { transactionService } from '~/services/transaction.service'
import type { TBankNotificationPayload } from '~/types/INotification';
import { useBankStore } from '~/stores/banks';
import { notificationStorage, isNotificationStorageAvailable } from '~/services/notificationStorage'
import { notificationService } from '~/services/notification.service';
import { notificationTime } from '~/utils/transaction-time'

const NotificationStorage = notificationStorage()
let isObserved = false

export const useBankObserver = () => {
  const bankStore = useBankStore()
  const isLoadingGudang = ref(false)

  /**
   * Kirim notifikasi ke server sebagai NOTIFIKASI, bukan transaksi
   * (dokumen §6-§7). Server menyimpannya di antrean peninjauan; transaksi baru
   * dibuat setelah user menekan Simpan dan memilih kategori.
   *
   * `notificationId` dipakai sebagai kunci idempotensi supaya notifikasi yang
   * sama tidak pernah menjadi dua baris walau dikirim ulang.
   */
  const sendToIngest = async (item: TBankNotificationPayload, source: string) => {
    try {
      // Filter di sini HANYA untuk membuang paket yang jelas bukan sumber
      // keuangan (pesan pribadi, sistem). Daftar bank tidak lagi di-hardcode:
      // server yang menentukan apakah sebuah package dikenal, dan pemetaan
      // per user menentukan akunnya.
      //
      // Sebelumnya baris ini memakai ALLOWED_SOURCES hardcode, sehingga
      // aplikasi bank yang ditautkan user tetap DIBUANG di sini walau server
      // menerimanya — gejalanya "sudah ditautkan tapi notifikasi tidak masuk".
      if (!item.pkg) return

      appLog(`[INGEST] source=${source} pkg=${item.pkg}`)

      // Jam notifikasi harus jam KEMUNCULANNYA, bukan jam unggah.
      //
      // Antrean lokal dari AppNotificationListener menulis kunci "time",
      // sedangkan event realtime memakai "timestamp". Membaca satu nama saja
      // membuat jalur antrean kehilangan jamnya, lalu server mengisi dengan
      // waktu sekarang — persis gejala "notif jam 18.29 tercatat 20.19".
      const occurredAt = notificationTime(item)

      return await notificationService().ingest({
        notificationId: item.id || `${item.pkg}-${occurredAt ?? Date.now()}`,
        sourcePkg: item.pkg,
        sourceApp: item.pkg,
        title: item.title,
        text: item.text,
        occurredAt,
      })
    } catch (err) {
      console.error('INGEST ERROR', err)
    }
  }

  const checkPendingData = async (retryCount = 0) => {
    // Hanya build Android yang punya penyimpanan notifikasi. Di web plugin
    // selalu melempar "not implemented", jadi berhenti sebelum memanggil.
    if (!isNotificationStorageAvailable()) return

    if (retryCount === 0) isLoadingGudang.value = true
    try {
      // Jalur utama pengiriman ada di native: listener mengirim sendiri, jadi
      // notifikasi masuk walau aplikasi tertutup. Ini jaring pengaman untuk
      // sisa antrean (mis. tersimpan sebelum login, ketika token belum ada).
      const flushed = await NotificationStorage.flushPendingNotifications()
      appLog(`[GUDANG] sisa setelah native: ${flushed?.remaining ?? '?'}`)

      const result = await NotificationStorage.getPendingNotifications()
      // Jumlah saja, bukan isi: payload memuat judul/teks notifikasi mentah
      // yang bisa berisi OTP (dokumen §10).
      appLog(`[GUDANG] menerima ${result?.data ? 'payload' : 'kosong'}`)

      if ((!result?.data || result.data === '[]') && retryCount < 3) {
        await new Promise((resolve) => setTimeout(resolve, 800))
        return checkPendingData(retryCount + 1)
      }
      if (!result?.data) return

      let notifications: TBankNotificationPayload[] = []
      try {
        const parsed = JSON.parse(result.data)
        notifications = Array.isArray(parsed) ? parsed : []
      } catch {
        // Antrean bisa rusak karena penulisan native terputus. Jangan biarkan
        // satu baris cacat memblokir seluruh antrean selamanya.
        console.error('Antrean notifikasi tidak bisa dibaca')
        return
      }

      for (const item of notifications) {
        const res = await sendToIngest(item, 'pending')

        // Antrean lokal TIDAK lagi dikosongkan saat dibaca (lihat
        // NotificationStoragePlugin): item baru dihapus setelah server
        // mengonfirmasi. Kalau gagal, item tetap ada dan dicoba lagi pada
        // pembukaan berikutnya — dulu satu-satunya salinan hilang di sini.
        //
        // Server idempoten terhadap `notificationId`, jadi pengiriman ulang
        // tidak pernah menjadi dua baris.
        if (res?.id && item.id) {
          await NotificationStorage.removePendingNotification({ id: item.id })
        }
      }
    } catch (e) {
      console.error('Gagal cek gudang', e)
    }
  }

  const handleComeTransaction = () => {
    if (!import.meta.client || isObserved) return

    window.addEventListener('onBankNotification', (async (event: Event) => {
      const customEvent = event as CustomEvent<TBankNotificationPayload>
      // Jangan cetak event: detail-nya berisi judul & teks notifikasi mentah
      // yang bisa memuat kode OTP (dokumen §10).
      if (customEvent.detail) {
        appLog(`[REALTIME] notifikasi dari ${customEvent.detail.pkg}`)
        const res = await sendToIngest(customEvent.detail, 'realtime')

        // Tersimpan di antrean peninjauan; hapus salinan lokal agar tidak
        // dikirim dua kali pada pemutaran berikutnya.
        if (res?.id) {
          const pendingId = customEvent.detail.id
          if (pendingId) {
            await NotificationStorage.removePendingNotification({
              id: pendingId,
            })
          }
        }
      }
    }) as EventListener)

    checkPendingData()

    isObserved = true
  }

  async function getAccount() {
    try {
      const res = await transactionService().getAccount()
      if (res.success) {
        const prevIndex = bankStore.currentIndex
        bankStore.setAccounts(res.data)
        // Pertahankan posisi swipe (jangan reset ke 0) kalau masih valid,
        // biar notifikasi realtime gak "loncat" ke kartu pertama.
        if (prevIndex > 0 && prevIndex < res.data.length) {
          bankStore.currentIndex = prevIndex
          bankStore.updateActiveId()
        }
      }
    } catch (err) {
      console.error('GET ACCOUNT ERROR', err)
    }
  }

  return { handleComeTransaction, checkPendingData, getAccount }
}
