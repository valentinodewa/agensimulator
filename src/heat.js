// Aturan Heat, razia, sitaan, dan tebusan (GDD bagian 7-9). Murni, tanpa DOM.
import { ITEMS, CAPACITY } from "./data.js";
import { slotsOf } from "./economy.js";

export const FINE = 10000;          // bayar di tempat (Tier 1)
export const REDEEM_FEE = 5000;     // tebusan = 50% nilai kulak + ini
export const REDEEM_DAYS = 3;       // batas tebus (hari game)
export const OVERLOAD_SLOTS = 8;    // di atas ini jalan lebih capek
export const STAMINA_MAX = 100;
export const HEAT_COOL = 0.2;      // Heat turun per detik di luar zona larangan bila tak terlihat petugas

export const HEAT_LEVELS = [
  { min: 0,  id: "aman",     label: "Aman" },
  { min: 25, id: "waspada",  label: "Waspada" },
  { min: 50, id: "dikejar",  label: "Dikejar" },
  { min: 75, id: "razia",    label: "Razia" },
];
export const heatLevel = (h) => [...HEAT_LEVELS].reverse().find((l) => h >= l.min);
export const clampHeat = (h) => Math.min(100, Math.max(0, h));

// Kenaikan Heat per transaksi: zona larangan +6, dan +10 bila Heat sudah >= 50.
export function transactionHeat({ restricted, heat }) {
  return (restricted ? 6 : 0) + (heat >= 50 ? 10 : 0);
}

// Pengurasan stamina per detik saat bergerak.
export function staminaDrain({ dash, slots }) {
  if (dash) return 10;
  return slots > OVERLOAD_SLOTS ? 0.35 : 0.2;
}

// Kehabisan napas: stamina 0 -> lambat (x0,6) dan tak bisa lari sampai pulih ke EXHAUST_RECOVER.
export const EXHAUST_RECOVER = 20;
export const REST_RATE = 4;           // +/detik saat diam dengan lapak tutup
export const LOW_STAMINA = 20;

export const canDash = (st) => !st.exhausted && st.stamina > 0;

// Satu langkah stamina. st: {stamina, exhausted, stallOpen, inv}. Memutasi st.
export function stepStamina(st, dt, { moving, dashing }) {
  if (moving) st.stamina -= staminaDrain({ dash: dashing, slots: slotsOf(st.inv) }) * dt;
  else if (!st.stallOpen) st.stamina += REST_RATE * dt;
  st.stamina = Math.min(STAMINA_MAX, Math.max(0, st.stamina));
  if (st.stamina <= 0) st.exhausted = true;
  else if (st.exhausted && st.stamina >= EXHAUST_RECOVER) st.exhausted = false;
}

// Makan: tambah stamina dari item; mengembalikan true bila berhasil.
export function eat(st, item) {
  if (!ITEMS[item]?.eat || (st.inv[item] || 0) < 1 || st.stamina >= STAMINA_MAX) return false;
  st.inv[item] -= 1;
  st.stamina = Math.min(STAMINA_MAX, st.stamina + ITEMS[item].eat);
  if (st.exhausted && st.stamina >= EXHAUST_RECOVER) st.exhausted = false;
  return true;
}

// Kabur saat overload: barang acak jatuh sampai muat kembali di batas OVERLOAD_SLOTS. Mengembalikan jumlah unit jatuh.
export function dropOverload(inv, rand = Math.random) {
  let dropped = 0;
  while (slotsOf(inv) > OVERLOAD_SLOTS + 1e-9) {
    const have = Object.keys(inv).filter((k) => inv[k] > 0);
    if (!have.length) break;
    inv[have[Math.floor(rand() * have.length)]] -= 1;
    dropped++;
  }
  return dropped;
}

export function escapeChance({ stamina, slots, heat, nearAlley }) {
  let c = 0.35 + stamina / 200;
  if (slots > OVERLOAD_SLOTS) c -= 0.2;
  if (heat >= 75) c -= 0.15;
  if (nearAlley) c += 0.2;
  return Math.min(0.9, Math.max(0.05, c));
}
export const hideChance = ({ nearAlley }) => (nearAlley ? 0.6 : 0.25);

