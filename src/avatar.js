// Katalog dan aturan penampilan karakter (murni, tanpa DOM). Aset: assets/karakter/<bagian>/<id>.png, lihat docs/PANDUAN_KARAKTER.md.
export const GENDERS = ["pria", "wanita"];
export const GENDER_LABEL = { pria: "Pria", wanita: "Wanita" };

// Urutan tumpukan gambar (bawah ke atas) dan urutan tab di lemari.
export const LAYER_ORDER = ["sandal", "celana", "baju", "wadah", "rambut", "topi"];
export const PART_LABEL = { rambut: "Rambut", topi: "Topi", baju: "Baju", celana: "Celana", sandal: "Sandal", wadah: "Wadah" };
export const PARTS = ["rambut", "topi", "baju", "celana", "sandal", "wadah"];

// gender null = untuk semua. none = pilihan "tidak memakai" (tanpa gambar).
export const CATALOG = {
  rambut: [
    { id: "cepak", nama: "Cepak", gender: "pria" }, { id: "belah", nama: "Belah samping", gender: "pria" }, { id: "ikal", nama: "Ikal", gender: "pria" },
    { id: "kuncir", nama: "Kuncir", gender: "wanita" }, { id: "panjang", nama: "Panjang", gender: "wanita" }, { id: "bob", nama: "Bob", gender: "wanita" },
  ],
  topi: [{ id: "tanpa", nama: "Tanpa topi", none: true }, { id: "baseball", nama: "Topi baseball" }, { id: "caping", nama: "Caping" }, { id: "kupluk", nama: "Kupluk" }],
  baju: [{ id: "kaos", nama: "Kaos" }, { id: "kemeja", nama: "Kemeja" }, { id: "jaket", nama: "Jaket" }],
  celana: [{ id: "pendek", nama: "Celana pendek" }, { id: "panjang", nama: "Celana panjang" }, { id: "rok", nama: "Rok", gender: "wanita" }],
  sandal: [{ id: "jepit", nama: "Sandal jepit" }, { id: "sepatu", nama: "Sepatu" }],
  wadah: [{ id: "nampan", nama: "Nampan kayu" }, { id: "keranjang", nama: "Keranjang" }, { id: "kotak", nama: "Kotak gabus" }],
};
// Bagian yang boleh diwarnai ulang (putar rona), dan pilihan rona (derajat).
export const COLORABLE = new Set(["topi", "baju", "celana", "sandal"]);
export const HUES = [0, 35, 90, 150, 200, 260, 310];

export const bodyPath = (gender) => `assets/karakter/badan/${gender}.png`;
export const layerPath = (part, id) => `assets/karakter/${part}/${id}.png`;

export const optionsFor = (part, gender) => CATALOG[part].filter((o) => !o.gender || o.gender === gender);

export function defaultOutfit(gender) {
  const o = {};
  for (const part of PARTS) {
    const first = optionsFor(part, gender).find((x) => !x.none) || optionsFor(part, gender)[0];
    o[part] = { id: first.id, hue: 0 };
  }
  o.topi = { id: "tanpa", hue: 0 };
  if (gender === "wanita") o.celana = { id: "rok", hue: 0 };
  return o;
}

// Rapikan outfit hasil save/awan: buang pilihan tak dikenal atau salah gender, isi yang kosong dengan bawaan.
export function normalizeOutfit(outfit, gender) {
  const base = defaultOutfit(gender), out = {};
  for (const part of PARTS) {
    const v = outfit && outfit[part];
    const ok = v && optionsFor(part, gender).some((x) => x.id === v.id);
    out[part] = ok ? { id: v.id, hue: COLORABLE.has(part) && HUES.includes(v.hue) ? v.hue : 0 } : base[part];
  }
  return out;
}

// Daftar lapisan yang harus digambar, berurutan. avail(path) -> boolean (file ada).
export function layersFor(gender, outfit, avail = () => true) {
  const list = [];
  for (const part of LAYER_ORDER) {
    const v = outfit[part];
    if (!v) continue;
    const opt = CATALOG[part].find((x) => x.id === v.id);
    if (!opt || opt.none) continue;
    const path = layerPath(part, v.id);
    if (avail(path)) list.push({ part, id: v.id, path, hue: COLORABLE.has(part) ? v.hue : 0 });
  }
  return list;
}

// Gender terkunci selamanya: sekali dipilih tidak bisa diganti. Mengembalikan galat atau null.
export function lockGender(profile, gender) {
  if (!GENDERS.includes(gender)) return "Pilihan tidak dikenal";
  if (profile.gender) return "Gender sudah terkunci dan tidak bisa diubah";
  profile.gender = gender;
  profile.outfit = defaultOutfit(gender);
  return null;
}
