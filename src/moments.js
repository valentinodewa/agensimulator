// Runtime momen kaget (GDD bagian 10). Aturan dan hitungan ada di moments_rules.js (teruji di Node);
// modul ini mengatur pemicu, entitas (kendaraan, hewan, genangan, uang) dan efek per frame.
import { TW, TH } from "./iso.js";
import { COLS, ROWS, ground, zones, zoneAt, nearAlley, roadAt } from "./map.js";
import { isFree, moveEntity } from "./collision.js";
import {
  vehicleFacing,
  MOMENTS, GLOBAL_COOLDOWN, CROSS_CHANCE, WARN_SECONDS, KLAKSON_STUN, FLOOD_SPEED, FLOOD_SPOIL_EVERY, FLOOD_SECONDS,
  COPET_EVERY, COPET_CHANCE, DARK_COOL, DARK_SECONDS, OFFICER_NEAR,
  newCounts, canTrigger, serempet, moneyAmount, resolveMoney, sultanOffer, stealGorengan, damageItems, copet,
} from "./moments_rules.js";

const VEHICLES = {
  motor:  { label: "Motor", speed: 7.5, w: 0.45 },
  mobil:  { label: "Mobil", speed: 6.5, w: 0.35 },
  angkot: { label: "Angkot", speed: 5.8, w: 0.2 },
};
const pickKind = (rand) => { let r = rand(); for (const [k, v] of Object.entries(VEHICLES)) if ((r -= v.w) < 0) return k; return "motor"; };
const rr = (a, b) => a + Math.random() * (b - a);

