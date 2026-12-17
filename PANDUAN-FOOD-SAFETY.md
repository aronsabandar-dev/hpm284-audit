# Panduan Fitur Food Safety: Approval Supervisor, Notifikasi HP & Dashboard

Versi aplikasi 2.1 · Desember 2026

## Apa yang baru

Fitur ini hanya berlaku untuk **Food Safety**. Point SA tetap seperti biasa.

1. Staff mengisi 19 item Food Safety, lalu menekan **KIRIM KE SUPERVISOR**.
   - Semua item wajib diisi.
   - Setiap temuan ✗ wajib diberi catatan.
2. Semua HP yang sudah mengaktifkan notifikasi menerima pesan **"Food Safety menunggu approval"**.
3. Supervisor mengetuk notifikasi itu, dan aplikasi langsung membuka **Dashboard Food Safety**. Di sana supervisor memilih:
   - **SETUJUI**: semua HP menerima pesan **"Food Safety disetujui ✓"**.
   - **KEMBALIKAN**: supervisor wajib menulis alasan. Staff menerima notifikasi berisi alasan itu, memperbaiki, lalu menekan **KIRIM ULANG**.
4. Selama menunggu approval dan setelah disetujui, checklist Food Safety **terkunci** dan tidak bisa diubah.
5. Isi **Dashboard Food Safety** (menu Food Safety → tab Dashboard):
   - status hari ini
   - laporan hari lain yang belum di-approve
   - skor hari ini dan rata-rata 14 hari
   - grafik skor 14 hari
   - skor per kategori
   - temuan hari ini
   - temuan yang paling sering muncul dalam 30 hari
   - riwayat 14 hari
6. **Titik kuning** di menu Food Safety:
   - untuk supervisor: ada laporan yang menunggu approval
   - untuk staff: laporan dikembalikan supervisor

**Login supervisor:** isi nama, lalu masukkan **PIN supervisor**, bukan PIN staff. Setelah masuk, di samping nama muncul tanda **SPV**.

## Perbaikan Tahap 1 (ikut di upload yang sama)

Perbaikan ini sudah ada di file yang sama dengan fitur Food Safety, jadi cukup **satu kali upload**.

1. **Nama dan catatan disaring.** Teks berisi kode HTML tidak bisa lagi menjalankan script di Dashboard utama, Point SA, maupun Riwayat. Tampilan tidak berubah.
   - Label item "Selisih Harga POS vs Tagging (>) <Rp500" yang dulu terpotong sekarang tampil utuh.
2. **Status Point SA tidak kembali menjadi "draft".** Setelah KIRIM, status di Riwayat tetap **✓ Terkirim**, walaupun ada item yang diubah sesudahnya.
3. **Point SA disimpan per item**, sama seperti Food Safety.
   - Dua staff bisa mengisi bersamaan tanpa saling menimpa.
   - Catatan yang sedang diketik tidak hilang saat staff lain mengubah item.
4. **Pergantian hari otomatis.** Aplikasi yang dibiarkan terbuka lewat tengah malam pindah sendiri ke laporan hari baru, dan muncul pesan **"📅 Hari sudah berganti"**. Isian sebelum tengah malam tetap masuk ke laporan hari sebelumnya.
5. **Laporan kosong dicegah.**
   - Point SA yang belum diisi sama sekali tidak bisa dikirim.
   - Kalau baru sebagian terisi, muncul peringatan berisi jumlah item yang belum diisi. Tombol berubah menjadi **TETAP KIRIM?**. Tekan sekali lagi dalam 6 detik untuk tetap mengirim.
6. **Tanpa sinyal.**
   - Login tidak macet. Kalau sinyal lemah, aplikasi menunggu paling lama sekitar 6 detik, lalu memakai data yang tersimpan di HP.
   - Aplikasi tetap bisa dibuka tanpa sinyal, asalkan HP itu pernah membukanya satu kali setelah versi ini terpasang.
   - Isian selama tanpa sinyal disimpan di HP, lalu terkirim otomatis begitu sinyal kembali. Saat itu muncul pesan **"✓ Data offline berhasil disinkron"**.

## Perbaikan skor: tidak bisa lagi lebih dari 100

Dulu poin Food Safety dihitung **dua kali**: sekali lewat item **Food Safety Checklist (cpv9)** yang dicentang ✓ manual, dan sekali lagi dari isian Food Safety. Akibatnya skor bisa mencapai 110%.

Sekarang:
- Item **Food Safety Checklist (cpv9)** di Point SA tidak punya tombol ✓/✗ lagi. Poinnya dihitung **otomatis**: 10 × (jumlah item Food Safety yang OK ÷ 19), dibulatkan.
  - Contoh: 17 dari 19 OK → 8,9 → **9 poin**.
  - Di kartunya terlihat skor Food Safety, grade (AC/NI/SIN/WC), dan poinnya, misalnya **9/10 OTOMATIS**.
