// Simulasi laba harian. Parameter: jumlah pembeli berminat yang ditemui pemain per hari.
import { planWants, trySale, buyPrice, slotsOf } from "../src/economy.js";
import { BUYER_TYPES, AGENTS, DAILY_COST } from "../src/data.js";
const TYPES = Object.keys(BUYER_TYPES), agent = AGENTS[0];
function day(encounters, priceKey, rep = 0) {
  const inv = { air: 0, gorengan: 0, tisu: 0 }; let cash = 0, kulak = 0, sold = 0;
  const restock = () => { const add = { air: 3, gorengan: 6, tisu: 4 }; for (const k in add) { inv[k] += add[k]; kulak += buyPrice(k, agent) * add[k]; } };
  restock(); let trips = 1;
  for (let e = 0; e < encounters; e++) {
    const typeId = TYPES[Math.floor(Math.random() * TYPES.length)];
    const wants = planWants(typeId);
    if (slotsOf(inv) <= 1) { restock(); trips++; }
    const pk = priceKey === "pintar" ? ({ tinggi: "murah", menengah: "normal", rendah: "patok" })[BUYER_TYPES[typeId].sens] : priceKey;
    const r = trySale({ typeId, wants, inv, priceKey: pk, pitchKey: BUYER_TYPES[typeId].pitch, rep });
    if (r.ok) { cash += r.revenue; sold++; }
  }
  return { net: cash - kulak - DAILY_COST, sold, trips };
}
const avg = (f, n = 4000) => { let s = 0, c = 0, t = 0; for (let i = 0; i < n; i++) { const r = f(); s += r.net; c += r.sold; t += r.trips; } return `laba bersih ${Math.round(s / n)} | terjual ${(c / n).toFixed(1)} | angkut ${(t / n).toFixed(1)}`; };
for (const enc of [8, 12, 16, 22, 30, 40]) for (const p of ["murah", "normal", "patok", "pintar"]) console.log(`pembeli ${String(enc).padStart(2)} ${p.padEnd(6)}`, avg(() => day(enc, p)));