// env: { state, player, officers, hooks: { warn(text), toast(text), spawnSultan() } }
export function createMoments(env) {
  const { state, player: p, officers, hooks } = env;
  let day = state.day, counts = newCounts(), cooldown = 25;
  let vehicle = null, flood = null, floodAcc = 0, pickups = [], animal = null, dark = null, copetAcc = 0, sultanOn = false;
  let hit = null;   // animasi tertabrak: { t, dur, di, dj, light }
  let stun = 0, onRoadT = 0, crossDecided = false, quiet = false;
  const out = { speedMul: 1, stunned: false, pickup: null, extraHeatCool: 0 };

  const arm = (id) => { counts[id]++; cooldown = GLOBAL_COOLDOWN; };
  const gang = zones.find((z) => z.id === "gang_belakang");
  const inGang = () => zoneAt(p.i, p.j)?.id === "gang_belakang";
  const roll = (id, dt) => !quiet && cooldown <= 0 && canTrigger(counts, id) && Math.random() < MOMENTS[id].rate * dt;

  // ───────── pemicu ─────────
  const start = {
    ngebut(road) {
      road = road || roadAt(p.i, p.j) || { axis: "i", perp: p.j, a: 0, b: COLS };
      const dir = Math.random() < 0.5 ? 1 : -1, kind = pickKind(Math.random);
      const lane = Math.floor(road.perp) + 0.5, pAlong = road.axis === "i" ? p.i : p.j;
      let d = dir, along = pAlong - d * 9;
      if (along < road.a - 2 || along > road.b + 2) { d = -d; along = pAlong - d * 9; }
      vehicle = { kind, axis: road.axis, dir: d, along, perp: lane, a: road.a, b: road.b, speed: VEHICLES[kind].speed, hit: false, passed: false };
      arm("ngebut"); hooks.warn(`AWAS! ${VEHICLES[kind].label} ngebut!`);
    },
    banjir() {
      const ci = Math.round(p.i + rr(-3, 3)), cj = Math.round(p.j + rr(-2, 2));
      const i0 = Math.max(0, Math.min(COLS - 7, ci - 3)), j0 = Math.max(0, Math.min(ROWS - 5, cj - 2));
      flood = { i0, j0, i1: i0 + 7, j1: j0 + 5, warn: WARN_SECONDS, t: FLOOD_SECONDS };
      floodAcc = 0; arm("banjir"); hooks.warn("Air naik! Banjir dadakan");
    },
    uang() {
      for (let k = 0; k < 20; k++) {
        const a = Math.random() * Math.PI * 2, d = rr(3, 6), i = p.i + Math.cos(a) * d, j = p.j + Math.sin(a) * d;
        if (i < 1 || j < 1 || i >= COLS - 1 || j >= ROWS - 1 || !isFree(i, j)) continue;
        if (ground[Math.floor(j)][Math.floor(i)].t !== "trotoar") continue;
        pickups.push({ i, j, ttl: 45, amount: moneyAmount() });
        arm("uang"); hooks.toast("Ada uang jatuh di dekatmu!"); return;
      }
    },
    sultan() { if (sultanOffer(state.inv)) { sultanOn = true; arm("sultan"); hooks.spawnSultan(); hooks.toast("Pembeli sultan terlihat di jalan!"); } },
    hewan() {
      for (let k = 0; k < 15; k++) {
        const i = gang.i0 + 0.4 + Math.random() * 1.2, j = Math.max(gang.j0 + 0.5, Math.min(gang.j1, p.j + (Math.random() < 0.5 ? -1 : 1) * rr(5, 7)));
        if (!isFree(i, j)) continue;
        const kind = Math.random() < 0.6 ? "anjing" : "kucing";
        animal = { kind, i, j, ttl: 14, flee: false, flip: false };
        arm("hewan"); hooks.warn(kind === "anjing" ? "Guk guk! Anjing mengejar gorenganmu" : "Meong! Kucing mengincar gorenganmu"); return;
      }
    },
    lampu() { dark = { warn: WARN_SECONDS, t: DARK_SECONDS, alpha: 0 }; copetAcc = 0; arm("lampu"); hooks.warn("Lampu gang padam!"); },
  };

  // ───────── per frame ─────────
  function update(dt) {
    if (state.day !== day) { day = state.day; counts = newCounts(); vehicle = flood = animal = dark = hit = null; pickups = []; sultanOn = false; cooldown = 15; }
    cooldown -= dt; stun = Math.max(0, stun - dt);
    if (hit) { hit.t += dt; if (hit.t >= hit.dur) hit = null; }
    out.speedMul = 1; out.pickup = null; out.extraHeatCool = 0;

    // kendaraan ngebut: diputuskan sekali tiap kali pemain masuk jalan
    const road = roadAt(p.i, p.j);
    if (road) {
      onRoadT += dt;
      if (!crossDecided && onRoadT > 0.35) {
        crossDecided = true;
        if (!quiet && !vehicle && cooldown <= 0 && canTrigger(counts, "ngebut") && Math.random() < CROSS_CHANCE) start.ngebut(road);
      }
    } else { onRoadT = 0; crossDecided = false; }
    if (vehicle) updateVehicle(dt);

    // banjir
    if (!flood && roll("banjir", dt)) start.banjir();
    if (flood) {
      if (flood.warn > 0) flood.warn -= dt;
      else {
        flood.t -= dt;
        const inside = p.i >= flood.i0 && p.i < flood.i1 && p.j >= flood.j0 && p.j < flood.j1;
        if (inside) {
          out.speedMul = FLOOD_SPEED; floodAcc += dt;
          if (floodAcc >= FLOOD_SPOIL_EVERY) { floodAcc = 0; if (damageItems(state.inv, 1, Math.random, ["gorengan"])) hooks.toast("Gorengan basah terendam banjir, rusak"); }
        }
        if (flood.t <= 0) flood = null;
      }
    }

    // uang jatuh
    if (!pickups.length && roll("uang", dt)) start.uang();
    for (let k = pickups.length - 1; k >= 0; k--) {
      const pk = pickups[k]; pk.ttl -= dt;
      if (pk.ttl <= 0) pickups.splice(k, 1);
      else if (Math.hypot(pk.i - p.i, pk.j - p.j) < 0.85) { out.pickup = pk; break; }
    }

    // sultan: kedaluwarsa bila NPC-nya sudah hilang
    if (sultanOn && !hooks.sultanAlive()) sultanOn = false;
    if (!sultanOn && state.stallOpen && roll("sultan", dt) && sultanOffer(state.inv)) start.sultan();

    // hewan
    if (!animal && inGang() && state.inv.gorengan > 0 && roll("hewan", dt)) start.hewan();
    if (animal) updateAnimal(dt);

    // mati lampu gang
    if (!dark && nearAlley(p.i, p.j, 6) && roll("lampu", dt)) start.lampu();
    if (dark) updateDark(dt);

    out.stunned = stun > 0;
    return out;
  }

  function updateVehicle(dt) {
    const v = vehicle;
    v.along += v.dir * v.speed * dt;
    const pa = v.axis === "i" ? p.i : p.j, pp = v.axis === "i" ? p.j : p.i;
    const dAlong = (pa - v.along) * v.dir, perp = Math.abs(pp - v.perp);
    if (!v.hit && Math.abs(dAlong) < 0.75 && perp < 0.85) {
      v.hit = true; v.passed = true;
      const r = serempet(state);
      stun = 1.0;
      const side = Math.sign(pp - v.perp) || 1;   // terpental ke samping jalur kendaraan
      hit = { t: 0, dur: 1.0, di: v.axis === "j" ? side : 0, dj: v.axis === "i" ? side : 0, light: false };
      hooks.toast(`Terserempet! Stamina −${r.stamina}${r.lost ? `, ${r.lost} barang rusak` : ""}`);
    } else if (!v.passed && dAlong < -0.75) {
      v.passed = true;
      if (perp < 1.7) { stun = KLAKSON_STUN; hit = { t: 0, dur: 0.5, di: 0, dj: 0, light: true }; hooks.toast("TIIIT! Klakson beruntun, kamu kaget"); }
    }
    if (v.along < v.a - 1 || v.along > v.b + 1) vehicle = null;
  }

  function updateAnimal(dt) {
    const a = animal; a.ttl -= dt;
    const dx = p.i - a.i, dy = p.j - a.j, d = Math.hypot(dx, dy) || 1, sgn = a.flee ? -1 : 1;
    const sp = (a.flee ? 3 : 2.7) * dt;
    moveEntity(a, (dx / d) * sp * sgn, (dy / d) * sp * sgn);
    a.flip = (dx - dy) * sgn > 0;
    if (!a.flee && d < 0.7) {
      a.flee = true; a.ttl = Math.min(a.ttl, 3);
      const n = stealGorengan(state.inv);
      if (n) hooks.toast(`${a.kind === "anjing" ? "Anjing" : "Kucing"} menyambar ${n} gorengan!`);
    }
    if (a.ttl <= 0 || (!a.flee && !inGang() && d > 10)) animal = null;
  }

  function updateDark(dt) {
    if (dark.warn > 0) { dark.warn -= dt; return; }
    dark.t -= dt;
    const inside = inGang();
    dark.alpha += ((inside ? 0.78 : 0) - dark.alpha) * Math.min(1, dt * 3);
    if (inside) {
      out.extraHeatCool = DARK_COOL;
      copetAcc += dt;
      if (copetAcc >= COPET_EVERY) {
        copetAcc = 0;
        if (Math.random() < COPET_CHANCE) { const a = copet(state); if (a) hooks.toast(`Copet di kegelapan! Rp${a.toLocaleString("id-ID")} hilang`); }
      }
    }
    if (dark.t <= 0 && dark.alpha < 0.02) dark = null;
  }

  // ───────── keluaran untuk render dan main ─────────
  const facing = vehicleFacing;
  return {
    update,
    setQuiet: (v) => { quiet = v; },                       // tutorial: tanpa momen acak
    trigger: (id) => start[id](),                         // untuk uji / debug (?debug)
    isStunned: () => stun > 0,
    hitFx: () => (hit ? { k: hit.t / hit.dur, di: hit.di, dj: hit.dj, light: hit.light } : null),
    actors() {
      const list = [];
      if (vehicle) {
        const v = vehicle, f = facing(v.axis === "i" ? v.dir : 0, v.axis === "j" ? v.dir : 0, v.kind);
        const i = v.axis === "i" ? v.along : v.perp, j = v.axis === "i" ? v.perp : v.along;
        const ahead = ((v.axis === "i" ? p.i : p.j) - v.along) * v.dir > 0;
        list.push({ i, j, sprite: `${v.kind}_${f.dir}`, flip: f.flip, bubbleText: !v.hit && !v.passed && ahead ? "!" : null });
      }
      if (animal) list.push({ i: animal.i, j: animal.j, sprite: animal.kind, flip: animal.flip });
      return list;
    },
    fx() {
      return {
        flood: flood && flood.warn <= 0 ? flood : null,
        pickups,
        dark: dark && dark.warn <= 0 && dark.alpha > 0.02 ? { i: p.i, j: p.j, alpha: dark.alpha } : null,
      };
    },
    resolvePickup(pk, choice) {
      const near = officers.some((o) => Math.hypot(o.i - p.i, o.j - p.j) <= OFFICER_NEAR);
      pickups.splice(pickups.indexOf(pk), 1);
      return resolveMoney(state, choice, pk.amount, near);
    },
    debug: () => ({ counts: { ...counts }, cooldown: +cooldown.toFixed(1), vehicle: !!vehicle, flood: !!flood, animal: !!animal, dark: !!dark, pickups: pickups.length }),
  };
}
