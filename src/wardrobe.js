// Layar pilih gender (sekali, terkunci selamanya) dan lemari pakaian. Memakai assets.buildLook untuk pratinjau.
import { state, chooseGender, setOutfit } from "./state.js";
import { GENDERS, GENDER_LABEL, PARTS, PART_LABEL, COLORABLE, HUES, defaultOutfit, normalizeOutfit } from "./avatar.js";

const root = document.getElementById("wardrobe");
let raf = 0;

function stop() { cancelAnimationFrame(raf); raf = 0; }
function close() { stop(); root.hidden = true; root.innerHTML = ""; document.body.classList.remove("in-wardrobe"); }
function show(html) { stop(); root.hidden = false; document.body.classList.add("in-wardrobe"); root.innerHTML = `<div class="wd-card">${html}</div>`; }

// Gambar karakter berjalan di canvas. get() -> { sheet, dir } terbaru (boleh berganti saat pilihan berubah).
function animate(canvas, get) {
  const g = canvas.getContext("2d");
  const loop = (t) => {
    const { sheet, dir } = get();
    if (sheet) {
      if (canvas.width !== sheet.frameW) { canvas.width = sheet.frameW; canvas.height = sheet.frameH; }
      g.clearRect(0, 0, canvas.width, canvas.height);
      const f = Math.floor(t / 130) % sheet.cols;
      g.drawImage(sheet.atlas, f * sheet.frameW, sheet.rows[dir + "_kiri"] * sheet.frameH, sheet.frameW, sheet.frameH, 0, 0, sheet.frameW, sheet.frameH);
    }
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
}

// ───────── Pilih gender ─────────
// onDone() dipanggil setelah gender dikunci dan lemari ditutup.
export async function openGenderSelect(assets, onDone) {
  const looks = {};
  for (const g of GENDERS) looks[g] = await assets.buildLook(g, defaultOutfit(g), 150);
  const pick = () => {
    show(`<h2>Pilih karakter</h2>
      <p class="sub">Pilihan ini <b>permanen</b> dan tidak bisa diubah lagi.</p>
      <div class="wd-genders">${GENDERS.map((g) => `<button class="btn wd-g" data-g="${g}"><canvas data-c="${g}"></canvas><b>${GENDER_LABEL[g]}</b></button>`).join("")}</div>`);
    root.querySelectorAll("canvas[data-c]").forEach((c) => animate2(c, looks[c.dataset.c]));
    root.querySelectorAll("[data-g]").forEach((b) => (b.onclick = () => confirm(b.dataset.g)));
  };
  // beberapa canvas dalam satu layar: satu loop menggambar semuanya
  function animate2(canvas, sheet) {
    const prev = raf, g = canvas.getContext("2d");
    canvas.width = sheet.frameW; canvas.height = sheet.frameH;
    const loop = (t) => {
      g.clearRect(0, 0, canvas.width, canvas.height);
      g.drawImage(sheet.atlas, (Math.floor(t / 130) % sheet.cols) * sheet.frameW, 0, sheet.frameW, sheet.frameH, 0, 0, sheet.frameW, sheet.frameH);
      canvas._raf = requestAnimationFrame(loop);
    };
    canvas._raf = requestAnimationFrame(loop);
    void prev;
  }
  const confirm = (g) => {
    root.querySelectorAll("canvas").forEach((c) => cancelAnimationFrame(c._raf));
    show(`<h2>Jadi ${GENDER_LABEL[g].toLowerCase()}?</h2>
      <p>Gender <b>tidak bisa diganti</b> setelah ini, bahkan lewat "Main Baru".</p>
      <div class="wd-genders one"><canvas id="wdOne"></canvas></div>
      <div class="wd-btns"><button class="btn primary big" id="wdYes">Ya, kunci pilihan ini</button><button class="btn big" id="wdNo">Kembali</button></div>`);
    const c = document.getElementById("wdOne"); animate2(c, looks[g]);
    document.getElementById("wdNo").onclick = () => { cancelAnimationFrame(c._raf); pick(); };
    document.getElementById("wdYes").onclick = async () => {
      cancelAnimationFrame(c._raf);
      const err = chooseGender(g);
      if (err) { close(); return onDone(); }
      await assets.setLook(state.gender, state.outfit);   // mulai dengan tampilan bawaan; dandan lewat Menu di dalam game
      close(); onDone();
    };
  };
  pick();
}

// ───────── Lemari pakaian ─────────
export async function openWardrobe(assets, { first = false, onClose = () => {} } = {}) {
  const gender = state.gender;
  let outfit = normalizeOutfit(state.outfit, gender), part = PARTS[0], dir = "depan", sheet = null, building = 0;
  const avail = {};
  for (const p of PARTS) avail[p] = await assets.availableOptions(p, gender);
  const rebuild = async () => { const id = ++building; const s = await assets.buildLook(gender, outfit, 170); if (id === building) sheet = s; };
  await rebuild();

  const render = () => {
    const opts = avail[part], cur = outfit[part];
    show(`<div class="wd-closet">
      <div class="wd-prev"><canvas id="wdCanvas"></canvas><button class="btn" id="wdTurn">Putar</button></div>
      <div class="wd-side">
        <div class="wd-tabs">${PARTS.map((p) => `<button class="btn ${p === part ? "on" : ""}" data-p="${p}">${PART_LABEL[p]}</button>`).join("")}</div>
        <div class="wd-opts">${opts.length ? opts.map((o) => `<button class="btn ${cur.id === o.id ? "on" : ""}" data-o="${o.id}">${o.nama}</button>`).join("") : `<p class="sub">Belum ada pilihan untuk bagian ini.</p>`}</div>
        ${COLORABLE.has(part) && cur.id !== "tanpa" ? `<div class="wd-hues">${HUES.map((h) => `<button class="wd-hue ${cur.hue === h ? "on" : ""}" data-h="${h}" aria-label="Warna ${h}" style="${h ? `background:hsl(${h},70%,55%)` : "background:conic-gradient(#d33,#dd3,#3d3,#3dd,#33d,#d3d,#d33)"}"></button>`).join("")}</div>` : ""}
        <div class="wd-btns"><button class="btn primary big" id="wdDone">Selesai</button></div>
      </div></div>`);
    animate(document.getElementById("wdCanvas"), () => ({ sheet, dir }));
    document.getElementById("wdTurn").onclick = () => { dir = dir === "depan" ? "belakang" : "depan"; };
    root.querySelectorAll("[data-p]").forEach((b) => (b.onclick = () => { part = b.dataset.p; render(); }));
    root.querySelectorAll("[data-o]").forEach((b) => (b.onclick = async () => { outfit[part] = { id: b.dataset.o, hue: COLORABLE.has(part) ? outfit[part].hue : 0 }; await rebuild(); render(); }));
    root.querySelectorAll("[data-h]").forEach((b) => (b.onclick = async () => { outfit[part] = { ...outfit[part], hue: +b.dataset.h }; await rebuild(); render(); }));
    document.getElementById("wdDone").onclick = async () => { setOutfit(outfit); await assets.setLook(state.gender, state.outfit); close(); onClose(); };
  };
  render();
}
