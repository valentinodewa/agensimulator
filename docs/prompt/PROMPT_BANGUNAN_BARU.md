# Prompt bangunan baru (Nano Banana) — supaya peta tidak terlihat itu-itu saja

Sekarang peta hanya punya 4 bentuk dasar yang diulang (ruko, warung, kios, los pasar) ditambah 3 ruko papan nama. Warnanya sudah bisa diubah oleh game, tapi **bentuknya sama**. Prompt di bawah menambah bentuk baru. Cukup 6–8 bangunan sudah terasa jauh lebih bervariasi.

## Cara pakai (copy paste)
1. Di Nano Banana, **unggah `assets/bangunan/ruko.png` sebagai acuan gaya** (satu gambar saja), lalu tempel prompt bangunan yang dipilih.
2. Satu gambar = satu bangunan. Hasilnya bisa dibuat beberapa kali sampai bagus.
3. Simpan hasilnya dengan nama yang tertulis di judul prompt (mis. `rumah_kampung.jpeg`) di folder `D:\cbgame`.
4. Bilang ke saya: **"pasang bangunan baru"**. Saya yang menghapus latar, memotong, mendaftarkan, dan menaruhnya di peta.

## Aturan gaya (sudah ada di tiap prompt, jangan dihapus)
Pixel art 16-bit, isometrik 2:1, sudut pandang dari atas-depan, **menghadap ke kiri-bawah seperti ruko.png**, outline gelap tipis, warna hangat jenuh, bayangan jatuh ke kanan-bawah, alas trotoar/aspal kecil di bawah bangunan, **latar magenta polos #FF00FF** (supaya mudah dihapus), satu bangunan di tengah, tanpa watermark.

**Catatan teks:** bangunan **tanpa tulisan** akan dicerminkan acak oleh game (supaya lebih bervariasi), jadi pilih tanpa tulisan sebanyak mungkin. Bangunan berpapan nama tidak pernah dicerminkan, jadi tulisannya selalu terbaca. Pakai **nama fiktif**, bukan merek asli.

Baris gaya ini dipasang di akhir setiap prompt:
> 16-bit pixel art, isometric 2:1 game asset, same camera angle and lighting as the reference image, dark thin outline, warm saturated palette, soft shadow to bottom-right, small sidewalk slab as base, solid flat magenta #FF00FF background, single building centered, no watermark, no real brand logos.

---

## A. Tanpa tulisan (akan dicerminkan acak)

### 1. `rumah_kampung` — rumah kampung satu lantai (2×2)
> Single-storey Indonesian kampung house, flat-fronted, small front terrace with a plastic chair and potted plants, terracotta tile roof, plain light-colored walls (single flat color so it can be recolored), one door and two shuttered windows, tiny front fence, clothesline with laundry on the side. 2x2 tile footprint.

### 2. `rumah_modern` — rumah dua lantai atap datar (3×3)
> Modern two-storey Indonesian townhouse with a flat concrete roof and a small rooftop water tank, glass balcony railing, car port on the left with a parked small motorbike, plain white walls with one accent color band, tropical plants at the front. 3x3 tile footprint.

### 3. `rumah_petak` — rumah petak / kontrakan (4×4)
> Row of four small single-storey rented rooms (rumah petak), shared corrugated metal roof with different colored doors, a shared front veranda with a bench, washing lines, water barrels and a few plants, slightly worn walls. 4x4 tile footprint.

### 4. `bengkel` — bengkel motor (3×3)
> Small motorbike repair shop, open front with a corrugated metal awning, two motorbikes being repaired, tool shelves, stacks of tires, oil cans, a hydraulic lift, no readable text. 3x3 tile footprint.

### 5. `gudang` — gudang / toko bangunan (4×4)
> Roadside building-materials warehouse, wide corrugated metal roof, open front with stacked cement bags, bricks, paint buckets and metal pipes, a small pickup truck parked at the side, no readable text. 4x4 tile footprint.

### 6. `warung_kopi` — warung kopi pinggir jalan (3×3)
> Small roadside coffee stall with a wooden counter, thermos and glass jars, plastic stools and a low bench in front, hanging snack packs, a faded tarpaulin canopy in a plain color, no readable text. 3x3 tile footprint.

### 7. `rumah_ibadah_kecil` — musala / langgar kecil (3×3)
> Small neighborhood prayer room (musala), white walls, green tiled roof, a small open veranda with a shoe rack, a tiny loudspeaker on the roof, a small palm tree beside it. 3x3 tile footprint.

---

## B. Berpapan nama (tidak pernah dicerminkan)

### 8. `ruko_apotek` — apotek fiktif (3×3)
> Two-storey Indonesian shophouse like the reference, with a big green signboard reading "APOTEK SEHAT" in clean white pixel letters, a small green cross symbol, glass front door, plants at the front, tangled power cables above. 3x3 tile footprint.

### 9. `ruko_laundry` — laundry fiktif (3×3)
> Two-storey Indonesian shophouse like the reference, with a big light-blue signboard reading "LAUNDRY BERSIH" in white pixel letters, washing machines visible through the open front, clothes hanging on the balcony. 3x3 tile footprint.

### 10. `ruko_pangkas` — pangkas rambut fiktif (2×2)
> Small one-storey barber shop with a red-white-blue spinning pole, a signboard reading "PANGKAS MODERN" in white letters on dark blue, one barber chair visible through a large window, small step at the entrance. 2x2 tile footprint.

### 11. `minimart` — minimarket fiktif (3×3)
> Neat one-storey convenience store, glass front, red and yellow roof canopy, signboard reading "MINI MART 24" in bold pixel letters, shopping baskets stacked by the door, a motorbike parked in front. 3x3 tile footprint. (Brand is fictional.)

### 12. `ruko_bakso` — warung bakso fiktif (3×3)
> Two-storey Indonesian shophouse like the reference, with an orange-red signboard reading "BAKSO MANTAP" in white pixel letters, a steaming meatball cart parked at the front, plastic stools. 3x3 tile footprint.

---

## Urutan yang paling hemat
Buat dulu **#1, #2, #4, #8, #11** (5 gambar). Itu sudah mengubah tampilan peta secara nyata. Sisanya bisa menyusul.
Kalau hasil pertama bagus (garis, sudut, dan ukuran cocok dengan `ruko.png`), pakai prompt yang sama dan ganti isi kalimat bangunannya.
