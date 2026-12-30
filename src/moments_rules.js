// Aturan murni "momen kaget" (GDD bagian 10): batas harian, akibat, dan hitungan. Tanpa DOM.
import { ITEMS } from "./data.js";
import { slotsOf } from "./economy.js";

// Batas per hari, peluang per detik (saat syaratnya terpenuhi), dan jeda minimum antar momen apa pun.
export const MOMENTS = {
  ngebut: { cap: 3 },                    // dipicu saat menyeberang jalan (peluang per penyeberangan)
  banjir: { cap: 1, rate: 1 / 300 },
  uang:   { cap: 2, rate: 1 / 160 },
  sultan: { cap: 1, rate: 1 / 220 },
  hewan:  { cap: 1, rate: 1 / 12 },      // hanya di gang saat membawa gorengan
  lampu:  { cap: 1, rate: 1 / 260 },
};
export const GLOBAL_COOLDOWN = 20;       // detik
export const CROSS_CHANCE = 0.55;        // peluang kendaraan ngebut per kali menyeberang
export const WARN_SECONDS = 1.3;

export const newCounts = () => Object.fromEntries(Object.keys(MOMENTS).map((k) => [k, 0]));
export const canTrigger = (counts, id) => counts[id] < MOMENTS[id].cap;

// Hapus n unit acak dari nampan (rusak/dicuri). Mengembalikan jumlah yang benar-benar hilang.
export function damageItems(inv, n, rand = Math.random, only = null) {
  let lost = 0;
  for (; lost < n;) {
    const have = Object.keys(inv).filter((k) => inv[k] > 0 && (!only || only.includes(k)));
    if (!have.length) break;
    inv[have[Math.floor(rand() * have.length)]] -= 1;
    lost++;
  }
  return lost;
}

const between = (a, b, rand) => a + rand() * (b - a);

// Terserempet: stamina -25..-40, 1-2 barang rusak. Mengembalikan ringkasan.
export function serempet(st, rand = Math.random) {
  const stam = Math.round(between(25, 40, rand));
  st.stamina = Math.max(0, st.stamina - stam);
  const lost = damageItems(st.inv, rand() < 0.5 ? 1 : 2, rand);
  return { stamina: stam, lost };
}

export const KLAKSON_STUN = 1.5;

// Uang jatuh: Rp5.000-15.000 (kelipatan 1.000). Heat +5 bila disimpan dan ada petugas dekat.
export const moneyAmount = (rand = Math.random) => Math.round(between(5, 15, rand)) * 1000;
export const MONEY_HEAT = 5, MONEY_REP = 3, OFFICER_NEAR = 8;
export function resolveMoney(st, choice, amount, officerNear) {
  if (choice === "balik") { st.rep = Math.min(100, st.rep + MONEY_REP); return { kind: "balik", rep: MONEY_REP }; }
  st.cash += amount;
  const heat = officerNear ? MONEY_HEAT : 0;
  st.heat = Math.min(100, st.heat + heat);
  return { kind: "simpan", cash: amount, heat };
}

// Pembeli sultan: borong seluruh tumpukan item terbanyak (min. 4 unit, maks. 8) dengan harga 1,6x.
export const SULTAN_MULT = 1.6, SULTAN_MIN = 4, SULTAN_MAX = 8;
export function sultanOffer(inv) {
  let best = null;
  for (const k of Object.keys(ITEMS)) if (inv[k] >= SULTAN_MIN && (!best || inv[k] > inv[best])) best = k;
  if (!best) return null;
  const qty = Math.min(SULTAN_MAX, inv[best]);
  return { item: best, qty, total: Math.round((ITEMS[best].jual * SULTAN_MULT * qty) / 100) * 100 };
}
export function sellSultan(st, offer) {
  if ((st.inv[offer.item] || 0) < offer.qty) return false;   // stok berubah sejak penawaran
  st.inv[offer.item] -= offer.qty;
  st.cash += offer.total;
  return true;
}

// Hewan mengejar: mencuri 1-2 gorengan.
export const stealGorengan = (inv, rand = Math.random) => damageItems(inv, rand() < 0.5 ? 1 : 2, rand, ["gorengan"]);

// Banjir: tiap 8 detik di dalam genangan, 1 gorengan rusak; jalan x0,7.
export const FLOOD_SPEED = 0.7, FLOOD_SPOIL_EVERY = 8, FLOOD_SECONDS = 40;

// Mati lampu di gang: copet tiap 15 detik di gelap (35%), Rp3.000-8.000; Heat turun ekstra 2/detik.
export const COPET_EVERY = 15, COPET_CHANCE = 0.35, DARK_COOL = 2, DARK_SECONDS = 60;
export function copet(st, rand = Math.random) {
  if (st.cash <= 0) return 0;
  const amt = Math.min(st.cash, Math.round(between(3, 8, rand)) * 1000);
  st.cash -= amt;
  return amt;
}

// Pemain di jalan: ada di dalam salah satu jalur jalan (2 tile)?
export const totalUnits = (inv) => Object.values(inv).reduce((s, n) => s + n, 0);
export { slotsOf };

// Arah gambar kendaraan. Di gambar asli, bagian depan kendaraan menghadap ke sisi layar: semua "depan" ke kiri-bawah,
// "belakang" ke kanan-atas kecuali motor (kiri-atas). Dicermin bila arah gerak (di, dj dalam grid) berlawanan.
// Gerak sejajar sumbu grid: di layar selalu miring 2:1, jadi gambar yang sudah sejajar sumbu tak perlu diputar lagi.
export function vehicleFacing(di, dj, kind) {
  const sx = di - dj, sy = di + dj, dir = sy > 0 ? "depan" : "belakang";
  const front = dir === "depan" || kind.startsWith("motor") ? -1 : 1;
  return { dir, flip: Math.sign(sx) !== front };
}
