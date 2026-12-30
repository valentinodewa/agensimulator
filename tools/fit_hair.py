"""Pasang rambut hasil Nano Banana ke kepala badan: AI sering menggambar rambut terlalu besar dan melenceng.
Alat ini memotong tiap frame, membuang sisa kulit/garis wajah yang ikut tergambar, mengecilkan, lalu meletakkan tepat di kepala badan.

  python tools/fit_hair.py hasil.jpeg cepak,belah,ikal [--scale 0.72] [--adj id=dx,dy,skala,klip ...]
  --adj: koreksi per gaya (piksel frame; skala pengali; klip = tinggi maksimum rambut, buang sisanya). Contoh: --adj kuncir=-6,-6,1.06 --adj ikal=0,0,1,150
Format hasil: gambar 2x2 blok (lihat docs/prompt/PROMPT_KARAKTER.md), latar magenta #FF00FF.
"""
import sys, os
import numpy as np
from PIL import Image, ImageFilter

FW, FH, COLS = 279, 571, 5
root = os.path.join(os.path.dirname(__file__), "..", "assets", "karakter")

def key(im):
    a = np.array(im.convert("RGBA")).astype(int)
    d = np.abs(a[..., :3] - np.array((255, 0, 255))).sum(-1)
    a[..., 3] = np.where(d < 90, 0, 255)
    return a

def drop_skin(a):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mx, mn = np.maximum(np.maximum(r, g), b), np.minimum(np.minimum(r, g), b)
    magenta = ((r > g + 30) & (b > g + 30)) | ((r > 150) & (b > 90) & (g < 120) & (b > g + 20))         # sisa latar magenta/tepi kulit bercampur latar
    skin = magenta | (r > g) & (g >= b - 10) & (mx > 150) & ((mx - mn) > 40) & (r - g > 15)
    a[..., 3] = np.where(skin, 0, a[..., 3])
    return a

def opening(alpha, k=5):
    im = Image.fromarray((alpha > 0).astype("uint8") * 255)
    return np.array(im.filter(ImageFilter.MinFilter(k)).filter(ImageFilter.MaxFilter(k))) > 0

def runs_of(mask_cols, minw=20):
    out, s = [], None
    for x, v in enumerate(mask_cols):
        if v and s is None: s = x
        if not v and s is not None: out.append((s, x - 1)); s = None
    if s is not None: out.append((s, len(mask_cols) - 1))
    return [r for r in out if r[1] - r[0] > minw]

def split5(rs, lo, hi):
    if len(rs) == 5: return rs
    step = (hi - lo) / 5
    return [(int(lo + i * step), int(lo + (i + 1) * step) - 1) for i in range(5)]

def head_ref(body, r, c):
    f = body[r * FH:(r + 1) * FH, c * FW:(c + 1) * FW, 3] > 16
    top = int(np.where(f.any(1))[0].min())
    xs = np.where(f[top:top + 130].any(0))[0]
    return top, (xs.min() + xs.max()) / 2

def main():
    args = [x for x in sys.argv[1:] if not x.startswith("--")]
    scale = 0.72
    if "--scale" in sys.argv: scale = float(sys.argv[sys.argv.index("--scale") + 1]); args.remove(str(sys.argv[sys.argv.index("--scale") + 1]))
    adj = {}
    for i, x in enumerate(sys.argv):
        if x == "--adj":
            k, v = sys.argv[i + 1].split("="); p = [float(t) for t in v.split(",")]
            adj[k] = (p + [0, 0, 1, 0][len(p):])[:4]; args.remove(sys.argv[i + 1])
    if len(args) != 2: sys.exit(__doc__)
    src, ids = args[0], args[1].split(",")
    gender = "pria" if os.path.exists(os.path.join(root, "rambut")) and ids[0] in ("cepak", "belah", "ikal") else "wanita"
    body = np.array(Image.open(os.path.join(root, "badan", gender + ".png")).convert("RGBA"))
    a = drop_skin(key(Image.open(src)))
    H, W = a.shape[:2]
    a[..., 3] = np.where(opening(a[..., 3]), a[..., 3], 0)
    rows = runs_of((a[..., 3] > 0).any(1), minw=40)      # pita baris dipisah oleh baris kosong, bukan garis tetap
    if len(rows) != 4: sys.exit(f"Terdeteksi {len(rows)} pita baris (harus 4): gambar tidak sesuai tata letak 2x2.")
    bands = [a[y0:y1 + 1] for y0, y1 in rows]
    sheets = [Image.new("RGBA", (FW * COLS, FH * 2), (0, 0, 0, 0)) for _ in ids]
    layout = [(0, 0, 0), (1, 0, 1), (2, 1, 0), (3, 1, 1)]   # band -> (baris sheet, blok)
    for band_i, row, _ in layout:
        pass
    for style in range(len(ids)):
        bx, by = style % 2, style // 2           # blok kolom, blok baris
        for row in (0, 1):                       # 0 depan, 1 belakang
            band = bands[by * 2 + row]
            cols = (band[..., 3] > 0).any(0)
            rs = runs_of(cols)
            half = W // 2
            mine = [r for r in rs if (r[0] + r[1]) / 2 >= half] if bx else [r for r in rs if (r[0] + r[1]) / 2 < half]
            mine = split5(mine, half * bx, half * (bx + 1))
            for c, (x0, x1) in enumerate(mine):
                f = band[:, max(0, x0 - 4):x1 + 5]
                m = f[..., 3] > 0
                if not m.any(): print("kosong:", ids[style], row, c); continue
                rowc = m.sum(1); good = np.where(rowc >= 20)[0]          # abaikan bintik liar di atas rambut
                if not len(good): print("kosong:", ids[style], row, c); continue
                m[:good.min()] = False; f = f.copy(); f[:good.min(), :, 3] = 0
                ys, xs = np.where(m); y0, y1, xa, xb = ys.min(), ys.max(), xs.min(), xs.max()
                crop = Image.fromarray(f[y0:y1 + 1, xa:xb + 1].astype("uint8"), "RGBA")
                dx, dy, sk, clip = adj.get(ids[style], (0, 0, 1, 0))
                s = scale * sk * FW / (W / 10)
                crop = crop.resize((max(1, round(crop.width * s)), max(1, round(crop.height * s))), Image.LANCZOS)
                if clip and crop.height > clip: crop = crop.crop((0, 0, crop.width, int(clip)))
                top_rows = np.array(crop)[: max(1, int(crop.height * 0.25)), :, 3] > 40
                cx = np.where(top_rows.any(0))[0]
                center = (cx.min() + cx.max()) / 2 if len(cx) else crop.width / 2
                htop, hcx = head_ref(body, row, c)
                px, py = round(c * FW + hcx - center + dx), round(row * FH + htop - 3 + dy)
                sheets[style].alpha_composite(crop, (max(px, 0), max(py, 0))) if px >= 0 and py >= 0 else sheets[style].paste(crop, (px, py), crop)
    for im, i in zip(sheets, ids):
        out = os.path.join(root, "rambut", i + ".png"); im.save(out); print("Tersimpan:", os.path.normpath(out))

main()
