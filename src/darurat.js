// Mode Darurat (GDD bagian 9): kas habis dan nampan kosong -> titipan 3 air (dipotong fee setelah laku) atau kerja serabutan.
// Murni, tanpa DOM.
import { ITEMS } from "./data.js";
import { slotsOf } from "./economy.js";

export const TITIPAN_QTY = 3;
export const TITIPAN_FEE = 2500;        // bagi hasil ke pemilik titipan per air laku (harga normal 4.000)
export const SERABUTAN_PAY = 8000;
export const SERABUTAN_STAMINA = 40;
export const SERABUTAN_TIME = 0.08;     // fraksi hari (sekitar 29 detik nyata)
const MIN_KULAK = Math.min(...Object.values(ITEMS).map((i) => i.kulak));

// Darurat bila nampan kosong dan kas tak cukup membeli satu barang termurah pun.
export const isEmergency = (st) => slotsOf(st.inv) === 0 && st.cash < MIN_KULAK;

export function takeTitipan(st) {
  if (!isEmergency(st)) return "Mode Darurat hanya saat kas habis dan nampan kosong";
  st.inv.air += TITIPAN_QTY;
  st.titipan = TITIPAN_QTY;
  return null;
}

export function doSerabutan(st) {
  if (!isEmergency(st)) return "Mode Darurat hanya saat kas habis dan nampan kosong";
  if (st.stamina < SERABUTAN_STAMINA) return "Terlalu lelah untuk kerja serabutan";
  st.cash += SERABUTAN_PAY;
  st.stamina -= SERABUTAN_STAMINA;
  st.clock += SERABUTAN_TIME;
  return null;
}

// Air laku diambil dari titipan lebih dulu. Mengembalikan fee yang dipotong dari hasil jualan.
export function settleTitipan(st, sold) {
  const t = st.titipan || 0, n = Math.min(sold.air || 0, t);
  st.titipan = Math.min(t - n, st.inv.air || 0);
  return n * TITIPAN_FEE;
}

// Akhir hari: titipan yang belum laku dikembalikan. Mengembalikan jumlah yang dikembalikan.
export function returnTitipan(st) {
  const n = Math.min(st.titipan || 0, st.inv.air || 0);
  st.inv.air -= n;
  st.titipan = 0;
  return n;
}
