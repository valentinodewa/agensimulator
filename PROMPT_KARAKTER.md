# Prompt karakter: salin, tempel, jalankan

Setiap kotak di bawah adalah **satu prompt utuh**. Cara pakai: (1) buka percakapan baru di Nano Banana, (2) unggah gambar acuan yang disebut di baris **Acuan**, (3) salin isi kotak, tempel, kirim, (4) simpan hasil, (5) jalankan perintah di baris **Rapikan**.

- Pilih rasio gambar **5:4** bila ada pilihannya. Alat rapikan menyesuaikan ukurannya sendiri.
- Latar selalu **magenta #FF00FF**, jadi perintah rapikan selalu memakai `--chroma FF00FF`.
- Kerjakan **sesuai nomor**. Nomor 1 dan 2 harus selesai dulu karena jadi acuan semua yang lain.
- **Rambut: 3 gaya sekaligus dalam 1 gambar** (nomor 4 pria, nomor 5 wanita). Acuannya `acuan_pria_2x2.png` / `acuan_wanita_2x2.png` di `assets/karakter/` (dibuat otomatis dari sheet badan lewat `python tools/make_ref.py pria`; jalankan ulang bila badan diganti). Blok kanan-bawah sengaja kosong. Bila gaya ke-3 melenceng, ulangi saja; gaya yang sudah bagus tetap bisa dipakai.
- Hasil berantakan (pose meleset, ada bagian badan ikut tergambar)? Kirim ulang prompt yang sama. Alat rapikan akan memberi peringatan bila meleset.
- Kecuali nomor 1 dan 2, acuannya adalah `assets/karakter/badan/pria.png` atau `wanita.png` (hasil jadi dari nomor 1 dan 2).
- Setelah nomor 1 dan 2 jadi, hapus dulu potongan sementara: `assets/karakter/baju/kaos.png`, `topi/baseball.png`, `celana/pendek.png`.


## 1. badan/pria
**Acuan:** pemain_jalan.png (assets/pemain_jalan/)

```
Using the attached sprite sheet as the exact template (same 10 frames, same walking poses, same camera angle), redraw ONLY the character's body. Remove the yellow cap, hair, white towel, yellow shirt, navy shorts, sandals, and the wooden tray with its strap and goods. The character is bald and wears only a plain light-grey tight bodysuit covering the torso, upper arms and thighs. Bare forearms, hands, lower legs and bare feet. Arms keep the same carrying pose, hands slightly curled. Plain skin tone, same face and same overall silhouette as the original. Keep the exact same 16-bit pixel-art style, thin dark outline and chibi proportions as the reference. Output a single image, aspect ratio 5:4, containing a sprite sheet of 5 columns x 2 rows (10 equal cells), same cell positions, same walking poses and same camera angle as the reference. Row 1 = front view (5 walking frames), row 2 = back view (5 walking frames). Solid flat magenta #FF00FF background, no shadows, no text, no grid lines.
```
**Rapikan:** `python tools/prep_layer.py badan pria hasil.png --chroma FF00FF`

## 2. badan/wanita
**Acuan:** pemain_jalan.png (assets/pemain_jalan/)

```
Using the attached sprite sheet as the exact template (same 10 frames, same walking poses, same camera angle), redraw ONLY the character's body. Remove the yellow cap, hair, white towel, yellow shirt, navy shorts, sandals, and the wooden tray with its strap and goods. The character is bald and wears only a plain light-grey tight bodysuit covering the torso, upper arms and thighs. Bare forearms, hands, lower legs and bare feet. Arms keep the same carrying pose, hands slightly curled. Make it a feminine character: slightly softer face with longer eyelashes, but keep exactly the same height, width and silhouette as the original so clothes can be shared. Keep the exact same 16-bit pixel-art style, thin dark outline and chibi proportions as the reference. Output a single image, aspect ratio 5:4, containing a sprite sheet of 5 columns x 2 rows (10 equal cells), same cell positions, same walking poses and same camera angle as the reference. Row 1 = front view (5 walking frames), row 2 = back view (5 walking frames). Solid flat magenta #FF00FF background, no shadows, no text, no grid lines.
```
**Rapikan:** `python tools/prep_layer.py badan wanita hasil.png --chroma FF00FF`

