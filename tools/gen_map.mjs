// Generator peta Tier 1: "Wonokromo versi game" dari data OpenStreetMap (data/wonokromo_osm.json).
//   node tools/gen_map.mjs      ->  src/map_data.js
//
// Yang DIAMBIL dari OSM: kerapatan dan ukuran bangunan (jadi tahu mana kampung padat, ruko, pasar, gedung),
// arah rel dan jalan (peta diputar 38 derajat supaya rel dan Jl. Stasiun lurus mengikuti sumbu grid),
// dan letak relatif sungai, jembatan, pasar, stasiun, lapangan.
// Yang DISUSUN sendiri: jalan diluruskan, jarak diregangkan, bangunan memakai varian aset game (src/buildings.js).
// Jadi "serupa, bukan sama persis".
//
// Data © OpenStreetMap contributors (ODbL) - lihat kredit di layar Home.
import fs from "node:fs";
import { CATALOG } from "../src/buildings.js";

const COLS = 96, ROWS = 84, M = 7;                       // 7 m per tile
const osm = JSON.parse(fs.readFileSync("data/wonokromo_osm.json", "utf8"));

// ───────── proyeksi OSM -> tile ─────────
const lat0 = -7.3019281, lon0 = 112.7390947, mLat = 110574, mLon = 111320 * Math.cos(lat0 * Math.PI / 180);
const B = 128 * Math.PI / 180, cu = [Math.sin(B), -Math.cos(B)], cv = [-cu[1], cu[0]];  // sumbu u (SE) dan v (SW)
const GAP = 30;                                           // jarak jalan-stasiun-rel diregangkan 30 m (sprite stasiun lebih besar dari aslinya)
function toTile(p) {
  const x = (p.lon - lon0) * mLon, y = -(p.lat - lat0) * mLat;
  let u = x * cu[0] + y * cu[1]; const v = x * cv[0] + y * cv[1];
  if (u > -15) u += GAP;
  return [(u + 300) / M, (v + 290) / M];
}

// ───────── raster bangunan OSM: kerapatan, luas (m2), jenis ─────────
const SUB = 3;
const cov = Array.from({ length: ROWS }, () => new Float32Array(COLS));
const area = Array.from({ length: ROWS }, () => new Float32Array(COLS));
const kind = Array.from({ length: ROWS }, () => Array(COLS).fill(""));
const CIVIC = new Set(["school", "hospital", "clinic", "government_office", "university", "kindergarten", "bank", "office", "police", "post_office", "village_office", "community_group_office", "mosque", "church"]);
for (const e of osm.elements) {
  if (!e.tags?.building || !e.geometry) continue;
  const poly = e.geometry.map(toTile);
  let a2 = 0; for (let a = 0, b = poly.length - 1; a < poly.length; b = a++) a2 += poly[b][0] * poly[a][1] - poly[a][0] * poly[b][1];
  const m2 = Math.abs(a2 / 2) * M * M, k = e.tags.building === "marketplace" ? "market" : CIVIC.has(e.tags.building) ? "civic" : "";
  const xs = poly.map((q) => q[0]), ys = poly.map((q) => q[1]);
  const x0 = Math.max(0, Math.floor(Math.min(...xs))), x1 = Math.min(COLS - 1, Math.floor(Math.max(...xs)));
  const y0 = Math.max(0, Math.floor(Math.min(...ys))), y1 = Math.min(ROWS - 1, Math.floor(Math.max(...ys)));
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
    let hit = 0;
    for (let sj = 0; sj < SUB; sj++) for (let si = 0; si < SUB; si++) {
      const px = i + (si + 0.5) / SUB, py = j + (sj + 0.5) / SUB;
      let inside = false;
      for (let a = 0, b = poly.length - 1; a < poly.length; b = a++) {
        const [ax, ay] = poly[a], [bx, by] = poly[b];
        if ((ay > py) !== (by > py) && px < ((bx - ax) * (py - ay)) / (by - ay) + ax) inside = !inside;
      }
      if (inside) hit++;
    }
    if (!hit) continue;
    cov[j][i] = Math.min(1, cov[j][i] + hit / (SUB * SUB));
    if (m2 > area[j][i]) area[j][i] = m2;
    if (k && (!kind[j][i] || k === "market")) kind[j][i] = k;
  }
}
const covAt = (i, j) => (i < 0 || j < 0 || i >= COLS || j >= ROWS ? 0 : cov[j][i]);
const covAvg = (i, j, r = 1) => { let s = 0, n = 0; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { s += covAt(i + a, j + b); n++; } return s / n; };

