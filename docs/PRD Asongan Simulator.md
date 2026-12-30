# PRD: Asongan Simulator (MVP)

Versi 1.0 · 2026-12-29 · Turunan dari `GDD Asongan Simulator.md` (v2.3). Jika PRD dan GDD berbeda, PRD yang berlaku untuk MVP, dan GDD perlu diperbarui (lihat bagian 12).

## 1. Tujuan

Rilis pertama game ekonomi jalanan di browser HP: pemain berjualan sebagai pedagang asongan di sekitar Stasiun Wonokromo, Surabaya. Sesi 5–15 menit, terasa hidup lewat event dadakan dari admin.

**Sukses MVP:**
- Pemain baru menyelesaikan satu hari game (6 menit nyata) tanpa bantuan di luar tutorial.
- Satu hari tercapai laba bersih sekitar Rp48.000 jika main rapi, dan Tier 2 (Rp250.000) terasa dicapai sekitar 6 hari game.
- Admin bisa mengirim event ke pemain yang sedang online dan efeknya terlihat dalam hitungan detik.

## 2. Keputusan yang sudah dikunci

| # | Keputusan |
|---|---|
| 1 | Dashboard admin masuk rilis pertama, versi sederhana: 3 event (hujan, razia, konser) |
| 2 | Gaya visual: pixel art 16-bit isometrik (sudut 2:1) |
| 3 | Aset dibuat dengan AI (Nano Banana), file sudah ada di `D:\cbgame` |
| 4 | Layar HP miring (landscape) |
| 5 | Peta Tier 1: sekitar Stasiun Wonokromo, Surabaya (3–4 ruas jalan) |
| 6 | Peta tidak memakai gambar Street View. Referensi dari foto lapangan sendiri dan sumber tertulis |

## 3. Lingkup

### Masuk MVP
- Tier 1 (nampan, 10 slot). Item: air mineral, gorengan, tisu.
- Pembeli: warga, ojol, anak kos, pekerja kantor.
- Toko agen: Pasar Induk dan Cabang Distrik.
- Jualan dengan multi-buy dan nego 6–8 detik (harga + pitch).
- Stamina, Heat 4 level, 3 respons razia (kabur, sembunyi, bayar).
- Denda, sitaan, tebusan, Mode Darurat.
- Momen kaget dasar, reputasi, hari game 6 menit, rekap akhir hari.
- Tutorial 5 menit pertama.
- Save lokal (`localStorage`, `asongan_save_v1`, export/import kode).
- Peta Wonokromo isometrik, landscape: 96×84 tile (~7 m/tile), dihasilkan `tools/gen_map.mjs` dari data OpenStreetMap (jalan diluruskan, bangunan khas dan pengisi memakai aset game; kredit © OpenStreetMap contributors/ODbL di layar Home). Ubah rancangan di generator, bukan di `src/map_data.js`.
- **Dashboard admin dengan 3 event** dan pengiriman realtime ke pemain online.

### Ditunda
- Tier 2–4, item tambahan (kopi, es teh, rokok, dll.), NPC Pelajar dan Penonton Konser.
- Gang Tikus, combo, klaim spot, leaderboard, season pass, iklan, cloud sync save.
- Event admin lain (banjir, festival, macet, dan sebagainya), promo agen builder, live map, chaos multiplier.
- Musik dan efek suara (tidak menghambat prototipe awal; ditambah sebelum rilis publik).

## 4. Platform dan layar

- Web browser, HP landscape diutamakan, desktop didukung.
- Canvas 2D untuk dunia (isometrik), layer HUD/UI terpisah dari `<canvas>`.
- Jika HP tegak: tampilkan layar "putar HP" (game tidak dimainkan tegak).
- Tombol sentuh minimal 48×48 px. Kontrol sesuai GDD bagian 12.
- Aset piksel digambar dengan `image-rendering: pixelated`, tanpa anti-aliasing.

## 5. Peta Tier 1: Stasiun Wonokromo

Satu area kecil, 3–4 ruas jalan. Susunan zona (kasar, belum berskala; cocokkan dengan foto lapangan):

| Zona | Fungsi di game |
|---|---|
| Depan stasiun | Paling ramai, rawan razia |
| Area peron | Zona larangan, jualan di sini menaikkan Heat |
| Pusat grosir | Agen Pasar Induk, harga normal, stok tebal |
| Pinggir jalan raya | Ramai, risiko terserempet |
| Cabang agen dekat keramaian | Agen Cabang Distrik, harga +10–15% |
| Pos penertiban | Titik sitaan dan tebusan |
| Gang belakang | Tempat sembunyi dan jalur kabur |

