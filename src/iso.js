// Proyeksi isometrik 2:1. Sumbu grid: i ke kanan-bawah, j ke kiri-bawah.
export const TW = 128; // lebar belah ketupat satu tile (px dunia)
export const TH = 64;

export function project(i, j) {
  return { x: (i - j) * TW / 2, y: (i + j) * TH / 2 };
}

// Arah layar (x kanan, y bawah, tiap -1..1) -> arah grid satuan.
// Layar atas-kanan = -j, layar bawah-kanan = +i, dst. (sumbu grid jatuh di diagonal layar)
export function screenDirToGrid(x, y) {
  const di = x + y;
  const dj = y - x;
  const len = Math.hypot(di, dj);
  return len ? { di: di / len, dj: dj / len } : { di: 0, dj: 0 };
}