// ───────── rancangan jalan (lurus) ─────────
// axis "v": memanjang sepanjang j, menempati kolom [at, at+w); axis "h": memanjang sepanjang i, menempati baris [at, at+w).
const roads = [
  { id: "stasiun", name: "Jl. Stasiun Wonokromo", axis: "v", at: 38, w: 4, a: 0,  b: 83, wl: 9, wr: 22 },
  { id: "jagir",   name: "Jl. Jagir Wonokromo",   axis: "h", at: 18, w: 4, a: 0,  b: 95, wl: 1.2, wr: 1.2 },
  { id: "utara",   name: "Jl. Ngagel Utara",      axis: "h", at: 0,  w: 2, a: 0,  b: 95, wl: 0.8, wr: 0.8 },
  { id: "gunung",  name: "Jl. Gunung Sari",       axis: "v", at: 8,  w: 2, a: 0,  b: 83, wl: 1,   wr: 1 },
  { id: "pasar",   name: "Jl. Pasar Wonokromo",   axis: "h", at: 47, w: 2, a: 8,  b: 95, wl: 1.5, wr: 1.5 },
  { id: "kampung", name: "Jl. Pulo Wonokromo",    axis: "h", at: 32, w: 2, a: 10, b: 37, wl: 1.2, wr: 1.2 },
  { id: "timur",   name: "Jl. Timur",             axis: "v", at: 70, w: 2, a: 22, b: 83, wl: 0.8, wr: 0.8 },
  { id: "selatan", name: "Jl. Wonokromo Selatan", axis: "h", at: 72, w: 2, a: 0,  b: 95, wl: 1,   wr: 1 },
];
const zebras = [ // melintang di atas jalan vertikal; len = lebar jalan
  { i: 38, j: 30, len: 4 }, { i: 38, j: 52, len: 4 }, { i: 38, j: 25, len: 4 }, { i: 38, j: 66, len: 4 }, { i: 8, j: 45, len: 2 },
];
const RIVER = { j0: 6, j1: 14 };                          // Kali Jagir/Kali Mas, melintang di sisi utara (9 baris)
const RAILS = [{ i0: 51, i1: 53 }, { i0: 56, i1: 57 }];   // dua jalur rel (diluruskan sejajar Jl. Stasiun)
const PLATFORMS = [{ i0: 49, i1: 50, j0: 26, j1: 58 }, { i0: 54, i1: 55, j0: 30, j1: 52 }];   // peron utama dan peron pulau
const gangs = [
  { i: 22, j: 22, w: 2, h: 25 },                          // gang belakang (zona gang_belakang)
  { i: 10, j: 58, w: 26, h: 2 }, { i: 60, j: 59, w: 9, h: 2 }, { i: 62, j: 30, w: 2, h: 16 }, { i: 24, j: 63, w: 2, h: 8 },
  { i: 16, j: 36, w: 2, h: 10 }, { i: 30, j: 22, w: 2, h: 9 },
];
const specials = [ // bangunan khas (id harus sama dengan data.js / main.js)
  { id: "stasiun",          sprite: "stasiun",          i: 43, j: 38, n: 6 },
  { id: "pos_penertiban",   sprite: "pos_penertiban",   i: 44, j: 24, n: 4 },
  { id: "halte",            sprite: "halte",            i: 33, j: 28, n: 3 },
  { id: "halte_b",          sprite: "halte",            i: 44, j: 61, n: 3 },
  { id: "kios_agen_cabang", sprite: "kios_agen_cabang", i: 33, j: 41, n: 3 },
  { id: "agen_pasar_induk", sprite: "agen_pasar_induk", i: 31, j: 52, n: 4 },
  { id: "masjid",           sprite: "masjid",           i: 44, j: 64, n: 5 },   // Masjid di sisi timur Jl. Stasiun (terinspirasi Masjid Sabilillah)
  { id: "spbu",             sprite: "spbu",             i: 44, j: 76, n: 4 },
];
const zones = [
  { id: "peron",         label: "Peron (larangan)", i0: 42, j0: 30, i1: 55, j1: 54, restricted: true },
  { id: "gang_belakang", label: "Gang belakang",    i0: 22, j0: 22, i1: 23, j1: 46 },
  { id: "pusat_grosir",  label: "Pusat grosir",     i0: 22, j0: 49, i1: 37, j1: 70 },
  { id: "depan_stasiun", label: "Depan stasiun",    i0: 33, j0: 24, i1: 42, j1: 60 },
  { id: "jalan_raya",    label: "Jalan raya",       i0: 38, j0: 0,  i1: 41, j1: 83 },
];
const playerStart = { i: 37.5, j: 45.5 };
const alleySpawn = { i: 22.5, j: 23.5 };
const MARGIN = 2;                                          // trotoar 2 tile: jalur pembeli + baris prop

