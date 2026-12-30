"""Buat gambar acuan 2x2 dari sheet badan, untuk membuat beberapa gaya sekaligus dalam satu gambar.
  python tools/make_ref.py pria      -> assets/karakter/acuan_pria_2x2.png
"""
import sys, os
from PIL import Image
g = sys.argv[1] if len(sys.argv) > 1 else sys.exit(__doc__)
root = os.path.join(os.path.dirname(__file__), "..", "assets", "karakter")
b = Image.open(os.path.join(root, "badan", g + ".png")).convert("RGBA")
bg = Image.new("RGBA", (b.width * 2, b.height * 2), (255, 0, 255, 255))
for x in (0, 1):
    for y in (0, 1):
        bg.alpha_composite(b, (x * b.width, y * b.height))
out = os.path.join(root, f"acuan_{g}_2x2.png"); bg.save(out); print("Tersimpan:", os.path.normpath(out))
