import assert from "node:assert/strict";
import { test } from "node:test";
import { isEmergency, takeTitipan, doSerabutan, settleTitipan, returnTitipan, TITIPAN_FEE, SERABUTAN_PAY } from "../src/darurat.js";

const st = (o = {}) => ({ cash: 0, inv: { air: 0, gorengan: 0, tisu: 0 }, stamina: 100, clock: 0.3, titipan: 0, ...o });

test("darurat hanya bila nampan kosong dan kas < harga kulak termurah", () => {
  assert.equal(isEmergency(st()), true);
  assert.equal(isEmergency(st({ cash: 999 })), true);
  assert.equal(isEmergency(st({ cash: 1000 })), false);
  assert.equal(isEmergency(st({ inv: { air: 1, gorengan: 0, tisu: 0 } })), false);
});

test("titipan: 3 air masuk nampan, ditolak bila tidak darurat", () => {
  const s = st();
  assert.equal(takeTitipan(s), null);
  assert.deepEqual([s.inv.air, s.titipan], [3, 3]);
  assert.ok(takeTitipan(s));              // sudah punya air: tidak darurat lagi
});

test("fee titipan hanya untuk air titipan yang laku", () => {
  const s = st(); takeTitipan(s);
  s.inv.air -= 2;                          // 2 air laku
  assert.equal(settleTitipan(s, { air: 2 }), 2 * TITIPAN_FEE);
  assert.equal(s.titipan, 1);
  s.inv.air -= 1;
  assert.equal(settleTitipan(s, { air: 1 }), TITIPAN_FEE);
  assert.equal(s.titipan, 0);
  assert.equal(settleTitipan(s, { air: 5, tisu: 3 }), 0);   // air dagangan sendiri tak kena fee
});

test("titipan tak laku dikembalikan saat tutup hari", () => {
  const s = st(); takeTitipan(s); s.inv.air -= 1; settleTitipan(s, { air: 1 });
  assert.equal(returnTitipan(s), 2);
  assert.deepEqual([s.inv.air, s.titipan], [0, 0]);
});

test("serabutan: uang masuk, stamina dan waktu berkurang; butuh stamina", () => {
  const s = st();
  assert.equal(doSerabutan(s), null);
  assert.deepEqual([s.cash, s.stamina], [SERABUTAN_PAY, 60]);
  assert.ok(s.clock > 0.3);
  assert.ok(doSerabutan(st({ stamina: 30 })));
  assert.ok(doSerabutan(st({ cash: 5000 })));
});
