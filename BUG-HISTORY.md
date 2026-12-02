# Bug history — read this before changing behaviour

Setiap bug yang pernah terjadi dicatat di sini beserta **penjaganya** (test atau
pemeriksaan). Tujuannya cuma satu: bug yang sama tidak boleh terjadi dua kali.

Aturan pakai:

1. Sebelum mengubah perilaku, cari di sini apakah perilaku itu pernah menjadi bug.
2. Setiap baris **wajib** punya penjaga. Kalau belum ada, buat test-nya di commit
   yang sama — bukan sesudahnya.
3. Kalau kamu memperbaiki bug baru, tambahkan barisnya di sini **dan** penjaganya.
4. Kalau penjaga dilepas karena perilakunya berubah, jelaskan di kolom Catatan
   kenapa, jangan hapus diam-diam.

Legenda status penjaga:

- **test** — dikunci unit test, akan gagal di CI kalau rusak
- **manual** — hanya bisa diverifikasi di perangkat/browser, langkahnya ditulis
- **—** — belum ada penjaga (utang, sebutkan alasannya)

---

## Riwayat bug

| # | Tanggal | Gejala | Akar masalah | Perbaikan | Penjaga |
| --- | --- | --- | --- | --- | --- |
| 1 | 2026-11 | Teks angka tampil hitam di dark mode, nyaris tak terbaca | `.text-base { color: black }` global menimpa Tailwind | Utility global dihapus, diganti `.figure` | **test** `lib/amount` + manual kontras |
| 2 | 2026-11 | Notifikasi BCA lolos di native, hilang tanpa jejak | Klien hanya mengenal `aladin`, `telegram` | Daftar klien disamakan dengan backend | **test** `lib/notification-sources` |
| 3 | 2026-11 | Pemetaan sumber→akun tidak pernah dipakai | Klien menyimpan `bca`, perangkat mengirim `com.bca` | `canonicalSource` menyamakan bentuk | **test** `lib/notification-sources` |
| 4 | 2026-12-02 | Notifikasi 18.29 tercatat 20.19 | Android menulis kunci `time`, klien membaca `timestamp` | `notificationTime()` membaca tiga kunci | **test** `lib/transaction-time` |
| 5 | 2026-12-02 | Transaksi manual selalu tercatat 12.00 | `<input type="date">` tanpa jam, ditempeli `T12:00:00` | `manualTransactionDate()`: hari ini = sekarang | **test** `lib/transaction-time` |
| 6 | 2026-12-02 | "Efisiensi Saldo" 100% padahal pengeluaran 65% | Dibagi SALDO (sisa), bukan pemasukan; lalu di-clamp | `spendRatio()` membagi dengan pemasukan | **test** `lib/spend-ratio` |
| 7 | 2026-12-02 | Header Beranda tidak berubah saat scroll | `.dashboard-page` kehilangan `display:flex` | Flex column dipulihkan + deteksi scroller | **test** `components/DashboardHeader` |
| 8 | 2026-12-02 | Pilihan akun di "Pindah Dana" tidak bisa diklik | Popup `USelect` tanpa `z-index`, tertutup overlay modal | `content: 'z-[460]'` | **test** `components/TransferModal` |
| 9 | 2026-12-02 | BCA mobile dan Blu bertabrakan, satu pemetaan membajak lainnya | Kunci pemetaan = NAMA BANK, bukan package | Kunci = package asli | **test** backend `canonical-source.spec` |
| 10 | 2026-12-02 | Hapus akun meninggalkan riwayat yatim | `Transaction.accountId` tanpa onDelete | Hapus ditolak bila ada transaksi, tawarkan nonaktifkan | **test** backend `account.service.spec` |
| 11 | 2026-12-02 | Modal Tambah Akun tidak bisa discroll | Konten tanpa batas tinggi | `max-h-[85dvh]` + body `overflow-y-auto` | **manual** 412×915 / 360×640 / 412×500 |
| 12 | 2026-12-02 | Build gagal walau test hijau | Typecheck root tidak menyertakan file test | Pakai `.nuxt/tsconfig.json` + `bun run build` | **test** dijalankan lewat build |
| 13 | 2026-12-02 | Modal Tambah Akun menampilkan tiga label bercampur (Terpasang/Sudah ada/Buat); BNI "Aktif" di Pengaturan tapi "Buat" di modal | Status ditebak dari KEMIRIPAN NAMA akun, bukan dari pemetaan; badge "Aktif" hanya berarti "perangkat bisa menangkap" | Status satu sumbu (tertaut/belum) dari pemetaan; badge menyesatkan dihapus | **test** `lib/notification-allowlist` + `components/…` |
| 14 | 2026-12-02 | "Tautkan aplikasi apa pun" tidak mungkin berfungsi | Daftar izin hardcode di TIGA tempat, dua di antaranya membuang notifikasi sebelum server | Daftar izin per user di server, ditulis ke storage perangkat | **test** `lib/notification-allowlist` (14 test) |

---

## Selesai: satu daftar, bukan tiga (2026-12-02)

**Gejala yang dilaporkan:** di Pengaturan, "BNI (Wondr)" berstatus Aktif dan
sudah punya pemetaan; di modal Tambah Akun baris yang sama berstatus "Buat".
Ditambah label "Terpasang / Sudah ada / Buat" yang mencampur tiga fakta berbeda
sehingga developer sendiri bingung.

**Yang dikerjakan:**

| Lapis | Sebelum | Sesudah |
| --- | --- | --- |
| Native | `listOf("bca","aladin","telegram")` | dibaca dari SharedPreferences (`NotificationPrefs`) |
| Klien | `isAllowedPackage()` membuang package | tidak memfilter lagi; server yang menentukan |
| Server | `BANKS_PKG` sebagai gerbang | `allowedPackages(userId)` dari pemetaan |
| Modal | 3 label bercampur, 2 daftar | satu daftar aplikasi, satu aksi `Tautkan` → ceklis |
| Pengaturan | semua bank + badge "Aktif" menyesatkan | hanya yang tertaut + aksi `Lepas` |

**Bukti:** 85 test frontend lulus (14 khusus daftar izin), `gradlew
assembleStagingDebug` sukses, `bun run build` sukses. Test regresi dibuktikan
dengan menyuntikkan kembali hardcode → test gagal, lalu dipulihkan → lulus.

**Penjaga:**

- [x] test: listener tidak memakai `listOf("bca")` dan membaca dari storage
- [x] test: pencocokan package PERSIS, bukan `contains`
- [x] test: klien tidak lagi memakai daftar bank hardcode
- [x] test: tautan disinkronkan ke perangkat (`saveAllowedPackages`)
- [x] manual: modal menampilkan satu aksi per baris (diverifikasi di browser)
- [x] manual: Pengaturan hanya menampilkan yang tertaut
- [ ] manual di perangkat: tautkan aplikasi → notifikasi masuk ke akun yang benar

---

## Catatan untuk penulis berikutnya

- Angka uang selalu integer rupiah, dan **saldo berasal dari server**.
- Waktu yang dikirim adalah **waktu kejadian**, bukan waktu kirim.
- Satu bank bisa punya beberapa aplikasi. Jangan pernah menyatukan atas nama bank.
- Kalau sebuah perilaku hanya dijaga "manual", perlakukan sebagai risiko: bug #11
  lolos justru karena tidak ada test yang memeriksa scroll.