## 3. baju/kaos
**Acuan:** pria.png (hasil badan pria)

```
Using the attached body sprite sheet as the exact template, draw ONLY a short-sleeve crew-neck t-shirt for all 10 frames, positioned exactly where it is worn on the body in each frame and following each frame's walking pose. Do not draw the body: skin, face and everything else must be solid magenta #FF00FF. Use a saturated vivid red color. Keep the exact same 16-bit pixel-art style, thin dark outline and chibi proportions as the reference. Output a single image, aspect ratio 5:4, containing a sprite sheet of 5 columns x 2 rows (10 equal cells), same cell positions, same walking poses and same camera angle as the reference. Row 1 = front view (5 walking frames), row 2 = back view (5 walking frames). Solid flat magenta #FF00FF background, no shadows, no text, no grid lines.
```
**Rapikan:** `python tools/prep_layer.py baju kaos hasil.png --chroma FF00FF`

## 4. RAMBUT PRIA: 3 gaya dalam 1 gambar
**Acuan:** `assets/karakter/acuan_pria_2x2.png` (sudah dibuatkan: sheet badan pria diulang 2x2)

```
Using the attached image as the exact template (it shows the same body sprite sheet repeated in 4 blocks), draw ONLY hair for the character, for all 10 frames of each block, positioned exactly on the head in each frame and following each frame's walking pose, with no hat. Draw a DIFFERENT hairstyle in each block: top-left block = a short black buzz-cut covering the whole head; top-right block = side-parted short black hair; bottom-left block = curly voluminous short dark-brown hair; bottom-right block = leave completely empty (solid magenta). Do not draw the body: skin, face and everything else must be solid magenta #FF00FF. Each hairstyle must be consistent across all of its 10 frames. Keep the exact same 16-bit pixel-art style, thin dark outline and chibi proportions as the reference. Output a single image, aspect ratio 5:4, made of FOUR equal blocks in a 2x2 arrangement (top-left, top-right, bottom-left, bottom-right), exactly like the reference. Each block is a sprite sheet of 5 columns x 2 rows (10 equal cells): row 1 = front view (5 walking frames), row 2 = back view (5 walking frames), same cell positions, same walking poses and same camera angle as the reference. Solid flat magenta #FF00FF background, no shadows, no text, no grid lines.
```
**Rapikan:** `python tools/prep_layer.py rambut cepak,belah,ikal hasil.png --chroma FF00FF --grid`

## 5. RAMBUT WANITA: 3 gaya dalam 1 gambar
**Acuan:** `assets/karakter/acuan_wanita_2x2.png` (sudah dibuatkan: sheet badan wanita diulang 2x2)

```
Using the attached image as the exact template (it shows the same body sprite sheet repeated in 4 blocks), draw ONLY hair for the character, for all 10 frames of each block, positioned exactly on the head in each frame and following each frame's walking pose, with no hat. Draw a DIFFERENT hairstyle in each block: top-left block = long black hair tied in a high ponytail (ponytail visible in the back view); top-right block = long straight black hair hanging down to the chest on both sides in the front view; bottom-left block = a chin-length black bob haircut with bangs; bottom-right block = leave completely empty (solid magenta). Do not draw the body: skin, face and everything else must be solid magenta #FF00FF. Each hairstyle must be consistent across all of its 10 frames. Keep the exact same 16-bit pixel-art style, thin dark outline and chibi proportions as the reference. Output a single image, aspect ratio 5:4, made of FOUR equal blocks in a 2x2 arrangement (top-left, top-right, bottom-left, bottom-right), exactly like the reference. Each block is a sprite sheet of 5 columns x 2 rows (10 equal cells): row 1 = front view (5 walking frames), row 2 = back view (5 walking frames), same cell positions, same walking poses and same camera angle as the reference. Solid flat magenta #FF00FF background, no shadows, no text, no grid lines.
```
**Rapikan:** `python tools/prep_layer.py rambut kuncir,panjang,bob hasil.png --chroma FF00FF --grid`

