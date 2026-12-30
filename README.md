# Asongan Simulator

Game ekonomi pedagang asongan (isometrik 16-bit, HP landscape). Tanpa build: buka `index.html` lewat server statis (`python tools/serve.py 8765`).

```
index.html, admin.html   halaman game dan dasbor admin
src/                     kode game (ES modules); map_data.js dihasilkan tools/gen_map.mjs
assets/                  gambar siap pakai (bangunan/, baliho/, karakter/, jalan/, ikon_*/ ...)
supabase/                schema.sql (akun, save, event) dan sponsor.sql (baliho sponsor)
tools/                   pembuat peta + pengolah aset (prep_*.py); serve.py = server lokal
tests/                   npm test
docs/                    GDD, PRD, panduan; docs/prompt/ = prompt pembuat gambar
data/                    OSM peta (git) + data/asli/ sumber gambar mentah (tidak diunggah):
                         lembar_lama/ bangunan_baru/ baliho/ karakter/ lainnya/
```

Alur aset baru: simpan gambar mentah di `data/asli/<kategori>/`, jalankan skrip `tools/prep_*.py`, hasilnya masuk `assets/`.
Data peta © OpenStreetMap contributors (ODbL).
