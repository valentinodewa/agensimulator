// Pembeli NPC: berjalan di trotoar. Yang punya `wants` bisa ditawari.
import { BUYER_TYPES } from "./data.js";
import { planWants } from "./economy.js";
import { TW, TH } from "./iso.js";
import { isBlocked, lanes as LANES, COLS, ROWS } from "./map.js";
import { zonesWith, shelters } from "./events.js";

// Jalur sepanjang trotoar (titik-titik [i, j], dilalui berurutan; arah dibalik acak).
// w = bobot kemunculan: pusat keramaian (depan stasiun, perempatan, peron) lebih padat daripada pinggiran.
// Jalur pembeli dari peta (trotoar tiap jalan + peron + gang). Pembeli baru muncul di jalur sekitar pemain
// (14-22 tile, tepat di luar layar), jadi kepadatan di dekat pemain tidak bergantung ukuran peta.
const SPAWN_MIN = 14, SPAWN_MAX = 22, FAR_DESPAWN = 42;
let ppos = { i: 0, j: 0 };
const laneDist = (pts, p, t) => Math.hypot(pts[0][0] + (pts[1][0] - pts[0][0]) * t - p.i, pts[0][1] + (pts[1][1] - pts[0][1]) * t - p.j);
const laneMin = (pts, p) => { let m = 1e9; for (let t = 0; t <= 1; t += 0.05) m = Math.min(m, laneDist(pts, p, t)); return m; };
// Titik awal di salah satu jalur dekat pemain. progress: jarak boleh lebih dekat (untuk pengisian awal).
function pickStart(p, near = false) {
  const lo = near ? 0 : SPAWN_MIN, hi = near ? 18 : SPAWN_MAX;
  for (let tries = 0; tries < 12; tries++) {
    const cands = LANES.filter((l) => laneMin(l.pts, p) <= hi);
    const pool = cands.length ? cands : LANES;
    let r = Math.random() * pool.reduce((s, l) => s + l.w, 0), lane = pool[0];
    for (const l of pool) if ((r -= l.w) < 0) { lane = l; break; }
    for (let k = 0; k < 10; k++) {
      const t = Math.random(), d = laneDist(lane.pts, p, t);
      if (d >= lo && d <= hi) {
        const fwd = Math.random() < 0.5, [a, b] = lane.pts;
        return { i: a[0] + (b[0] - a[0]) * t, j: a[1] + (b[1] - a[1]) * t, to: fwd ? b : a };
      }
    }
    // Jalur pendek yang seluruhnya dekat pemain (mis. gang): mulai dari ujung terjauh dan lewati pemain.
    const [a, b] = lane.pts, far = laneDist(lane.pts, p, 0) >= laneDist(lane.pts, p, 1) ? [a, b] : [b, a];
    if (Math.hypot(far[0][0] - p.i, far[0][1] - p.j) >= 5) return { i: far[0][0], j: far[0][1], to: far[1] };
  }
  const l = LANES[0].pts; return { i: l[0][0], j: l[0][1], to: l[1] };
}
const MAX_NPC = 26;
const SPEED = [1.1, 1.6];
const WANT_CHANCE = 0.8;
const TYPE_IDS = Object.keys(BUYER_TYPES).filter((k) => !BUYER_TYPES[k].special);

export const npcs = [];
let spawnIn = 0;
let nextId = 1;

const rnd = (a, b) => a + Math.random() * (b - a);

function spawn(near = false) {
  const s = pickStart(ppos, near);
  const typeId = TYPE_IDS[Math.floor(Math.random() * TYPE_IDS.length)];
  npcs.push({
    id: nextId++, typeId,
    i: s.i, j: s.j,
    to: s.to, speed: rnd(...SPEED),
    wants: Math.random() < WANT_CHANCE ? planWants(typeId) : null,
    mode: "walk",       // walk | talk
    frame: 0, t: 0, facing: "depan", flip: false,
  });
}

// Konser: pembeli tambahan yang berjalan lurus di dalam zona (jalur bebas hambatan).
function spawnInZone(z) {
  const rnd1 = (lo, hi) => lo + Math.random() * (hi - lo);
  for (let tries = 0; tries < 12; tries++) {
    const horiz = Math.random() < 0.5;
    const fixed = rnd1(horiz ? z.j0 : z.i0, (horiz ? z.j1 : z.i1) + 1);
    const lo = horiz ? z.i0 : z.j0, hi = (horiz ? z.i1 : z.j1) + 1;
    if (hi - lo < 3) continue;
    const a = rnd1(lo, hi), b = rnd1(lo, hi);
    if (Math.abs(a - b) < 3) continue;
    let clear = true;
    for (let t = 0; t <= 1 && clear; t += 0.05) {
      const x = a + (b - a) * t;
      if (isBlocked(horiz ? x : fixed, horiz ? fixed : x)) clear = false;
    }
    if (!clear) continue;
    const typeId = TYPE_IDS[Math.floor(Math.random() * TYPE_IDS.length)];
    npcs.push({
      id: nextId++, typeId, i: horiz ? a : fixed, j: horiz ? fixed : a,
      to: horiz ? [b, fixed] : [fixed, b], speed: rnd(...SPEED),
      wants: Math.random() < WANT_CHANCE ? planWants(typeId) : null,
      mode: "walk", frame: 0, t: 0, facing: "depan", flip: false,
    });
    return;
  }
}

