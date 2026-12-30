// Warna ulang sprite bangunan supaya satu aset bisa jadi banyak bangunan berbeda. Murni (tanpa DOM): bekerja pada
// array RGBA, jadi teruji di Node. Dinding krem dan atap genteng dikenali dari rona; bayangan/tekstur dipertahankan.
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

export function rgb2hsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = mx === r ? ((g - b) / d + (g < b ? 6 : 0)) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
export function hsl2rgb(h, s, l) {
  h = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}

// Palet. h = rona tujuan, s = kejenuhan tujuan, dl = tambahan terang, lm = pengali terang.
export const WALLS = {
  krem: null,
  putih: { h: 45, s: 0.1, dl: 0.1 }, hijau: { h: 95, s: 0.3 }, biru: { h: 200, s: 0.34 },
  kuning: { h: 48, s: 0.6 }, pink: { h: 352, s: 0.34 }, peach: { h: 18, s: 0.5 }, abu: { h: 40, s: 0.05, dl: -0.04 },
};
export const ROOFS = {
  terakota: null,
  abu: { h: 215, s: 0.1 }, coklat: { h: 28, s: 0.5, lm: 0.78 }, hijau: { h: 150, s: 0.3, lm: 0.85 }, biru: { h: 212, s: 0.4, lm: 0.9 },
};

const isRoof = (h, s, l) => (h <= 24 || h >= 345) && s > 0.4 && l > 0.2 && l < 0.65;
const isWall = (h, s, l) => h >= 22 && h <= 62 && s > 0.1 && s < 0.75 && l > 0.5;

// spec: { wall: nama WALLS, roof: nama ROOFS, hue: putar rona (derajat) untuk warna-warni non-abu }. Mengubah px di tempat.
export function recolor(px, spec = {}) {
  const w = spec.wall ? WALLS[spec.wall] : null, r = spec.roof ? ROOFS[spec.roof] : null, hue = spec.hue || 0;
  if (!w && !r && !hue) return px;
  for (let k = 0; k < px.length; k += 4) {
    if (px[k + 3] < 8) continue;
    let [h, s, l] = rgb2hsl(px[k], px[k + 1], px[k + 2]);
    let t = null;
    if (hue && s > 0.22) { h += hue; t = true; }
    else if (r && isRoof(h, s, l)) { h = r.h; s = r.s; l = clamp(l * (r.lm || 1) + (r.dl || 0)); t = true; }
    else if (w && isWall(h, s, l)) { h = w.h; s = w.s; l = clamp(l * (w.lm || 1) + (w.dl || 0)); t = true; }
    if (t) { const c = hsl2rgb(h, s, l); px[k] = c[0]; px[k + 1] = c[1]; px[k + 2] = c[2]; }
  }
  return px;
}
