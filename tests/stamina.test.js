import assert from "node:assert/strict";
import { test } from "node:test";
import { stepStamina, canDash, eat, dropOverload, applyRazia, EXHAUST_RECOVER } from "../src/heat.js";
import { slotsOf } from "../src/economy.js";

const mk = (o = {}) => ({ stamina: 100, exhausted: false, stallOpen: true, inv: { air: 0, gorengan: 0, tisu: 0 }, cash: 50000, heat: 60, rep: 20, day: 1, confiscated: [], ...o });

test("jalan menguras 0,2/dtk; lari 10/dtk; diam dengan lapak buka tidak memulihkan", () => {
  const st = mk(); stepStamina(st, 10, { moving: true, dashing: false }); assert.ok(Math.abs(st.stamina - 98) < 1e-9);
  stepStamina(st, 1, { moving: true, dashing: true }); assert.ok(Math.abs(st.stamina - 88) < 1e-9);
  stepStamina(st, 5, { moving: false, dashing: false }); assert.ok(Math.abs(st.stamina - 88) < 1e-9);
});

test("istirahat: lapak tutup dan diam +4/dtk, mentok 100", () => {
  const st = mk({ stamina: 50, stallOpen: false });
  stepStamina(st, 5, { moving: false, dashing: false }); assert.equal(st.stamina, 70);
  stepStamina(st, 100, { moving: false, dashing: false }); assert.equal(st.stamina, 100);
  const walking = mk({ stamina: 50, stallOpen: false }); stepStamina(walking, 5, { moving: true, dashing: false }); assert.ok(walking.stamina < 50);
});

test("overload menguras lebih cepat (0,35/dtk)", () => {
  const st = mk({ inv: { air: 9, gorengan: 0, tisu: 0 } }); stepStamina(st, 10, { moving: true, dashing: false });
  assert.ok(Math.abs(st.stamina - 96.5) < 1e-9);
});

test("kehabisan napas: habis -> exhausted, tak bisa lari, pulih setelah mencapai ambang", () => {
  const st = mk({ stamina: 5 });
  stepStamina(st, 1, { moving: true, dashing: true });
  assert.equal(st.stamina, 0); assert.ok(st.exhausted); assert.ok(!canDash(st));
  st.stallOpen = false; stepStamina(st, 3, { moving: false, dashing: false });      // 12
  assert.ok(st.exhausted);
  stepStamina(st, 2.1, { moving: false, dashing: false });                          // >= 20
  assert.ok(st.stamina >= EXHAUST_RECOVER && !st.exhausted && canDash(st));
});

test("makan: +20 gorengan / +15 air, mengurangi stok, tak bisa saat penuh atau tanpa barang", () => {
  const st = mk({ stamina: 10, inv: { air: 1, gorengan: 1, tisu: 1 } });
  assert.ok(eat(st, "gorengan")); assert.equal(st.stamina, 30); assert.equal(st.inv.gorengan, 0);
  assert.ok(eat(st, "air")); assert.equal(st.stamina, 45);
  assert.ok(!eat(st, "gorengan")); assert.ok(!eat(st, "tisu"));
  assert.ok(!eat(mk({ inv: { air: 1, gorengan: 0, tisu: 0 } }), "air"));
});

test("makan memulihkan status kehabisan napas bila cukup", () => {
  const st = mk({ stamina: 0, exhausted: true, inv: { air: 0, gorengan: 1, tisu: 0 } });
  assert.ok(eat(st, "gorengan")); assert.ok(!st.exhausted);
});

test("dropOverload membuang acak sampai muat 8 slot; tidak menyentuh bila tidak overload", () => {
  const inv = { air: 6, gorengan: 4, tisu: 0 };   // 8 slot
  assert.equal(dropOverload(inv, () => 0), 0);
  const big = { air: 8, gorengan: 4, tisu: 0 };   // 10 slot -> buang 2 slot
  const n = dropOverload(big, () => 0); assert.ok(slotsOf(big) <= 8); assert.ok(n >= 2);
});

test("kabur sukses saat overload: barang jatuh dan dilaporkan; tanpa overload tidak ada yang jatuh", () => {
  const over = mk({ inv: { air: 8, gorengan: 4, tisu: 0 } });
  const r = applyRazia(over, "kabur", { nearAlley: true, rand: () => 0 });
  assert.equal(r.kind, "escaped"); assert.ok(r.dropped >= 2); assert.ok(slotsOf(over.inv) <= 8); assert.match(r.msg, /jatuh/);
  const ok = mk({ inv: { air: 3, gorengan: 6, tisu: 4 } });
  const r2 = applyRazia(ok, "kabur", { nearAlley: true, rand: () => 0 });
  assert.equal(r2.dropped, 0); assert.equal(slotsOf(ok.inv), 8);
});