- Skor total paling tinggi **100**.
- Jumlah item yang diisi staff menjadi **47** (28 item Point SA + 19 item Food Safety). Item cpv9 tidak dihitung karena terisi sendiri.
- **Skor laporan lama di Riwayat ikut dihitung ulang.** Laporan yang dulu cpv9-nya dicentang ✓ akan turun, karena poin Food Safety-nya tidak lagi dihitung dobel. Contoh: dari 110% menjadi 100%.
- Di detail Riwayat, poin Food Safety masuk ke kategori **Customer Point of View**. Bagian **🍽 Food Safety** di bawahnya sekarang menampilkan skor persen dan grade, bukan poin, supaya poinnya tidak terlihat dihitung dua kali.

---

## Langkah 1: Isi 4 pengaturan rahasia di Vercel (sekali saja)

Buka Vercel, pilih project **hpm284-audit**, lalu **Settings → Environment Variables**. Tambahkan empat variabel berikut, dan centang **Production** untuk masing-masing.

| Nama | Isi | Cara mendapatkannya |
|---|---|---|
| `FIREBASE_SERVICE_ACCOUNT` | Seluruh isi file JSON | Firebase Console → ⚙ Project settings → tab **Service accounts** → **Generate new private key**. Sebuah file `.json` akan terunduh. Buka dengan Notepad, tekan Ctrl+A lalu Ctrl+C, dan tempelkan semuanya. |
| `VAPID_PUBLIC_KEY` | Teks dari skrip | Lihat langkah 1b |
| `VAPID_PRIVATE_KEY` | Teks dari skrip | Lihat langkah 1b |
| `SUPERVISOR_PIN` | PIN pilihan Anda | 6 sampai 32 karakter, dan harus **berbeda** dari PIN staff |

**1b. Membuat kunci notifikasi (VAPID).** Buka PowerShell, lalu jalankan:

```powershell
node D:\project\hpm284-audit-v7\scripts\buat-kunci-vapid.mjs
```

Salin kedua nilai yang muncul ke Vercel. Skrip ini cukup dijalankan **sekali**. Kalau kuncinya diganti nanti, semua HP harus menekan **AKTIFKAN** lagi.

> ⚠ **Penting:** file JSON service account adalah kunci penuh ke database.
> - Jangan pernah meng-upload file itu ke GitHub.
> - Jangan mengirimnya lewat WhatsApp atau email.
> - Setelah isinya ditempel ke Vercel, hapus file itu dari folder Downloads.
>
> `VAPID_PRIVATE_KEY` dan `SUPERVISOR_PIN` juga rahasia.

---

## Langkah 2: Upload file ke GitHub

Buka repository **hpm284-audit** di github.com, lalu pilih **Add file → Upload files**. Tarik (drag) file-file berikut dari folder `D:\project\hpm284-audit-v7`:

| File | Keterangan |
|---|---|
| `app.js`, `index.html`, `style.css`, `sw.js`, `vercel.json` | file lama yang diperbarui (termasuk perbaikan Tahap 1 dan perbaikan skor) |
| `package.json`, `.vercelignore` | file baru |
| folder **`api`** (berisi `fs.js`) | baru. Tarik **foldernya**, bukan hanya filenya, supaya di GitHub menjadi `api/fs.js` |
| `PANDUAN-FOOD-SAFETY.md` | panduan ini (tidak wajib) |

Folder `scripts` tidak perlu di-upload. **Jangan** upload folder `_arsip` maupun file JSON service account.

Setelah itu tekan **Commit changes**. Vercel otomatis memasang versi baru dalam 1 sampai 2 menit.

**Cara mengecek hasilnya:**
1. Buka Vercel → **Deployments**. Status paling atas harus **Ready**.
2. Buka `https://hpm284-audit.vercel.app/api/fs?action=config`. Halaman harus menampilkan `{"publicKey":"B..."}`.
   - Kalau yang muncul `null`, berarti `VAPID_PUBLIC_KEY` belum terbaca.
3. Kalau pengaturan di Langkah 1 baru diisi **setelah** upload, jalankan ulang deploy: Deployments → titik tiga (⋯) di deploy teratas → **Redeploy**.

Kalau deploy gagal, Vercel tetap menjalankan versi lama, jadi aplikasi tidak akan mati.

---

## Langkah 3: Aktifkan notifikasi di setiap HP

Lakukan di semua HP, termasuk HP supervisor. HP yang belum mengaktifkan notifikasi tidak akan menerima pemberitahuan.

- **Android (Chrome):**
  1. Buka aplikasi dan login.
  2. Ketuk **AKTIFKAN** di pita biru bagian atas.
  3. Pilih **Izinkan**.
- **iPhone (iOS 16.4 ke atas):**
  1. Buka aplikasi di Safari.
  2. Tekan tombol **Bagikan**, lalu pilih **Tambah ke Layar Utama**.
  3. Buka aplikasi **dari ikon itu**, lalu login.
  4. Ketuk **AKTIFKAN**, lalu pilih **Izinkan**.

  Notifikasi tidak bisa aktif dari tab Safari biasa.
- **Terlanjur menekan "Blokir"?** Di Chrome, ketuk ikon gembok di samping alamat situs → **Izin** → **Notifikasi** → **Izinkan**. Setelah itu buka ulang aplikasi.

