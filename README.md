# INVENTRA — Sistem Informasi Persediaan Barang Dagang

![Dashboard Inventra](docs/screenshots/dashboard.png)

**INVENTRA** adalah aplikasi web fullstack persediaan barang dagang yang dikembangkan sebagai proyek mata kuliah **Interaksi Manusia dan Komputer (IMK)**. Aplikasi ini menggabungkan antarmuka **React + Vite** dengan REST API **Laravel 12 + Sanctum** untuk mengelola data barang, mencatat transaksi stok masuk/keluar secara persisten, mencegah kesalahan input stok negatif (*error prevention*), serta menghasilkan laporan persediaan dalam format PDF dan Excel.

---

## Teknologi (Stack Terverifikasi)

- **Frontend (`frontend/`)**: React, Vite, JavaScript, CSS, Axios, Recharts, Lucide React, `jspdf`, `jspdf-autotable`, `xlsx` (SheetJS).
- **Backend (`backend/`)**: PHP 8.2+, Laravel 12, Laravel Sanctum (token auth).
- **Database**: SQLite (default untuk demo cepat dari checkout baru) atau MySQL/MariaDB.

---

## Fitur Teruji

1. **Autentikasi & Manajemen Sesi**: Login berbasis token Sanctum (`POST /api/login`), verifikasi sesi aktif (`GET /api/me`), penanganan otomatis `401 Unauthorized`, dan logout yang mencabut token aktif.
2. **Dashboard Persediaan**: Menampilkan jumlah SKU barang, total unit persediaan, kategori, jumlah stok menipis vs habis (terpisah dan konsisten antarlayar), grafik batang *Stok vs Minimum*, grafik distribusi status stok, daftar barang prioritas, serta 5 aktivitas transaksi terakhir dari database.
3. **Manajemen Data Barang (CRUD)**: Tambah, edit, hapus, pencarian, filter kategori/status, serta pembuat kode & barcode otomatis. Kolom stok dikunci saat edit agar setiap perubahan saldo selalu tercatat melalui transaksi stok, dan produk yang sudah memiliki riwayat transaksi dilindungi dari penghapusan.
4. **Barang Masuk & Barang Keluar dengan Validasi Stok**: Setiap transaksi dijalankan dalam transaksi database dengan penguncian baris (`lockForUpdate`). Permintaan barang keluar yang melebihi stok tersedia ditolak di frontend dan backend tanpa mengubah saldo maupun menambah baris riwayat.
5. **Simulasi Barcode (Input Kode/Barcode)**: Fitur simulasi tanpa alat pemindai fisik—pengguna mengetik kode barang atau nomor barcode untuk melakukan *lookup* langsung ke database dan memproses transaksi stok masuk/keluar dengan validasi yang sama.
6. **Rekomendasi Restock Berbasis Ambang Minimum**: Menghitung prioritas restock secara deterministik berdasarkan perbandingan `stok <= stok_minimum` (bukan AI atau prediksi permintaan), memisahkan status **Habis** (`stok = 0`) dan **Menipis** (`0 < stok <= stok_minimum`), dengan rumus saran penambahan `max(2 × minimum - stok, minimum)`.
7. **Laporan Persediaan & Ekspor PDF/Excel**: Menampilkan nilai persediaan, total unit masuk/keluar, daftar stok kritis, riwayat transaksi, cetak halaman, serta ekspor `laporan-inventra.pdf` dan `laporan-inventra.xlsx` (4 sheet).

---

## Tangkapan Layar

| Data Barang | Laporan Persediaan |
| :---: | :---: |
| ![Data Barang](docs/screenshots/data-barang.png) | ![Laporan Persediaan](docs/screenshots/laporan.png) |

---

## Struktur Monorepo

```text
inventra-fullstack/
├── backend/            # Laravel 12 REST API + migrasi + seeder + PHPUnit tests
├── frontend/           # React + Vite SPA
├── docs/
│   └── screenshots/    # Tangkapan layar aplikasi (data sintetis)
└── README.md
```

---

## Cara Menjalankan dari Checkout Baru (Windows PowerShell)

### Prasyarat
- PHP `>= 8.2` (dengan ekstensi `pdo_sqlite` atau `pdo_mysql`) & Composer
- Node.js `>= 20` & npm

### 1. Setup Backend (`backend/`)

```powershell
cd backend
composer install
Copy-Item .env.example .env
php artisan key:generate
New-Item -ItemType File -Path .\database\database.sqlite -Force | Out-Null
php artisan migrate --seed
```

> Jika ingin menggunakan MySQL/MariaDB, ubah variabel `DB_*` di `backend/.env` sebelum menjalankan `php artisan migrate --seed`.

### 2. Setup Frontend (`frontend/`)

```powershell
cd ..\frontend
npm ci
Copy-Item .env.example .env
```

*(Default `VITE_API_BASE_URL` pada `frontend/.env.example` adalah `http://127.0.0.1:8000/api`.)*

### 3. Jalankan Aplikasi (2 Terminal Terpisah)

**Terminal 1 — Backend Laravel:**
```powershell
cd backend
php artisan serve --host=127.0.0.1 --port=8000
```

**Terminal 2 — Frontend Vite:**
```powershell
cd frontend
npm run dev
```

Buka browser ke **`http://localhost:5173/`**.

### Akun Demo (Hasil Seeder)
- **Email**: `admin@inventra.com`
- **Password**: `password`

### Menjalankan Pengujian Otomatis
```powershell
# Backend (PHPUnit)
cd backend
php artisan test

# Frontend (Production Build)
cd frontend
npm run build
```