Aturan konten peta:
- Nama jalan boleh dipakai. Merek dan nama pusat belanja dibuat fiktif (misal "Pusat Grosir Wonokromo").
- Tanpa wajah orang, tanpa logo asli.
- Kawasan sedang berubah (pelebaran Jl. Stasiun Wonokromo dan relokasi pedagang). Peta game adalah interpretasi, bukan salinan lapangan.

Format peta: tilemap grid isometrik (data JSON) yang dirakit dari tile di `jalan.jpeg` dan `tile_props_hewan.jpeg`, ditambah bangunan sebagai objek berdiri.

## 6. Dashboard admin dan event live

### Alur
1. Admin login, memilih jenis event, area, dan durasi.
2. Layar konfirmasi merangkum event ("Hujan di Depan Stasiun, 10 menit, ke N pemain online"). Admin menekan Kirim.
3. Server menyimpan event dan menyiarkannya ke pemain yang sedang online.
4. Pemain melihat peringatan, ikon event muncul di peta, efek berjalan sampai waktu habis, lalu berhenti sendiri.

### Tiga event

| Event | Ikon | Efek |
|---|---|---|
| Hujan | awan hujan | Gorengan di nampan bisa rusak, jalan sedikit melambat, pitch Urgent/Cuaca lebih efektif, air lebih laku |
| Razia | sirine | Petugas patroli tambah, radius pandang melebar, Heat naik lebih cepat di area |
| Konser | speaker | Jumlah pembeli yang muncul di area naik. Tidak ada tipe NPC baru di MVP |

Angka efek (pengali) disimpan di data event, dituning saat uji.

### Pengaman (wajib)
- Login admin (hanya akun admin yang bisa kirim).
- Konfirmasi sebelum kirim.
- Satu event aktif per area.
- Tombol "Matikan semua" untuk menghentikan seluruh event aktif.
- Riwayat: siapa mengirim apa, kapan, area, durasi, dan kapan dihentikan.

### Sisi pemain
- Event hanya berjalan saat pemain online. Game tetap bisa dimainkan penuh tanpa koneksi (tanpa event).
- Event yang sudah berakhir tidak berlaku walau pemain baru terhubung.
- Pemain yang baru terhubung saat event masih aktif langsung menerima event itu.
- Event tidak mengubah save secara permanen (hanya efek sementara selama aktif).

### Keputusan teknis (dikunci)
Event dadakan butuh server online: **Supabase** (Auth + Postgres + Realtime). Skema `world_events` di GDD bagian 15 menjadi dasar tabel event, ditambah tabel riwayat.

## 7. Aset

