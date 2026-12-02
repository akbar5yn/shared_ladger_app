---
name: frontend-guide
description: Wajib dibaca SEBELUM mengubah kode frontend apa pun di shared_ladger_app — komponen, halaman, style, test, atau format uang. Memuat aturan struktur folder, lokasi test, token desain, dan daftar jebakan yang sudah pernah menjadi bug nyata.
---

# Frontend Guide

Skill ini adalah gerbang baca, bukan tutorial. Tujuannya mencegah pengulangan
kesalahan yang sudah pernah terjadi: komponen salah folder, test berserakan,
dan bug yang sama muncul lagi karena kontraknya tidak tertulis.

## Langkah wajib sebelum menyentuh kode

1. Baca `FRONTEND.md` di akar `shared_ladger_app/`. Kalau belum membaca, jangan
   mengedit apa pun.
2. Baca `BUG-HISTORY.md` sebelum mengubah **perilaku**. Setiap bug yang pernah
   terjadi punya penjaga; jangan mengulanginya.
3. Baca berkas yang akan diubah (utuh, bukan potongan) di sesi ini.
4. Cari test yang mengunci perilaku itu di `app/utils/tests/`.
5. Baca `AUDIT-MONEY-BUFFER.md` bila tugas menyentuh perilaku produk
   (uang terlindungi, survival, kategori pokok, siklus gajian).

Setiap perubahan perilaku **wajib** menambah baris di `BUG-HISTORY.md` beserta
penjaganya (test, atau langkah manual yang ditulis) di commit yang sama.
Perbaikan tanpa penjaga dianggap belum selesai.

Kalau permintaan bertentangan dengan `FRONTEND.md`, sampaikan dan perbarui
dokumen itu di commit yang sama. Jangan diam-diam menyimpang.

## Ringkasan aturan yang paling sering dilanggar

### Struktur folder — komponen tinggal di domain yang memilikinya

```
app/components/
  accounts/      Akun: Create/Edit/Savings
  auth/          login, register
  dashboard/     Beranda saja
  drawer/        shell drawer + semua panelnya
  layout/        DashboardHeader, BottomNav, PageHeader, PageAction
  pending/       Notifikasi masuk
  planning/      Dana: Planning*, AllocateModal
  transactions/  Manual/Edit/Transfer modal
  ui/            primitives (BaseModal, ConfirmModal, ToastModal)
```

Komponen yang dipakai halaman lain **tidak** boleh ditaruh di `dashboard/`.

### Test

- Lokasi: `app/utils/tests/components/` untuk `.vue`, `app/utils/tests/lib/`
  untuk logika murni di `app/utils/`.
- **Jangan** menaruh test di sebelah komponen atau di dalam `app/components/`.
- Akar path pakai `process.cwd()`, bukan `../../../`.
- Normalisasi CRLF saat membaca sumber.
- Logika yang perlu diuji dipindah ke `app/utils/`, bukan diuji lewat `.vue`.
- Buktikan test menangkap bug: lepas perbaikannya, test harus gagal.

### Desain

- Hanya token dari `app/assets/css/_tokens.css`. Tidak ada `slate-*`/`gray-*`
  baru.
- Judul halaman pakai `PageHeader`, aksi kepala halaman pakai `PageAction`.
  Jangan menyusun tombol header sendiri — di situlah halaman mulai berbeda
  bentuk.
- Bobot 400/500 (600 hanya untuk tombol utama).
- Sentence case, tanpa titik di label.
- Angka pakai `.figure` (tabular), satu format rupiah.
- Ikuti `unslop` untuk audit visual yang lengkap.

### Data

- Uang = integer rupiah. Saldo berasal dari server, tidak dihitung di klien.
- Service di `app/services`, orkestrasi di `app/composables`.
- Kirim waktu **kejadian**, bukan waktu sekarang, bila menyangkut timestamp.

## Jebakan yang sudah pernah jadi bug

Lihat bagian 7 `FRONTEND.md`. Yang paling sering terulang:

1. `<input type="date">` tidak punya jam → pakai `manualTransactionDate()`.
2. Android menulis `"time"`, klien membaca `"timestamp"` → pakai
   `notificationTime()`.
3. `flex: 1 1 auto` tanpa parent flex-column → pane tidak pernah scroll.
4. `USelect` dalam modal → `:ui="{ content: 'z-[460]' }"`.
5. Satu komponen gagal render mematikan seluruh halaman tanpa error.
6. Utility CSS global menimpa Tailwind (kasus `.text-base`).

## Sebelum selesai

Dari `shared_ladger_app/`:

```bash
bun run test
bunx vue-tsc --noEmit -p tsconfig.json
bunx eslint app
```

Ketiganya harus lulus. Untuk perubahan visual, verifikasi di browser dengan akun
sungguhan ke staging, di kedua tema.