// Pembeli sultan (momen kaget): berjalan pelan di jalur ramai, hilang setelah ttl detik.
export function spawnSultan(ttl = 40) {
  const s = pickStart(ppos);
  npcs.push({
    id: nextId++, typeId: "sultan", sultan: true, i: s.i, j: s.j, to: s.to, speed: 0.8,
    wants: {}, mode: "walk", expires: Date.now() + ttl * 1000, frame: 0, t: 0, facing: "depan", flip: false,
  });
}
// Pembeli pemandu tutorial: berdiri diam 3-5 tile dari pemain, memesan barang yang ada di nampan.
export function spawnGuide(p, inv) {
  const items = Object.keys(inv).filter((k) => inv[k] > 0).slice(0, 2);
  if (!items.length) return null;
  for (let t = 0; t < 30; t++) {
    const a = Math.random() * Math.PI * 2, d = rnd(3, 5), i = p.i + Math.cos(a) * d, j = p.j + Math.sin(a) * d;
    if (isBlocked(i, j) || i < 1 || j < 1 || i > COLS - 2 || j > ROWS - 2) continue;
    const typeId = TYPE_IDS[Math.floor(Math.random() * 3)];
    const n = {
      id: nextId++, typeId, guide: true, stand: true, i, j, to: [i + 30, j], speed: 1.1,
      wants: Object.fromEntries(items.map((k) => [k, 1])), mode: "walk", frame: 0, t: 0, facing: "depan", flip: false,
    };
    npcs.push(n); return n;
  }
  return null;
}
export const sultanAlive = () => npcs.some((n) => n.sultan);

export function seedNpcs(n = 5, p = ppos) { ppos = { i: p.i, j: p.j }; for (let k = 0; k < n; k++) spawn(true); }

// Pembeli yang mau beli berhenti dan menghadap pemain begitu pemain mendekat (dan lapak buka), supaya mudah ditawari.
// Berhenti paling lama PAUSE_MAX detik per pembeli, agar tidak menghalangi jalan selamanya.
// Jarak tawar: pembeli berhenti tepat saat tombol Tawarkan muncul (nearestBuyer memakai jarak yang sama).
export const OFFER_RANGE = 2.0;
const PAUSE_RANGE = OFFER_RANGE, PAUSE_MAX = 10;
export function updateNpcs(dt, playerPos, now = Date.now(), offering = false) {
  ppos = playerPos;
  spawnIn -= dt;
  if (spawnIn <= 0) {
    if (npcs.length < MAX_NPC) spawn();
    if (npcs.length < MAX_NPC + 14) for (const z of zonesWith("konser", now)) spawnInZone(z);
    spawnIn = rnd(0.9, 2.3);
  }
  for (let k = npcs.length - 1; k >= 0; k--) {
    const n = npcs[k];
    if (!n.guide && Math.hypot(n.i - playerPos.i, n.j - playerPos.j) > FAR_DESPAWN) { npcs.splice(k, 1); continue; }
    if (n.expires && n.mode === "walk" && now > n.expires) { npcs.splice(k, 1); continue; }
    if (n.mode === "walk" && shelters(n, now)) { npcs.splice(k, 1); continue; } // hujan: berteduh
    if (n.stand && n.mode === "walk") { n.frame = 0; face(n, playerPos.i - n.i, playerPos.j - n.j); continue; }
    if (n.mode === "talk") { n.frame = 0; face(n, playerPos.i - n.i, playerPos.j - n.j); continue; }
    if (offering && n.wants && (n.pausedFor || 0) < PAUSE_MAX && Math.hypot(n.i - playerPos.i, n.j - playerPos.j) <= PAUSE_RANGE) {
      n.pausedFor = (n.pausedFor || 0) + dt; n.frame = 0; face(n, playerPos.i - n.i, playerPos.j - n.j); continue;
    }
    const dx = n.to[0] - n.i, dy = n.to[1] - n.j, dist = Math.hypot(dx, dy);
    const step = n.speed * dt;
    if (dist <= step) { npcs.splice(k, 1); continue; }
    n.i += (dx / dist) * step; n.j += (dy / dist) * step;
    face(n, dx, dy);
    n.t += dt;
    n.frame = 1 + (Math.floor(n.t * 6) % 4);
  }
}

// Arah grid -> hadap layar
function face(n, di, dj) {
  const sx = (di - dj) * TW / 2, sy = (di + dj) * TH / 2;
  if (Math.abs(sy) > 1) n.facing = sy > 0 ? "depan" : "belakang";
  if (Math.abs(sx) > 1) n.flip = sx > 0;
}

// Pembeli berminat terdekat dalam jangkauan.
export function nearestBuyer(p, range = OFFER_RANGE) {
  let best = null, bd = range;
  for (const n of npcs) {
    if (!n.wants || n.mode !== "walk") continue;
    const d = Math.hypot(n.i - p.i, n.j - p.j);
    if (d < bd) { bd = d; best = n; }
  }
  return best;
}

export function toActor(n) {
  const t = BUYER_TYPES[n.typeId];
  return {
    i: n.i, j: n.j, sheet: "pembeli_petugas", row: `${t.sheet}_${n.facing}`,
    frame: n.frame, flip: n.flip,
    bubble: n.wants && n.mode === "walk" ? Object.keys(n.wants)[0] : null,
    bubbleText: n.sultan && n.mode === "walk" ? "$" : null, bubbleColor: "#d4a017",
  };
}