## 6. celana/pendek
**Acuan:** pria.png (hasil badan pria)

```
Using the attached body sprite sheet as the exact template, draw ONLY knee-length shorts for all 10 frames, positioned exactly where it is worn on the body in each frame and following each frame's walking pose. Do not draw the body: skin, face and everything else must be solid magenta #FF00FF. Use a saturated vivid blue color. Keep the exact same 16-bit pixel-art style, thin dark outline and chibi proportions as the reference. Output a single image, aspect ratio 5:4, containing a sprite sheet of 5 columns x 2 rows (10 equal cells), same cell positions, same walking poses and same camera angle as the reference. Row 1 = front view (5 walking frames), row 2 = back view (5 walking frames). Solid flat magenta #FF00FF background, no shadows, no text, no grid lines.
```
**Rapikan:** `python tools/prep_layer.py celana pendek hasil.png --chroma FF00FF`

## 7. sandal/jepit
**Acuan:** pria.png (hasil badan pria)

```
Using the attached body sprite sheet as the exact template, draw ONLY simple rubber flip-flop sandals for all 10 frames, positioned exactly where it is worn on the body in each frame and following each frame's walking pose. Do not draw the body: skin, face and everything else must be solid magenta #FF00FF. Use a saturated vivid orange color. Keep the exact same 16-bit pixel-art style, thin dark outline and chibi proportions as the reference. Output a single image, aspect ratio 5:4, containing a sprite sheet of 5 columns x 2 rows (10 equal cells), same cell positions, same walking poses and same camera angle as the reference. Row 1 = front view (5 walking frames), row 2 = back view (5 walking frames). Solid flat magenta #FF00FF background, no shadows, no text, no grid lines.
```
**Rapikan:** `python tools/prep_layer.py sandal jepit hasil.png --chroma FF00FF`

## 8. wadah/nampan
**Acuan:** pria.png (hasil badan pria)

```
Using the attached body sprite sheet as the exact template, draw ONLY a wooden vendor tray held in front of the waist with a strap over the shoulder, filled with water bottles, snacks and tissue packs for all 10 frames, positioned exactly where it is worn on the body in each frame and following each frame's walking pose. Do not draw the body: skin, face and everything else must be solid magenta #FF00FF. Use a saturated vivid natural wood color. Keep the exact same 16-bit pixel-art style, thin dark outline and chibi proportions as the reference. Output a single image, aspect ratio 5:4, containing a sprite sheet of 5 columns x 2 rows (10 equal cells), same cell positions, same walking poses and same camera angle as the reference. Row 1 = front view (5 walking frames), row 2 = back view (5 walking frames). Solid flat magenta #FF00FF background, no shadows, no text, no grid lines.
```
**Rapikan:** `python tools/prep_layer.py wadah nampan hasil.png --chroma FF00FF`

## 9. topi/baseball
**Acuan:** pria.png (hasil badan pria)

```
Using the attached body sprite sheet as the exact template, draw ONLY a baseball cap with a visible brim in the front view and the adjustment strap in the back view for all 10 frames, positioned exactly where it is worn on the body in each frame and following each frame's walking pose. Do not draw the body: skin, face and everything else must be solid magenta #FF00FF. Use a saturated vivid yellow color. Keep the exact same 16-bit pixel-art style, thin dark outline and chibi proportions as the reference. Output a single image, aspect ratio 5:4, containing a sprite sheet of 5 columns x 2 rows (10 equal cells), same cell positions, same walking poses and same camera angle as the reference. Row 1 = front view (5 walking frames), row 2 = back view (5 walking frames). Solid flat magenta #FF00FF background, no shadows, no text, no grid lines.
```
**Rapikan:** `python tools/prep_layer.py topi baseball hasil.png --chroma FF00FF`

## 10. baju/kemeja
**Acuan:** pria.png (hasil badan pria)

