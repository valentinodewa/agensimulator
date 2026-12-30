"""Hapus latar magenta dan potong sheet aset jadi sprite.

Jalankan dari D:\\cbgame:  python tools/prep_assets.py
Masukan : data/asli/lembar_lama/*.jpeg (asli, tidak diubah; git-ignored)
Keluaran: D:\\cbgame\\assets\\<sheet>\\*.png + atlas JSON untuk sheet berbingkai
"""
import json
import shutil
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets"
SRC = ROOT / "data" / "asli" / "lembar_lama"
DOWN = 4      # skala mask untuk pelabelan
MERGE = 5     # dilasi (di skala DOWN) untuk menyatukan bagian satu sprite
MIN_AREA = 60 # piksel (skala DOWN) agar bukan noda

# nama sprite, urut baris-ke-baris (kiri-kanan, atas-bawah)
STATIC = {
    "bangunan": ["agen_pasar_induk", "kios_agen_cabang", "ruko", "warung", "pos_penertiban", "halte"],
    "jalan": ["aspal", "belokan", "perempatan_a", "perempatan_b", "dinding_gang"],
    "tile_props_hewan": ["tile_aspal_marka", "tile_trotoar", "tile_zebra", "tile_gang", "tile_rumput",
                         "tile_genangan", "pohon", "lampu", "bangku", "pagar", "gerbang",
                         "kucing", "anjing", "bebek"],
    "kendaraan": ["motor_depan", "angkot_depan", "mobil_depan", "motor_belakang", "angkot_belakang", "mobil_belakang"],
    "ikon_barang": ["air", "gorengan", "tisu", "koin", "hati", "stamina", "sirine", "hujan", "speaker"],
    "ikon_tombol": ["lari", "nego", "kotak", "tas", "peta", "menu", "jam", "bintang"],
    "stasiun": ["stasiun"],
    "warung_ramai": ["warung_ramai"],
}
# sheet animasi: (baris, kolom, nama baris)
FRAMES = {
    "pemain_jalan": (["depan_kiri", "belakang_kiri"], 5),
    "pemain_aksi": (["depan_kiri", "belakang_kiri"], 9),
    "pembeli_petugas": (["warga_depan", "warga_belakang", "ojol_depan", "ojol_belakang",
                         "anakkos_depan", "anakkos_belakang", "pekerja_depan", "pekerja_belakang",
                         "petugas_depan", "petugas_belakang"], 5),
}


def key_magenta(img: Image.Image, glow: bool = False, shadow: bool = False) -> Image.Image:
    a = np.asarray(img.convert("RGB")).astype(np.int16)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    bg = (r > 195) & (b > 195) & (g < 125) & (abs(r - b) < 60)
    # halo: piksel tepi yang masih kemerahan-ungu dan menempel bg
    near = np.asarray(Image.fromarray((bg * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))) > 0
    halo = near & ~bg & ((r - g) > 70) & ((b - g) > 70) & (r > 170) & (b > 170)
    if glow:  # glow merah-muda (sirine) bercampur dengan latar
        bg |= (r > 150) & (b > 90) & ((b - g) > 18) & ((r - g) > 25)
    alpha = np.where(bg | halo, 0, 255).astype(np.uint8)
    rgb = a.astype(np.uint8)
    if shadow:  # bayangan = magenta gelap bercampur hitam -> bayangan hitam semi-transparan
        sh = ~bg & ~halo & ((r - g) > 25) & ((b - g) > 25) & (abs(r - b) < 45) & (r < 200)
        alpha[sh] = 90
        rgb[sh] = (25, 20, 35)
    out = np.dstack([rgb, alpha])
    return Image.fromarray(out, "RGBA")


