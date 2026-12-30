// Angka inti MVP Tier 1 (GDD bagian 4, 6, 11). Ubah di sini saat tuning.
export const START_CASH = 50000;
export const DAILY_COST = 15000;
export const CAPACITY = 10;        // slot nampan Tier 1
export const DAY_SECONDS = 360;    // satu hari game = 6 menit nyata
export const START_HOUR = 6;       // hari berjalan 06:00 -> 24:00
export const END_HOUR = 24;

export const ITEMS = {
  air:       { name: "Air mineral", slot: 1,   kulak: 2000, jual: 4000, icon: "assets/ikon_barang/air.png", eat: 15 },
  gorengan:  { name: "Gorengan",    slot: 0.5, kulak: 1000, jual: 2500, icon: "assets/ikon_barang/gorengan.png", spoils: true, eat: 20 },
  tisu:      { name: "Tisu",        slot: 0.5, kulak: 1500, jual: 3000, icon: "assets/ikon_barang/tisu.png", dailyMax: 12 },
};
export const ITEM_IDS = Object.keys(ITEMS);

// building = id bangunan di map.js; stok direset tiap hari.
export const AGENTS = [
  { id: "agen_pasar_induk", name: "Pasar Induk",    mult: 1.0,  stock: { air: 40, gorengan: 60, tisu: 25 } },
  { id: "kios_agen_cabang", name: "Cabang Distrik", mult: 1.12, stock: { air: 15, gorengan: 20, tisu: 10 } },
];

export const PRICE_OPTIONS = {
  murah:  { label: "Murah −15%", f: 0.85 },
  normal: { label: "Normal",     f: 1.0 },
  patok:  { label: "Patok +25%", f: 1.25 },
};

export const PITCHES = {
  ramah:     "Ramah / Lokal",
  urgent:    "Urgent / Cuaca",
  borongan:  "Borongan / Diskon",
};
export const PITCH_SECONDS = 7;

// sens: sensitivitas harga. pitch: pitch terbaik. sheet: awalan baris di sprite sheet.
export const BUYER_TYPES = {
  warga:   { label: "Warga",          sheet: "warga",   items: ["air", "gorengan", "tisu"], sens: "menengah", pitch: "ramah" },
  ojol:    { label: "Ojol",           sheet: "ojol",    items: ["air", "gorengan"],         sens: "menengah", pitch: "urgent" },
  anakkos: { label: "Anak kos",       sheet: "anakkos", items: ["gorengan", "tisu"],        sens: "tinggi",   pitch: "borongan" },
  pekerja: { label: "Pekerja kantor", sheet: "pekerja", items: ["air", "tisu"],             sens: "rendah",   pitch: "ramah" },
  sultan:  { label: "Pembeli Sultan", sheet: "pekerja", items: [], sens: "rendah", pitch: "ramah", special: true }, // dipicu momen kaget
};

export const SENS = {
  tinggi:   { murahBonus: 0.25, patokPenalty: 0.50 },
  menengah: { murahBonus: 0.15, patokPenalty: 0.22 },
  rendah:   { murahBonus: 0.08, patokPenalty: 0.10 },
};
