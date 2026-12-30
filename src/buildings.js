// Katalog bangunan: satu aset dasar -> banyak varian (ukuran footprint n, warna dinding/atap, putar rona, cermin).
// Id varian: "<dasar>.<n>.<dinding>.<atap>.<rona>" + ".f" untuk cermin. Dipakai generator peta dan pemuat aset.
export const BASES = {
  ruko:   { src: "assets/bangunan/ruko.png" },
  warung: { src: "assets/bangunan/warung.png" },
  kios:   { src: "assets/bangunan/kios_agen_cabang.png" },
  los:    { src: "assets/bangunan/agen_pasar_induk.png" },
  ruko_roti: { src: "assets/bangunan/ruko_roti.png" },
  ruko_soto: { src: "assets/bangunan/ruko_soto.png" },
  ruko_toko: { src: "assets/bangunan/ruko_toko.png" },
};
export const vid = (base, n, wall = "-", roof = "-", hue = 0, flip = false) => `${base}.${n}.${wall}.${roof}.${hue}${flip ? ".f" : ""}`;
export function parseVid(id) {
  const [base, n, wall, roof, hue, f] = id.split(".");
  return { base, n: +n, wall: wall === "-" ? null : wall, roof: roof === "-" ? null : roof, hue: +hue, flip: f === "f" };
}

// Daftar varian per ukuran. Rumah/ruko: kombinasi cat dinding + atap. Lainnya: putar rona.
const RUKO = [["krem", "terakota"], ["putih", "abu"], ["hijau", "terakota"], ["biru", "abu"], ["kuning", "coklat"], ["pink", "terakota"], ["peach", "coklat"], ["krem", "abu"], ["abu", "biru"], ["putih", "terakota"]];
const HUES = [0, 0, 40, 150, 200];   // asli dobel: sebagian besar tetap warna aslinya
export const CATALOG = {
  rumah:  RUKO.map(([w, r]) => vid("ruko", 2, w, r)),               // rumah kampung kecil 2x2
  ruko:   RUKO.map(([w, r]) => vid("ruko", 3, w, r)),               // rumah toko 3x3
  rukoL:  RUKO.slice(0, 6).map(([w, r]) => vid("ruko", 4, w, r)),   // ruko besar 4x4
  gedung: [["putih", "abu"], ["abu", "biru"], ["biru", "abu"], ["kuning", "abu"]].map(([w, r]) => vid("ruko", 5, w, r)),  // sekolah/kantor/klinik 5x5
  warungS: HUES.map((h) => vid("warung", 3, "-", "-", h)),          // warung kecil 3x3
  warung: HUES.map((h) => vid("warung", 4, "-", "-", h)),           // warung makan 4x4
  kiosS:  HUES.map((h) => vid("kios", 2, "-", "-", h)),             // kios 2x2
  kios:   HUES.map((h) => vid("kios", 3, "-", "-", h)),             // toko kelontong 3x3
  rukoSign: ["ruko_roti", "ruko_soto", "ruko_toko"].map((b) => vid(b, 3)),   // ruko papan nama berwarna (tanpa cat ulang)
  los:    HUES.map((h) => vid("los", 4, "-", "-", h)),              // los pasar 4x4
  losL:   HUES.slice(0, 3).map((h) => vid("los", 5, "-", "-", h)),  // los pasar besar 5x5 / gudang
};
export const ALL_VARIANTS = [...new Set(Object.values(CATALOG).flat().flatMap((id) => [id, id + ".f"]))];