// ───────── RNG deterministik ─────────
let seed = 20260101;
const rng = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = (arr) => arr[Math.floor(rng() * arr.length)];

// ───────── lapisan tanah + okupansi ─────────
const T = { trotoar: "t", rumput: "r", gang: "g", aspal: "a", zebra: "z", air: "w", rel: "l", genangan: "p" };
const ground = Array.from({ length: ROWS }, () => Array(COLS).fill(T.trotoar));
const occ = Array.from({ length: ROWS }, () => Array(COLS).fill(0)); // 0 bebas, 1 jalan, 2 trotoar/celah, 3 air, 4 rel/peron, 5 gang, 6 bangunan
const inMap = (i, j) => i >= 0 && j >= 0 && i < COLS && j < ROWS;
const setG = (i, j, g, o) => { if (inMap(i, j)) { ground[j][i] = g; if (o !== undefined) occ[j][i] = o; } };

// rumput di lahan kosong menurut OSM (kerapatan rendah)
for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) if (covAvg(i, j, 1) < 0.035) ground[j][i] = T.rumput;
// sungai + tanggul
for (let j = RIVER.j0; j <= RIVER.j1; j++) for (let i = 0; i < COLS; i++) setG(i, j, T.air, 3);
for (const j of [RIVER.j0 - 1, RIVER.j1 + 1]) for (let i = 0; i < COLS; i++) { ground[j][i] = T.rumput; occ[j][i] = 2; }
// rel + peron
for (const R of RAILS) for (let j = 0; j < ROWS; j++) for (let i = R.i0; i <= R.i1; i++) setG(i, j, T.rel, 4);
for (const P of PLATFORMS) for (let j = P.j0; j <= P.j1; j++) for (let i = P.i0; i <= P.i1; i++) setG(i, j, T.trotoar, 4);
for (let j = 0; j < ROWS; j++) for (const i of [RAILS[0].i0 - 3, RAILS[1].i1 + 1]) if (inMap(i, j) && occ[j][i] === 0) occ[j][i] = 2;

