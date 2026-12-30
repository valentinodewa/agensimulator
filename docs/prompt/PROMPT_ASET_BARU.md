# Prompt aset baru (Nano Banana)

Referensi: survei foto Mapillary area Stasiun Wonokromo. Ini hanya acuan bentuk; **nama merek diganti fiktif**, jangan menyalin papan nama asli.

**Gaya wajib sama dengan aset lama:** pixel art 16-bit, isometrik 2:1 (sudut ±26.57°), tampak dari atas-depan, outline gelap tipis, warna hangat jenuh, bayangan jatuh ke kanan-bawah, **latar transparan** (PNG), satu objek per gambar, tanpa teks tebal, tanpa logo merek nyata.

Tempel baris gaya ini di akhir setiap prompt:
> 16-bit pixel art, isometric 2:1 game asset, dark thin outline, warm saturated palette, soft shadow to bottom-right, transparent background, single object centered, no real brand logos, no watermark.

## 1. Masjid bermenara (footprint 5×5 tile)
> Indonesian city mosque, white walls with green ceramic tile trim, green dome-less flat roof hall, tall slim green minaret with small balcony at the top on the left corner, black iron fence at the front, a few palm shrubs, 5x5 tile footprint.

## 2. Jalan layang (potongan lurus, 4 tile lebar × 4 tile panjang)
> Concrete road overpass segment seen isometrically, red and white painted side railings, thick concrete beam underneath, two round pillars, cars not included, straight segment that can be repeated end to end, 4 tiles wide.

Buat juga: ramp naik (awal) dan ramp turun (akhir), dengan gaya yang sama.

## 3. Tembok grafiti (1×3 tile, bisa diulang)
> Long concrete boundary wall segment, weathered grey, colorful abstract street-art graffiti in purple, blue and orange (no readable words), small cracks, top edge slightly uneven, 1x3 tile footprint.

## 4. Ruko papan nama (3×3 tile) — 3 varian
> Two-storey Indonesian shophouse, terracotta tile roof, rolling shutter ground floor, big colorful signboard on the facade with the fictional word "ROTI KITA" (warna kuning-oranye), black iron fence in front, tangled power cables above.

Ganti papan: "SOTO SEDAP" (merah), "TOKO BERKAH" (biru).

## 5. SPBU kecil (4×4 tile)
> Small roadside fuel station with a canopy on four pillars, two pumps, red and white fictional brand "PERTAMAN", small kiosk, tiny forecourt, 4x4 tile footprint.

## Pasang
Simpan di folder aset dengan nama `masjid.png`, `layang_lurus.png`, `layang_naik.png`, `layang_turun.png`, `tembok_grafiti.png`, `ruko_roti.png`, `ruko_soto.png`, `ruko_toko.png`, `spbu.png`. Lalu minta aku: "pasang aset baru" — aku daftarkan di `src/buildings.js` / `src/assets.js` dan taruh di generator peta.
