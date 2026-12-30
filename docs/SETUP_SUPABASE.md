# Setup Supabase (sekali saja)

1. Buat proyek di https://supabase.com (region terdekat, mis. Singapore). Catat **Project URL** dan **anon public key**
   (Project Settings → API). Jangan pakai `service_role` key di kode game.
2. **SQL Editor** → tempel isi `supabase/schema.sql` → Run. (Aman dijalankan ulang.)
3. Isi `src/config.js`:
   ```js
   export const SUPABASE_URL = "https://xxxx.supabase.co";
   export const SUPABASE_ANON_KEY = "eyJ...";
   ```
4. Authentication → Providers → Email: untuk uji cepat, matikan "Confirm email". Untuk rilis, biarkan aktif.
5. Daftar sekali lewat tombol **Konek Akun** di game (akun yang akan jadi admin), lalu di SQL Editor:
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'EMAIL-ADMIN-KAMU';
   ```
6. Buka `/admin.html`, masuk dengan akun itu.

## Cara kerja
- **Save awan**: tabel `saves`, satu baris per pemain, RLS hanya pemilik. Dikirim 15 dtk setelah perubahan, saat tutup hari, buka Menu, dan tutup halaman. Saat login, save yang lebih baru (`savedAt`) menang.
- **Event**: tabel `events` (juga riwayat). Semua pemain termasuk tamu membaca; hanya fungsi `admin_send_event`, `admin_cancel_event`, `admin_kill_all` yang menulis, dan semuanya mengecek tabel `admins`. Satu event aktif per area dijaga constraint database (`one_event_per_area`).
- Game memeriksa event tiap 10 detik (polling). Realtime Supabase bisa menggantikannya nanti bila perlu.

## Batasan yang diketahui
- Save dikirim klien apa adanya, jadi pemain yang paham bisa mengubah save-nya sendiri. Aman untuk game solo; belum cocok untuk papan peringkat.
- `admin.html` bisa dibuka siapa saja, tetapi tanpa akun admin semua aksinya ditolak database.
- Skema SQL belum dijalankan terhadap Postgres sungguhan saat ditulis; jalankan dan laporkan bila ada galat.
- `tools/mock_supabase.mjs` hanya server tiruan untuk menguji klien (port 54321); jangan dipakai di produksi.
