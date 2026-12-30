> **Untuk salin-tempel langsung, pakai [PROMPT_KARAKTER.md](prompt/PROMPT_KARAKTER.md).** Dokumen ini hanya penjelasan.

# Panduan aset karakter berlapis (Nano Banana)

Karakter dirakit dari lapisan transparan yang ditumpuk. Semua lapisan **harus satu ukuran dan satu tata letak** dengan sheet jalan yang sekarang (`assets/pemain_jalan/pemain_jalan.png`):

- Ukuran sheet **1395 × 1142**, **5 kolom × 2 baris** = 10 frame, tiap frame **279 × 571**.
- Baris 1 = tampak depan (5 frame jalan), baris 2 = tampak belakang (5 frame jalan).
- Pose, posisi kepala/tangan/kaki, dan sudut kamera **sama persis** di semua lapisan. Inilah yang paling sulit dijaga AI.

## Kunci untuk mengurangi pekerjaan
- **Pria dan wanita memakai siluet yang sama** (chibi yang sama, tinggi dan lebar sama). Bedanya hanya wajah dan rambut. Dengan begitu **baju, celana, sandal, topi, dan wadah dipakai bersama** oleh keduanya. Hanya **badan** dan **rambut** yang dibuat per gender.
- **Warna** baju, celana, topi, dan sandal diubah lewat kode (putar rona). Jadi gambarlah dengan **warna jenuh** (merah, biru, dan sebagainya), bukan putih/abu/hitam, karena warna kusam tidak bisa diwarnai ulang.
- Gambar rambut dan wadah **tidak** diwarnai ulang. Kalau mau warna rambut lain, buat aset terpisah.

## Daftar aset yang dibutuhkan (22 sheet)

| Bagian | ID file | Catatan |
| --- | --- | --- |
| badan | `pria`, `wanita` | Wajib. Tanpa ini fitur dandan tidak aktif. |
| rambut | pria: `cepak`, `belah`, `ikal` · wanita: `kuncir`, `panjang`, `bob` | Gambar seluruh rambut, tanpa topi. |
| topi | `baseball`, `caping`, `kupluk` | Pilihan "tanpa topi" otomatis ada. |
| baju | `kaos`, `kemeja`, `jaket` | Termasuk lengan. |
| celana | `pendek`, `panjang`, `rok` | `rok` hanya muncul untuk wanita. |
| sandal | `jepit`, `sepatu` | |
| wadah | `nampan`, `keranjang`, `kotak` | Termasuk tali bahu dan isi dagangan. |

Boleh mulai sedikit dulu (misalnya badan + 1 pilihan tiap bagian). Game otomatis menyembunyikan pilihan yang filenya belum ada.

## Urutan tumpukan (bawah ke atas)
badan → sandal → celana → baju → wadah → rambut → topi

Konsekuensinya: rambut panjang yang di aslinya jatuh di belakang bahu akan tergambar **di atas** bahu. Gambarlah rambut panjang yang jatuh di sisi depan, bukan di punggung.

## Cara membuat tiap lapisan

1. Unggah **sheet acuan** ke Nano Banana: untuk badan pakai `assets/pemain_jalan/pemain_jalan.png`; untuk semua lapisan lain pakai **sheet badan hasil jadi** (`pria.png` atau `wanita.png`).
2. Tempel prompt (di bawah). Minta ukuran dan tata letak yang sama.
3. Simpan hasilnya, lalu rapikan dengan alat bantu:
   ```
   python tools/prep_layer.py badan pria   hasil.png
   python tools/prep_layer.py baju  kaos   hasil.png
   python tools/prep_layer.py topi  caping hasil.png --chroma FF00FF
   ```
   Alat ini menghapus latar, menyamakan ukuran ke 1395×1142, menaruh file di `assets/karakter/<bagian>/<id>.png`, lalu memeriksa 10 frame (kosong, terpotong, atau melenceng dari badan).
4. Ulangi bila ada peringatan. Kalau AI menolak latar transparan, minta latar **magenta #FF00FF** dan pakai `--chroma FF00FF`.

## Prompt

Tempel kalimat gaya ini di akhir **setiap** prompt:
> Keep the exact same 16-bit pixel-art style, thin dark outline and chibi proportions as the reference. Output size 1395x1142, 5 columns x 2 rows, 10 frames of 279x571, identical frame positions to the reference.

### Badan pria
Acuan: `pemain_jalan.png`
> Using the attached sprite sheet as the exact template (same 10 frames, same walking poses, same camera angle), redraw only the character's body. Remove the yellow cap, the hair, the white towel, the yellow shirt, the navy shorts, the sandals, and the wooden tray with its strap and goods. The character is bald and wears only a plain light-grey tight bodysuit covering the torso, upper arms and thighs. Bare forearms, hands, lower legs and bare feet. Arms keep the same carrying pose, hands slightly curled. Plain skin tone, same face. Transparent background.