// jalan (menimpa sungai/rel = jembatan / perlintasan)
const roadRect = (r) => r.axis === "v" ? { i0: r.at, i1: r.at + r.w - 1, j0: r.a, j1: r.b } : { i0: r.a, i1: r.b, j0: r.at, j1: r.at + r.w - 1 };
for (const r of roads) {
  const q = roadRect(r);
  for (let j = q.j0; j <= q.j1; j++) for (let i = q.i0; i <= q.i1; i++) setG(i, j, T.aspal, 1);
}
// trotoar jembatan di tepi jalan vertikal yang melintasi sungai (supaya jalur pembeli tak putus)
for (const r of roads) if (r.axis === "v") for (let j = RIVER.j0; j <= RIVER.j1; j++) for (const i of [r.at - 1, r.at + r.w]) if (inMap(i, j)) setG(i, j, T.trotoar, 2);
for (const z of zebras) for (let k = 0; k < z.len; k++) setG(z.i + k, z.j, "z", 1);
// margin trotoar sekeliling jalan
for (const r of roads) {
  const q = roadRect(r);
  for (let j = q.j0 - MARGIN; j <= q.j1 + MARGIN; j++) for (let i = q.i0 - MARGIN; i <= q.i1 + MARGIN; i++) {
    if (!inMap(i, j) || occ[j][i] !== 0) continue;
    if (ground[j][i] === T.rumput) ground[j][i] = T.trotoar;
    occ[j][i] = 2;
  }
}
// gang
for (const g of gangs) for (let j = g.j; j < g.j + g.h; j++) for (let i = g.i; i < g.i + g.w; i++) if (inMap(i, j) && occ[j][i] === 0) setG(i, j, T.gang, 5);

// ───────── bangunan ─────────
const buildings = [];
const place = (id, sprite, i, j, n) => {
  for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { occ[j + b][i + a] = 6; ground[j + b][i + a] = T.trotoar; }
  buildings.push({ id, sprite, i, j, n });
};
for (const s of specials) {
  for (let j = s.j; j < s.j + s.n; j++) for (let i = s.i; i < s.i + s.n; i++)
    if ([1, 3, 4].includes(occ[j][i])) throw new Error(`bangunan khas ${s.id} menimpa jalan/air/rel di (${i},${j})`);
  place(s.id, s.sprite, s.i, s.j, s.n);
}
const freeBox = (i, j, n) => { for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { if (!inMap(i + a, j + b) || occ[j + b][i + a] !== 0) return false; } return true; };
const withGap = (i, j, n, gapJ) => {                      // celah 1 tile di sisi +i (selalu) dan +j (sering): jadi gang kecil antar rumah
  for (let b = 0; b <= n; b++) if (inMap(i + n, j + b) && occ[j + b][i + n] === 0) occ[j + b][i + n] = 2;
  if (gapJ) for (let a = 0; a <= n; a++) if (inMap(i + a, j + n) && occ[j + n][i + a] === 0) occ[j + n][i + a] = 2;
};
// Bangunan berpapan nama tidak boleh dicermin (tulisan jadi terbalik). rng() tetap dipanggil supaya peta lain tidak berubah.
const SIGNED = /^(ruko_roti|ruko_soto|ruko_toko|ruko_apotek|ruko_laundry|ruko_bakso|minimart|pangkas)\./;
const flip = (id) => { const f = rng() < 0.5; return f && !SIGNED.test(id) ? id + ".f" : id; };
let cnt = 0;
const add = (cat, i, j, n, gapJ = rng() < 0.7) => { place(`b${++cnt}`, flip(pick(CATALOG[cat])), i, j, n); withGap(i, j, n, gapJ); };

