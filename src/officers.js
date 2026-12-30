// Petugas penertiban: patroli, mengejar saat Heat tinggi, razia gabungan pada Heat >= 75.
import { TW, TH } from "./iso.js";
import { moveEntity, isFree } from "./collision.js";
import { patrols as PATROLS } from "./map.js";   // rute dari peta: peron + trotoar depan stasiun

const PATROL_SPEED = 1.2;
const CHASE_SPEED = 2.4;
const CHASE_RANGE = 7;     // mulai mengejar bila Heat >= 50 dan pemain sedekat ini
const LOSE_RANGE = 10;
const CATCH_RANGE = 0.85;
const COOL_SECONDS = 7;    // setelah razia selesai, petugas tidak langsung mengejar lagi
const EXTRA = 2;           // petugas tambahan saat razia gabungan

export const officers = [];

const mk = (route, extra = false, near = null) => ({
  i: near ? near.i : route[0][0], j: near ? near.j : route[0][1],
  route, goal: 1, extra,
  mode: "patrol", cool: 0, frame: 0, t: 0, facing: "depan", flip: false,
});

export function resetOfficers() {
  officers.length = 0;
  for (const r of PATROLS) officers.push(mk(r));
}

function face(o, di, dj) {
  const sx = (di - dj) * TW / 2, sy = (di + dj) * TH / 2;
  if (Math.abs(sy) > 1) o.facing = sy > 0 ? "depan" : "belakang";
  if (Math.abs(sx) > 1) o.flip = sx > 0;
}

function step(o, di, dj, speed, dt) {
  const len = Math.hypot(di, dj) || 1, s = speed * dt;
  moveEntity(o, (di / len) * s, (dj / len) * s);
  face(o, di, dj);
  o.t += dt;
  o.frame = 1 + (Math.floor(o.t * (speed > 2 ? 8 : 5)) % 4);
}

// Mengembalikan { seen, caught } untuk frame ini.
export function updateOfficers(dt, p, heat) {
  // razia gabungan: tambahan petugas muncul dekat pemain, bubar saat Heat turun
  const extras = officers.filter((o) => o.extra);
  if (heat >= 75 && extras.length < EXTRA) {
    for (let k = extras.length; k < EXTRA; k++) {
      let at = null;
      for (let t = 0; t < 12 && !at; t++) {
        const a = Math.random() * Math.PI * 2, r = 6 + Math.random() * 3;
        const c = { i: p.i + Math.cos(a) * r, j: p.j + Math.sin(a) * r };
        if (isFree(c.i, c.j)) at = c;
      }
      officers.push(mk(PATROLS[0], true, at || undefined));
    }
  }
  if (heat < 50) for (let k = officers.length - 1; k >= 0; k--) if (officers[k].extra) officers.splice(k, 1);

  const vision = heat >= 25 ? 3.5 : 1.6;
  let seen = false, caught = false;
  for (const o of officers) {
    const d = Math.hypot(p.i - o.i, p.j - o.j);
    if (o.cool > 0) o.cool -= dt;
    if (o.mode === "patrol" && o.cool <= 0 && (heat >= 75 || (heat >= 50 && d < CHASE_RANGE))) o.mode = "chase";
    if (o.mode === "chase" && (heat < 50 || (d > LOSE_RANGE && heat < 75) || o.cool > 0)) o.mode = "patrol";

    if (o.mode === "chase") {
      step(o, p.i - o.i, p.j - o.j, CHASE_SPEED, dt);
      if (d < CATCH_RANGE) caught = true;
    } else {
      const g = o.route[o.goal];
      if (Math.hypot(g[0] - o.i, g[1] - o.j) < 0.3) o.goal = 1 - o.goal;
      step(o, g[0] - o.i, g[1] - o.j, PATROL_SPEED, dt);
    }
    if (o.cool <= 0 && d <= vision) seen = true;
  }
  return { seen, caught };
}

// Setelah razia: semua petugas menjauh dan tenang sebentar.
export function coolDown(p) {
  for (const o of officers) {
    o.mode = "patrol"; o.cool = COOL_SECONDS;
    if (Math.hypot(p.i - o.i, p.j - o.j) < 3) {
      const dx = o.i - p.i || 1, dy = o.j - p.j || 1, l = Math.hypot(dx, dy);
      o.i += (dx / l) * 3; o.j += (dy / l) * 3;
      moveEntity(o, 0, 0);
    }
  }
}

export function officerActor(o) {
  return {
    i: o.i, j: o.j, sheet: "pembeli_petugas", row: `petugas_${o.facing}`,
    frame: o.frame, flip: o.flip, bubbleText: o.mode === "chase" ? "!" : null,
  };
}
