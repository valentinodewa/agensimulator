import test from "node:test";
import assert from "node:assert/strict";
import { npcs, updateNpcs } from "../src/npc.js";

const mk = (over = {}) => ({ id: 9001, typeId: "warga", i: 10, j: 10, to: [40, 10], speed: 1.5, wants: { air: 1 }, mode: "walk", frame: 1, t: 0, facing: "depan", flip: false, ...over });
const player = { i: 11.5, j: 10 };   // 1,5 tile: di dalam jarak tawar
const run = (n, secs, offering) => {
  npcs.length = 0; npcs.push(n);
  for (let k = 0; k < secs * 10; k++) { npcs.length = 1; npcs[0] = n; updateNpcs(0.1, player, Date.now(), offering); }
};

test("pembeli yang mau beli berhenti saat pemain dekat dan lapak buka", () => {
  const n = mk(); run(n, 3, true);
  assert.equal(n.i, 10); assert.equal(n.frame, 0);
});
test("lapak tutup: pembeli tetap berjalan", () => {
  const n = mk(); run(n, 3, false);
  assert.ok(n.i > 10.5);
});
test("pembeli tanpa pesanan tidak berhenti", () => {
  const n = mk({ wants: null }); run(n, 3, true);
  assert.ok(n.i > 10.5);
});
test("berhenti paling lama 10 detik lalu lanjut jalan", () => {
  const n = mk(); run(n, 12, true);
  assert.ok(n.i > 10.5);
});

test("pembeli di luar jarak tawar tetap berjalan", () => {
  const n = mk({ i: 6 }); run(n, 1, true);
  assert.ok(n.i > 6.5);
});