// Lahan kosong di sisi barat Jl. Stasiun bagian selatan: aslinya tembok panjang + pohon besar, bukan deretan toko
for (let j = 74; j <= 83; j++) for (let i = 26; i <= 36; i++) if (occ[j][i] === 0) { occ[j][i] = 2; if (ground[j][i] === T.trotoar) ground[j][i] = T.rumput; }
// Tembok grafiti di lahan kosong barat daya (jalan layang dihapus: tidak bisa dilewati)
const placeRect = (id, sprite, i, j, w, h) => {
  for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) occ[j + b][i + a] = 6;
  buildings.push({ id, sprite, i, j, n: Math.max(w, h), w, h });
};
placeRect("grafiti1", "tembok_grafiti", 26, 74, 3, 1);
placeRect("grafiti2", "tembok_grafiti", 29, 74, 3, 1);
// Pasar Wonokromo: gugusan los pasar rapat di sekitar Pasar Induk (lorong 1 tile)
for (let j = 49; j <= 70; j += 5) for (let i = 23; i <= 35; i += 5) {
  if (!freeBox(i, j, 4)) continue;
  if (rng() < 0.12) continue;
  add(rng() < 0.7 ? "los" : "kios", i, j, rng() < 0.7 ? 4 : 3, true);
}
// sisa bangunan mengikuti ukuran dan jenis bangunan OSM di tiap lokasi; dekat jalan besar lebih komersial
const majorDist = (i, j) => { let m = 99; for (const r of roads) { if (r.w < 2) continue; const q = roadRect(r); m = Math.min(m, Math.max(q.i0 - i, 0, i - q.i1) + Math.max(q.j0 - j, 0, j - q.j1)); } return m; };
const placedBL = [];
// Baliho sponsor (BL-01..): posisi tetap supaya tidak bergeser tiap peta dibuat ulang. Gambar sponsor diisi lewat dashboard admin.
// [model, w, h, i, j, dekat?]  w x h = footprint (sumbu i x j). Bila "dekat" diberi, posisi dicari terdekat dari (i, j) yang tidak tertutup bangunan.
const BALIHO = [
  ["baliho_tiang", 2, 1, 44, 31], ["baliho_dua_tiang", 3, 1, 93, 69], ["baliho_potret", 1, 1, 28, 4], ["baliho_atap", 3, 2, 19, 38],
  ["baliho_tiang", 2, 1, 14, 68], ["baliho_halte", 1, 1, 14, 26, true], ["baliho_dua_tiang", 3, 1, 87, 41], ["baliho_tiang", 2, 1, 64, 43, true],
  ["baliho_potret", 1, 1, 77, 77], ["baliho_halte", 1, 1, 28, 28], ["baliho_atap", 3, 2, 62, 78], ["baliho_tiang", 2, 1, 4, 51],
  ["baliho_dua_tiang", 3, 1, 36, 70, true],   // BL-13: perempatan Jl. Stasiun x Jl. Wonokromo Selatan (dekat masjid/SPBU)
  ["baliho_tiang", 2, 1, 36, 50, true],       // BL-14: perempatan Jl. Stasiun x Jl. Pasar (dekat stasiun)
];
for (let k = 0; k < 12; k++) rng();   // menjaga urutan angka acak peta lain seperti sebelumnya
// Bidang depan baliho (arah layar bawah) harus kosong, kalau tidak gambarnya tertutup bangunan.
const FRONT = 3;
const zoneOf = (i, j, w, h) => { const z = []; for (let b = j - 1; b < j + h + FRONT; b++) for (let a = i - 1; a < i + w + FRONT; a++) if (inMap(a, b) && !(a >= i && a < i + w && b >= j && b < j + h)) z.push([a, b]); return z; };
const clearFront = (i, j, w, h) => zoneOf(i, j, w, h).every(([a, b]) => occ[b][a] !== 6);
const okBase = (i, j, w, h) => { for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) if (!inMap(i + a, j + b) || ![0, 2].includes(occ[j + b][i + a]) || ground[j + b][i + a] === T.aspal || ground[j + b][i + a] === T.air) return false; return true; };
BALIHO.forEach(([model, w, h, i0, j0, near], k) => {
  let best = null;
  if (!near) best = [i0, j0];
  else for (let r = 0; r <= 14 && !best; r++) for (let dj = -r; dj <= r && !best; dj++) for (let di = -r; di <= r; di++) {
    if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
    const i = i0 + di, j = j0 + dj;
    if (okBase(i, j, w, h) && clearFront(i, j, w, h) && !placedBL.some(([a, b]) => Math.hypot(a - i, b - j) < 8)) { best = [i, j]; break; }
  }
  const id = `BL-${String(k + 1).padStart(2, "0")}`;
  if (!best) throw new Error(`tidak ada tempat untuk baliho ${id}`);
  const [i, j] = best;
  if (!clearFront(i, j, w, h)) throw new Error(`baliho ${id} tertutup bangunan di (${i},${j})`);
  placedBL.push([i, j]);
  for (const [a, b] of zoneOf(i, j, w, h)) if (occ[b][a] === 0) occ[b][a] = 2;   // sisakan ruang di depannya: infill tak boleh menutupi
  for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) { occ[j + b][i + a] = 6; ground[j + b][i + a] = T.trotoar; }
  buildings.push({ id, sprite: model, i, j, n: Math.max(w, h), w, h, baliho: true });
});
for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
  if (occ[j][i] !== 0 || covAvg(i, j, 1) < 0.18 || rng() > 0.92) continue;
  const a = area[j][i], k = kind[j][i], front = majorDist(i, j) <= 6;
  let cat, n;
  if (k === "market") { cat = "los"; n = 4; }
  else if (k === "civic" && a > 220) { cat = "gedung"; n = 5; }
  else if (k === "civic") { cat = "rukoL"; n = 4; }
  else if (a < 45) { [cat, n] = rng() < 0.65 ? ["rumah", 2] : front ? pick([["ruko", 3], ["kiosS", 2], ["kios", 3]]) : ["rumahM", 3]; }
  else if (a < 110) { [cat, n] = front ? pick([["ruko", 3], ["kios", 3], ["warungS", 3]]) : pick([["rumah", 2], ["rumahM", 3], ["rumah", 2], ["warungS", 3]]); }
  else if (a < 260) { [cat, n] = front ? pick([["warung", 4], ["kios", 3], ["rukoL", 4], ["ruko", 3]]) : pick([["rumahM", 3], ["rumahL", 4], ["warungS", 3], ["ruko", 3]]); }
  else { [cat, n] = front ? pick([["warung", 4], ["los", 4], ["rukoL", 4]]) : pick([["rukoL", 4], ["los", 4], ["gedung", 5]]); }
  while (n > 2 && !freeBox(i, j, n)) n--;                 // ruang sempit: perkecil
  if (!freeBox(i, j, n)) continue;
  if (cat === "gedung" && n < 5) cat = n >= 4 ? "rukoL" : "ruko";
  if (cat === "rukoL" && n < 4) cat = n === 3 ? "ruko" : "rumah";
  if (cat === "rumahL" && n < 4) cat = n === 3 ? "rumahM" : "rumah";
  if (cat === "rumahM" && n < 3) cat = "rumah";
  if (cat === "ruko" && n < 3) cat = "rumah";
  if (cat === "los" && n < 4) cat = n === 3 ? "kios" : "kiosS";
  if (cat === "warung" && n < 4) cat = n === 3 ? "warungS" : "kiosS";
  if (cat === "kios" && n < 3) cat = "kiosS";
  if (cat === "ruko" && n === 3 && front && rng() < 0.85) cat = "rukoSign";
  if (cat === "kiosS" && n === 2 && front && rng() < 0.15) cat = "kiosSign";
  add(cat, i, j, n);
}