```
Using the attached body sprite sheet as the exact template, draw ONLY a short-sleeve collared button-up shirt for all 10 frames, positioned exactly where it is worn on the body in each frame and following each frame's walking pose. Do not draw the body: skin, face and everything else must be solid magenta #FF00FF. Use a saturated vivid blue color. Keep the exact same 16-bit pixel-art style, thin dark outline and chibi proportions as the reference. Output a single image, aspect ratio 5:4, containing a sprite sheet of 5 columns x 2 rows (10 equal cells), same cell positions, same walking poses and same camera angle as the reference. Row 1 = front view (5 walking frames), row 2 = back view (5 walking frames). Solid flat magenta #FF00FF background, no shadows, no text, no grid lines.
```
**Rapikan:** `python tools/prep_layer.py baju kemeja hasil.png --chroma FF00FF`

## 11. celana/panjang
**Acuan:** pria.png (hasil badan pria)

```
Using the attached body sprite sheet as the exact template, draw ONLY full-length trousers down to the ankles for all 10 frames, positioned exactly where it is worn on the body in each frame and following each frame's walking pose. Do not draw the body: skin, face and everything else must be solid magenta #FF00FF. Use a saturated vivid green color. Keep the exact same 16-bit pixel-art style, thin dark outline and chibi proportions as the reference. Output a single image, aspect ratio 5:4, containing a sprite sheet of 5 columns x 2 rows (10 equal cells), same cell positions, same walking poses and same camera angle as the reference. Row 1 = front view (5 walking frames), row 2 = back view (5 walking frames). Solid flat magenta #FF00FF background, no shadows, no text, no grid lines.
```
**Rapikan:** `python tools/prep_layer.py celana panjang hasil.png --chroma FF00FF`

## 12. topi/caping
**Acuan:** pria.png (hasil badan pria)

```
Using the attached body sprite sheet as the exact template, draw ONLY a conical woven bamboo farmer hat (caping) with a chin string for all 10 frames, positioned exactly where it is worn on the body in each frame and following each frame's walking pose. Do not draw the body: skin, face and everything else must be solid magenta #FF00FF. Use a saturated vivid straw yellow color. Keep the exact same 16-bit pixel-art style, thin dark outline and chibi proportions as the reference. Output a single image, aspect ratio 5:4, containing a sprite sheet of 5 columns x 2 rows (10 equal cells), same cell positions, same walking poses and same camera angle as the reference. Row 1 = front view (5 walking frames), row 2 = back view (5 walking frames). Solid flat magenta #FF00FF background, no shadows, no text, no grid lines.
```
**Rapikan:** `python tools/prep_layer.py topi caping hasil.png --chroma FF00FF`

## 13. topi/kupluk
**Acuan:** pria.png (hasil badan pria)

```
Using the attached body sprite sheet as the exact template, draw ONLY a knitted beanie hat with a small pom-pom for all 10 frames, positioned exactly where it is worn on the body in each frame and following each frame's walking pose. Do not draw the body: skin, face and everything else must be solid magenta #FF00FF. Use a saturated vivid red color. Keep the exact same 16-bit pixel-art style, thin dark outline and chibi proportions as the reference. Output a single image, aspect ratio 5:4, containing a sprite sheet of 5 columns x 2 rows (10 equal cells), same cell positions, same walking poses and same camera angle as the reference. Row 1 = front view (5 walking frames), row 2 = back view (5 walking frames). Solid flat magenta #FF00FF background, no shadows, no text, no grid lines.
```
**Rapikan:** `python tools/prep_layer.py topi kupluk hasil.png --chroma FF00FF`

## 14. baju/jaket
**Acuan:** pria.png (hasil badan pria)

```
Using the attached body sprite sheet as the exact template, draw ONLY a zip-up jacket with long sleeves and the collar up for all 10 frames, positioned exactly where it is worn on the body in each frame and following each frame's walking pose. Do not draw the body: skin, face and everything else must be solid magenta #FF00FF. Use a saturated vivid green color. Keep the exact same 16-bit pixel-art style, thin dark outline and chibi proportions as the reference. Output a single image, aspect ratio 5:4, containing a sprite sheet of 5 columns x 2 rows (10 equal cells), same cell positions, same walking poses and same camera angle as the reference. Row 1 = front view (5 walking frames), row 2 = back view (5 walking frames). Solid flat magenta #FF00FF background, no shadows, no text, no grid lines.
```
**Rapikan:** `python tools/prep_layer.py baju jaket hasil.png --chroma FF00FF`

