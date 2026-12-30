// Keadaan permainan + save lokal (asongan_save_v1).
import { START_CASH, DAILY_COST, AGENTS, ITEM_IDS, ITEMS } from "./data.js";
import { buyPrice, checkBuy } from "./economy.js";
import { lockGender, normalizeOutfit, GENDERS } from "./avatar.js";
import { settleTitipan, returnTitipan } from "./darurat.js";
import { ageConfiscated, clampHeat, STAMINA_MAX } from "./heat.js";

const KEY = "asongan_save_v1";
const VERSION = 1;
const PROFILE_KEY = "asongan_profile_v1";   // gender + penampilan: terpisah dari save supaya "Main Baru" tidak menghapusnya

const freshStock = () => Object.fromEntries(AGENTS.map((a) => [a.id, { ...a.stock }]));
const zero = () => Object.fromEntries(ITEM_IDS.map((k) => [k, 0]));
const freshDay = () => ({ income: 0, kulak: 0, terjual: 0, bought: {} });

export const state = {
  version: VERSION,
  savedAt: 0,          // Date.now() saat terakhir disimpan (untuk menentukan save terbaru lokal vs awan)
  day: 1,
  clock: 0,            // 0..1 kemajuan hari
  cash: START_CASH,
  rep: 0,
  inv: zero(),
  stock: freshStock(),
  today: freshDay(),
  stamina: STAMINA_MAX,
  exhausted: false,
  heat: 0,
  stallOpen: true,
  confiscated: [],     // [{ items, baseValue, expiresDay }]
  gender: null,        // "pria" | "wanita"; terkunci selamanya setelah dipilih
  outfit: null,        // { bagian: {id, hue} }
  titipan: 0,          // air titipan Mode Darurat yang belum laku
  tutorial: 0,         // indeks langkah tutorial; -1 = selesai/dilewati
};

function saveProfile() {
  try { localStorage.setItem(PROFILE_KEY, JSON.stringify({ gender: state.gender, outfit: state.outfit })); } catch { /* abaikan */ }
}
// Profil lokal adalah sumber kebenaran gender di perangkat ini; save/awan hanya mengisi bila profil belum ada.
function loadProfile() {
  try {
    const p = JSON.parse(localStorage.getItem(PROFILE_KEY) || "null");
    if (p && GENDERS.includes(p.gender)) { state.gender = p.gender; state.outfit = normalizeOutfit(p.outfit, p.gender); }
  } catch { /* abaikan */ }
}
export function chooseGender(gender) {
  const err = lockGender(state, gender);
  if (!err) { saveProfile(); save(); }
  return err;
}
export function setOutfit(outfit) {
  if (!state.gender) return;
  state.outfit = normalizeOutfit(outfit, state.gender);
  saveProfile(); save();
}

let afterSave = null;
export const setAfterSave = (f) => { afterSave = f; };

export function save() {
  state.savedAt = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(state)); afterSave && afterSave(); } catch { /* penyimpanan penuh/ditolak: abaikan */ }
}

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) { loadProfile(); return false; }
    const s = JSON.parse(raw);
    if (s.version !== VERSION) return false;
    Object.assign(state, s, { inv: { ...zero(), ...s.inv }, tutorial: s.tutorial ?? -1, titipan: s.titipan ?? 0, today: { ...freshDay(), ...s.today } }); // save lama tanpa field = sudah lewat
    if (!GENDERS.includes(state.gender)) state.gender = state.outfit = null;
    else state.outfit = normalizeOutfit(state.outfit, state.gender);
    loadProfile();
    return true;
  } catch { return false; }
}

// Terapkan save dari awan (sudah divalidasi versinya). Mengembalikan true bila dipakai.
export function applyRemote(data, savedAt) {
  if (!data || data.version !== VERSION) return false;
  Object.assign(state, data, { inv: { ...zero(), ...data.inv }, tutorial: data.tutorial ?? -1, titipan: data.titipan ?? 0, today: { ...freshDay(), ...data.today }, savedAt });
  if (GENDERS.includes(data.gender)) { state.gender = data.gender; state.outfit = normalizeOutfit(data.outfit, data.gender); saveProfile(); }   // akun menentukan gender
  else { state.gender = state.outfit = null; loadProfile(); }                                                                                  // save awan lama: pakai profil lokal
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* abaikan */ }
  return true;
}

export function reset() {
  localStorage.removeItem(KEY);
  const { gender, outfit } = state;   // gender dan penampilan tidak ikut terhapus
  Object.assign(state, { savedAt: 0, day: 1, clock: 0, cash: START_CASH, rep: 0, inv: zero(), stock: freshStock(), today: freshDay(), stamina: STAMINA_MAX, exhausted: false, heat: 0, stallOpen: true, confiscated: [], titipan: 0, tutorial: 0, gender, outfit });
  if (!state.gender) loadProfile();   // profil lokal tetap berlaku walau save dihapus
}

export function buy(agent, item, qty) {
  const err = checkBuy({ agent, stock: state.stock[agent.id], item, qty, cash: state.cash, inv: state.inv, boughtToday: state.today.bought });
  if (err) return err;
  const cost = buyPrice(item, agent) * qty;
  state.cash -= cost;
  state.today.kulak += cost;
  state.today.bought[item] = (state.today.bought[item] || 0) + qty;
  state.stock[agent.id][item] -= qty;
  state.inv[item] += qty;
  save();
  return null;
}

export function recordSale(sold, revenue) {
  const fee = settleTitipan(state, sold);   // bagi hasil air titipan (Mode Darurat)
  revenue -= fee;
  state.cash += revenue;
  state.today.income += revenue;
  state.today.terjual += Object.values(sold).reduce((a, b) => a + b, 0);
  state.rep = Math.min(100, state.rep + 1);
  save();
  return fee;
}

// Tutup hari: biaya harian, gorengan basi, stok agen direset. Mengembalikan ringkasan.
export function endDay() {
  const basi = ITEM_IDS.filter((k) => ITEMS[k].spoils).reduce((s, k) => s + state.inv[k], 0);
  for (const k of ITEM_IDS) if (ITEMS[k].spoils) state.inv[k] = 0;
  const titipanBalik = returnTitipan(state);
  const bayar = Math.min(state.cash, DAILY_COST);
  state.cash -= bayar;
  const hangus = ageConfiscated(state.confiscated, state.day + 1);
  const recap = { day: state.day, ...state.today, biaya: DAILY_COST, dibayar: bayar, basi, titipanBalik, hangus, kas: state.cash };
  state.day += 1;
  state.stamina = STAMINA_MAX;           // ganti hari: stamina penuh
  state.exhausted = false;
  state.heat = clampHeat(state.heat - 15);
  state.clock = 0;
  state.stock = freshStock();
  state.today = freshDay();
  save();
  return recap;
}