def components(alpha: np.ndarray, merge: int = MERGE):
    """Kotak (x0,y0,x1,y1) tiap sprite di koordinat asli."""
    small = Image.fromarray(alpha).resize((alpha.shape[1] // DOWN, alpha.shape[0] // DOWN), Image.BOX)
    m = (np.asarray(small) > 40).astype(np.uint8) * 255
    m = np.asarray(Image.fromarray(m).filter(ImageFilter.MaxFilter(merge * 2 + 1))) > 0
    h, w = m.shape
    seen = np.zeros_like(m, dtype=bool)
    boxes = []
    for sy in range(h):
        for sx in range(w):
            if not m[sy, sx] or seen[sy, sx]:
                continue
            q = deque([(sy, sx)])
            seen[sy, sx] = True
            ys, xs = [], []
            while q:
                y, x = q.popleft()
                ys.append(y); xs.append(x)
                for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    ny, nx = y + dy, x + dx
                    if 0 <= ny < h and 0 <= nx < w and m[ny, nx] and not seen[ny, nx]:
                        seen[ny, nx] = True
                        q.append((ny, nx))
            if len(ys) >= MIN_AREA:
                boxes.append((min(xs) * DOWN, min(ys) * DOWN, (max(xs) + 1) * DOWN, (max(ys) + 1) * DOWN))
    return boxes


def tight(img: Image.Image, box):
    x0, y0, x1, y1 = box
    crop = img.crop((x0, y0, x1, y1))
    bb = crop.getchannel("A").point(lambda v: 255 if v > 40 else 0).getbbox()
    return crop.crop(bb) if bb else crop


def runs(v, thr=3):
    on, out, st = v > thr, [], None
    for i, x in enumerate(on):
        if x and st is None:
            st = i
        if not x and st is not None:
            out.append((st, i)); st = None
    if st is not None:
        out.append((st, len(on)))
    return out


def grid_boxes(alpha, rows, cols):
    """Kotak tiap frame di sheet berbingkai: pisah baris lewat celah kosong, lalu kolom.
    Bila frame bersentuhan, potong di lembah proyeksi terdekat dari pembagian rata."""
    mask = alpha > 40
    bands = runs(mask.sum(1))
    if len(bands) != rows:
        return None
    boxes = []
    for y0, y1 in bands:
        proj = mask[y0:y1].sum(0)
        cr = runs(proj)
        if len(cr) == cols:
            cuts = [(a, b) for a, b in cr]
        else:
            x0, x1 = cr[0][0], cr[-1][1]
            step = (x1 - x0) / cols
            edges = [x0]
            for k in range(1, cols):
                c = int(x0 + step * k)
                lo, hi = int(c - step * 0.35), int(c + step * 0.35)
                edges.append(lo + int(np.argmin(proj[lo:hi])))
            edges.append(x1)
            cuts = list(zip(edges[:-1], edges[1:]))
        boxes += [(a, y0, b, y1) for a, b in cuts]
    return boxes


def drop_edge_slivers(crop: Image.Image) -> Image.Image:
    """Hapus potongan tipis di tepi kiri/kanan frame (sisa sprite tetangga)."""
    a = np.array(crop.getchannel("A"))
    if a.shape[1] < 2 * DOWN:
        return crop
    for x0, y0, x1, y1 in components(a, 1):
        thin = (x1 - x0) < 6 * DOWN
        if thin and (x0 <= DOWN or x1 >= a.shape[1] - DOWN):
            a[y0:y1, x0:x1] = 0
    out = crop.copy()
    out.putalpha(Image.fromarray(a))
    return out


def order_grid(boxes, rows):
    """Urut ke `rows` baris berdasarkan titik tengah y, tiap baris kiri-ke-kanan."""
    boxes = sorted(boxes, key=lambda b: (b[1] + b[3]) / 2)
    per = len(boxes) // rows
    out = []
    for r in range(rows):
        row = boxes[r * per:(r + 1) * per]
        out += sorted(row, key=lambda b: b[0])
    return out


def order_free(boxes):
    """Baris dikelompokkan oleh tumpang-tindih y, lalu kiri-ke-kanan."""
    boxes = sorted(boxes, key=lambda b: b[1])
    rows, cur = [], [boxes[0]]
    for b in boxes[1:]:
        if b[1] < max(c[3] for c in cur) - (b[3] - b[1]) * 0.5 or b[1] < sum((c[1] + c[3]) / 2 for c in cur) / len(cur):
            cur.append(b)
        else:
            rows.append(cur); cur = [b]
    rows.append(cur)
    return [b for r in rows for b in sorted(r, key=lambda b: b[0])]


def derive_aspal_polos():
    """Aspal tanpa marka (untuk tengah perempatan) dari jalan/aspal.png."""
    src = Image.open(OUT / "jalan" / "aspal.png").convert("RGBA")
    a = np.array(src).astype(np.int16)
    r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    dark = (al > 200) & (r < 110) & (g < 110) & (b < 120) & (abs(r - b) < 30)
    base = np.median(a[dark][:, :3], axis=0).astype(np.int16)
    white = (al > 200) & (np.minimum(np.minimum(r, g), b) > 150)
    yellow = (al > 200) & (r > 170) & (g > 110) & (b < 110)
    mark = np.asarray(Image.fromarray(((white | yellow) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))) > 0
    rng = np.random.default_rng(7)
    noise = rng.integers(-6, 7, size=a.shape[:2])[..., None]
    a[mark, :3] = np.clip(base + noise[mark], 0, 255)
    Image.fromarray(a.astype(np.uint8), "RGBA").save(OUT / "jalan" / "aspal_polos.png")


def main():
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir()
    # logo: latar krem, tidak di-key
    (OUT / "logo").mkdir()
    Image.open(SRC / "logo.jpeg").convert("RGB").save(OUT / "logo" / "logo.png")

    report = {}
    for sheet in list(STATIC) + list(FRAMES):
        img = key_magenta(Image.open(SRC / f"{sheet}.jpeg"), glow=(sheet == "ikon_barang"), shadow=(sheet not in FRAMES))
        alpha = np.asarray(img.getchannel("A"))
        want = len(FRAMES[sheet][0]) * FRAMES[sheet][1] if sheet in FRAMES else len(STATIC[sheet])
        boxes = grid_boxes(alpha, len(FRAMES[sheet][0]), FRAMES[sheet][1]) if sheet in FRAMES else None
        for merge in (() if boxes else (1, 2, 3, 4, 5, 6, 8)):  # dilasi terkecil yang menghasilkan jumlah sprite yang benar
            boxes = components(alpha, merge)
            if len(boxes) == want:
                break
        d = OUT / sheet
        d.mkdir()
        if sheet in FRAMES:
            names, cols = FRAMES[sheet]
            want = len(names) * cols
            if not boxes or len(boxes) != want:
                report[sheet] = f"GAGAL: {len(boxes or [])} sprite terdeteksi, harapan {want}"
                continue
            crops = []
            for b in boxes:
                c = tight(img, b)
                crops.append(tight(drop_edge_slivers(c), (0, 0, *c.size)))
            cw = max(c.width for c in crops); ch = max(c.height for c in crops)
            atlas = Image.new("RGBA", (cw * cols, ch * len(names)), (0, 0, 0, 0))
            meta = {"frame": [cw, ch], "cols": cols, "rows": names, "anchor": "bottom-center"}
            for i, c in enumerate(crops):
                r, k = divmod(i, cols)
                atlas.paste(c, (k * cw + (cw - c.width) // 2, r * ch + (ch - c.height)), c)
            atlas.save(d / f"{sheet}.png")
            (d / f"{sheet}.json").write_text(json.dumps(meta, indent=1, ensure_ascii=False), encoding="utf-8")
            report[sheet] = f"ok: {len(crops)} frame {cw}x{ch}"
        else:
            names = STATIC[sheet]
            if len(boxes) != len(names):
                report[sheet] = f"GAGAL: {len(boxes)} sprite terdeteksi, harapan {len(names)}"
                continue
            boxes = [boxes[0]] if len(names) == 1 else order_free(boxes)
            for n, b in zip(names, boxes):
                tight(img, b).save(d / f"{n}.png")
            report[sheet] = f"ok: {len(names)} sprite"
    derive_aspal_polos()
    for k, v in report.items():
        print(f"{k:22} {v}")


if __name__ == "__main__":
    main()