const kulakValue = (items) => Object.entries(items).reduce((s, [k, q]) => s + ITEMS[k].kulak * q, 0);
export const redeemCost = (rec) => Math.round(rec.baseValue * 0.5) + REDEEM_FEE;

export function confiscate(inv, day) {
  const items = {};
  for (const [k, q] of Object.entries(inv)) if (q > 0) items[k] = q;
  if (!Object.keys(items).length) return null;
  return { items, baseValue: kulakValue(items), expiresDay: day + REDEEM_DAYS };
}

// Pergantian hari: gorengan sitaan basi; sitaan lewat batas hangus. Mengembalikan jumlah yang hangus.
export function ageConfiscated(list, newDay) {
  let forfeited = 0;
  for (let k = list.length - 1; k >= 0; k--) {
    const rec = list[k];
    for (const it of Object.keys(rec.items)) if (ITEMS[it].spoils) delete rec.items[it];
    rec.baseValue = kulakValue(rec.items);
    if (newDay > rec.expiresDay || !Object.keys(rec.items).length) { list.splice(k, 1); forfeited++; }
  }
  return forfeited;
}

// Tebus: pindahkan ke nampan bila uang dan kapasitas cukup. Mengembalikan pesan galat atau null.
export function redeem(st, index) {
  const rec = st.confiscated[index];
  if (!rec) return "Sitaan tidak ditemukan";
  const cost = redeemCost(rec);
  if (cost > st.cash) return "Uang tidak cukup";
  const add = Object.entries(rec.items).reduce((s, [k, q]) => s + ITEMS[k].slot * q, 0);
  if (slotsOf(st.inv) + add > CAPACITY + 1e-9) return "Nampan tidak muat";
  st.cash -= cost;
  for (const [k, q] of Object.entries(rec.items)) st.inv[k] += q;
  st.confiscated.splice(index, 1);
  return null;
}

// Respons razia. st: {cash, inv, stamina, heat, rep, day, stallOpen, confiscated}
// choice: "kabur" | "sembunyi" | "bayar". Mengembalikan {kind, msg} dan memutasi st.
export function applyRazia(st, choice, { nearAlley = false, rand = Math.random } = {}) {
  const seize = (why) => {
    const rec = confiscate(st.inv, st.day);
    if (rec) { st.confiscated.push(rec); for (const k of Object.keys(st.inv)) st.inv[k] = 0; }
    st.rep = Math.max(0, st.rep - 5);
    st.heat = 10;
    return { kind: "confiscated", msg: `${why} Barang disita. Tebus di Pos Penertiban dalam ${REDEEM_DAYS} hari.` };
  };

  if (choice === "bayar") {
    if (st.cash < FINE) return { kind: "error", msg: "Uang tidak cukup untuk denda" };
    st.cash -= FINE;
    st.rep = Math.max(0, st.rep - 5);
    st.heat = 10;
    return { kind: "paid", msg: "Denda dibayar. Barang aman." };
  }
  if (choice === "kabur") {
    const c = escapeChance({ stamina: st.stamina, slots: slotsOf(st.inv), heat: st.heat, nearAlley });
    st.stamina = Math.max(0, st.stamina - 35);
    if (rand() < c) {
      st.heat = clampHeat(st.heat - 25);
      const dropped = dropOverload(st.inv, rand);
      st.exhausted = st.stamina <= 0 || st.exhausted;
      return { kind: "escaped", msg: "Berhasil kabur lewat gang!" + (dropped ? ` Tapi ${dropped} barang jatuh karena nampan terlalu penuh.` : ""), chance: c, dropped };
    }
    return { ...seize("Tertangkap saat kabur."), chance: c };
  }
  if (choice === "sembunyi") {
    const c = hideChance({ nearAlley });
    if (rand() < c) { st.stallOpen = false; st.heat = clampHeat(st.heat - 15); return { kind: "hidden", msg: "Lapak ditutup, kamu lolos dari pandangan.", chance: c }; }
    return { ...seize("Ketahuan bersembunyi."), chance: c };
  }
  return { kind: "error", msg: "Pilihan tidak dikenal" };
}
