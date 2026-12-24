# Daymark
Aplikasi tugas: Express 5 (REST API), Supabase Auth, PostgreSQL + RLS, HTML/CSS/JS.

## Menjalankan
1. Buat project Supabase, jalankan `sql/schema.sql` di SQL Editor.
2. Salin `.env.example` ke `.env`, isi URL dan publishable/anon key (jangan service_role).
3. `npm install`, `npm test`, `npm run dev`, buka http://localhost:3000 (halaman: login.html, register.html, index.html)

## API
| Method | Endpoint | Fungsi |
|---|---|---|
| POST | /api/auth/register, /api/auth/login | akun |
| GET, POST | /api/todos | daftar, tambah |
| PATCH, DELETE | /api/todos/:id | ubah, hapus |
| DELETE | /api/todos/completed | hapus yang selesai |

## Keputusan desain
RLS menjaga tiap pengguna hanya mengakses tugasnya, juga bila API keliru.

## Batasan
Token disimpan di sessionStorage, tanpa refresh token dan reset password. Data MongoDB lama tidak dimigrasikan.
