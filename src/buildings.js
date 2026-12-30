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
  // set bangunan kedua (tools/prep_bangunan_baru.py)
  rumah_kampung: { src: "assets/bangunan/rumah_kampung.png" },
  rumah_modern:  { src: "assets/bangunan/rumah_modern.png" },
  rumah_petak:   { src: "assets/bangunan/rumah_petak.png" },
  bengkel:       { src: "assets/bangunan/bengkel.png" },
  gudang:        { src: "assets/bangunan/gudang.png" },
  warung_kopi:   { src: "assets/bangunan/warung_kopi.png" },
  musala:        { src: "assets/bangunan/musala.png" },
  ruko_apotek:   { src: "assets/bangunan/ruko_apotek.png" },
  ruko_laundry:  { src: "assets/bangunan/ruko_laundry.png" },
  ruko_bakso:    { src: "assets/bangunan/ruko_bakso.png" },
  minimart:      { src: "assets/bangunan/minimart.png" },
  pangkas:       { src: "assets/bangunan/pangkas.png" },
};
export const vid = (base, n, wall = "-", roof = "-", hue = 0, flip = false) => `${base}.${n}.${wall}.${roof}.${hue}${flip ? ".f" : ""}`;
export function parseVid(id) {
  const [base, n, wall, roof, hue, f] = id.split(".");
  return { base, n: +n, wall: wall === "-" ? null : wall, roof: roof === "-" ? null : roof, hue: +hue, flip: f === "f" };
}

// Daftar varian per ukuran. Rumah/ruko: kombinasi cat dinding + atap. Lainnya: putar rona.
const RUKO = [["krem", "terakota"], ["putih", "abu"], ["hijau", "terakota"], ["biru", "abu"], ["kuning", "coklat"], ["pink", "terakota"], ["peach", "coklat"], ["krem", "abu"], ["abu", "biru"], ["putih", "terakota"]];
const HUES = [0, 0, 40, 150, 200];   // asli dobel: sebagian besar tetap warna aslinya
const rep = (n, ...xs) => Array.from({ length: n }, () => xs).flat();   // bobot: ulangi n kali supaya lebih sering terpilih
export const CATALOG = {
  rumah:  [...rep(5, vid("rumah_kampung", 2)), ...RUKO.slice(0, 4).map(([w, r]) => vid("ruko", 2, w, r))],   // rumah kampung 2x2
  rumahM: [...rep(4, vid("rumah_modern", 3)), vid("musala", 3)],                                               // rumah modern 3x3 (+ musala)
  rumahL: [vid("rumah_petak", 4)],                                                                             // rumah petak 4x4
  ruko:   RUKO.map(([w, r]) => vid("ruko", 3, w, r)),               // rumah toko 3x3
  rukoL:  RUKO.slice(0, 6).map(([w, r]) => vid("ruko", 4, w, r)),   // ruko besar 4x4
  gedung: [["putih", "abu"], ["abu", "biru"], ["biru", "abu"], ["kuning", "abu"]].map(([w, r]) => vid("ruko", 5, w, r)),  // sekolah/kantor/klinik 5x5
  warungS: [...HUES.map((h) => vid("warung", 3, "-", "-", h)), ...rep(2, vid("warung_kopi", 3), vid("bengkel", 3))],   // warung/bengkel 3x3
  warung: [...HUES.map((h) => vid("warung", 4, "-", "-", h)), ...rep(2, vid("gudang", 4))],                    // warung makan / gudang 4x4
  kiosS:  HUES.map((h) => vid("kios", 2, "-", "-", h)),             // kios 2x2
  kiosSign: [vid("pangkas", 2)],                                    // pangkas rambut 2x2 (papan nama)
  kios:   HUES.map((h) => vid("kios", 3, "-", "-", h)),             // toko kelontong 3x3
  rukoSign: ["ruko_roti", "ruko_soto", "ruko_toko", "ruko_apotek", "ruko_laundry", "ruko_bakso", "minimart"].map((b) => vid(b, 3)),   // ruko papan nama (tanpa cat ulang)
  los:    HUES.map((h) => vid("los", 4, "-", "-", h)),              // los pasar 4x4
  losL:   HUES.slice(0, 3).map((h) => vid("los", 5, "-", "-", h)),  // los pasar besar 5x5 / gudang
};
export const ALL_VARIANTS = [...new Set(Object.values(CATALOG).flat().flatMap((id) => [id, id + ".f"]))];
