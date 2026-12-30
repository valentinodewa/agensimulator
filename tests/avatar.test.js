import assert from "node:assert/strict";
import { test } from "node:test";
import { lockGender, defaultOutfit, normalizeOutfit, optionsFor, layersFor, CATALOG, PARTS } from "../src/avatar.js";

test("gender terkunci: pilihan kedua ditolak dan data tidak berubah", () => {
  const p = { gender: null, outfit: null };
  assert.equal(lockGender(p, "pria"), null);
  const snap = JSON.stringify(p);
  assert.ok(lockGender(p, "wanita"));
  assert.ok(lockGender(p, "pria"));
  assert.equal(JSON.stringify(p), snap);
  assert.ok(lockGender({ gender: null }, "lainnya"));
});

test("pilihan per gender: rok dan rambut menyesuaikan", () => {
  assert.ok(!optionsFor("celana", "pria").some((o) => o.id === "rok"));
  assert.ok(optionsFor("celana", "wanita").some((o) => o.id === "rok"));
  assert.ok(optionsFor("rambut", "pria").every((o) => o.gender === "pria"));
  assert.ok(optionsFor("rambut", "wanita").every((o) => o.gender === "wanita"));
});

test("outfit bawaan lengkap dan valid untuk kedua gender", () => {
  for (const g of ["pria", "wanita"]) {
    const o = defaultOutfit(g);
    for (const part of PARTS) assert.ok(optionsFor(part, g).some((x) => x.id === o[part].id), `${g} ${part}`);
  }
});

test("normalizeOutfit membuang pilihan salah gender / tak dikenal / rona tak valid", () => {
  const o = normalizeOutfit({ rambut: { id: "kuncir", hue: 0 }, celana: { id: "rok", hue: 35 }, baju: { id: "jubah", hue: 0 }, sandal: { id: "jepit", hue: 999 } }, "pria");
  assert.equal(o.rambut.id, "cepak");
  assert.equal(o.celana.id, "pendek");
  assert.equal(o.baju.id, "kaos");
  assert.equal(o.sandal.hue, 0);
  assert.deepEqual(normalizeOutfit(null, "wanita"), defaultOutfit("wanita"));
});

test("layersFor: urutan tumpukan, melewati 'tanpa' dan file yang tidak ada", () => {
  const o = defaultOutfit("pria"); o.topi = { id: "baseball", hue: 90 };
  const ls = layersFor("pria", o);
  assert.deepEqual(ls.map((l) => l.part), ["sandal", "celana", "baju", "wadah", "rambut", "topi"]);
  assert.equal(ls.at(-1).hue, 90);
  assert.equal(ls.find((l) => l.part === "rambut").hue, 0);
  assert.equal(layersFor("pria", defaultOutfit("pria")).some((l) => l.part === "topi"), false);
  assert.equal(layersFor("pria", o, (p) => !p.includes("baju")).some((l) => l.part === "baju"), false);
});
