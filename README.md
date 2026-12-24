# Daymark

Aplikasi manajemen tugas dengan pelacakan progres harian.  Daymark berarti menara penanda bagi pelaut; di aplikasi ini menaranya menyala seiring tugas hari ini diselesaikan.
Proyek pembelajaran ini berfokus pada pengembangan backend, database relasional, dan keamanan data, serta masih terus dikembangkan.

**Demo:** https://daymark-for-daily.vercel.app

## Fitur
- Daftar, masuk, dan keluar, dengan tombol lihat password
- Tambah, ubah, hapus, cari, dan filter tugas
- Tugas harian: dicentang per hari, dengan penanda terlewat dan susulan
- Progres hari ini dan riwayat 7 hari terakhir
- Penanda tepat waktu atau terlambat

## Teknologi
| Bagian | Teknologi |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Backend | Node.js, Express 5 |
| Database dan autentikasi | Supabase (PostgreSQL, Auth) |
| Deploy | Vercel |

## Arsitektur
`Browser → Express API → Supabase`

Express memeriksa token login dan memvalidasi input. Row Level Security (RLS) di database memastikan setiap pengguna hanya bisa mengakses tugasnya sendiri.

## Instalasi Lokal
Prasyarat: Node.js 22 atau lebih baru dan akun Supabase.

1. `npm install`
2. Buat project Supabase, lalu jalankan `sql/schema.sql` di SQL Editor.
3. Salin `.env.example` menjadi `.env`, kemudian lengkapi:
   ```env
   SUPABASE_URL=
   SUPABASE_ANON_KEY=
   ```
   Gunakan publishable atau anon key, **jangan** `service_role`.
4. `npm run dev`, kemudian buka http://localhost:3000
5. Jalankan tes dengan `npm test`.

## Struktur folder
```
├── server.js      # menyalakan server
├── createApp.js   # route dan cek login
├── validate.js    # validasi input
├── public/        # halaman, style, dan script frontend
├── sql/           # skema database
└── test/          # tes otomatis
```

## API
Endpoint `/api/todos` membutuhkan header `Authorization: Bearer <token>`.

| Method | Endpoint | Fungsi |
|---|---|---|
| POST | `/api/auth/register` | Daftar |
| POST | `/api/auth/login` | Masuk |
| GET | `/api/todos` | Lihat tugas |
| POST | `/api/todos` | Tambah tugas |
| PATCH | `/api/todos/:id` | Ubah tugas |
| DELETE | `/api/todos/:id` | Hapus tugas |
| DELETE | `/api/todos/completed` | Hapus tugas yang selesai |

## Proses Pengembangan dan Pembelajaran
Versi awal proyek menggunakan MongoDB. Audit kode menemukan beberapa masalah yang kemudian diperbaiki:

- **Otorisasi:** tugas milik pengguna lain dapat diakses melalui ID. Akses tersebut kini dibatasi dengan RLS.
- **Penghapusan tugas:** operasi gagal karena metode `remove()` tidak tersedia pada Mongoose 8.
- **Routing:** endpoint penghapusan seluruh tugas tidak terjangkau akibat urutan route.

Proses perbaikan dilakukan dengan bantuan AI.

## Keterbatasan dan Rencana Pengembangan
- [ ] Refresh token (saat ini pengguna harus masuk kembali setelah sesi berakhir)
- [ ] Reset password
- [ ] Subtugas
- [ ] Tes untuk alur CRUD dan akses antar pengguna

Masukan dan saran untuk pengembangan proyek sangat diharapkan.