Semua sumber ada di `D:\cbgame`. Latar magenta (#FF00FF) dihapus saat aset dipasang. Sheet perlu dipotong menjadi frame dengan ukuran seragam.

| File | Dipakai untuk | Catatan |
|---|---|---|
| `logo.jpeg` | Layar utama | Latar krem, bukan magenta. Muat sebagai raster |
| `pemain_jalan.jpeg` | Animasi jalan pemain | 5 frame × (depan-kiri, belakang-kiri) |
| `pemain_aksi.jpeg` | Lari, jualan, kena tabrak, sembunyi | 9 frame × 2 arah |
| `pembeli_petugas.jpeg` | Warga, ojol, anak kos, pekerja, petugas | Depan dan belakang, 5 frame. Ojol sudah ungu |
| `kendaraan.jpeg` | Momen terserempet, lalu lintas | Motor, angkot, mobil, dua arah |
| `jalan.jpeg`, `tile_props_hewan.jpeg` | Tilemap dan dekorasi | Perempatan dua kali, T-junction dirakit dari tile ada |
| `bangunan.jpeg`, `stasiun.jpeg` | Agen, ruko, warung, pos, halte, stasiun | Peron jadi zona larangan |
| `ikon_barang.jpeg`, `ikon_tombol.jpeg` | HUD, inventaris, tombol, ikon event | Hati dipakai untuk reputasi |
| `warung_ramai.jpeg` | Hiasan latar saja | Bukan aset mekanik |
| `pembeli_petugas_lama_ojol_hijau.jpeg` | Tidak dipakai | Diganti versi ungu |

### Perbaikan aset sebelum dipakai
- Ojol hijau mirip merek ojek online nyata: ganti ungu di `kendaraan.jpeg` (motor ojol) dan jangan pakai ojol hijau di `warung_ramai.jpeg`.
- Logo di depan mobil dan garis pada sepatu di `ikon_tombol.jpeg`/`kendaraan.jpeg` mirip merek asli: hapus atau samarkan.
- Pembeli tampak belakang: frame ke-5 menghadap arah sebaliknya; dibalik lewat kode.
- Barang bawaan pembeli tampak depan hilang di beberapa frame: cek saat uji di layar HP.
- Rapikan ukuran frame (hasil AI tidak presisi) sebelum dirakit jadi sprite sheet.

## 8. Ekonomi dan aturan inti

Mengikuti GDD bagian 3–11 tanpa perubahan untuk MVP: modal Rp50.000, biaya harian Rp15.000, harga item, aturan stamina, Heat, denda (Rp10.000 / tebus 50% + Rp5.000 / hangus 3 hari), momen kaget, reputasi 0–100, hari game 6 menit.

Penyesuaian karena peta baru: posisi agen, pos penertiban, zona larangan, dan blind spot mengikuti bagian 5 PRD ini.

## 9. Data dan save

- MVP: `localStorage` dengan nomor versi dan export/import kode.
- Server hanya menyimpan data event admin dan riwayatnya, bukan save pemain.
- Cloud sync save tetap ditunda.

## 10. Kriteria penerimaan

1. Game terbuka di HP landscape, memuat logo raster asli, dan menampilkan peta Wonokromo isometrik.
2. Pemain bisa berjalan (animasi 2 arah), kulakan di Pasar Induk, mengisi nampan (maks. 10 slot), dan menjual ke empat tipe pembeli dengan multi-buy dan nego.
3. Heat naik saat jualan di zona larangan, razia terpicu pada ambang yang benar, dan ketiga respons razia berjalan.
4. Denda, sitaan, tebusan, dan Mode Darurat sesuai GDD bagian 9.
5. Hari game berakhir dengan rekap, biaya harian, gorengan basi, dan auto-save. Save bisa diekspor dan diimpor.
6. Tutorial 5 menit membimbing sampai tutup hari pertama.
7. Admin login, mengirim salah satu dari tiga event dengan konfirmasi, dan pemain online menerima peringatan, melihat ikon di peta, dan merasakan efeknya sampai habis waktu.
8. Event kedua di area yang sama ditolak selama event pertama aktif.
9. "Matikan semua" menghentikan event di semua pemain online. Riwayat mencatat semuanya.
10. Tanpa koneksi, game tetap berjalan penuh.
11. Tidak ada logo atau merek asli yang terlihat di aset yang dipasang.

## 11. Risiko dan pertanyaan terbuka

| Risiko / pertanyaan | Catatan |
|---|---|
| Peta dari sumber tertulis bisa tidak cocok dengan lapangan | Ambil foto: depan stasiun, pinggir Jl. Stasiun, zebra cross/JPO, gang, ruko. Sesuaikan zona |
| Konsistensi gaya aset AI | Lampirkan sheet yang sudah jadi sebagai acuan untuk aset baru |
| Pemain memborong gorengan saja | Tidak dibatasi di GDD; pantau saat uji |
| Server dan biaya | Supabase dipilih; atur batas pemakaian dan Row Level Security |
| Angka efek event belum diuji | Mulai konservatif, tuning saat uji |
| Musik dan efek suara belum ada | Cari atau buat sebelum rilis publik |
| Hak cipta/merek aset AI | Periksa ketentuan penggunaan Nano Banana untuk rilis komersial |

## 12. Perubahan yang perlu masuk ke GDD

- Dashboard admin dan 3 event dipindah dari "Ditunda" ke MVP (bagian 2).
- Tambah peta Wonokromo, gaya isometrik, dan layar landscape (bagian 1 dan 12).
- Konser di MVP hanya menaikkan jumlah pembeli yang ada; Penonton Konser tetap ditunda.
- Ganti referensi aset ojol menjadi ungu.

## 13. Urutan pengerjaan

1. Siapkan aset: hapus magenta, potong sheet, sunting merek, buat atlas sprite.
2. Engine dasar: canvas isometrik, kamera landscape, gerak pemain, tabrakan dengan tilemap.
3. Peta Wonokromo dan zona.
4. Inventaris, kulakan, jualan dan nego, ekonomi.
5. Stamina, Heat, razia, denda dan tebusan.
6. Momen kaget, reputasi, siklus hari, save.
7. Tutorial.
8. Backend event + dashboard admin + sisi pemain.
9. Uji main dan tuning angka.