### Badan wanita
Acuan: `pemain_jalan.png`
> Same as above, but a feminine character: slightly softer face with longer eyelashes, same overall height, width and silhouette as the original so clothes can be shared. Bald, same plain light-grey tight bodysuit, bare forearms, hands, lower legs and feet. Transparent background.

### Lapisan (semua bagian lain)
Acuan: sheet badan (`pria.png`)
> Using the attached body sprite sheet as the exact template, draw ONLY {BENDA} for all 10 frames, positioned exactly where it is worn on the body in each frame and following each frame's walking pose. Everything else (body, skin, other clothes) must be completely transparent. Do not change or redraw the body. Use a saturated, vivid {WARNA} color so it can be recolored later. Transparent background (or solid #FF00FF if transparency is impossible).

Isi `{BENDA}`:

| Aset | {BENDA} |
| --- | --- |
| rambut/cepak | a short buzz-cut black hair covering the whole head, no hat |
| rambut/belah | side-parted short black hair, no hat |
| rambut/ikal | curly voluminous short dark-brown hair, no hat |
| rambut/kuncir | long black hair tied in a high ponytail, ponytail visible in the back view, no hat |
| rambut/panjang | long straight black hair hanging down to the chest on both sides in the front view, no hat |
| rambut/bob | chin-length black bob haircut with bangs, no hat |
| topi/baseball | a baseball cap with a visible brim in front view and the adjustment strap in back view |
| topi/caping | a conical woven bamboo farmer hat (caping) with a chin string |
| topi/kupluk | a knitted beanie hat with a small pom-pom |
| baju/kaos | a short-sleeve crew-neck t-shirt |
| baju/kemeja | a short-sleeve collared button-up shirt |
| baju/jaket | a zip-up jacket with long sleeves, collar up |
| celana/pendek | knee-length shorts |
| celana/panjang | full-length trousers down to the ankles |
| celana/rok | a knee-length A-line skirt |
| sandal/jepit | simple rubber flip-flop sandals |
| sandal/sepatu | low-top sneakers with laces |
| wadah/nampan | a wooden vendor tray held in front of the waist with a strap over the shoulder, filled with water bottles, snacks and tissue packs |
| wadah/keranjang | a woven wicker basket held in front of the waist with a shoulder strap, filled with snacks |
| wadah/kotak | a white styrofoam cooler box held in front of the waist with a shoulder strap |

`{WARNA}` bebas, tapi pilih satu warna jenuh (misalnya merah untuk baju, biru untuk celana, kuning untuk topi).

## Setelah file terkumpul
Taruh di `assets/karakter/...`, buka game: kalau **kedua badan** sudah ada, layar pilih gender dan lemari pakaian aktif otomatis. Kalau belum, game berjalan seperti biasa dengan karakter lama.

## Urutan pembuatan (paling hemat)
Setiap tahap bisa langsung dicoba di game sebelum lanjut. Pilihan yang filenya belum ada otomatis tersembunyi.

| Tahap | Buat | Jumlah sheet | Hasil di game |
| --- | --- | --- | --- |
| 1 | badan `pria`, badan `wanita` | 2 | Pilih gender aktif (dua karakter berbeda). Baju/topi/celana masih potongan sementara. |
| 2 | Uji satu lapisan dulu: `baju/kaos` (warna jenuh) | 1 | Membuktikan hasil Nano Banana menumpuk rapi di badan. Bila meleset, perbaiki prompt sebelum membuat sisanya. |
| 3 | `rambut/cepak`, `rambut/kuncir`, `celana/pendek`, `sandal/jepit`, `wadah/nampan` | 5 | Kedua gender punya satu set lengkap. Karakter sudah bisa tampil utuh tanpa potongan sementara. |
| 4 | `topi/baseball`, `baju/kemeja`, `celana/panjang`, `rambut/belah`, `rambut/panjang` | 5 | Mulai ada pilihan nyata di lemari. |
| 5 | `topi/caping`, `topi/kupluk`, `baju/jaket`, `celana/rok`, `sandal/sepatu`, `wadah/keranjang`, `wadah/kotak`, `rambut/ikal`, `rambut/bob` | 9 | Katalog penuh (22 sheet). |

Tips menghemat percobaan:
- Satu sheet = satu percobaan Nano Banana. Sesudah tahap 2 berhasil, pakai prompt yang sama persis dan ganti `{BENDA}` saja.
- Setelah tahap 1, hapus potongan sementara supaya tidak bercampur dengan hasil asli: `assets/karakter/baju/kaos.png`, `topi/baseball.png`, `celana/pendek.png`. Lalu timpa dengan hasil baru lewat `prep_layer.py`.
- Jalankan `prep_layer.py` di setiap sheet. Peringatan "tidak menumpuk dengan badan" berarti pose meleset: minta ulang, jangan dipaksakan.
- Rambut dan wadah tidak diwarnai ulang oleh kode. Kalau ingin variasi warna rambut, itu sheet tambahan di luar daftar ini.
