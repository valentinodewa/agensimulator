// Peta Tier 1: sekitar Stasiun Wonokromo, Surabaya (interpretasi bergaya game, bukan salinan lapangan).
// Data dihasilkan oleh tools/gen_map.mjs dari OpenStreetMap (© OpenStreetMap contributors, ODbL).
// Grid i (kanan-bawah) x j (kiri-bawah). Sisi satu tile = 1 satuan (~7 m).
import * as D from "./map_data.js";

export const { COLS, ROWS, roads, zebras, buildings, props, zones, lanes, patrols, playerStart, alleySpawn, peronTarget } = D;

const TILE_OF = { t: "trotoar", r: "rumput", g: "gang", a: "aspal_polos", z: "zebra", w: "air", l: "rel", p: "genangan" };
// air dan rel digambar renderer secara prosedural (tanpa gambar), zebra dibalik arah.
export const ground = D.groundRows.map((row) => [...row].map((c) => ({ t: TILE_OF[c], f: c === "z" })));

export const zoneAt = (i, j) =>
  zones.find((z) => i >= z.i0 && i < z.i1 + 1 && j >= z.j0 && j < z.j1 + 1) || null;
export const isRestricted = (i, j) => !!zoneAt(i, j)?.restricted;
// Dekat gang belakang (tempat kabur/sembunyi): jarak ke persegi zona <= r tile
export function nearAlley(i, j, r = 3) {
  const z = zones.find((x) => x.id === "gang_belakang");
  const dx = Math.max(z.i0 - i, 0, i - (z.i1 + 1)), dy = Math.max(z.j0 - j, 0, j - (z.j1 + 1));
  return Math.hypot(dx, dy) <= r;
}

// Sel yang tidak bisa dilewati: bangunan, prop padat, dan air (jembatan = aspal, jadi tetap bisa dilewati)
const blocked = new Set();
const key = (i, j) => j * COLS + i;
for (const b of buildings) for (let j = b.j; j < b.j + (b.h ?? b.n); j++) for (let i = b.i; i < b.i + (b.w ?? b.n); i++) blocked.add(key(i, j));
for (const p of props) if (p.solid) blocked.add(key(p.i, p.j));
for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) if (ground[j][i].t === "air") blocked.add(key(i, j));

export function isBlocked(i, j) {
  const ci = Math.floor(i), cj = Math.floor(j);
  if (ci < 0 || cj < 0 || ci >= COLS || cj >= ROWS) return true;
  return blocked.has(key(ci, cj));
}

// Jalan yang melingkupi titik (i, j). axis "i" = jalan memanjang sepanjang i; a..b = rentang panjangnya.
export function roadAt(i, j) {
  for (const r of roads) {
    if (r.axis === "h" && j >= r.at && j < r.at + r.w && i >= r.a && i <= r.b + 1) return { axis: "i", lane: r.at, perp: j, a: r.a, b: r.b + 1 };
    if (r.axis === "v" && i >= r.at && i < r.at + r.w && j >= r.a && j <= r.b + 1) return { axis: "j", lane: r.at, perp: i, a: r.a, b: r.b + 1 };
  }
  return null;
}
