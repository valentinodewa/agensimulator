import assert from "node:assert/strict";
import { test } from "node:test";
import { STEPS, DONE, evaluate, fillText } from "../src/tutorial.js";

const base = { nearAgent: null, slots: 0, modalOpen: false, served: 0, need: 3, restricted: false, heat: 0, pickups: 0, recap: false, ack: false };
const idx = (id) => STEPS.findIndex((s) => s.id === id);

test("urutan langkah mengikuti GDD: modal, kulakan, layani, Heat, kaget, tutup hari", () => {
  assert.deepEqual(STEPS.map((s) => s.id), ["pasar", "kulakan", "layani", "peron", "jual_peron", "info_heat", "kaget", "tutup", "selesai"]);
});

test("tidak maju bila syarat belum terpenuhi", () => {
  assert.equal(evaluate(0, base).step, 0);
  assert.equal(evaluate(idx("layani"), { ...base, served: 2 }).step, idx("layani"));
});

test("maju satu per satu mengikuti ctx", () => {
  assert.equal(evaluate(0, { ...base, nearAgent: "agen_pasar_induk" }).step, 1);
  assert.equal(evaluate(1, { ...base, slots: 8, modalOpen: true }).step, 1);      // dialog masih terbuka
  assert.equal(evaluate(1, { ...base, slots: 8 }).step, 2);
  assert.equal(evaluate(2, { ...base, served: 3 }).step, idx("peron"));
});

test("beberapa langkah bisa terlewati sekaligus bila sudah terpenuhi (mis. sudah di peron)", () => {
  const r = evaluate(idx("peron"), { ...base, restricted: true, heat: 12 });
  assert.equal(r.step, idx("info_heat"));
});

test("langkah info hanya maju lewat ack, dan satu ack tidak melewati dua info", () => {
  assert.equal(evaluate(idx("info_heat"), base).step, idx("info_heat"));
  const r = evaluate(idx("info_heat"), { ...base, ack: true });
  assert.equal(r.step, idx("kaget")); assert.ok(r.ackUsed);
});

test("langkah terakhir selesai dengan ack -> DONE", () => {
  assert.equal(evaluate(idx("selesai"), { ...base, ack: true }).step, DONE);
  assert.equal(evaluate(idx("selesai"), base).step, idx("selesai"));
});

test("DONE tetap DONE", () => { assert.equal(evaluate(DONE, { ...base, ack: true }).step, DONE); });

test("teks menampilkan kemajuan", () => {
  assert.equal(fillText("Layani ({served}/{need})", { served: 5, need: 3 }), "Layani (3/3)");
  assert.equal(fillText("Layani ({served}/{need})", { served: 1, need: 3 }), "Layani (1/3)");
});
