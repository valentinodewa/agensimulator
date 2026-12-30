// Aturan jual-beli murni (tanpa DOM) supaya bisa diuji di Node.
import { ITEMS, BUYER_TYPES, PRICE_OPTIONS, SENS, CAPACITY } from "./data.js";

const round100 = (n) => Math.round(n / 100) * 100;

export const sellPrice = (item, priceKey) => round100(ITEMS[item].jual * PRICE_OPTIONS[priceKey].f);
export const buyPrice = (item, agent) => round100(ITEMS[item].kulak * agent.mult);

export const slotsOf = (inv) => Object.entries(inv).reduce((s, [k, n]) => s + ITEMS[k].slot * n, 0);
export const fmtRp = (n) => (n < 0 ? "−" : "") + "Rp" + Math.abs(Math.round(n)).toLocaleString("id-ID");

// Satu pembeli membeli 2-3 unit sekaligus (GDD bagian 6).
export function planWants(typeId, rand = Math.random) {
  const pool = BUYER_TYPES[typeId].items;
  const total = 2 + (rand() < 0.5 ? 1 : 0);
  const wants = {};
  for (let k = 0; k < total; k++) {
    const it = pool[Math.floor(rand() * pool.length)];
    wants[it] = (wants[it] || 0) + 1;
  }
  return wants;
}

// Jumlah yang benar-benar bisa dilayani dari stok nampan.
export function fulfillable(wants, inv) {
  const out = {};
  for (const [it, q] of Object.entries(wants)) {
    const n = Math.min(q, inv[it] || 0);
    if (n > 0) out[it] = n;
  }
  return out;
}

export const total = (items, priceKey) =>
  Object.entries(items).reduce((s, [it, q]) => s + sellPrice(it, priceKey) * q, 0);

// Toleransi markup (GDD 11): tiap 25 poin reputasi pembeli memaafkan +5% harga. Patok = +25%,
// jadi penalti patok menyusut sebanyak itu (rep 100 -> tinggal 20% dari penalti dasar).
export const MARKUP_STEP = 0.05, PATOK_MARKUP = 0.25;
export const patokFactor = (rep) => Math.max(0, 1 - ((rep / 25) * MARKUP_STEP) / PATOK_MARKUP);

// Tingkat reputasi untuk HUD dan notifikasi.
export const REP_TIERS = [
  { min: 0, label: "Pendatang" }, { min: 25, label: "Dikenal" }, { min: 50, label: "Langganan" }, { min: 75, label: "Andalan" },
];
export const repTier = (rep) => [...REP_TIERS].reverse().find((t) => rep >= t.min);

// Peluang beli. pitchKey null = waktu habis. rep 0..100.
export function saleChance(typeId, priceKey, pitchKey, rep, heat = 0, bonus = 0) {
  const t = BUYER_TYPES[typeId], s = SENS[t.sens];
  let c = 0.6; // dasar rendah: harga normal + pitch cocok = 0,75; harga jadi pilihan nyata
  if (priceKey === "murah") c += s.murahBonus;
  if (priceKey === "patok") c -= s.patokPenalty * patokFactor(rep);
  if (pitchKey === null) c -= 0.15;
  else c += pitchKey === t.pitch ? 0.15 : -0.05;
  c += Math.min(0.15, rep * 0.0015);
  if (heat >= 50) c -= 0.15; // Heat sekitar tinggi: pembeli ragu
  c += bonus;                // event (mis. hujan)
  return Math.min(0.95, Math.max(0.05, c));
}

// Menjual: mengubah inv, mengembalikan {sold, revenue} atau null bila gagal beli.
export function trySale({ typeId, wants, inv, priceKey, pitchKey, rep, heat = 0, bonus = 0, rand = Math.random }) {
  const items = fulfillable(wants, inv);
  if (!Object.keys(items).length) return { ok: false, reason: "stok" };
  const chance = saleChance(typeId, priceKey, pitchKey, rep, heat, bonus);
  if (rand() >= chance) return { ok: false, reason: "tolak", chance };
  for (const [it, q] of Object.entries(items)) inv[it] -= q;
  return { ok: true, sold: items, revenue: total(items, priceKey), chance };
}

// Kulakan: kembalikan pesan galat atau null (lalu mutasi dilakukan pemanggil).
// boughtToday: jumlah yang sudah dikulak hari ini per barang (batas harian, mis. tisu 12).
export const dailyLeft = (item, boughtToday = {}) => (ITEMS[item].dailyMax ? Math.max(0, ITEMS[item].dailyMax - (boughtToday[item] || 0)) : Infinity);
export function checkBuy({ agent, stock, item, qty, cash, inv, boughtToday = {} }) {
  if (qty <= 0) return "Jumlah belum dipilih";
  if (qty > (stock[item] || 0)) return "Stok agen tidak cukup";
  if (qty > dailyLeft(item, boughtToday)) return `Batas ${ITEMS[item].name.toLowerCase()} hari ini ${ITEMS[item].dailyMax} (sisa ${dailyLeft(item, boughtToday)})`;
  const cost = buyPrice(item, agent) * qty;
  if (cost > cash) return "Uang tidak cukup";
  if (slotsOf(inv) + ITEMS[item].slot * qty > CAPACITY + 1e-9) return "Nampan penuh";
  return null;
}