Status notifikasi juga terlihat di baris paling atas Dashboard Food Safety.

---

## Langkah 4: Uji coba (sekitar 5 menit)

1. **HP staff:** isi Food Safety, buat satu temuan ✗ beserta catatannya, lalu tekan **KIRIM KE SUPERVISOR**.
2. **HP supervisor:** notifikasi muncul. Ketuk notifikasinya, lalu pilih **KEMBALIKAN** dan tulis alasannya.
3. **HP staff:** notifikasi "dikembalikan" muncul. Perbaiki checklist, lalu tekan **KIRIM ULANG**.
4. **HP supervisor:** tekan **SETUJUI**.
5. **HP staff:** notifikasi "disetujui ✓" muncul, dan checklist terkunci.

**Uji perbaikan Point SA (sekitar 3 menit):**
1. Buka Point SA di dua HP. Isi item yang **berbeda** di masing-masing HP. Setelah beberapa detik, isian kedua HP harus muncul di keduanya.
2. Tekan **KIRIM** saat masih ada item kosong. Harus muncul peringatan, dan tombol berubah menjadi **TETAP KIRIM?**. Tekan sekali lagi untuk mengirim.
3. Ubah satu item, tunggu 5 detik, lalu buka **Riwayat**. Status hari ini harus tetap **✓ Terkirim**.
4. Nyalakan **mode pesawat**, lalu buka ulang aplikasi. Aplikasi harus tetap terbuka. Matikan lagi mode pesawat.
5. Di Point SA, cari item **Food Safety Checklist**. Item ini tidak punya tombol ✓/✗, dan poinnya mengikuti isian Food Safety, misalnya **9/10 OTOMATIS**.
6. Buka **Riwayat**. Tidak boleh ada skor di atas **100%**.

---

## Kalau ada masalah

| Pesan / gejala | Penyebab | Solusi |
|---|---|---|
| "Server API belum aktif…" | Folder `api` belum ter-upload, atau deploy gagal | Pastikan di GitHub ada `api/fs.js`. Cek Vercel → Deployments. |
| "PIN supervisor belum diatur di server" | `SUPERVISOR_PIN` kosong | Isi variabelnya, lalu Redeploy |
| "Server belum siap: FIREBASE_SERVICE_ACCOUNT…" | Belum diisi, atau tidak tertempel utuh | Tempel ulang **seluruh** isi file JSON, lalu Redeploy |
| "Server notifikasi belum diatur (VAPID_PUBLIC_KEY)" | Kunci VAPID belum diisi | Isi kedua kunci VAPID, lalu Redeploy |
| "Terlalu banyak percobaan PIN supervisor" | PIN salah 8 kali dalam 15 menit | Tunggu 15 menit |
| Setelah mengirim muncul "Belum ada HP yang mengaktifkan notifikasi" | Belum ada HP yang menekan AKTIFKAN | Ikuti Langkah 3 |
| Notifikasi tidak muncul di iPhone | Belum ditambahkan ke Layar Utama, atau iOS di bawah 16.4 | Ikuti Langkah 3 bagian iPhone |
| "Perubahan belum tersimpan ke server. Coba kirim lagi." | Sinyal lemah saat menekan KIRIM Point SA | Tunggu sinyal lebih baik, lalu tekan KIRIM lagi. Isian tidak hilang. |
| Aplikasi tidak bisa dibuka tanpa sinyal | HP itu belum pernah membuka versi baru saat ada sinyal | Buka aplikasi sekali saat ada sinyal |

Untuk melihat catatan error dari server, buka Vercel → project → **Logs** dan cari `/api/fs`.

---

## Data baru di Firestore

- **`audits/{tanggal}`** mendapat kolom baru:
  - `fsStatus`: `submitted` / `approved` / `returned`
  - `fsSubmittedBy`, `fsSubmittedAt`
  - `fsApprovedBy`, `fsApprovedAt`
  - `fsReturnedBy`, `fsReturnedAt`, `fsReturnNote`
- **`push_subscriptions`**: daftar HP penerima notifikasi (maksimal 300). HP yang mencabut izin dihapus otomatis.
- **`rate_limits`**: penghitung percobaan PIN supervisor.

Status approval hanya diubah oleh server (`/api/fs`), yang memakai kunci admin. Jadi fitur ini tetap berjalan setelah aturan keamanan Firestore diperketat nanti.

---

## Catatan keamanan yang belum diperbaiki (Tahap 2)

Masalah tampilan nama (script di Dashboard utama) dan status Point SA yang kembali menjadi "draft" **sudah diperbaiki di Tahap 1**. Yang tersisa:

- **Database Firestore masih terbuka.** Orang yang paham teknis masih bisa mengubah data langsung di database, termasuk status approval. Perbaikannya: Firebase Authentication + Security Rules.
- **PIN staff (`hpm284`) masih tertulis di kode aplikasi.** Perbaikannya: PIN staff dipindah ke server, seperti PIN supervisor.

Keduanya butuh pengaturan di Firebase Console dan Vercel, jadi dikerjakan terpisah di Tahap 2.
