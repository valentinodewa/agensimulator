// Seberapa sering momen kaget muncul per hari (360 dtk) untuk pemain yang berdiri di satu titik.
import { createMoments } from "../src/moments.js";
const spots = { "depan stasiun (42.5,44)": [42.5, 44], "gang belakang (22.5,32) + gorengan": [22.5, 32], "persimpangan (39.5,47.5)": [39.5, 47.5] };
for (const [name, [i, j]] of Object.entries(spots)) {
  const tot = {}; const RUNS = 200;
  for (let r = 0; r < RUNS; r++) {
    const state = { day: 1, stamina: 100, cash: 50000, rep: 0, heat: 0, stallOpen: true, inv: { air: 3, gorengan: 6, tisu: 4 } };
    const hooks = { warn() {}, toast() {}, spawnSultan() {}, sultanAlive: () => false };
    const m = createMoments({ state, player: { i, j }, officers: [], hooks });
    for (let t = 0; t < 360; t += 0.1) m.update(0.1);
    for (const [k, v] of Object.entries(m.debug().counts)) tot[k] = (tot[k] || 0) + v;
  }
  console.log(name.padEnd(36), Object.entries(tot).map(([k, v]) => `${k} ${(v / RUNS).toFixed(2)}`).join(" | "));
}
