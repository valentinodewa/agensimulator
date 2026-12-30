# Prompt baliho kosong (Nano Banana)

Baliho di game ini adalah **rangka kosong dengan bidang iklan polos berwarna hijau chroma**. Gambar sponsor dari dashboard admin nanti ditempel di bidang hijau itu oleh game (mengikuti kemiringan isometriknya). Jadi yang dibuat sekarang hanya **rangkanya**, tanpa gambar iklan apa pun.

## Cara pakai (copy paste)
1. Di Nano Banana, **unggah `assets/bangunan/ruko.png` sebagai acuan gaya** (satu gambar), lalu tempel satu prompt di bawah.
2. Satu gambar = satu jenis baliho. Ulangi sampai bentuknya bagus.
3. Simpan di `D:\cbgame` dengan nama di judul prompt (mis. `baliho_tiang.jpeg`). Semua boleh dikirim sekaligus.
4. Bilang ke saya: **"pasang baliho"**. Saya yang menghapus latar magenta, mendeteksi bidang hijau, mendaftarkan, dan menaruhnya di peta.

## Aturan yang wajib ada di setiap prompt
- **Bidang iklan = satu warna hijau polos #00FF00**, rata, tanpa bayangan, tanpa gradasi, tanpa tulisan, tanpa gambar, bentuknya jajar genjang mengikuti sudut isometrik. Ini yang saya cari untuk menempelkan gambar sponsor, jadi jangan sampai ada hijau lain di bagian baliho yang lain.
- **Latar magenta #FF00FF**, polos, supaya mudah dihapus.
- **Tanpa tulisan sama sekali.** ID baliho digambar oleh game, bukan oleh Nano Banana.
- Sudut pandang sama dengan `ruko.png`: **bidang iklan menghadap ke kiri-bawah**, isometrik 2:1.

Baris gaya ini dipasang di akhir setiap prompt:
> 16-bit pixel art, isometric 2:1 game asset, same camera angle and lighting as the reference image, dark thin outline, warm saturated palette, soft shadow to bottom-right, advertising face panel is one perfectly flat solid #00FF00 green parallelogram with no text and no shading, solid flat magenta #FF00FF background, single object centered, no watermark, no real brand logos.

---

## 1. `baliho_tiang` — baliho tiang tunggal, lanskap (footprint 2×1)
> Large roadside billboard on one thick steel pole, wide landscape advertising face panel (about 2:1), a metal frame around the panel, a thin catwalk and three small floodlights on top, concrete base with a small tag plate on the pole, slightly weathered.

## 2. `baliho_dua_tiang` — baliho dua tiang, lanskap besar (footprint 3×1)
> Very wide roadside billboard supported by two steel poles, wide landscape face panel (about 3:1), metal frame, maintenance ladder on one pole, four floodlights on top, concrete bases.

## 3. `baliho_potret` — baliho tegak (footprint 1×1)
> Tall portrait-format roadside billboard on one pole, portrait face panel (about 1:2), metal frame, two floodlights on top, concrete base, small tag plate on the pole.

## 4. `baliho_atap` — baliho di atap bangunan (footprint 2×1, berdiri di atas atap datar)
> Rooftop advertising frame mounted on a flat concrete rooftop slab, wide landscape face panel (about 2:1) held by a steel truss with diagonal braces at the back, three floodlights, include a small piece of the rooftop edge and a water tank to the side. The slab is the base, no building below.

## 5. `baliho_halte` — papan iklan kotak lampu (footprint 1×1)
> Free-standing street advertising light box (like a bus-stop poster display), portrait face panel (about 2:3) inside a thick metal frame, small roof on top with a lamp, slim base, tiny curb slab.

---

## ID baliho (diatur game, bukan gambar)
Setiap baliho di peta mendapat ID tetap, mis. `BL-01`, `BL-02`, … `BL-12`. ID dipakai dashboard admin untuk memilih "baliho mana diisi sponsor apa".

| ID | Letak (rencana) | Jenis | Ukuran gambar sponsor |
|---|---|---|---|
| BL-01…BL-04 | depan stasiun dan Jl. Stasiun | `baliho_tiang` | 1200×600 (2:1) |
| BL-05…BL-06 | Jl. Wonokromo Selatan | `baliho_dua_tiang` | 1500×500 (3:1) |
| BL-07…BL-08 | perempatan | `baliho_potret` | 600×1200 (1:2) |
| BL-09…BL-10 | atap ruko pinggir jalan | `baliho_atap` | 1200×600 (2:1) |
| BL-11…BL-12 | halte dan dekat pasar | `baliho_halte` | 800×1200 (2:3) |

Jumlah dan letak bisa diubah. Setelah gambarnya jadi, saya yang menempatkannya di peta dan mengisi ID-nya.

## Yang saya kerjakan setelah gambar masuk (belum dimulai)
- Menempatkan baliho di peta (tabrakan, urutan gambar) dan memberi ID.
- Tabel `sponsor_slots` di Supabase: id baliho, alamat gambar, aktif/tidak, siapa yang mengubah.
- Tab **Sponsor** di dashboard admin: pilih ID, unggah gambar, aktifkan/matikan, lalu pratinjau. Gambar disimpan di Supabase Storage, hanya admin yang boleh mengunggah.
- Game menempelkan gambar sponsor ke bidang hijau; kalau slot kosong, baliho tampil sebagai papan abu-abu "TERSEDIA".
- Aturan keamanan: batas ukuran dan tipe berkas (PNG/JPG), dan admin wajib memeriksa gambar sebelum diaktifkan, karena semua pemain melihatnya.
