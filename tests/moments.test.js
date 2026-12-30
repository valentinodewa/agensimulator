import assert from "node:assert/strict";
import { test } from "node:test";
import { MOMENTS, newCounts, canTrigger, damageItems, serempet, moneyAmount, resolveMoney, sultanOffer, sellSultan, stealGorengan, copet } from "../src/moments_rules.js";
import { roadAt } from "../src/map.js";

const mk = (o = {}) => ({ stamina: 100, cash: 50000, rep: 10, heat: 0, inv: { air: 3, gorengan: 6, tisu: 4 }, ...o });

test("batas harian per momen", () => {
  const c = newCounts();
  assert.ok(canTrigger(c, "banjir")); c.banjir = 1; assert.ok(!canTrigger(c, "banjir"));
  c.ngebut = MOMENTS.ngebut.cap - 1; assert.ok(canTrigger(c, "ngebut"));
});

test("damageItems membuang n unit acak dan berhenti bila habis", () => {
  const inv = { air: 1, gorengan: 0, tisu: 0 };
  assert.equal(damageItems(inv, 3, () => 0), 1); assert.equal(inv.air, 0);
  const g = { air: 2, gorengan: 3, tisu: 0 };
  assert.equal(damageItems(g, 2, () => 0, ["gorengan"]), 2); assert.equal(g.air, 2); assert.equal(g.gorengan, 1);
});

test("terserempet: stamina -25..-40 dan 1-2 barang rusak", () => {
  for (const r of [0, 0.49, 0.99]) {
    const st = mk(); const before = Object.values(st.inv).reduce((a, b) => a + b, 0);
    const out = serempet(st, () => r);
    assert.ok(out.stamina >= 25 && out.stamina <= 40); assert.equal(st.stamina, 100 - out.stamina);
    assert.ok(out.lost >= 1 && out.lost <= 2);
    assert.equal(Object.values(st.inv).reduce((a, b) => a + b, 0), before - out.lost);
  }
  const low = mk({ stamina: 10 }); serempet(low, () => 0); assert.equal(low.stamina, 0);
});

test("uang jatuh: nominal 5-15 ribu; balikin = reputasi naik; simpan = kas naik, Heat +5 hanya bila ada petugas dekat", () => {
  for (const r of [0, 0.5, 0.999]) { const a = moneyAmount(() => r); assert.ok(a >= 5000 && a <= 15000 && a % 1000 === 0); }
  const a = mk(); resolveMoney(a, "balik", 9000, true); assert.equal(a.rep, 13); assert.equal(a.cash, 50000);
  const b = mk(); resolveMoney(b, "simpan", 9000, true); assert.equal(b.cash, 59000); assert.equal(b.heat, 5);
  const c = mk(); resolveMoney(c, "simpan", 9000, false); assert.equal(c.heat, 0);
  const d = mk({ rep: 99 }); resolveMoney(d, "balik", 1, false); assert.equal(d.rep, 100);
});

test("sultan: borong tumpukan terbanyak (min 4, maks 8) di 1,6x; tanpa tumpukan cukup tidak muncul", () => {
  assert.equal(sultanOffer({ air: 3, gorengan: 3, tisu: 3 }), null);
  const o = sultanOffer({ air: 3, gorengan: 6, tisu: 4 });
  assert.deepEqual([o.item, o.qty, o.total], ["gorengan", 6, 6 * 4000]);
  assert.equal(sultanOffer({ air: 12, gorengan: 0, tisu: 0 }).qty, 8);
  const st = mk(); assert.ok(sellSultan(st, o)); assert.equal(st.inv.gorengan, 0); assert.equal(st.cash, 50000 + o.total);
  assert.ok(!sellSultan(st, o));   // stok sudah habis
});

test("hewan hanya mencuri gorengan (1-2)", () => {
  const inv = { air: 3, gorengan: 6, tisu: 4 };
  const n = stealGorengan(inv, () => 0.9); assert.equal(n, 2); assert.equal(inv.gorengan, 4); assert.equal(inv.air, 3);
  const none = { air: 3, gorengan: 0, tisu: 1 }; assert.equal(stealGorengan(none), 0);
});

test("copet: Rp3.000-8.000 dan tidak melebihi kas", () => {
  const st = mk(); const a = copet(st, () => 0); assert.equal(a, 3000); assert.equal(st.cash, 47000);
  const poor = mk({ cash: 2000 }); assert.equal(copet(poor, () => 0.99), 2000); assert.equal(poor.cash, 0);
  assert.equal(copet(mk({ cash: 0 })), 0);
});

test("roadAt mengenali jalur jalan", () => {
  const v = roadAt(39.5, 60); assert.equal(v.axis, "j"); assert.equal(v.lane, 38); assert.equal(v.perp, 39.5);   // Jl. Stasiun
  const h = roadAt(60, 18.3); assert.equal(h.axis, "i"); assert.equal(h.lane, 18);                              // Jl. Jagir
  assert.equal(roadAt(30, 35), null);                                                                          // kampung
});

test("kendaraan menghadap searah geraknya (4 arah x 3 jenis)", async () => {
  const { vehicleFacing } = await import("../src/moments_rules.js");
  // arah gerak -> sisi layar depan kendaraan setelah cermin: sx = di - dj
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (const kind of ["motor", "mobil", "angkot"]) for (const [di, dj] of dirs) {
    const f = vehicleFacing(di, dj, kind), sx = Math.sign(di - dj);
    const base = f.dir === "depan" || kind === "motor" ? -1 : 1;     // sisi layar depan gambar asli
    assert.equal(f.flip ? -base : base, sx, `${kind} ${di},${dj}`);
    assert.equal(f.dir, di + dj > 0 ? "depan" : "belakang");
  }
});
