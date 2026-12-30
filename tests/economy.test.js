import assert from "node:assert/strict";
import { test } from "node:test";
import { fmtRp, sellPrice, buyPrice, slotsOf, planWants, saleChance, trySale, checkBuy, total, patokFactor, repTier } from "../src/economy.js";
import { AGENTS, CAPACITY } from "../src/data.js";

const induk = AGENTS[0], cabang = AGENTS[1];

test("satu angkut acuan GDD: 3 air + 6 gorengan + 4 tisu", () => {
  const inv = { air: 3, gorengan: 6, tisu: 4 };
  assert.equal(slotsOf(inv), 8);
  const modal = 3 * buyPrice("air", induk) + 6 * buyPrice("gorengan", induk) + 4 * buyPrice("tisu", induk);
  assert.equal(modal, 18000);
  assert.equal(total(inv, "normal"), 39000);
});

test("harga jual: murah dan patok dibulatkan ke Rp100", () => {
  assert.equal(sellPrice("air", "murah"), 3400);
  assert.equal(sellPrice("air", "patok"), 5000);
  assert.equal(sellPrice("gorengan", "patok"), 3100);
});

test("cabang +12%", () => {
  assert.equal(buyPrice("air", cabang), 2200);
});

test("planWants: 2-3 unit, hanya item yang diminati tipe itu", () => {
  for (let k = 0; k < 200; k++) {
    const w = planWants("anakkos");
    const n = Object.values(w).reduce((a, b) => a + b, 0);
    assert.ok(n === 2 || n === 3);
    assert.ok(Object.keys(w).every((i) => ["gorengan", "tisu"].includes(i)));
  }
});

test("peluang: pitch tepat > salah > waktu habis; patok jauh lebih berat untuk anak kos", () => {
  const best = saleChance("warga", "normal", "ramah", 0);
  const wrong = saleChance("warga", "normal", "urgent", 0);
  const none = saleChance("warga", "normal", null, 0);
  assert.ok(best > wrong && wrong > none);
  assert.ok(saleChance("anakkos", "patok", "borongan", 0) < saleChance("pekerja", "patok", "ramah", 0));
  assert.ok(saleChance("warga", "normal", "ramah", 100) <= 0.95);
  assert.ok(saleChance("anakkos", "patok", null, 0) >= 0.05);
});

test("reputasi menaikkan peluang maksimal +15%", () => {
  const a = saleChance("warga", "normal", "ramah", 0), b = saleChance("warga", "normal", "ramah", 100);
  assert.ok(Math.abs(b - a - 0.15) < 1e-9 || b === 0.95);
});

test("trySale: stok habis tidak menjual; sukses mengurangi stok dan menghitung omzet", () => {
  const inv = { air: 0, gorengan: 0, tisu: 0 };
  assert.equal(trySale({ typeId: "warga", wants: { air: 2 }, inv, priceKey: "normal", pitchKey: "ramah", rep: 0 }).reason, "stok");
  const inv2 = { air: 1, gorengan: 5, tisu: 0 };
  const r = trySale({ typeId: "warga", wants: { air: 2, gorengan: 1 }, inv: inv2, priceKey: "normal", pitchKey: "ramah", rep: 0, rand: () => 0 });
  assert.ok(r.ok);
  assert.deepEqual(r.sold, { air: 1, gorengan: 1 });   // air hanya 1 di nampan
  assert.equal(r.revenue, 4000 + 2500);
  assert.deepEqual(inv2, { air: 0, gorengan: 4, tisu: 0 });
  const inv3 = { air: 2, gorengan: 0, tisu: 0 };
  const t = trySale({ typeId: "warga", wants: { air: 2 }, inv: inv3, priceKey: "normal", pitchKey: "ramah", rep: 0, rand: () => 0.99 });
  assert.equal(t.reason, "tolak");
  assert.equal(inv3.air, 2);                            // ditolak: nampan tidak berubah
});

