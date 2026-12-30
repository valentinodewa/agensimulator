// Memuat gambar dan menskalakannya sekali ke ukuran dunia (bukan tiap frame).
import { TW } from "./iso.js";
import { BASES, parseVid } from "./buildings.js";
import { recolor } from "./recolor.js";
import { GENDERS, bodyPath, layerPath, layersFor, optionsFor } from "./avatar.js";

const T = "assets/tile_props_hewan/";
const J = "assets/jalan/";
const B = "assets/bangunan/";

// w = lebar di dunia (px). Tinggi mengikuti rasio asli.
const MANIFEST = {
  // tile ground: lebar = TW (belah ketupat penuh)
  aspal:       { src: J + "aspal.png", w: TW },
  aspal_polos: { src: J + "aspal_polos.png", w: TW },
  trotoar:     { src: T + "tile_trotoar.png", w: TW },
  rumput:      { src: T + "tile_rumput.png", w: TW },
  gang:        { src: T + "tile_gang.png", w: TW },
  zebra:       { src: T + "tile_zebra.png", w: TW },
  genangan:    { src: T + "tile_genangan.png", w: TW },
  // bangunan: lebar = n * TW (n = sisi footprint)
  stasiun:          { src: "assets/stasiun/stasiun.png", w: 6 * TW },
  agen_pasar_induk: { src: B + "agen_pasar_induk.png", w: 4 * TW },
  kios_agen_cabang: { src: B + "kios_agen_cabang.png", w: 3 * TW },
  ruko:             { src: B + "ruko.png", w: 3 * TW },
  warung:           { src: B + "warung.png", w: 4 * TW },
  pos_penertiban:   { src: B + "pos_penertiban.png", w: 4 * TW },
  halte:            { src: B + "halte.png", w: 3 * TW },
  masjid:           { src: B + "masjid.png", w: 5 * TW },
  spbu:             { src: B + "spbu.png", w: 4 * TW },
  tembok_grafiti:   { src: B + "tembok_grafiti.png", w: 2 * TW },  // footprint 3x1
  // props
  pohon:  { src: T + "pohon.png", w: 150 },
  lampu:  { src: T + "lampu.png", w: 80 },
  bangku: { src: T + "bangku.png", w: 90 },
  pagar:  { src: T + "pagar.png", w: 110 },
  gerbang:{ src: T + "gerbang.png", w: 100 },
  // kendaraan (momen kaget) dan hewan
  motor_depan:    { src: "assets/kendaraan/motor_depan.png", w: 84 },
  motor_belakang: { src: "assets/kendaraan/motor_belakang.png", w: 84 },
  mobil_depan:    { src: "assets/kendaraan/mobil_depan.png", w: 150 },
  mobil_belakang: { src: "assets/kendaraan/mobil_belakang.png", w: 150 },
  angkot_depan:   { src: "assets/kendaraan/angkot_depan.png", w: 165 },
  angkot_belakang:{ src: "assets/kendaraan/angkot_belakang.png", w: 165 },
  anjing: { src: T + "anjing.png", w: 58 },
  kucing: { src: T + "kucing.png", w: 50 },
  // ikon gelembung pembeli
  ico_air:      { src: "assets/ikon_barang/air.png", w: 40 },
  ico_gorengan: { src: "assets/ikon_barang/gorengan.png", w: 40 },
  ico_tisu:     { src: "assets/ikon_barang/tisu.png", w: 40 },
};

// Badan karakter berlapis: tinggi kepala-kaki dan posisi telapak kaki di dalam frame 279x571.
const BODY_H = 372, BODY_FEET = 486, NPC_BODY_H = 104;
const SHEETS = {
  pemain_jalan:    { src: "assets/pemain_jalan/pemain_jalan.png", meta: "assets/pemain_jalan/pemain_jalan.json", h: 112 },
  pembeli_petugas: { src: "assets/pembeli_petugas/pembeli_petugas.png", meta: "assets/pembeli_petugas/pembeli_petugas.json", h: 104 },
};

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Gagal memuat " + src));
    img.src = src;
  });
}

// Skala ke lebar/tinggi tujuan dengan smoothing berkualitas tinggi, hasil: canvas.
function prescale(img, w, h) {
  const c = document.createElement("canvas");
  c.width = Math.round(w);
  c.height = Math.round(h);
  const g = c.getContext("2d");
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = "high";
  // turun bertahap supaya tidak aliasing saat skala jauh lebih kecil
  let cur = img, cw = img.width, ch = img.height;
  while (cw / 2 > c.width) {
    const step = document.createElement("canvas");
    step.width = Math.round(cw / 2);
    step.height = Math.round(ch / 2);
    const sg = step.getContext("2d");
    sg.imageSmoothingEnabled = true;
    sg.imageSmoothingQuality = "high";
    sg.drawImage(cur, 0, 0, step.width, step.height);
    cur = step; cw = step.width; ch = step.height;
  }
  g.drawImage(cur, 0, 0, c.width, c.height);
  return c;
}

