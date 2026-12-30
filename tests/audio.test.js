import assert from "node:assert/strict";
import { test } from "node:test";
import { midiFreq, TRACKS, SFX } from "../src/audio.js";

test("midiFreq: A4 = 440 Hz, oktaf = 2x", () => {
  assert.equal(midiFreq(69), 440);
  assert.ok(Math.abs(midiFreq(81) - 880) < 1e-9);
});

test("pola musik: bass dan lead sama panjang (64 langkah) dan nada valid", () => {
  for (const [name, t] of Object.entries(TRACKS)) {
    assert.equal(t.bass.length, 64, name);
    assert.equal(t.lead.length, 64, name);
    for (const n of [...t.bass, ...t.lead]) assert.ok(n === 0 || (n >= 36 && n <= 96), `${name}: ${n}`);
  }
});

test("efek suara: semua nada punya durasi dan volume wajar", () => {
  for (const [name, notes] of Object.entries(SFX)) {
    assert.ok(notes.length > 0, name);
    for (const [dt, m, d, type, v] of notes) {
      assert.ok(dt >= 0 && d > 0 && d < 1 && v > 0 && v <= 1 && m > 0 && ["square", "triangle", "sawtooth", "sine"].includes(type), name);
    }
  }
});
