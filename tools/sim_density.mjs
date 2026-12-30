// Simulasi kepadatan pembeli: pemain diam di satu titik selama satu hari (360 dtk).
// Menghitung pembeli berminat yang masuk jangkauan tawar (sekali per pembeli).
import { npcs, seedNpcs, updateNpcs, nearestBuyer } from "../src/npc.js";
const spots = { "peron larangan (50,44)": [50, 44], "depan stasiun (42.5,44)": [42.5, 44], "pasar (36,50)": [36.5, 53], "persimpangan Jagir (43,24)": [43, 22], "Jl. Pasar barat (24,45.5)": [24, 46], "gang belakang (22.5,32)": [22.5, 32], "kampung timur (62,40)": [62, 46.5], "lapangan timur (85,50)": [85, 50] };
const RUNS = 30, DT = 0.1, DAY = 360;
for (const [name, [i, j]] of Object.entries(spots)) {
  let total = 0;
  for (let r = 0; r < RUNS; r++) {
    npcs.length = 0; seedNpcs(9, { i, j });
    const seen = new Set(), p = { i, j };
    for (let t = 0; t < DAY; t += DT) {
      updateNpcs(DT, p);
      for (const n of npcs) if (n.wants && Math.hypot(n.i - i, n.j - j) < 1.7) seen.add(n.id);
    }
    total += seen.size;
  }
  console.log(name.padEnd(30), (total / RUNS).toFixed(1), "pembeli berminat / hari");
}