// Varian bangunan (src/buildings.js): ukuran n, warna dinding/atap, putar rona, cermin. Hanya yang dipakai peta yang dibuat.
async function buildVariants(ids, sprites) {
  const want = [...new Set(ids.filter((id) => id.includes(".")))];
  if (!want.length) return;
  const bases = {};
  await Promise.all(Object.entries(BASES).map(async ([k, b]) => { bases[k] = await loadImage(b.src); }));
  const make = (id) => {
    if (sprites[id]) return sprites[id];
    const v = parseVid(id);
    if (v.flip) {
      const src = make(id.replace(/\.f$/, "")), c = document.createElement("canvas");
      c.width = src.width; c.height = src.height;
      const g = c.getContext("2d"); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(src, 0, 0);
      return (sprites[id] = c);
    }
    const img = bases[v.base], c = prescale(img, v.n * TW, (img.height * v.n * TW) / img.width);
    if (v.wall || v.roof || v.hue) {
      const g = c.getContext("2d"), d = g.getImageData(0, 0, c.width, c.height);
      recolor(d.data, v); g.putImageData(d, 0, 0);
    }
    return (sprites[id] = c);
  };
  for (const id of want) make(id);
}

// Baliho: model (assets/baliho/<model>.png + baliho.json berisi 4 sudut bidang iklan) + isi per slot.
async function loadBaliho(sprites) {
  const meta = await fetch("assets/baliho/baliho.json").then((r) => r.json());
  const models = {};
  await Promise.all(Object.entries(meta).map(async ([name, m]) => {
    const img = await loadImage(`assets/baliho/${name}.png`), k = 0.5;   // berkas disimpan 2x lebar dunia
    models[name] = { canvas: prescale(img, img.width * k, img.height * k), quad: m.quad.map(([x, y]) => [x * k, y * k]) };
    sprites[name] = models[name].canvas;
  }));
  // Pasang gambar sponsor (img) atau papan "TERSEDIA" (img null) pada bidang iklan slot `id`.
  return function paint(id, model, img) {
    const m = models[model]; if (!m) return;
    const [tl, tr, , bl] = m.quad;
    const len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const fw = Math.round(len(tl, tr) * 2), fh = Math.round(len(tl, bl) * 2);
    const face = document.createElement("canvas"); face.width = fw; face.height = fh;
    const f = face.getContext("2d");
    if (img) {                                   // isi penuh bidang, potong kelebihan (cover)
      const s = Math.max(fw / img.width, fh / img.height), dw = img.width * s, dh = img.height * s;
      f.imageSmoothingQuality = "high"; f.drawImage(img, (fw - dw) / 2, (fh - dh) / 2, dw, dh);
    } else {
      f.fillStyle = "#b9bec4"; f.fillRect(0, 0, fw, fh);
      f.strokeStyle = "#6b7077"; f.lineWidth = Math.max(4, fw * 0.015); f.strokeRect(f.lineWidth, f.lineWidth, fw - 2 * f.lineWidth, fh - 2 * f.lineWidth);
      f.fillStyle = "#474c52"; f.textAlign = "center"; f.textBaseline = "middle";
      const u = Math.min(fw / 7, fh / 3);
      f.font = `800 ${u}px system-ui, sans-serif`; f.fillText("TERSEDIA", fw / 2, fh * 0.42);
      f.font = `700 ${u * 0.6}px system-ui, sans-serif`; f.fillText(id, fw / 2, fh * 0.68);
    }
    const c = document.createElement("canvas"); c.width = m.canvas.width; c.height = m.canvas.height;
    const g = c.getContext("2d");
    g.drawImage(m.canvas, 0, 0);
    g.save();
    g.beginPath(); m.quad.forEach(([x, y], n) => (n ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.clip();
    g.setTransform((tr[0] - tl[0]) / fw, (tr[1] - tl[1]) / fw, (bl[0] - tl[0]) / fh, (bl[1] - tl[1]) / fh, tl[0], tl[1]);
    g.drawImage(face, 0, 0);
    g.restore();
    sprites[id] = c;
  };
}

export async function loadAssets(variantIds = [], balihoSlots = []) {
  const sprites = {};
  await Promise.all(Object.entries(MANIFEST).map(async ([id, m]) => {
    const img = await loadImage(m.src);
    sprites[id] = prescale(img, m.w, img.height * m.w / img.width);
  }));

  await buildVariants(variantIds, sprites);
  const paintBaliho = await loadBaliho(sprites);
  for (const b of balihoSlots) paintBaliho(b.id, b.sprite, null);

  const sheets = {};
  await Promise.all(Object.entries(SHEETS).map(async ([id, s]) => {
    const [img, meta] = await Promise.all([loadImage(s.src), fetch(s.meta).then(r => r.json())]);
    sheets[id] = makeSheet(img, meta, s.h);
  }));

  // Penampilan pemain: lapisan karakter (src/avatar.js) digabung jadi satu sheet yang menggantikan sheets.pemain_jalan.
  const playerMeta = await fetch(SHEETS.pemain_jalan.meta).then((r) => r.json());
  const legacy = sheets.pemain_jalan;
  const imgCache = new Map();
  const tryImage = (path) => {
    if (!imgCache.has(path)) imgCache.set(path, loadImage(path).catch(() => null));
    return imgCache.get(path);
  };
  const tinted = new Map();
  async function layerCanvas(path, hue) {
    const key = path + "|" + hue;
    if (tinted.has(key)) return tinted.get(key);
    const img = await tryImage(path);
    if (!img) return null;
    const c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
    const g = c.getContext("2d"); g.drawImage(img, 0, 0);
    if (hue) { const d = g.getImageData(0, 0, c.width, c.height); recolor(d.data, { hue }); g.putImageData(d, 0, 0); }
    tinted.set(key, c);
    return c;
  }
  // Mengembalikan sheet baru (tanpa memasangnya) atau null bila badan gender itu belum ada.
  // h = tinggi badan (kepala-kaki) dalam piksel layar; default sama dengan NPC supaya penjual tidak tampak lebih kecil.
  async function buildLook(gender, outfit, h = NPC_BODY_H) {
    const body = await tryImage(bodyPath(gender));
    if (!body) return null;
    const all = layersFor(gender, outfit, () => true);
    const loaded = await Promise.all(all.map((l) => layerCanvas(l.path, l.hue)));
    const c = document.createElement("canvas"); c.width = body.width; c.height = body.height;
    const g = c.getContext("2d");
    g.drawImage(body, 0, 0);
    // badan digambar dulu; lapisan memakai urutan layersFor (sandal -> topi), yang belum ada filenya dilewati
    for (const l of loaded) if (l) g.drawImage(l, 0, 0, c.width, c.height);
    // Potong ruang kosong: bawah = telapak kaki, atas = bagian tertinggi (rambut/topi) dari semua frame.
    const [fw, fh] = playerMeta.frame, rows = playerMeta.rows.length;
    const px = g.getImageData(0, 0, c.width, c.height).data;
    let top = fh;
    for (let y = 0; y < c.height; y++) {
      for (let x = 0; x < c.width; x++) if (px[(y * c.width + x) * 4 + 3] > 40 && y % fh < top) top = y % fh;
    }
    const bottom = BODY_FEET + 2, ch = bottom - top;
    const cropped = document.createElement("canvas"); cropped.width = c.width; cropped.height = ch * rows;
    const cg = cropped.getContext("2d");
    for (let r = 0; r < rows; r++) cg.drawImage(c, 0, r * fh + top, c.width, ch, 0, r * ch, c.width, ch);
    const sheet = makeSheet(cropped, { ...playerMeta, frame: [fw, ch] }, Math.round((ch * h) / BODY_H));
    return sheet;
  }
  const avatarReady = async () => (await Promise.all(GENDERS.map((x) => tryImage(bodyPath(x))))).every(Boolean);
  async function setLook(gender, outfit) {
    const sh = gender ? await buildLook(gender, outfit) : null;
    sheets.pemain_jalan = sh || legacy;
    return !!sh;
  }
  const availableOptions = async (part, gender) =>
    (await Promise.all(optionsFor(part, gender).map(async (o) => (o.none || (await tryImage(layerPath(part, o.id)))) ? o : null))).filter(Boolean);

  return { sprites, sheets, paintBaliho, setLook, buildLook, avatarReady, availableOptions, legacySheet: legacy };
}

// Skala seluruh atlas per frame supaya tepi frame tidak bocor. img boleh gambar atau canvas.
function makeSheet(img, meta, h) {
  const [fw, fh] = meta.frame;
  const scale = h / fh;
  const cols = meta.cols, rows = meta.rows.length;
  const frameW = Math.round(fw * scale), frameH = Math.round(fh * scale);
  const atlas = document.createElement("canvas");
  atlas.width = frameW * cols;
  atlas.height = frameH * rows;
  const g = atlas.getContext("2d");
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = document.createElement("canvas");
      cell.width = fw; cell.height = fh;
      cell.getContext("2d").drawImage(img, c * fw, r * fh, fw, fh, 0, 0, fw, fh);
      g.drawImage(prescale(cell, frameW, frameH), c * frameW, r * frameH);
    }
  }
  return { atlas, frameW, frameH, cols, rows: Object.fromEntries(meta.rows.map((n, i) => [n, i])) };
}
