import assert from "node:assert/strict";
import { test } from "node:test";
import { heatLevel, transactionHeat, staminaDrain, escapeChance, hideChance, confiscate, redeemCost,
  ageConfiscated, redeem, applyRazia, FINE } from "../src/heat.js";

const mk = (over = {}) => ({ cash: 50000, inv: { air: 3, gorengan: 6, tisu: 4 }, stamina: 100, heat: 60, rep: 20, day: 1, stallOpen: true, confiscated: [], ...over });

test("level Heat sesuai ambang GDD", () => {
  assert.equal(heatLevel(0).id, "aman");
  assert.equal(heatLevel(24).id, "aman");
  assert.equal(heatLevel(25).id, "waspada");
  assert.equal(heatLevel(50).id, "dikejar");
  assert.equal(heatLevel(75).id, "razia");
  assert.equal(heatLevel(100).id, "razia");
});

test("Heat transaksi: zona larangan +6, Heat>=50 +10, keduanya menumpuk", () => {
  assert.equal(transactionHeat({ restricted: false, heat: 0 }), 0);
  assert.equal(transactionHeat({ restricted: true, heat: 10 }), 6);
  assert.equal(transactionHeat({ restricted: false, heat: 50 }), 10);
  assert.equal(transactionHeat({ restricted: true, heat: 80 }), 16);
});

test("stamina: jalan 0,2/s, overload 0,35/s, lari 10/s", () => {
  assert.equal(staminaDrain({ dash: false, slots: 8 }), 0.2);
  assert.equal(staminaDrain({ dash: false, slots: 8.5 }), 0.35);
  assert.equal(staminaDrain({ dash: true, slots: 10 }), 10);
});

test("peluang kabur: stamina tinggi dan dekat gang membantu; overload dan razia gabungan menyulitkan", () => {
  const base = { stamina: 100, slots: 5, heat: 60, nearAlley: false };
  assert.ok(escapeChance({ ...base, nearAlley: true }) > escapeChance(base));
  assert.ok(escapeChance({ ...base, stamina: 10 }) < escapeChance(base));
  assert.ok(escapeChance({ ...base, slots: 10 }) < escapeChance(base));
  assert.ok(escapeChance({ ...base, heat: 80 }) < escapeChance(base));
  for (const x of [{ stamina: 0, slots: 10, heat: 100 }, { stamina: 100, slots: 0, heat: 0, nearAlley: true }]) {
    const c = escapeChance({ nearAlley: false, ...x });
    assert.ok(c >= 0.05 && c <= 0.9);
  }
  assert.ok(hideChance({ nearAlley: true }) > hideChance({ nearAlley: false }));
});

test("tebusan satu angkut penuh = Rp14.000 (GDD bagian 9)", () => {
  const rec = confiscate({ air: 3, gorengan: 6, tisu: 4 }, 1);
  assert.equal(rec.baseValue, 3 * 2000 + 6 * 1000 + 4 * 1500);
  assert.equal(redeemCost(rec), 14000);
  assert.equal(rec.expiresDay, 4);
  assert.equal(confiscate({ air: 0, gorengan: 0, tisu: 0 }, 1), null);
});

test("bayar: kas -10.000, barang tetap, Heat jadi 10, reputasi -5", () => {
  const st = mk();
  const r = applyRazia(st, "bayar");
  assert.equal(r.kind, "paid");
  assert.equal(st.cash, 50000 - FINE);
  assert.deepEqual(st.inv, { air: 3, gorengan: 6, tisu: 4 });
  assert.equal(st.heat, 10);
  assert.equal(st.rep, 15);
});

test("bayar ditolak bila kas kurang dan tidak mengubah apa pun", () => {
  const st = mk({ cash: 9000 });
  const before = JSON.stringify(st);
  assert.equal(applyRazia(st, "bayar").kind, "error");
  assert.equal(JSON.stringify(st), before);
});

test("kabur berhasil: barang aman, stamina -35, Heat -25", () => {
  const st = mk({ stamina: 80, heat: 60 });
  const r = applyRazia(st, "kabur", { nearAlley: true, rand: () => 0 });
  assert.equal(r.kind, "escaped");
  assert.equal(st.stamina, 45);
  assert.equal(st.heat, 35);
  assert.equal(st.inv.air, 3);
  assert.equal(st.confiscated.length, 0);
});

test("kabur gagal: seluruh nampan disita, Heat 10, reputasi -5, stamina tetap berkurang", () => {
  const st = mk({ stamina: 30 });
  const r = applyRazia(st, "kabur", { rand: () => 0.999 });
  assert.equal(r.kind, "confiscated");
  assert.deepEqual(st.inv, { air: 0, gorengan: 0, tisu: 0 });
  assert.equal(st.confiscated.length, 1);
  assert.equal(st.heat, 10);
  assert.equal(st.rep, 15);
  assert.equal(st.stamina, 0);
});

test("sembunyi berhasil menutup lapak; gagal menyita", () => {
  const ok = mk(); assert.equal(applyRazia(ok, "sembunyi", { nearAlley: true, rand: () => 0 }).kind, "hidden"); assert.equal(ok.stallOpen, false);
  const bad = mk(); assert.equal(applyRazia(bad, "sembunyi", { rand: () => 0.99 }).kind, "confiscated"); assert.equal(bad.confiscated.length, 1);
});

test("tebus: kas dipotong, barang kembali; gagal bila uang kurang atau nampan tak muat", () => {
  const st = mk({ cash: 20000, inv: { air: 0, gorengan: 0, tisu: 0 } });
  st.confiscated.push(confiscate({ air: 3, gorengan: 6, tisu: 4 }, 1));
  assert.equal(redeem({ ...st, cash: 5000 }, 0), "Uang tidak cukup");
  assert.equal(redeem({ ...st, inv: { air: 10, gorengan: 0, tisu: 0 } }, 0), "Nampan tidak muat");
  assert.equal(redeem(st, 0), null);
  assert.equal(st.cash, 6000);
  assert.deepEqual(st.inv, { air: 3, gorengan: 6, tisu: 4 });
  assert.equal(st.confiscated.length, 0);
});

test("pergantian hari: gorengan sitaan basi, sitaan lewat batas hangus", () => {
  const list = [confiscate({ air: 3, gorengan: 6 }, 1), confiscate({ gorengan: 4 }, 1)];
  assert.equal(ageConfiscated(list, 2), 1);                 // rekaman hanya-gorengan habis -> hangus
  assert.deepEqual(list[0].items, { air: 3 });
  assert.equal(redeemCost(list[0]), 3000 + 5000);           // 50% x 6000 + 5000 (gorengan tak dihitung)
  assert.equal(ageConfiscated(list, 5), 1);                 // lewat hari ke-4 -> hangus
  assert.equal(list.length, 0);
});