// ───────── jalur pembeli (trotoar tepi jalan) ─────────
const cellBlocked = (i, j) => !inMap(i, j) || occ[j][i] === 6 || occ[j][i] === 3;
const lanes = [], reserved = new Set();                   // reserved = sel jalur (tak boleh diberi prop)
function addLane(ax, fixed, from, to, w, why) {
  // ax "v": x = fixed, y dari..sampai;  ax "h": y = fixed.
  let run = null; const out = [];
  for (let t = Math.max(0, from); t <= Math.min(ax === "v" ? ROWS : COLS, to); t++) {
    const i = ax === "v" ? Math.floor(fixed) : t, j = ax === "v" ? t : Math.floor(fixed);
    const ok = inMap(i, j) && !cellBlocked(i, j);
    if (ok) { run = run || [t, t]; run[1] = t; } else if (run) { out.push(run); run = null; }
  }
  if (run) out.push(run);
  for (const [s, e] of out) {
    if (e - s < 5) continue;
    const pts = ax === "v" ? [[fixed, s + 0.5], [fixed, e + 0.5]] : [[s + 0.5, fixed], [e + 0.5, fixed]];
    lanes.push({ w, pts, why });
    for (let t = s; t <= e; t++) reserved.add(ax === "v" ? `${Math.floor(fixed)},${t}` : `${t},${Math.floor(fixed)}`);
  }
}
for (const r of roads) {
  addLane(r.axis, r.at - 0.5, r.a, r.b, r.wl, r.id + "-1");
  addLane(r.axis, r.at + r.w + 0.5, r.a, r.b, r.wr, r.id + "-2");
}
addLane("v", 49.5, PLATFORMS[0].j0, PLATFORMS[0].j1, 17, "peron-a");
addLane("v", 50.5, PLATFORMS[0].j0, PLATFORMS[0].j1, 17, "peron-b");
addLane("v", 54.5, PLATFORMS[1].j0, PLATFORMS[1].j1, 2, "peron-c");
addLane("v", 55.5, PLATFORMS[1].j0, PLATFORMS[1].j1, 2, "peron-d");
addLane("v", 22.5, 22, 46, 2, "gang");                   // gang belakang
const patrols = [
  [[49.5, 30.5], [49.5, 55.5]],                           // peron
  [[42.5, 26.5], [42.5, 60.5]],                           // trotoar depan stasiun
];

