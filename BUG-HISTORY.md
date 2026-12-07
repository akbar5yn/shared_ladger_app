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
| 15 | 2026-12-02 | Modal Tambah Akun menampilkan aplikasi yang sudah dihapus dari HP; melepas sambungan di Pengaturan mengubah isi modal | Modal dan Pengaturan membaca SATU sumber (pemetaan), sehingga dua urusan berbeda saling mengubah | Modal = `mapInstalledApps()` (cermin perangkat, `hasAccount` dari akun); Pengaturan = `catalogApps()` (status sambungan); pembuatan akun tidak lagi menulis pemetaan | **test** `lib/bankAppOptions` + `lib/notification-separation` |
| 16 | 2026-12-02 | Akun yang sudah punya riwayat mustahil dihapus (server 400, tombol disabled) | Takut meninggalkan riwayat yatim, jadi akunnya diblokir total | `remove()` ikut menghapus transaksi dalam satu `$transaction`; tombol selalu aktif, konfirmasi menyebut jumlahnya | **test** backend `account.service.spec` (remove) + `components/EditAccountModal` |
| 17 | 2026-12-02 | Saldo bank salah catat dan tidak bisa diperbaiki dari aplikasi | Endpoint `POST /accounts/:id/reconcile` sudah ada, tapi frontend tidak punya jalur memakainya | Input "Saldo seharusnya" + `Terapkan` di modal Kelola akun; selisih jadi transaksi `adjustment` | **test** `components/EditAccountModal` (perbarui saldo) |
| 18 | 2026-12-02 | Header Beranda transparan saat kembali dari halaman lain, walau halaman sudah di-scroll | Header ada di LAYOUT (tak pernah remount), scroller `#main-slot` milik HALAMAN (node baru tiap route); listener menempel pada elemen yang sudah dilepas | `watch(route.fullPath)` → `nextTick` → `attach()` ulang | **test** `components/DashboardHeader` (setelah pindah halaman) |
| 19 | 2026-12-02 | Tidak bisa set saldo akun ke 0, padahal akun memang bisa kosong | `canReconcile` memakai `value > 0`; `parseAmount('')` juga 0 jadi kolom "0" tidak bisa dibedakan dari kolom kosong | Cek ke kosongannya pada string aslinya, bukan hasilnya | **test** `components/EditAccountModal` (mengizinkan tujuan saldo0) |
| 20 | 2026-12-02 | Aplikasi terpasang (Aladin) tidak muncul; harus uninstall–install ulang baru terdeteksi | `installed` diambil SETELAH pemetaan dalam `try` yang sama — permintaan pemetaan gagal = daftar tidak pernah disegarkan | `Promise.allSettled` untuk kedua sumber + pencarian langsung ke perangkat | **test** `lib/notification-sources` (deteksi aplikasi terpasang) |
| 21 | 2026-12-02 | Kartu rekening di Beranda berbeda antara 1 bank dan 2 bank | `<dl v-if="accountCount > 1">` — dengan satu akun runtuh jadi satu kalimat, kehilangan angka "Bisa dipakai" | Kedua baris selalu tampil; hanya peringatan saldo minus yang bersyarat | **test** `components/BalanceCard` |
| 22 | 2026-12-02 | "Buat akun lain" tidak bisa walau nama sudah diisi; UI membingungkan karena ada dua form | `createOne` menelan SEMUA error tanpa pesan lalu mengosongkan kolom nama; dua form sejajar dengan field identik | Satu form dua jalur + galat ditampilkan + `createOne` mengembalikan hasilnya | **test** `components/CreateAccountModal` |
| 23 | 2026-12-02 | Ikon loading tombol tidak berputar | DUA `@keyframes spin`: milik `login_style.css` (hanya mengubah `--angle`) menang karena urutnya lebih akhir; ditambah `createOne` tidak pernah menyetel `isCreating` | Keyframes proyek diganti `angleSpin`; `createOne` kini menyetel `isCreating` | **test** `lib/styles` + `components/CreateAccountModal` |
| 24 | 2026-12-02 | Bank Aladin terpasang tapi mustahil terdeteksi, dan pencarian tidak menemukannya | Package ditebak di kode: `com.aladin`, sedangkan package asli dari Google Play adalah `id.aladinbank.mobile`. Plugin hanya pernah menanyakan package yang ditebak, jadi tak peduli visibilitasnya, jawabannya selalu "tidak terpasang" | `QUERY_ALL_PACKAGES` + `searchInstalledApps` yang mengenumerasi SEMUA aplikasi dan mencocokkan LABEL; package resmi diperbaiki | **test** `lib/notification-sources` (3 baru) |
| 25 | 2026-12-04 | Anggaran yang dibuat 1 Desember dini hari tersimpan sebagai November | `PlanningCrudModal` memakai `now.getUTCMonth()`; WIB = UTC+7, jadi 00.00–06.59 WIB tanggal 1 masih terbaca sebagai akhir bulan sebelumnya | `currentMonthBounds()` di `utils/period.ts`, diparalelkan dengan `startOfMonthJakarta`/`endOfMonthJakarta` backend | **test** `lib/period` (12) + `components/PlanningCrudModal` (3) |
| 26 | 2026-12-04 | Layar Anggaran menulis "November 2026" padahal menampilkan anggaran Desember | Dua sumber periode di satu komponen: label dari `metrics.period` (siklus gajian, mulai 28 Nov), isi dari `budgets/usage` (kalender, 1 Des) | `useAdvisor` menyimpan `budgetPeriod` dari `budgets/usage`; label membaca dari situ | **test** `components/PlanningBudgets` (3) |
| 27 | 2026-12-04 | Ikon jajan tidak muncul di beberapa tempat; label kategori berbeda antar layar | Metadata kategori tersebar di 6 file dan saling bertentangan: `cafe` = "Jajan"/"Kafe", `snack` = "Camilan"/"Jajan", `food`+`cafe`+`snack` semuanya ikon `cake`, dan `cup-soda` tidak ada di set heroicons | Satu sumber `constants/categories.ts`; `useIconMapper` (berisi `getSmartVisuals` mati) dihapus; label/ikon di semua layar dibaca dari sana | **test** `lib/categories` (12) + pengaman tipe `MissingCategory` |
| 28 | 2026-12-04 | Belanja obat/BPJS tercatat sebagai tagihan, sewa dan donasi menyatu di `other` | Hanya 11 kategori; `bpjs` bahkan ada di keyword `bill` | +7 kategori (health, housing, education, entertainment, social, personal, travel) di enum backend + frontend, dengan klasifikasi NEEDS/WANTS | **test** backend `financial.util.spec` (partisi) + pengaman tipe `MissingCategory` |
| 29 | 2026-12-04 | Anggaran harus diketik manual satu per satu | Tidak ada jalan memakai data riwayat | `GET /budgets/suggestions` — rata-rata bulan **lengkap** terakhir, hanya kategori yang belum punya anggaran; tombol "Pakai" membuka form terisi | **test** backend `budget.service.spec` (8) + `components/PlanningBudgets` |
| 30 | 2026-12-04 | Tidak bisa melihat anggaran bulan lalu atau membandingkan | Layar Anggaran hanya menampilkan bulan berjalan | Navigasi ‹ › + baris selisih terpakai vs bulan sebelumnya; `overview()` sengaja tidak ikut agar Beranda tidak berpindah bulan | **test** `components/PlanningBudgets` (8) |
| 31 | 2026-12-04 | "Kenapa data November tidak ada" — bulan lampau kosong walau pengeluarannya tercatat | Query pengeluaran memakai `category: { in: budgets }`, jadi kategori tanpa anggaran tidak pernah muncul; bulan tanpa anggaran = daftar kosong | Query tanpa filter kategori, digabung dengan anggaran; tiap baris membawa `hasBudget`, `budgetId` jadi nullable | **test** backend `financial-calculator.spec` (5) + `components/PlanningBudgets` |
| 32 | 2026-12-04 | Anggaran `food` Disember jadi dua (1.500.000 dan 205.500) | Filter "sudah punya anggaran" memakai jendela riwayat Sep–Nov; anggaran yang mulai 1 Des tidak beririsan, jadi `food` disarankan lagi | Filter dipindah ke periode yang akan dianggarkan (bulan berjalan) | **test** backend `budget.service.spec` (periode target) |
| 33 | 2026-12-04 | Menambah anggaran saat membuka November justru membuat anggaran Desember | `save()` selalu memakai `currentMonthBounds()` — jam dinding, bukan bulan di layar | `open()` menerima `month`/`year`; `save()` memakainya, jatuh ke bulan berjalan hanya bila tidak diteruskan | **test** `components/PlanningCrudModal` (periode mengikuti layar) |
| 34 | 2026-12-04 | Kolom "Nama" di modal anggaran diabaikan | `save()` tidak pernah mengirim `form.name` untuk anggaran, tapi kolomnya dirender tanpa syarat | Kolom disembunyikan untuk `kind === 'budget'` | **test** `components/PlanningCrudModal` |
| 35 | 2026-12-04 | Anggaran tidak bisa dihapus dari aplikasi | Tombol Hapus dikecualikan `config.kind !== 'budget'`, padahal `requestDelete` dan `DELETE /budgets/:id` sudah ada | Kondisi dihapus — Hapus aktif untuk ketiga jenis | **test** `components/PlanningCrudModal` |
| 36 | 2026-12-04 | Bulan tanpa anggaran tidak punya bar sama sekali ("tidak ada grafiknya") | Wadah bar dibungkus `v-if="b.hasBudget"` | Bar dirender untuk semua baris: terhadap anggaran (aksen) bila ada, terhadap total terpakai (netral) bila tidak | **test** `components/PlanningBudgets` (4) |
| 37 | 2026-12-04 | "Sinking dan Wealth ikut ke Blu" saat mengatur alokasi Emergency | Datanya tidak pernah berubah (`setAllocation` hanya menulis satu pasangan akun+dana; Sinking/Wealth nol alokasi). Yang menyesatkan: `AllocateModal.open()` selalu memprapilih AKUN AKTIF tanpa memeriksa alokasi yang ada | Backend mengirim rincian alokasi per akun; modal memprefill yang ada, dan menyatakan "Belum ada alokasi" bila memang belum | **test** `components/AllocateModal` (5) + backend `net-worth` |
| 38 | 2026-12-04 | Living punya Target Nominal dan bar progres yang tidak bermakna | Living adalah uang panas — tidak ada angka untuk ditempuh, jadi bar-nya berhenti di 0% dan mengundang angka karangan | Target disembunyikan untuk `fundType === 'living'`; kartu menampilkan sisa hari dari siklus gajian (dihitung sekali di `/buffer/survival`) | **test** `components/PlanningFunds` (7) + `components/PlanningCrudModal` |
| 39 | 2026-12-05 | "Pindah dana darurat ke Cash Flow kenapa gk bisa" — penolakan datang tanpa sebab yang terlihat | Batas kapasitas per akun benar dan ditegakkan server (`Total alokasi melebihi saldo akun`), tetapi angka kapasitas itu **tidak pernah ditampilkan**, jadi penolakan terbaca sebagai bug | `/net-worth` mengirim `allocated` + `available` per akun (boleh negatif, tidak di-clamp); modal menampilkan "teralokasi / sisa / penuh" dan menolak sebelum mengirim | **test** `components/AllocateModal` + backend `net-worth.service.spec` |
| 40 | 2026-12-05 | Modal alokasi menampilkan **NaN** di baris kapasitas (dilihat di web asli, akun staging) | Klien baru membaca `account.allocated` dari `/net-worth`, tetapi API staging masih versi lama yang belum mengirim field itu. `undefined - undefined` → NaN. Deploy klien dan API terpisah, jadi bentuk data harus dianggap tidak pasti | `capacity` memakai field server **hanya bila bertipe number**, dan menghitung sendiri dari daftar `fund.allocations` sebagai cadangan | **test** `components/AllocateModal` (2: tidak ada NaN, cadangan menghitung dari fund) |
| 41 | 2026-12-05 | Alokasi Dana Darurat 650.000 di Blu BCA **hilang** setelah modal dibuka; baris 0 muncul untuk akun yang sudah dikosongkan | Dua cacat sekaligus. (a) `setAllocation` menyimpan nominal 0 sebagai **baris alokasi**, bukan menghapusnya, sehingga akun terkuras tetap tampil "Rp 0" di rincian. (b) Versi pertama perbaikan #39 mengizinkan `amount === 0` sebagai "lepas", sehingga **kolom nominal kosong = perintah hapus** — satu klik menghapus 650.000 tanpa niat | Server: nominal 0 **menghapus baris** (riwayat tetap di `FundAllocationLog`) dan query menyaring baris 0 lama. Klien: Simpan selalu menolak 0; pelepasan punya tombol sendiri dengan konfirmasi | **test** backend `fund.service.spec` (4 pelepasan + 2 filter nol) + `components/AllocateModal` (4 pelepasan) |
| 42 | 2026-12-05 | Status modal menyebut akun yang salah pada dana multi-akun; nominal akun lama terbawa saat akun diganti | `existingAllocation` memakai `allocations[0]` tanpa melihat akun terpilih, padahal satu dana boleh tersebar (Blu 650.000 + Cash Flow 21.000). Nominal juga hanya diisi sekali di `open()` | `existingAllocation` mencari per `accountId`; `watch(accountId)` memuat ulang nominal akun itu dan mengosongkannya bila belum ada | **test** `components/AllocateModal` (2) |
| 43 | 2026-12-05 | Alokasi 650.000 terhapus **lagi** saat skrip uji mengklik pemilih akun | Konfirmasi dua-klik-di-tempat: tombol "Lepas" duduk persis di bawah pemilih akun, jadi klik kedua mudah jatuh di sana. Terbukti dari log: `-650000` pukul 00.12 saat pemilih akun diklik | Pelepasan memakai dialog konfirmasi (`openConfirmModal`, `variant: danger`) — keputusan pindah ke lapisan yang tidak bisa tersentuh tanpa sadar; tombol dibuat netral, bukan aksen | **manual** Playwright: dialog muncul, Batal menutupnya, alokasi 650.000 tetap ada |
| 44 | 2026-12-05 | "Pindah dana darurat dari Blu ke Cash Flow" **menambah**, bukan memindahkan — dan tidak bisa dilakukan sama sekali | **Akar semua bug dana #37–#43**: `FundAllocation` menyimpan `(accountId, fundId, amount)`, jadi alokasi wajib menempel pada satu rekening dan dibatasi saldonya. Padahal layar Dana sendiri menulis *"Dana bukan rekening: ini label pada uang yang sudah ada"* — tulisan bilang label, mekaniknya rekening. YNAB/Monarch/Ramsey semuanya memisahkan keduanya (lihat DANA-MELAYANG.md) | Alokasi tidak lagi memilih rekening: satu dana = satu nominal. Atribusi "uangnya ada di mana" **diturunkan** dari saldo (`attributeProtected`: `safety` dulu, lalu saldo terbesar, saldo negatif dilewati). Batas per rekening dihapus; tersisa satu batas global untuk dana terlindungi | **test** `fund/allocation.spec` (9) + `fund.service.spec` (33) + `protected-money.spec` (12) + `net-worth.service.spec` (15) + `components/AllocateModal` (15) |
| 45 | 2026-12-05 | Setiap dana terlindungi mengaku berada di rekening yang **sama** | Saat menulis atribusi, hasil `attributeProtected()` diberikan ke SEMUA dana sekaligus, padahal fungsi itu membagi satu angka. Dua dana jadi mengaku menempati uang yang sama | Atribusi dibagi BERURUTAN: dana terlindungi dulu, tiap dana mengurangi sisa kapasitas untuk dana berikutnya | **test** `net-worth` (atribusi rekening) + `fund.service.spec` |
| 46 | 2026-12-05 | Migrasi `fund_allocation_floating` gagal di PostgreSQL | Dua kesalahan sintaks: `LATERAL` tidak boleh mereferensi alias target `UPDATE`, dan `DROP INDEX IF EXISTS` bukan bagian dari `ALTER TABLE` | Subquery berkorelasi + `DROP INDEX` berdiri sendiri | **manual** diuji di PostgreSQL 17 (PGlite/WASM) dengan data berbentuk staging: 650.000 + 21.000 + 0 → 671.000, satu baris per dana, riwayat utuh |
| 47 | 2026-12-05 | Living punya angka sendiri yang bisa diisi, jadi "belum dialokasikan" dan Living adalah **dua angka berbeda** untuk hal yang sama; Living juga "nyangkut" ke satu rekening | Living diperlakukan sebagai pos alokasi, padahal ia uang yang boleh dipakai. YNAB tegas: *"there is nothing linking that account balance to a category"* — kategori tidak pernah menempel ke rekening, dan sisa tidak diisi terpisah | Living = **turunan**: `total saldo − dana terlindungi`. `isDerived: true`, tanpa rekening, `setAllocation` menolaknya, UI menjelaskan dan menyembunyikan isian/tombol Lepas | **test** `net-worth` (3) + `fund.service.spec` (Living turunan) + `components/AllocateModal` (6) |
| 48 | 2026-12-05 | Kartu akun hanya menulis "Rp 300.000 dilindungi" tanpa menyebut **dana mana**, jadi user harus menebak; Living ada di bawah padahal itu angka yang paling sering dibaca; Living masih punya toggle kunci dan isian tenggat | Tiga sisa kebiasaan lama: rincian dana tidak pernah ditampilkan di akun, urutan kartu mengikuti `createdAt`, dan kontrol Living disamakan dengan dana terlindungi padahal ia selalu bisa dipakai | Kartu akun mendaftar dana yang menempel (dari `/net-worth`, sumber yang sama dengan halaman Dana); Living diurutkan paling atas; toggle kunci diganti label untuk Living, kolom tenggat dihapus dari modainya | **test** `components/PlanningFunds` (3) + `components/AllocateModal`; **manual** Playwright: `Dana Darurat Rp 300.000` muncul di kartu Aladin |
| 49 | 2026-12-05 | "Yang gua atur Blu, malah Aladin yang kena ke Dana Darurat" — pilihan rekening user tidak terbaca sama sekali | Setelah dana melayang, atribusi sepenuhnya diturunkan: `safety` dulu lalu saldo terbesar. Aladin dan Blu BCA dua-duanya `safety`, jadi tie-break jatuh ke saldo terbesar (Aladin 1,22jt > Blu 650rb). User tidak punya cara menyatakan maksud, dan aturannya tidak terlihat | `accountId` pada alokasi kembali dipakai, tetapi sebagai **preferensi**: `attributeProtected(accounts, total, preferredId)` mencoba rekening pilihan dulu, lalu meneruskan sisanya ke waterfall bila saldonya kurang. Tidak ada penolakan, jadi "pindah dana" tetap tidak buntu | **test** `fund/allocation.spec` (5 preferensi) + `net-worth` (preferensi menang) + `components/AllocateModal` (3) |
| 50 | 2026-12-05 | Atribusi otomatis membuat pilihan user **tidak bermakna**, dan pengaturan dana tersebar di dua tempat. Dilaporkan sebagai risiko klaim ganda: "Sinking 650.000 + Dana Darurat 650.000 dari rekening bersaldo 650.000" | Preferensi (#49) hanya menang bila muat; kalau tidak, angkanya **berpindah diam-diam** ke rekening lain. User tidak punya tempat untuk melihat dan mengatur kapasitas satu rekening sekaligus | Alokasi **kembali per rekening** dan diatur dari **halaman Akun** ("Atur dana" per rekening): modal menampilkan saldo, sisa, dan semua dana di rekening itu, dengan total dicek terhadap saldo. `setAllocation` menolak bila `Σ alokasi rekening > saldo`. Modal halaman Dana jadi **rincian saja** (tanpa isian, tanpa Lepas). Living tetap turunan | **test** `fund/allocation.spec` (11: `allocatedOnAccount` + `checkAllocation`) + `fund.service.spec` (17, termasuk skenario klaim ganda) + `protected-money` (12) + `net-worth` (14); **manual** migrasi diuji di PostgreSQL 17 |
| 51 | 2026-12-05 | **Deploy gagal**, API tidak pernah start, health check timeout | `P3009`: migrasi `20261206000000` tercatat gagal di `_prisma_migrations`. Penyebabnya nama index bentrok — migrasi sebelumnya memakai `ALTER TABLE … DROP CONSTRAINT IF EXISTS "FundAllocation_accountId_fundId_key"`, padahal Prisma membuat `@@unique` sebagai **UNIQUE INDEX**, bukan constraint. `DROP CONSTRAINT` diam-diam tidak melakukan apa pun, index lama bertahan, `CREATE UNIQUE INDEX` dengan nama sama gagal. `prisma migrate deploy` lalu memblokir **semua** migrasi berikutnya | Migrasi memakai `DROP INDEX` (bukan `DROP CONSTRAINT`) untuk melepas unique itu, dan dibungkus satu transaksi. Ditambah `DEPLOY-RECOVERY.md` untuk langkah `migrate resolve --rolled-back` | **manual** diuji di PostgreSQL 17: rantai 21 migrasi, database yang migrasinya pernah gagal, dan migrasi dijalankan dua kali — semuanya lolos, tidak ada data hilang |
| 52 | 2026-12-05 | Notifikasi bank **tidak muncul di Ledger**, dan kadang harus me-reset izin notifikasi dulu supaya jalan lagi | Tiga cacat yang saling menutupi. (a) `getPendingNotifications` **menghapus** `pending_list` tepat setelah membaca, sebelum JS mengunggahnya — satu-satunya salinan hilang kalau upload gagal, dan tidak ada yang mengulang. (b) Listener yang dilepas sistem (Doze, optimasi baterai) **tidak pernah** meminta rebind; izinnya masih tercatat aktif, jadi tidak ada yang menyadari ia mati — mematikan-menyalikan izin "memperbaiki" karena Android membuat ulang service-nya. (c) `onDestroy` mengirim broadcast `RESTART_SERVICE`, tetapi `BootReceiver` hanya menangani `BOOT_COMPLETED`, jadi broadcast itu sampai lalu diabaikan | (a) Antrean hanya dihapus per item lewat `removePendingNotification` **setelah** server mengonfirmasi; ditambah batas 200 dengan pembuangan yang tertua. (b) `onListenerDisconnected` → `requestRebind`. (c) `BootReceiver` menangani `RESTART_SERVICE` + `MY_PACKAGE_REPLACED`, dibungkus try/catch karena Android 12+ bisa menolak start dari background | **test** `lib/notification-ingest` (12) — dibuktikan dengan menyuntikkan kembali bug (a), test gagal lalu dipulihkan; `gradlew assembleStagingDebug` lolos. **Butuh uji di perangkat** untuk (b)/(c) |
| 53 | 2026-12-05 | Notifikasi baru masuk Ledger **saat aplikasi dibuka**, padahal listener sudah menangkapnya berjam-jam sebelumnya | Pengiriman hanya dilakukan WebView (`useBankObserver`). `NotificationListenerService` berjalan di proses native dan tetap menangkap notifikasi walau aplikasi tertutup — tetapi selama WebView tidak jalan, tidak ada yang mengunggahnya. Antrean aman sejak #52, tapi isinya menunggu | Pengiriman dipindah ke **native** (`NotificationUploader`): listener memanggilnya di thread background setelah menyimpan, membaca token & `apiBase` dari Preferences, dan hanya menghapus item yang benar-benar diterima server. Jalur JS tetap ada sebagai jaring pengaman untuk sisa antrean (mis. notifikasi tersimpan sebelum login). `setApiBase` sekarang menulis ke Preferences — sebelumnya hanya variabel memori, sehingga native tidak akan pernah tahu alamat server | **test** `lib/notification-ingest` (10 baru: native upload, thread, hapus-setelah-sukses, 409, token, apiBase) + 251 total; `gradlew assembleStagingDebug` lolos. **Butuh uji di perangkat** — tidak ada perangkat di sini |
| 54 | 2026-12-05 | Menyambungkan **Telegram** ke akun tidak bisa sama sekali | `onPick` (callback hasil pemilihan akun) disimpan di `useState`. `useState` Nuxt adalah state SSR yang di-hydrate dan harus bisa diserialisasi — fungsi tidak bisa, jadi callback hilang di antara "pilih akun" dan "handler dipanggil", dan `link()` tidak pernah jalan. Alur lain yang tidak melewati hydrate tampak normal, jadi bug-nya hanya muncul di alur ini | Callback dipindah ke variabel **scope modul** (`onPickCallback`), bukan `useState` — drawer tidak perlu dipulihkan lewat SSR. Ditambah: memilih akun untuk pemetaan tidak lagi ikut mengganti akun aktif (`settings-mapping` dikecualikan eksplisit) | **test** `lib/notification-settings` (5) — dibuktikan dengan menyuntikkan kembali `useState`, test gagal lalu dipulihkan |
| 55 | 2026-12-05 | Setelah akun Telegram dihapus, **sumber notifikasinya tetap ada** di Pengaturan | `catalogApps()` memetakan seluruh daftar package yang didukung, bukan pemetaan user — jadi setiap aplikasi yang pernah dikenal selalu muncul sebagai "Belum tersambung", termasuk yang akunnya sudah tidak ada | `catalogApps()` sekarang diturunkan dari `mappings` (hanya sumber yang benar-benar tersambung ke akun). Aplikasi tanpa akun hilang dari daftar; yang tersisa selalu punya tujuan | **test** `lib/notification-settings` (3) + `lib/notification-separation` (diperbarui) |
| 56 | 2026-12-05 | Setelah **"Clear All" di Recents**, notifikasi berhenti masuk sampai aplikasi dibuka lagi | Tiga kesalahan yang saling memperburuk. (a) `NotificationListenerService` dipaksa menjadi foreground service (`startForeground`) padahal tidak pernah di-start lewat `startForegroundService` — sistem lalu memperlakukannya sebagai service biasa yang gagal naik kelas dan ikut membunuhnya. (b) `onTaskRemoved` memanggil `setExactAndAllowWhileIdle` tanpa try/catch → `SecurityException` di Android 12+ (targetSdk 34) naik ke sistem. (c) `BootReceiver` mencoba `startForegroundService` dari background, yang **ditolak** Android 12+, jadi pemulihan tidak pernah terjadi | Listener **tidak lagi** foreground service: cukup `NotificationManager.notify` untuk notifikasi status, dan `setOngoing(false)` supaya pengguna boleh menutupnya. `onTaskRemoved` tidak memakai alarm. `onDestroy` tidak memaksa start. `BootReceiver` memakai `requestRebind` (cara yang benar untuk listener yang dikelola sistem). Manifest: `foregroundServiceType` dan izin FOREGROUND_SERVICE/EXACT_ALARM dihapus | **test** `lib/notification-ingest` (5 baru: tanpa AlarmManager, tanpa startForeground, manifest, setOngoing(false), rebind) + 261 total; dibuktikan dengan menyuntikkan kembali `startForeground`, test gagal lalu dipulihkan; `gradlew assembleStagingDebug` lolos |
| 57 | 2026-12-05 | Setelah menekan **"Lepaskan"**, sumber notifikasi **hilang** dari Pengaturan dan tidak ada jalan menyambungkannya lagi | Perbaikan #55 terlalu agresif: daftar di Pengaturan hanya berisi sumber yang sudah tersambung, jadi melepas satu sumber membuatnya lenyap — bukan pindah ke keadaan "bisa disambungkan lagi". Akibatnya satu-satunya jalan adalah modal Tambah Akun, yang tidak jelas dari halaman ini | Pengaturan dipecah dua bagian: **"Tersambung"** (dari pemetaan, hanya yang punya akun) dan **"Belum tersambung"** (gabungan katalog server + aplikasi terpasang, dikurangi yang sudah tersambung). Melepas memindahkan baris ke bagian kedua, dengan tombol Sambungkan | **test** `lib/notification-settings` (4 baru) + 265 total; dibuktikan dengan mengosongkan daftar belum-tersambung, test gagal lalu dipulihkan |
| 58 | 2026-12-05 | Setelah instalasi baru, notifikasi bank **tidak pernah muncul sama sekali**; kalau pun muncul, acak dan tanpa pola | **Tiga sebab, semuanya akibat perbaikan sebelumnya.** (a) `allowed_packages` hanya ditulis dari halaman Pengaturan dan modal Tambah Akun, jadi daftar izin di perangkat kosong pada instalasi baru — listener membuang SEMUA notifikasi karena `isAllowedPackage()` false untuk semuanya. (b) `POST_NOTIFICATIONS` dideklarasikan di manifest tetapi **tidak pernah diminta** — di Android 13+ izin itu runtime, sehingga notifikasi status tidak bisa tampil. (c) #56 menghapus `startForeground` dari listener (benar) tetapi **tidak menggantinya**, sehingga proses kehilangan prioritas dan dibunuh Android saat idle — listener ikut terlepas, kapan saja | (a) Plugin `notification-allowlist.client.ts` menyinkronkan daftar izin saat aplikasi dibuka, setelah sesi siap. (b) `requestPostNotificationPermission()` di `onCreate`. (c) `NotificationGuardService`: foreground service **terpisah**, di-start dari Activity (bukan dari receiver), menampilkan notifikasi status sendiri. Listener tetap murni listener | **test** `lib/notification-ingest` (9 baru: guard service, manifest, izin runtime, sinkronisasi boot) + 274 total; dibuktikan dengan menghapus pemanggilan izin, test gagal lalu dipulihkan; `gradlew assembleStagingDebug` lolos. **Butuh uji di perangkat** |
| 59 | 2026-12-05 | Mengatur sumber notifikasi terasa terpisah dari akunnya: untuk mematikan satu aplikasi, pengguna harus mencari akunnya di halaman lain | Daftar sumber bersifat **global** di halaman Pengaturan, padahal keputusannya menempel pada satu rekening: satu aplikasi menunjuk satu akun. Memisahkan "aplikasi mana" dari "akun mana" membuat dua tempat harus dibaca bersamaan, dan halaman Pengaturan berisi daftar yang tidak ada hubungannya dengan preferensi | Lonceng di **kartu rekening** (halaman Akun, di samping aksi lain): menyala = ada sumber yang menunjuk akun itu, dicoret = belum. Menekan membuka lembar pengaturan, bukan langsung mematikan. Aplikasi yang menunjuk akun lain ditandai dan tombolnya dinonaktifkan. Pengaturan disederhanakan: hanya **privasi (penjelasan aturan)**, **tampilan (mode gelap)**, dan **akun (keluar)** | **test** `components/AccountNotificationBell` (13) + `lib/notification-separation` (dipindah ke kontrak lonceng) + 291 total; `bun run verify` lolos. **Verifikasi browser belum dilakukan** — API staging 502 (deploy gagal), jadi halaman tidak bisa memuat data |
| 60 | 2026-12-05 | Daftar aplikasi menampilkan **dua baris Telegram**: `telegram` dan `Telegram` | `canonicalSource` di backend masih meringkas `org.telegram.messenger` → `telegram` ("satu aplikasi, sumber testing"), sehingga SATU aplikasi punya DUA identitas: perangkat melaporkan package, pemetaan menyimpan nama bank, dan UI menampilkan keduanya. Pengecualian itu sudah tidak diperlukan karena klien sudah membaca package asli dari `PackageManager` | Backend berhenti menerjemahkan apa pun: `canonicalSource` = trim + lowercase. Untuk kompatibilitas, nama bank **lama** tetap DIBACA lewat `resolveSourcePackages` (dipakai `allowedPackages`, `remove`, dan UI), dan `set()` membersihkan baris lama agar tidak tersisa dua kunci. Penulisan selalu package | **test** `canonical-source` (22: resolveSourcePackages, bankForPackageOrName) + `notification-mapping` (21, termasuk pembersihan kunci lama) + `notification.service` (package disimpan apa adanya) + `components/AccountNotificationBell` (2) = 462 backend / 293 frontend; dibuktikan dengan menyuntikkan kembali pengecualian telegram, test gagal lalu dipulihkan |
| 61 | 2026-12-05 | Notifikasi **hilang setelah Clear All** dan **Telegram tidak pernah masuk** walau aplikasinya ditautkan | Dua sebab. (a) `syncAllowedToDevice` menulis `mappings[].sourcePkg` MENTAH ke perangkat, bukan hasil terjemahan server — untuk pemetaan lama `telegram`, listener membandingkan dengan `org.telegram.messenger` dan menolaknya, jadi aplikasi itu tidak pernah tertangkap. (b) `NotificationGuardService` tidak punya `onTaskRemoved`, sehingga "Clear All" mematikannya dan proses kehilangan prioritas; listener ikut terlepas dan tidak ada yang menyalakannya kembali | (a) Sync memakai endpoint `/allowed-packages` (server sudah menerjemahkan kunci lama), dan **tidak menulis daftar kosong** bila permintaan gagal — itu akan menghapus izin yang sudah ada. (b) Guard service meng-override `onTaskRemoved` dan menyalakan ulang dirinya; ini sah karena service sudah berjalan, bukan start dari background | **test** `lib/notification-ingest` (4 baru: sync lewat endpoint, tidak mengosongkan, onTaskRemoved, START_STICKY) + 297 total; dibuktikan dengan menyuntikkan kedua regresi, test gagal lalu dipulihkan; `gradlew assembleStagingDebug` lolos. **Butuh uji di perangkat** |
| 62 | 2026-12-07 | Notifikasi **tertangkap tetapi tidak pernah masuk ke server**, dan setelah itu **berhenti total tanpa pesan apa pun** | **Tiga cacat terpisah, ditemukan dari logcat perangkat.** (a) Token dibaca sebagai `CapacitorStorage.auth_token`, padahal `@capacitor/preferences` menulis nama kunci **apa adanya** di dalam file `CapacitorStorage`. Native tidak pernah menemukan token yang ditulis JS, jadi setiap notifikasi berhenti di antrean dengan alasan "token belum ada" walau pengguna sudah login. (b) `isNotificationRunning()` hanya membaca `enabled_notification_listeners`, yang **tetap berisi** komponen kita setelah Android melepas service-nya — jadi `onResume()` selalu menyimpulkan "masih berjalan" dan **tidak pernah** meminta rebind. (c) Listener memasang kartu status (id 250201) dan guard memasang kartu kedua (id 250202) dengan teks sama; guard juga membaca `daily_count` mentah sementara reset tanggal hanya ada di listener, sehingga angka kemarin tetap terpampang | (a) Kunci menjadi `auth_token` / `api_base` tanpa prefiks (diverifikasi dari file SharedPreferences di perangkat). (b) Liveness diukur dari **denyut** yang ditulis listener selama hidup (`NotificationPrefs.heartbeat` / `isListenerAlive`); denyut basi + izin aktif = rebind. (c) Guard menjadi **satu-satunya** pemilik kartu; listener memanggil `NotificationGuardService.refresh()` | **test** `lib/notification-ingest` (11 baru: kunci tanpa prefiks, denyut, rebind berbasis denyut, pemilik kartu tunggal, hitungan sadar tanggal) + 311 total; dibuktikan dengan menyuntikkan kembali 3 regresi (kunci berprefiks, rebind berbasis izin, kartu ganda), masing-masing gagal lalu dipulihkan; `gradlew assembleStagingDebug` lolos. **Terverifikasi di perangkat**: `☁️ Terkirim ke server` untuk notifikasi Telegram nyata |
| 63 | 2026-12-07 | Tiga baris berisi transfer yang sama dianggap bug duplikat | **Bukan bug.** Ketiganya punya `notificationId` berbeda karena memang tiga kali kirim; server idempoten per `notificationId`, jadi tiga id berbeda = tiga baris. Percobaan menambahkan dedupe berbasis isi sudah **dibatalkan** — menahan notifikasi dengan nominal sama akan menyembunyikan transaksi sungguhan (dua transfer Rp20.000 adalah dua transaksi) | Tidak ada perubahan perilaku. Penjaga `text == lastText && postTime == lastPostTime` tetap ada, tetapi itu hanya menahan pemanggilan ganda Android untuk notifikasi yang sama, bukan dedupe isi | Dokumentasi saja; tidak ada test baru |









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

## Selesai: dua urusan, dua sumber data (2026-12-02)

**Gejala yang dilaporkan:** modal Tambah Akun tetap menampilkan aplikasi yang
sudah dihapus dari HP ("gua baru hapus BCA, harusnya di listing modal nggak
ada"). Terpisah lagi: melepas sambungan notifikasi di Pengaturan membuat daftar
di modal ikut berubah, padahal akunnya masih ada ("nggak bakal nyentuh state
yang ada di modal").

**Akar masalah:** modal dan Pengaturan sama-sama membaca PEMETAAN. Padahal itu
dua hal berbeda — modal menjawab *"apakah akunnya sudah dibuat?"*, Pengaturan
menjawab *"apakah notifikasinya tersambung?"* — dan keduanya ternyata
bergantung pada data yang sama.

**Yang dikerjakan:**

| Tempat | Sumber data | Menjawab |
| --- | --- | --- |
| Modal Tambah Akun | `mapInstalledApps()` — daftar dari perangkat | Apakah akun sudah dibuat? |
| Pengaturan | `catalogApps()` — katalog yang didukung | Apakah notifikasi tersambung? |

Dua perubahan pendukung yang membuat pemisahan ini benar-benar berlaku:

- `confirmCreate()` **tidak lagi memanggil `setMapping()`**. Kalau pembuatan akun
  ikut menulis pemetaan, melepas sambungan akan mengubah daftar modal.
- `askConnect()` di Pengaturan membuka drawer pemilih akun (`account-picker`,
  `pickerFor: 'settings-mapping'`), dan `askDisconnect()` hanya memanggil
  `unlink()` — tidak pernah menyentuh akun.

**Bukti:** 107 test frontend lulus, `vue-tsc -p .nuxt/tsconfig.json` bersih, lint
bersih, `bun run build` sukses. Di browser (staging + endpoint pemetaan dimock):

- Sebelum: `Blu by BCA Digital | Belum tersambung | Sambungkan`
- Klik Sambungkan → drawer **"Pilih Akun"** terbuka, 3 akun tampil
- Pilih akun → PUT `{sourcePkg:'com.bcadigital.blu', accountId:'cmx47emyg000801mruveox2dh'}`
- Sesudah: `Blu by BCA Digital | Tersambung ke akun | Tersambung | Lepaskan`
- Klik Lepaskan → `Blu by BCA Digital | Belum tersambung | Sambungkan`
- Sepanjang itu, baris **Bank Aladin tidak berubah sama sekali**

**Penjaga:**

- [x] test: `mapInstalledApps()` hanya memakai apa yang dilaporkan perangkat
- [x] test: `mapInstalledApps()` mengosongkan daftar bila perangkat kosong
- [x] test: melepas sambungan tidak mengubah `hasAccount` / `accountName`
- [x] test: modal tidak memanggil `setMapping()`/`link()`
- [x] test: modal tidak memakai `catalogApps()`/`ALLOWED_PACKAGES`
- [x] test: Pengaturan punya `askConnect` + `askDisconnect`, dan `unlink()` saja
- [x] test: bagian "Pemetaan ke Akun" / "Kelola tautan" tidak ada lagi
- [x] manual: alur Sambungkan → pilih akun → status berubah (diverifikasi)
- [x] manual: alur Lepaskan → status kembali, akun lain tidak tersentuh
- [ ] manual di perangkat: daftar modal hanya aplikasi terpasang (butuh APK)

---

## Selesai: akun bisa dihapus berriwayat, dan saldo bisa diperbaiki (2026-12-02)

**Dua laporan:** "tolong bisa tetep di hapus bank yang udah ke daftar dan punya
riwayat" dan "tolong bisa dong bikinin update saldo banknya karena kalo saldonya
jadi gk sesuai dan salah catat gk bisa di update".

**1. Hapus akun beserta riwayatnya**

Sebelumnya diblokir di dua lapis: server melempar `400`, dan tombolnya disabled
dengan teks "Hapus tidak tersedia (punya riwayat)". Alasan aslinya benar —
`Transaction.accountId` opsional tanpa `onDelete`, jadi menghapus akun saja
meninggalkan riwayat yatim.

Keputusan: **transaksinya ikut dihapus.** Implementasinya:

| Lapis | Sebelum | Sesudah |
| --- | --- | --- |
| Server | `400` bila `transactionCount > 0` | `$transaction`: `deleteMany` transaksi (asal + tujuan transfer) lalu hapus akun |
| `findAll` | `_count.transactions` saja | `_count.transactions + _count.incomingTransfers` |
| Tombol | disabled bila berriwayat | selalu aktif |
| Konfirmasi | "belum punya transaksi" | "beserta **27** transaksi" |

Angka di dialog konfirmasi wajib akurat, karena itu satu-satunya peringatan sebelum
data hilang permanen. `_count.transactions` hanya menghitung relasi `transactions`
(akun sebagai asal), sehingga transfer masuk tidak terhitung — karena itu
`incomingTransfers` ikut dipakai.

**2. Perbarui saldo**

Endpoint `POST /accounts/:id/reconcile` **sudah ada** sejak awal dan sudah benar:
selisih dicatat sebagai transaksi `adjustment`, bukan income/expense (requirement
§03). Yang belum ada hanya jalur di UI, jadi `reconcile()` di composable tidak
pernah dipanggil siapa pun.

Ditambahkan di modal Kelola akun: input "Saldo seharusnya" + tombol `Terapkan`.
Saldo tetap tidak ditulis langsung — server yang menghitung — supaya angkanya
tidak mungkin menyimpang dari ledger.

**Penjaga yang berubah (bukan dihapus):** `EditAccountModal.test.ts` sebelumnya
mengunci aturan LAMA (`isDeletable`, `:disabled="!isDeletable"`). Test-nya
ditulis ulang untuk mengunci aturan BARU, termasuk asersi negatif
`not.toMatch(/isDeletable/)` supaya gerbang itu tidak kembali diam-diam.

**Bukti:** 404 test backend (6 baru), 113 test frontend, `vue-tsc` + lint bersih,
`bun run build` dan `yarn build` sukses. Di browser (endpoint hapus & rekonsiliasi
dimock agar data staging tidak rusak):

- Baris peringatan: `Menghapus akun ini ikut menghapus 27 transaksi beserta riwayatnya.`
- Tombol `Hapus akun ini` → `disabled: false`
- Dialog: `Akun "Aladin" beserta 27 transaksi akan dihapus permanen. Tidak bisa dibatalkan.`
- DELETE terpanggil: `DELETE /accounts/cmx47aufl000101mrt53mkwum`
- Isi `9999999` → `Terapkan` aktif → `POST {actualBalance: 9999999}` →
  `Selisih Rp 91.765 dicatat sebagai penyesuaian saldo.`

**Penjaga:**

- [x] test: `remove()` memanggil `deleteMany` dengan filter asal + tujuan transfer
- [x] test: transaksi dan akun dihapus dalam SATU `$transaction`
- [x] test: `transactionCount` menjumlahkan transfer masuk
- [x] test: tombol hapus tidak lagi punya gerbang `isDeletable`
- [x] test: konfirmasi menyebut jumlah transaksi
- [x] test: modal memakai `reconcile`, bukan menulis `openingBalance`
- [x] test: `reconcileAccount` membuka envelope (`unwrap<{ delta }`)
- [x] manual: alur hapus penuh sampai DELETE terpanggil (diverifikasi)
- [x] manual: alur saldo → catatan penyesuaian muncul (diverifikasi)
- [ ] di perangkat setelah deploy: hapus akun bertransaksi benar-benar ikut
      menghapus riwayatnya (butuh backend `7d4af36`+ ter-deploy)

---

## Selesai: enam bug (2026-12-02)

Enam laporan masuk sekaligus. Semuanya sudah diverifikasi di browser, kecuali
deteksi aplikasi yang butuh perangkat.

**1. Header transparan saat kembali ke Beranda**

Header dipasang di LAYOUT, jadi tidak pernah remount sepanjang hidup aplikasi.
Pane yang ia dengarkan (`<main id="main-slot">`) dimiliki HALAMAN dan menjadi
node baru setiap ganti route. Listener tetap menempel pada elemen yang sudah
dilepas dari DOM, jadi scroll halaman baru tidak mengubah apa pun.

Diukur di browser (360×640): `#main-slot` `scrollHeight 1307 > clientHeight 512`
— memang scroller-nya. Sesudah diperbaiki:

| | sebelum | sesudah |
| --- | --- | --- |
| istirahat | transparan | transparan |
| scroll | transparan (bug) | `rgb(247,244,238)` |
| kembali + scroll | transparan (bug) | `rgb(247,244,238)` |

**2. Saldo 0 tidak bisa diset**

`canReconcile` memakai `value > 0`. Karena `parseAmount('')` juga menghasilkan
0, kolom kosong dan kolom berisi "0" tidak bisa dibedakan lewat hasilnya.
Diverifikasi pada akun bersaldo Rp 750.000: Terapkan aktif, dan hasilnya
`Rp 0` + `Selisih Rp 750.000 dicatat sebagai penyesuaian saldo`.

**3. Aplikasi terpasang tidak terdeteksi**

`installed` diambil **setelah** pemetaan, di dalam blok `try` yang sama. Kalau
permintaan pemetaan gagal, barisnya tidak pernah tercapai dan daftar tidak
pernah disegarkan. Yang tampak "basi" adalah state tersimpan, bukan perangkatnya.

Diperbaiki dua lapis: `Promise.allSettled` supaya kedua sumber independen, dan
kolom **Cari aplikasi** yang menanya perangkat saat itu juga (debounce 250 ms),
lalu menampilkan hasil yang belum ada di daftar utama.

**4. Kartu rekening berbeda antara 1 dan 2 bank**

`<dl v-if="accountCount > 1">` membuat kartu satu akun runtuh jadi satu kalimat
dan kehilangan angka "Bisa dipakai". Kedua baris kini selalu tampil; satu-satunya
cabang yang tersisa adalah peringatan saldo minus.

**5. Dua form membingungkan + kegagalan ditelan**

Tombolnya sebenarnya aktif walau saldo kosong — yang membuatnya "tidak bisa"
adalah `createOne` yang menelan SEMUA error tanpa pesan lalu mengosongkan kolom
nama: form tampak terbersihkan sehingga terlihat berhasil, dan karena satu-satunya
kolom yang diisi user adalah nama, ia menyimpulkan kolom saldo itulah yang kurang.

Sekarang satu form untuk dua jalur ("Akun lain" hanya membuka form yang sama
tanpa nama terisi), dan kegagalan tampil sebagai galat di dalam form.

**6. Ikon loading tidak berputar**

Dua `@keyframes spin` di bundel yang sama:

- Tailwind: `@keyframes spin { to { transform: rotate(1turn) } }`
- `login_style.css`: `@keyframes spin` yang hanya mengubah variabel `--angle`

Definisi kedua datang lebih akhir sehingga menang, dan `.animate-spin` lalu
menjalankan animasi pada variabel yang tidak dipakai ikon. Diverifikasi di
build production: sebelumnya 2 definisi, sesudahnya **tepat 1** (milik
Tailwind), dan `.animate-spin{animation:var(--animate-spin)}` aktif.

Ditemukan sekalian: `createOne` tidak pernah menyetel `isCreating`, sehingga
tombol "Buat akun" tidak pernah masuk state loading sama sekali.

**Bukti:** 142 test frontend (29 baru), `vue-tsc` + lint bersih, `bun run build`
sukses. Di browser: spinner `i-lucide:loader-circle` dengan `animation: spin 1s`
dan transform `matrix(0.9945, 0.1046, …)` — bukan identitas, jadi benar berputar.

**Penjaga:**

- [x] test: header memasang ulang listener saat route berubah
- [x] test: `canReconcile` mengizinkan 0 tapi menolak kolom kosong
- [x] test: `installed` tidak menunggu pemetaan; sinkron hanya saat sukses
- [x] test: kartu selalu menampilkan Dilindungi + Bisa dipakai
- [x] test: satu form, galat ditampilkan, `createOne` mengembalikan hasil
- [x] test: tidak ada `@keyframes` proyek yang memakai nama milik Tailwind
- [x] manual: keenam perilaku diverifikasi di browser
- [ ] di perangkat: pencarian menemukan aplikasi yang deteksinya terlewat

---

## Selesai: berhenti menebak package name (2026-12-02)

**Laporan:** "kok gk muncul Aladin, padahal di HP saya banknya ke install —
mending pakai QUERY_ALL_PACKAGES aja dari Android."

**Akar masalah sebenarnya bukan izin, tapi data.** Kode menanyakan
`com.aladin` ke `PackageManager`, sedangkan package resmi Bank Aladin di Google
Play adalah `id.aladinbank.mobile` (diverifikasi langsung dari halaman Play
Store). Karena plugin hanya pernah menanyakan package yang kita tebak,
jawabannya selalu "tidak terpasang" — berapa pun izin yang dimiliki.

Menariknya backend sudah memperingatkan ini di komentarnya:

> *"Sengaja hanya berisi yang benar-benar diketahui. Menebak package
> (`com.aladin`, `com.bni.btpn`) berbahaya"*

`com.aladin` memang tebakan, dan tebakannya salah.

**Apa yang berubah:**

| Lapis | Sebelum | Sesudah |
| --- | --- | --- |
| Manifest | `<queries>` berisi 5 package tebakan | `QUERY_ALL_PACKAGES` |
| Plugin | `for (pkg in candidates)` — hanya yang kita ketahui | `getInstalledApplications()` + cocokkan **label** |
| Pencarian | memfilter `ALLOWED_PACKAGES` (buta) | `searchInstalledApps(query)` ke semua aplikasi |
| Package Aladin | `com.aladin` (salah) | `id.aladinbank.mobile` (resmi) |

**Kenapa ini cukup — server sudah siap.** Jalur live memakai
`POST /notifications/ingest`, dan `NotificationService.ingest` **tidak punya**
gerbang `detectBank` / "Bank not supported":

```ts
const sourcePkg = canonicalSource(dto.sourcePkg)
const accountId = await this.matchAccount(userId, sourcePkg)  // pemetaan eksplisit → fallback 1 akun
```

Jadi begitu package-nya benar dan pemetaannya dibuat, bank baru langsung jalan
tanpa mengubah server. (Gerbang `detectBank` hanya ada di `/transactions/ingest`
yang sudah tidak dipakai aplikasi.)

**Kenapa tidak memakai dua package untuk Aladin.** Varian
`com.postrapps.aladin` (toko APK pihak ketiga) sempat ditambahkan, tapi test
backend menangkap akibatnya: dua package membuat bank dianggap **ambigu** dan
auto-map dimatikan — padahal keduanya aplikasi yang sama dari saluran berbeda.
Dipakai satu (yang resmi); varian lain tetap bisa ditautkan lewat pencarian
berbasis label.

**Bukti:** 144 test frontend (3 baru), 404 test backend, `vue-tsc` + lint bersih,
`gradlew assembleStagingDebug` sukses, `bun run build` + `yarn build` sukses.
Manifest hasil merge stagingDebug berisi `QUERY_ALL_PACKAGES` dan **tidak** punya
elemen `<queries>` (kemunculan `<queries>` di file itu hanya di teks komentar).

**Penjaga:**

- [x] test: pencarian memakai `searchInstalledApps`, bukan `ALLOWED_PACKAGES`
- [x] test: manifest punya `QUERY_ALL_PACKAGES` dan tanpa elemen `<queries>`
- [x] test: plugin native punya `searchInstalledApps` + `getInstalledApplications`
- [x] test: package klien dan backend tetap sinkron
- [x] build: APK terkompilasi dan izin masuk ke manifest hasil merge
- [ ] di perangkat: ketik "aladin" → Bank Aladin muncul dengan package asli

---

## Selesai: satu sumber metadata kategori (2026-12-04)

**Laporan:** "icon jajan gk ada di beberapa tempat".

Akar masalahnya bukan satu ikon yang hilang, tapi metadata kategori tersebar di
enam berkas dengan isi yang saling bertentangan:

| | `useIconMapper` | `useManualTransaction` | `PlanningCategories` | `DrawerRecent` | `PlanningBudgets` |
| --- | --- | --- | --- | --- | --- |
| `cafe` | "Jajan" `cake` | "Jajan" `cup-soda` | "Jajan" `cake` | **"Kafe"** | "Jajan" |
| `snack` | **tidak ada** | **tidak ada** | "Camilan" `cake` | "Jajan" | "Jajan" |
| `food` | "Makan/Minum" | "Makan" | "Makan/Minum" | "Makan" | "Makan" |

Tiga temuan yang menjelaskan laporannya:

1. **`i-heroicons-cup-soda` tidak ada di set heroicons.** Diverifikasi lewat
   API Iconify (`api.iconify.design/heroicons.json`). Ikon itu dipakai
   `useManualTransaction` untuk `cafe`, jadi tidak pernah tergambar — bukan
   "belum ditambahkan", tapi memang tidak ada.
2. **`food`, `cafe`, `snack` semuanya memakai `cake`** — tiga kategori tampak
   identik, sehingga ikon jajan tidak bisa dibedakan dari ikon makan.
3. **`snack` dan `shopping` tidak punya entri di `ICON_LIBRARY`**, dan
   `DrawerHistory` menjatuhkannya ke ikon gaji (`banknotes`) — kategori
   pengeluaran tampil dengan ikon pemasukan.

**Yang berubah:** semua label dan ikon kini dibaca dari
`constants/categories.ts`. `useIconMapper.ts` dihapus — `getSmartVisuals` di
dalamnya memang tidak pernah dipakai siapa pun.

**Pengaman tambahan:** `MissingCategory` di tingkat tipe. Bila ada nilai di
`TransactionCategory` tanpa entri, typecheck gagal. Awalnya pengaman ini tidak
berfungsi karena anotasi `: ICategoryMeta[]` melebarkan `key` menjadi
`TCategory`; diganti `satisfies ICategoryMeta[]` supaya literal terjaga.
Dibuktikan dengan menambah nilai enum sementara → typecheck gagal → dikembalikan.

**Bukti:** 180 test frontend (12 baru), `vue-tsc` + lint bersih, `bun run build`
sukses.

**Penjaga:**

- [x] test: dua kategori tidak boleh punya label sama
- [x] test: dua kategori tidak boleh punya ikon sama
- [x] test: tidak ada ikon yang tidak ada di set heroicons
- [x] test: hanya `constants/categories.ts` yang menulis peta label per kategori
- [x] test: tidak ada yang mengimpor `useIconMapper` lagi
- [x] tipe: kategori enum tanpa entri gagal typecheck (dibuktikan)
- [ ] verifikasi visual: ikon tampil benar di form transaksi & riwayat

---

## Catatan untuk penulis berikutnya

- Angka uang selalu integer rupiah, dan **saldo berasal dari server**.
- Waktu yang dikirim adalah **waktu kejadian**, bukan waktu kirim.
- Satu bank bisa punya beberapa aplikasi. Jangan pernah menyatukan atas nama bank.
- Kalau sebuah perilaku hanya dijaga "manual", perlakukan sebagai risiko: bug #11
  lolos justru karena tidak ada test yang memeriksa scroll.
- `ConfirmModal` hanya dipasang di dalam `Drawer.vue`, dan `BaseModal`-nya
  teleport ke `<body>` sebagai `<div>` biasa — **bukan** `role="dialog"`. Mengujinya
  dengan `getByRole('dialog')` akan bilang tidak ada, padahal dialognya tampil.
  Cari lewat teksnya, atau lewat `div` ber-zona `z-[480]`.
- Kalau perilaku berubah, tulis ulang test-nya dan tambahkan asersi NEGATIF
  (`not.toMatch(...)`) untuk aturan lama. Bug #16 lolos karena test-nya justru
  mengunci aturan yang salah.
- Jangan pernah memberi `@keyframes` di CSS proyek nama yang dipakai Tailwind
  (`spin`, `pulse`, `bounce`, `ping`). Keyframes terakhir menang, dan bug #23
  lolos tepat karena itu — ikon loading tampak ada tapi diam.
- Sebelum menyimpulkan "deteksinya basi", ukur dulu: `scrollHeight` vs
  `clientHeight` elemen yang dicurigai. Bug #1 terlihat mustahil hanya karena
  pengukuran saya memakai `querySelector('main-slot')` (selector TAG) padahal
  yang dimaksud `#main-slot` (selector ID).
- **Jangan pernah menebak package name aplikasi pihak ketiga.** Bug #24 lahir
  dari `com.aladin` yang ternyata `id.aladinbank.mobile`. Kalau butuh daftar
  aplikasi, baca dari `PackageManager` dan cocokkan LABEL-nya; daftar package di
  kode hanya boleh dipakai untuk hal yang memang tidak bisa dibaca dari
  perangkat.
