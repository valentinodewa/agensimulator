import assert from "node:assert/strict";
import { test } from "node:test";
import { recolor, rgb2hsl, hsl2rgb } from "../src/recolor.js";
import { CATALOG, ALL_VARIANTS, parseVid, vid } from "../src/buildings.js";

const px = (...c) => new Uint8ClampedArray(c.flatMap((x) => [...x, 255]));

test("rgb <-> hsl bolak-balik", () => {
  for (const c of [[200, 80, 40], [10, 200, 120], [90, 90, 200], [128, 128, 128]]) {
    const back = hsl2rgb(...rgb2hsl(...c));
    c.forEach((v, i) => assert.ok(Math.abs(v - back[i]) <= 2, `${c} -> ${back}`));
  }
});

test("atap genteng terakota berubah jadi abu-biru, dinding krem tidak ikut", () => {
  const roof = [190, 80, 50], wall = [225, 200, 160];
  const a = px(roof, wall); recolor(a, { roof: "abu" });
  const [h, s] = rgb2hsl(a[0], a[1], a[2]);
  assert.ok(h > 190 && h < 235 && s < 0.2, `atap: h=${h} s=${s}`);
  assert.deepEqual([...a.slice(4, 7)], wall);
});

test("dinding krem berubah sesuai cat, atap tidak ikut", () => {
  const roof = [190, 80, 50], wall = [225, 200, 160];
  const a = px(roof, wall); recolor(a, { wall: "hijau" });
  const [h] = rgb2hsl(a[4], a[5], a[6]);
  assert.ok(h > 80 && h < 110, `dinding: h=${h}`);
  assert.deepEqual([...a.slice(0, 3)], roof);
});

test("putar rona hanya untuk warna jenuh; abu dan piksel transparan tetap", () => {
  const grey = [120, 120, 120], red = [200, 40, 40];
  const a = new Uint8ClampedArray([...grey, 255, ...red, 255, 0, 0, 0, 0]); recolor(a, { hue: 120 });
  assert.deepEqual([...a.slice(0, 3)], grey);
  const [h] = rgb2hsl(a[4], a[5], a[6]); assert.ok(h > 110 && h < 130);
  assert.deepEqual([...a.slice(8, 12)], [0, 0, 0, 0]);
});

test("katalog: id varian unik, dapat di-parse, ukuran sesuai kategori", () => {
  assert.equal(new Set(ALL_VARIANTS).size, ALL_VARIANTS.length);
  assert.ok(ALL_VARIANTS.length >= 60);
  assert.deepEqual(parseVid(vid("ruko", 3, "putih", "abu", 0, true)), { base: "ruko", n: 3, wall: "putih", roof: "abu", hue: 0, flip: true });
  for (const id of CATALOG.rumah) assert.equal(parseVid(id).n, 2);
  for (const id of CATALOG.gedung) assert.equal(parseVid(id).n, 5);
});