## 15. celana/rok
**Acuan:** wanita.png (hasil badan wanita)

```
Using the attached body sprite sheet as the exact template, draw ONLY a knee-length A-line skirt for all 10 frames, positioned exactly where it is worn on the body in each frame and following each frame's walking pose. Do not draw the body: skin, face and everything else must be solid magenta #FF00FF. Use a saturated vivid purple color. Keep the exact same 16-bit pixel-art style, thin dark outline and chibi proportions as the reference. Output a single image, aspect ratio 5:4, containing a sprite sheet of 5 columns x 2 rows (10 equal cells), same cell positions, same walking poses and same camera angle as the reference. Row 1 = front view (5 walking frames), row 2 = back view (5 walking frames). Solid flat magenta #FF00FF background, no shadows, no text, no grid lines.
```
**Rapikan:** `python tools/prep_layer.py celana rok hasil.png --chroma FF00FF`

## 16. sandal/sepatu
**Acuan:** pria.png (hasil badan pria)

```
Using the attached body sprite sheet as the exact template, draw ONLY low-top sneakers with laces for all 10 frames, positioned exactly where it is worn on the body in each frame and following each frame's walking pose. Do not draw the body: skin, face and everything else must be solid magenta #FF00FF. Use a saturated vivid red color. Keep the exact same 16-bit pixel-art style, thin dark outline and chibi proportions as the reference. Output a single image, aspect ratio 5:4, containing a sprite sheet of 5 columns x 2 rows (10 equal cells), same cell positions, same walking poses and same camera angle as the reference. Row 1 = front view (5 walking frames), row 2 = back view (5 walking frames). Solid flat magenta #FF00FF background, no shadows, no text, no grid lines.
```
**Rapikan:** `python tools/prep_layer.py sandal sepatu hasil.png --chroma FF00FF`

## 17. wadah/keranjang
**Acuan:** pria.png (hasil badan pria)

```
Using the attached body sprite sheet as the exact template, draw ONLY a woven wicker basket held in front of the waist with a shoulder strap, filled with snacks for all 10 frames, positioned exactly where it is worn on the body in each frame and following each frame's walking pose. Do not draw the body: skin, face and everything else must be solid magenta #FF00FF. Use a saturated vivid natural wicker color. Keep the exact same 16-bit pixel-art style, thin dark outline and chibi proportions as the reference. Output a single image, aspect ratio 5:4, containing a sprite sheet of 5 columns x 2 rows (10 equal cells), same cell positions, same walking poses and same camera angle as the reference. Row 1 = front view (5 walking frames), row 2 = back view (5 walking frames). Solid flat magenta #FF00FF background, no shadows, no text, no grid lines.
```
**Rapikan:** `python tools/prep_layer.py wadah keranjang hasil.png --chroma FF00FF`

## 18. wadah/kotak
**Acuan:** pria.png (hasil badan pria)

```
Using the attached body sprite sheet as the exact template, draw ONLY a white styrofoam cooler box held in front of the waist with a shoulder strap for all 10 frames, positioned exactly where it is worn on the body in each frame and following each frame's walking pose. Do not draw the body: skin, face and everything else must be solid magenta #FF00FF. Use a saturated vivid white color. Keep the exact same 16-bit pixel-art style, thin dark outline and chibi proportions as the reference. Output a single image, aspect ratio 5:4, containing a sprite sheet of 5 columns x 2 rows (10 equal cells), same cell positions, same walking poses and same camera angle as the reference. Row 1 = front view (5 walking frames), row 2 = back view (5 walking frames). Solid flat magenta #FF00FF background, no shadows, no text, no grid lines.
```
**Rapikan:** `python tools/prep_layer.py wadah kotak hasil.png --chroma FF00FF`
