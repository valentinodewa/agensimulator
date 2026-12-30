"""Siapkan lapisan karakter dari hasil Nano Banana: hapus latar, samakan ukuran, cek kerapian.

  python tools/prep_layer.py badan pria  hasil.png
  python tools/prep_layer.py baju  kaos  hasil.png [--chroma FF00FF]
  python tools/prep_layer.py rambut cepak,belah,ikal hasil.png --chroma FF00FF --grid   (satu gambar 2x2 blok, tiap blok = satu gaya)

Hasil disimpan ke assets/karakter/<bagian>/<id>.png (1395x1142, 5 kolom x 2 baris, tiap frame 279x571).
Bila latar bukan transparan, beri --chroma (warna latar hex, mis. FF00FF) atau biarkan: sudut gambar dipakai sebagai warna latar.
"""
import sys, os
import numpy as np
from PIL import Image

W, H, COLS, ROWS = 1395, 1142, 5, 2
FW, FH = W // COLS, H // ROWS
PARTS = {"badan", "sandal", "celana", "baju", "topi", "rambut", "wadah"}
root = os.path.join(os.path.dirname(__file__), "..", "assets", "karakter")

def key_out(im, chroma):
    a = np.array(im).astype(int)
    if chroma is None:
        corners = [a[0, 0], a[0, -1], a[-1, 0], a[-1, -1]]
        if all(c[3] < 16 for c in corners):
            return im                                  # sudah transparan
        chroma = tuple(corners[0][:3])
    dist = np.abs(a[..., :3] - np.array(chroma)).sum(-1)
    a[..., 3] = np.where(dist < 60, 0, a[..., 3])      # hapus latar
    edge = (dist >= 60) & (dist < 140)                 # tepi: kurangi limpahan warna latar
    a[..., 3] = np.where(edge, np.minimum(a[..., 3], (dist - 60) * 255 // 80), a[..., 3])
    return Image.fromarray(a.astype("uint8"), "RGBA")

def cell_boxes(arr):
    out = []
    for r in range(ROWS):
        for c in range(COLS):
            sub = arr[r * FH:(r + 1) * FH, c * FW:(c + 1) * FW, 3] > 16
            ys, xs = np.where(sub)
            out.append(None if not len(ys) else (xs.min(), ys.min(), xs.max(), ys.max()))
    return out

def process(im, part, ident):
    """im: RGBA tepat W x H, latar sudah dihapus. Simpan dan periksa; kembalikan daftar peringatan."""
    arr = np.array(im)
    boxes, warns = cell_boxes(arr), []
    for k, b in enumerate(boxes):
        if b is None:
            warns.append(f"baris {k // COLS + 1} kolom {k % COLS + 1}: kosong")
    if part != "badan":
        body = None
        for g in ("pria", "wanita"):
            p = os.path.join(root, "badan", g + ".png")
            if os.path.exists(p):
                body = cell_boxes(np.array(Image.open(p).convert("RGBA"))); break
        if body:
            for k, (b, bb) in enumerate(zip(boxes, body)):
                name = f"baris {k // COLS + 1} kolom {k % COLS + 1}"
                if not (b and bb): continue
                if b[2] < bb[0] or b[0] > bb[2] or b[3] < bb[1] or b[1] > bb[3]:
                    warns.append(f"{name}: tidak menumpuk dengan badan (posisi meleset)")
                elif b[0] < bb[0] - 40 or b[2] > bb[2] + 40 or b[1] < bb[1] - 40 or b[3] > bb[3] + 40:
                    warns.append(f"{name}: keluar jauh dari siluet badan (ukuran/posisi tidak pas)")
    out = os.path.join(root, part, ident + ".png")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    im.save(out)
    print("Tersimpan:", os.path.normpath(out))
    print("Peringatan:" if warns else "Rapi: 10 frame terisi dan di dalam batas.")
    for w in warns: print(" -", w)

def main():
    args = [x for x in sys.argv[1:] if not x.startswith("--")]
    chroma = None
    if "--chroma" in sys.argv:
        h = sys.argv[sys.argv.index("--chroma") + 1]
        chroma = tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)); args.remove(h)
    grid = "--grid" in sys.argv
    # --grid: satu gambar berisi 2x2 blok sheet; ID dipisah koma, urutan blok: kiri-atas, kanan-atas, kiri-bawah, kanan-bawah
    if len(args) != 3 or args[0] not in PARTS:
        sys.exit(__doc__)
    part, ident, src = args
    im = key_out(Image.open(src).convert("RGBA"), chroma)
    n = 2 if grid else 1
    if abs(im.width / im.height - W / H) > 0.05:
        sys.exit(f"Rasio gambar {im.width}x{im.height} tidak sama dengan template ({W}x{H}). Minta ulang dengan rasio 5:4.")
    im = im.resize((W * n, H * n), Image.LANCZOS)
    if not grid:
        return process(im, part, ident)
    ids = ident.split(",")
    for k, name in enumerate(ids):
        x, y = (k % 2) * W, (k // 2) * H
        print(f"--- blok {k + 1}: {name}")
        process(im.crop((x, y, x + W, y + H)), part, name)

main()
