"""Bangunan & baliho baru dari data/asli/{bangunan_baru,baliho}/*.jpeg (latar magenta) -> assets/.
Hasil: PNG transparan, tanpa bayangan magenta, kabel listrik tipis dibuang.
Baliho: bidang hijau #00FF00 dicari -> 4 sudut disimpan di assets/baliho/baliho.json (koordinat piksel PNG).
Jalankan: python tools/prep_bangunan_baru.py"""
import json, os, sys
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "data", "asli")
TW = 128
# nama: (sisi footprint n, lebar di dunia = n * TW)
BANGUNAN = {"rumah_kampung": 2, "rumah_modern": 3, "rumah_petak": 4, "bengkel": 3, "gudang": 4, "warung_kopi": 3,
            "musala": 3, "ruko_apotek": 3, "ruko_laundry": 3, "pangkas": 2, "minimart": 3, "ruko_bakso": 3}
# baliho: lebar di dunia (px)
BALIHO = {"baliho_tiang": 230, "baliho_dua_tiang": 300, "baliho_potret": 130, "baliho_atap": 300, "baliho_halte": 150}
SCALE = 2  # simpan 2x lebar dunia supaya tajam di layar padat


def largest(alpha, d=8):
    """Pertahankan komponen terhubung terbesar (dihitung di resolusi turun d kali)."""
    from collections import deque
    sm = np.asarray(Image.fromarray(alpha).resize((alpha.shape[1] // d, alpha.shape[0] // d), Image.BOX)) > 20
    seen = np.zeros_like(sm); best = []
    for y in range(sm.shape[0]):
        for x in range(sm.shape[1]):
            if sm[y, x] and not seen[y, x]:
                q = deque([(y, x)]); seen[y, x] = True; cur = []
                while q:
                    cy, cx = q.popleft(); cur.append((cy, cx))
                    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        ny, nx = cy + dy, cx + dx
                        if 0 <= ny < sm.shape[0] and 0 <= nx < sm.shape[1] and sm[ny, nx] and not seen[ny, nx]:
                            seen[ny, nx] = True; q.append((ny, nx))
                if len(cur) > len(best): best = cur
    keep = np.zeros_like(sm)
    for y, x in best: keep[y, x] = True
    keep = np.asarray(Image.fromarray((keep * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)).resize((alpha.shape[1], alpha.shape[0]), Image.NEAREST)) > 0
    return np.where(keep, alpha, 0).astype(np.uint8)


def key(img):
    a = np.asarray(img.convert("RGB")).astype(np.int16)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mag = (r - g > 55) & (b - g > 55) & (abs(r - b) < 80) & (r > 90)   # magenta terang + bayangannya
    alpha = np.where(mag, 0, 255).astype(np.uint8)
    im = Image.fromarray(alpha)
    # buang garis tipis (kabel): buka dengan kernel besar, lalu potong ke hasilnya
    op = im.filter(ImageFilter.MinFilter(9)).filter(ImageFilter.MaxFilter(9))
    alpha = np.minimum(np.asarray(op), alpha)
    # komponen terbesar saja
    alpha = largest(alpha)
    # tepi halus: perkecil 1px
    alpha = np.asarray(Image.fromarray(alpha).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.6)))
    return Image.fromarray(np.dstack([a.astype(np.uint8), alpha]), "RGBA")


def tight(im):
    bb = im.getchannel("A").point(lambda v: 255 if v > 40 else 0).getbbox()
    return im.crop(bb), bb


def face_quad(rgba):
    """Sudut bidang hijau (kiri-atas, kanan-atas, kanan-bawah, kiri-bawah)."""
    a = np.asarray(rgba.convert("RGB")).astype(np.int16)
    m = (a[..., 1] > 190) & (a[..., 0] < 110) & (a[..., 2] < 110)
    ys, xs = np.nonzero(m)
    if len(xs) < 500:
        return None
    pts = np.stack([xs, ys], 1).astype(float)
    s, d = pts[:, 0] + pts[:, 1], pts[:, 0] - pts[:, 1]
    tl, br = pts[np.argmin(s)], pts[np.argmax(s)]
    tr, bl = pts[np.argmax(d)], pts[np.argmin(d)]
    return [tl.tolist(), tr.tolist(), br.tolist(), bl.tolist()], m


def main():
    out_b = os.path.join(ROOT, "assets", "bangunan"); os.makedirs(out_b, exist_ok=True)
    out_l = os.path.join(ROOT, "assets", "baliho"); os.makedirs(out_l, exist_ok=True)
    for name, n in BANGUNAN.items():
        im = Image.open(os.path.join(SRC, "bangunan_baru", name + ".jpeg"))
        c, _ = tight(key(im))
        w = n * TW * SCALE
        c = c.resize((w, round(c.height * w / c.width)), Image.LANCZOS)
        c.save(os.path.join(out_b, name + ".png"), optimize=True)
        print(name, c.size)
    quads = {}
    for name, ww in BALIHO.items():
        im = Image.open(os.path.join(SRC, "baliho", name + ".jpeg")).convert("RGB")
        fq = face_quad(im)
        rgba = key(im)
        # hijau tidak boleh ikut terpotong
        c, bb = tight(rgba)
        quad = [[x - bb[0], y - bb[1]] for x, y in fq[0]]
        k = ww * SCALE / c.width
        c = c.resize((round(c.width * k), round(c.height * k)), Image.LANCZOS)
        quads[name] = {"w": c.width, "h": c.height, "quad": [[round(x * k, 1), round(y * k, 1)] for x, y in quad]}
        # bidang hijau diganti abu polos supaya tak ada sisa hijau saat slot kosong
        a = np.asarray(c).copy()
        g = (a[..., 1] > 150) & (a[..., 0] < 140) & (a[..., 2] < 140) & (a[..., 3] > 0)
        a[g, :3] = (150, 154, 158)
        Image.fromarray(a, "RGBA").save(os.path.join(out_l, name + ".png"), optimize=True)
        print(name, c.size, quads[name]["quad"])
    with open(os.path.join(out_l, "baliho.json"), "w") as f:
        json.dump(quads, f, indent=1)


if __name__ == "__main__":
    main()
