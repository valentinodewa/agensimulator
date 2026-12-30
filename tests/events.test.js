import assert from "node:assert/strict";
import { test, beforeEach } from "node:test";
import { setActive, inArea, eventAt, shelters, saleBonus, effectiveHeat, remainingText, zonesWith } from "../src/events.js";

const NOW = 1_000_000;
const ev = (type, area, endsInMs = 60000) => ({ id: type + area, type, area, endsAt: NOW + endsInMs });
beforeEach(() => setActive([]));

test("area dikenali dari koordinat (peron i42-55, j30-54)", () => {
  assert.ok(inArea("peron", 47, 40));
  assert.ok(!inArea("peron", 47, 28));
  assert.ok(inArea("depan_stasiun", 39, 28));
  assert.ok(!inArea("tidak_ada", 0, 0));
});

test("event kedaluwarsa tidak berlaku", () => {
  setActive([ev("hujan", "peron", -1)]);
  assert.equal(eventAt("hujan", 15, 3, NOW), null);
  assert.equal(zonesWith("hujan", NOW).length, 0);
});

test("hujan: separuh pembeli (id genap) berteduh, hanya di dalam area", () => {
  setActive([ev("hujan", "peron")]);
  assert.ok(shelters({ id: 2, i: 47, j: 40 }, NOW));
  assert.ok(!shelters({ id: 3, i: 47, j: 40 }, NOW));
  assert.ok(!shelters({ id: 2, i: 70, j: 40 }, NOW));
});

test("hujan: bonus beli hanya untuk pemain di area", () => {
  setActive([ev("hujan", "peron")]);
  assert.equal(saleBonus({ i: 47, j: 40 }, NOW), 0.1);
  assert.equal(saleBonus({ i: 5, j: 40 }, NOW), 0);
});

test("razia: Heat efektif minimal 75 di area, tidak menurunkan Heat yang lebih tinggi", () => {
  setActive([ev("razia", "peron")]);
  assert.equal(effectiveHeat(10, { i: 47, j: 40 }, NOW), 75);
  assert.equal(effectiveHeat(90, { i: 47, j: 40 }, NOW), 90);
  assert.equal(effectiveHeat(10, { i: 5, j: 40 }, NOW), 10);
});

test("hitung mundur", () => {
  assert.equal(remainingText({ endsAt: NOW + 125000 }, NOW), "2:05");
  assert.equal(remainingText({ endsAt: NOW - 5 }, NOW), "0:00");
});