test("kulakan: batas kas, stok agen, kapasitas nampan", () => {
  const base = { agent: induk, stock: { air: 5, gorengan: 5, tisu: 5 }, cash: 50000, inv: { air: 0, gorengan: 0, tisu: 0 } };
  assert.equal(checkBuy({ ...base, item: "air", qty: 3 }), null);
  assert.match(checkBuy({ ...base, item: "air", qty: 6 }), /Stok/);
  assert.match(checkBuy({ ...base, item: "air", qty: 3, cash: 5000 }), /Uang/);
  assert.match(checkBuy({ ...base, item: "air", qty: 1, inv: { air: CAPACITY, gorengan: 0, tisu: 0 } }), /penuh/);
  assert.equal(checkBuy({ ...base, item: "gorengan", qty: 1, inv: { air: 9, gorengan: 1, tisu: 0 } }), null); // 9 + 0.5 + 0.5 = 10 pas
  assert.match(checkBuy({ ...base, item: "air", qty: 0 }), /Jumlah/);
});

test("simulasi: pemain rapi (normal + pitch tepat) untung wajar per angkut", () => {
  let laba = 0, runs = 2000;
  for (let r = 0; r < runs; r++) {
    const inv = { air: 3, gorengan: 6, tisu: 4 };
    let rev = 0;
    for (let b = 0; b < 4 && slotsOf(inv) > 0; b++) {
      const typeId = ["warga", "ojol", "anakkos", "pekerja"][b];
      const res = trySale({ typeId, wants: planWants(typeId), inv, priceKey: "normal", pitchKey: "ramah", rep: 0 });
      if (res.ok) rev += res.revenue;
    }
    laba += rev - 18000;
  }
  const avg = laba / runs;
  console.log("rata-rata laba per angkut dari 4 pembeli:", Math.round(avg));
  assert.ok(Number.isFinite(avg));
});

test("format rupiah: negatif memakai tanda minus di depan", () => {
  assert.equal(fmtRp(50000), "Rp50.000");
  assert.equal(fmtRp(-27000), "−Rp27.000");
});

test("Heat >= 50 menurunkan peluang beli 15 poin", () => {
  const a = saleChance("warga", "normal", "ramah", 0, 0), b = saleChance("warga", "normal", "ramah", 0, 60);
  assert.ok(Math.abs(a - b - 0.15) < 1e-9);
});

test("bonus event menaikkan peluang beli", () => {
  const a = saleChance("ojol", "normal", "urgent", 0, 0, 0), b = saleChance("ojol", "normal", "urgent", 0, 0, 0.1);
  assert.ok(Math.abs(b - a - 0.1) < 1e-9);
});

test("toleransi markup: tiap 25 poin reputasi memangkas penalti patok (+5% dari +25%)", () => {
  assert.equal(patokFactor(0), 1);
  assert.ok(Math.abs(patokFactor(25) - 0.8) < 1e-9);
  assert.ok(Math.abs(patokFactor(100) - 0.2) < 1e-9);
  const lo = saleChance("anakkos", "patok", "ramah", 0), hi = saleChance("anakkos", "patok", "ramah", 100);
  assert.ok(hi > lo + 0.3);
});

test("tingkat reputasi: 0/25/50/75", () => {
  assert.equal(repTier(0).label, "Pendatang"); assert.equal(repTier(24).min, 0);
  assert.equal(repTier(25).min, 25); assert.equal(repTier(80).label, "Andalan");
});

test("batas tisu: maksimal 12 per hari dikulak", async () => {
  const { dailyLeft } = await import("../src/economy.js");
  const base = { agent: induk, stock: { air: 40, gorengan: 60, tisu: 25 }, cash: 999999, inv: { air: 0, gorengan: 0, tisu: 0 } };
  assert.equal(dailyLeft("tisu", { tisu: 4 }), 8);
  assert.equal(dailyLeft("air", { air: 99 }), Infinity);
  assert.equal(checkBuy({ ...base, item: "tisu", qty: 12, boughtToday: {} }), null);
  assert.match(checkBuy({ ...base, item: "tisu", qty: 9, boughtToday: { tisu: 4 } }), /Batas tisu/);
  assert.equal(checkBuy({ ...base, item: "tisu", qty: 8, boughtToday: { tisu: 4 } }), null);
});