// ───────── prop: pohon, lampu, bangku, pagar (di luar jalur) ─────────
const props = [];
const addProp = (sprite, i, j, solid = true) => {
  if (!inMap(i, j) || [1, 3, 4, 6].includes(occ[j][i]) || reserved.has(`${i},${j}`)) return false;
  if (props.some((p) => p.i === i && p.j === j)) return false;
  props.push({ sprite, i, j, solid }); return true;
};
for (const r of roads) {
  const q = roadRect(r);
  for (let t = (r.axis === "v" ? q.j0 : q.i0) + 3; t < (r.axis === "v" ? q.j1 : q.i1) - 2; t += 7) {
    const sides = r.axis === "v" ? [[r.at - 2, t], [r.at + r.w + 1, t + 3]] : [[t, r.at - 2], [t + 3, r.at + r.w + 1]];
    sides.forEach(([i, j], s) => addProp(s ? "pohon" : "lampu", i, j));
  }
}
for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
  if (ground[j][i] === T.rumput && occ[j][i] === 0 && rng() < 0.05) addProp("pohon", i, j);
  else if (occ[j][i] === 2 && ground[j][i] !== T.aspal && rng() < 0.012) addProp(rng() < 0.7 ? "pohon" : "lampu", i, j);   // pohon/tiang di celah kampung
}
for (let j = 2; j <= 82; j += 3) { addProp(j % 6 === 2 ? "pohon" : "lampu", 36, j); addProp(j % 6 === 2 ? "lampu" : "pohon", 43, j + 1); }
for (let j = 74; j <= 83; j++) addProp("pagar", 36, j);
for (let k = 0; k < 7; k++) addProp("pohon", 27 + Math.floor(rng() * 8), 75 + Math.floor(rng() * 8));
for (const j of [30, 36, 46, 52]) addProp("bangku", 48, j);
for (let j = 29; j <= 55; j += 3) if (j < 46 || j > 49) addProp("pagar", RAILS[1].i1 + 2, j);
addProp("gerbang", 22, 21, false);
// genangan (untuk event hujan)
for (let k = 0, tries = 0; k < 6 && tries < 300; tries++) {
  const i = Math.floor(rng() * COLS), j = Math.floor(rng() * ROWS);
  if (ground[j][i] === T.trotoar && occ[j][i] === 2 && !reserved.has(`${i},${j}`)) { ground[j][i] = T.genangan; k++; }
}

// ───────── validasi ─────────
const blockedCell = (i, j) => !inMap(i, j) || occ[j][i] === 6 || occ[j][i] === 3 || props.some((p) => p.solid && p.i === i && p.j === j);
const must = (ok, msg) => { if (!ok) throw new Error(msg); };
must(!blockedCell(Math.floor(playerStart.i), Math.floor(playerStart.j)), "playerStart terhalang");
must(!blockedCell(Math.floor(alleySpawn.i), Math.floor(alleySpawn.j)), "alleySpawn terhalang");
for (const l of lanes) {
  const [a, b] = l.pts, n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2);
  for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n; must(!blockedCell(Math.floor(x), Math.floor(y)), `jalur ${l.why} terhalang di (${x.toFixed(1)},${y.toFixed(1)})`); }
}
for (const p of patrols) for (const [x, y] of p) must(!blockedCell(Math.floor(x), Math.floor(y)), "patroli terhalang");
const seen = Array.from({ length: ROWS }, () => Array(COLS).fill(false)), q2 = [[Math.floor(playerStart.i), Math.floor(playerStart.j)]];
seen[q2[0][1]][q2[0][0]] = true; let reach = 0;
while (q2.length) { const [i, j] = q2.pop(); reach++; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, b = j + dj; if (inMap(a, b) && !seen[b][a] && !blockedCell(a, b)) { seen[b][a] = true; q2.push([a, b]); } } }
let walk = 0; for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) if (!blockedCell(i, j)) walk++;
must(reach / walk > 0.9, `peta terpecah: hanya ${(100 * reach / walk).toFixed(0)}% sel terjangkau dari titik awal`);

// ───────── tulis ─────────
const lanesOut = lanes.map(({ w, pts }) => ({ w, pts }));
const roadsOut = roads.map(({ id, name, axis, at, w, a, b }) => ({ id, name, axis, at, w, a, b }));
const js = `// DIHASILKAN oleh tools/gen_map.mjs dari data OpenStreetMap - jangan diedit tangan; ubah rancangan di generator.
// Data peta © OpenStreetMap contributors (ODbL). Peta ini interpretasi bergaya game, bukan salinan lapangan.
export const COLS = ${COLS};
export const ROWS = ${ROWS};
export const roads = ${JSON.stringify(roadsOut)};
export const zebras = ${JSON.stringify(zebras)};
export const RIVER = ${JSON.stringify(RIVER)};
// Kode tanah: t trotoar, r rumput, g gang, a aspal, z zebra, w air, l rel, p genangan
export const groundRows = ${JSON.stringify(ground.map((r) => r.join("")), null, 0).replace(/","/g, '",\n  "').replace("[\"", "[\n  \"").replace("\"]", "\"\n]")};
export const buildings = ${JSON.stringify(buildings)};
export const props = ${JSON.stringify(props)};
export const zones = ${JSON.stringify(zones)};
export const lanes = ${JSON.stringify(lanesOut)};
export const patrols = ${JSON.stringify(patrols)};
export const playerStart = ${JSON.stringify(playerStart)};
export const alleySpawn = ${JSON.stringify(alleySpawn)};
export const peronTarget = { i: 49.5, j: 44.5 };
`;
fs.writeFileSync("src/map_data.js", js);
const bySize = {}; for (const b of buildings.filter((x) => !x.baliho)) bySize[b.n] = (bySize[b.n] || 0) + 1;
const types = new Set(buildings.map((b) => b.sprite.replace(/\.f$/, "")));
console.log(`peta ${COLS}x${ROWS}: ${buildings.length} bangunan (${cnt} pengisi), per ukuran`, JSON.stringify(bySize), `${types.size} varian unik, ${props.length} prop, ${lanes.length} jalur pembeli, ${(100 * reach / walk).toFixed(0)}% sel terjangkau`);
