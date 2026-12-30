// Lapisan DOM: HUD, tombol aksi, dialog kulakan / jualan / rekap.
import { ITEMS, ITEM_IDS, CAPACITY, BUYER_TYPES, PRICE_OPTIONS, PITCH_SECONDS, START_HOUR, END_HOUR } from "./data.js";
import { state, buy, recordSale, save } from "./state.js";
import { saleBonus, active as activeEvents, EVENT_TYPES, AREA_LABEL, remainingText } from "./events.js";
import { heatLevel, FINE, redeem, redeemCost, escapeChance, hideChance } from "./heat.js";
import { sultanOffer, sellSultan, MONEY_REP, MONEY_HEAT } from "./moments_rules.js";
import { buyPrice, sellPrice, slotsOf, fmtRp, fulfillable, total, trySale, saleChance, repTier, dailyLeft } from "./economy.js";
import { sfx } from "./audio.js";
import { isEmergency, takeTitipan, doSerabutan, TITIPAN_QTY, TITIPAN_FEE, SERABUTAN_PAY, SERABUTAN_STAMINA } from "./darurat.js";

const $ = (id) => document.getElementById(id);
const topbar = $("topbar"), actionBtn = $("action"), modal = $("modal"), panel = $("panel"), toastEl = $("toast");

let actionFn = null;
actionBtn.addEventListener("click", () => actionFn && actionFn());

export const isModalOpen = () => modal.style.display === "flex";

const ACTION_ICON = { tawar: "assets/ikon_tombol/nego.png", belanja: "assets/ikon_tombol/tas.png", bintang: "assets/ikon_tombol/bintang.png", modal: "assets/ikon_barang/hati.png", tebus: "assets/ikon_barang/koin.png" };
let actionKey = "";
// label = teks utama, sub = baris kecil di bawahnya (opsional), icon = kunci dari ACTION_ICON.
export function setAction(label, fn, icon, sub) {
  actionFn = fn;
  actionBtn.style.display = label ? "flex" : "none";
  const key = label ? label + "|" + (sub || "") + "|" + (icon || "") : "";
  if (label && key !== actionKey) {
    actionBtn.innerHTML = (ACTION_ICON[icon] ? `<img class="ic" src="${ACTION_ICON[icon]}" alt="">` : "") +
      `<span>${label}${sub ? `<small>${sub}</small>` : ""}</span>`;
  }
  actionKey = key;
}
export const triggerAction = () => actionFn && actionFn();

let toastTimer = 0;
export function toast(msg) {
  toastEl.textContent = msg;
  toastEl.style.display = "block";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (toastEl.style.display = "none"), 1800);
}

function clockText(progress) {
  const mins = Math.floor((START_HOUR + progress * (END_HOUR - START_HOUR)) * 60);
  const h = Math.min(23, Math.floor(mins / 60)), m = mins % 60;
  return String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0");
}

let lastTier = null;   // notifikasi saat tingkat reputasi berubah
export function updateHud() {
  const tier = repTier(state.rep).min;
  if (lastTier !== null && tier > lastTier) sfx("naik");
  if (lastTier !== null && tier !== lastTier)
    toast(tier > lastTier ? `Reputasimu naik jadi "${repTier(state.rep).label}". Pembeli jadi lebih mudah membeli` : `Reputasimu turun jadi "${repTier(state.rep).label}"`);
  lastTier = tier;
  const emerg = isEmergency(state);
  if (emerg && lastEmerg === false) toast("Uangmu habis! Tekan tombol Bantuan Modal");
  lastEmerg = emerg;
  const used = slotsOf(state.inv);
  const lv = heatLevel(state.heat);
  document.body.dataset.heat = lv.id;
  topbar.innerHTML =
    `<div class="chip">${fmtRp(state.cash)}</div>` +
    `<div class="chip">Hari ${state.day} <small>${clockText(state.clock)}</small></div>` +
    `<div class="chip">Nampan ${used % 1 ? used.toFixed(1) : used}/${CAPACITY}</div>` +
    `<div class="chip ${state.exhausted ? "sta-out" : state.stamina <= 20 ? "sta-low" : state.stamina <= 50 ? "sta-mid" : ""}">${state.exhausted ? "Lelah" : "Stamina"} <div class="meter"><i style="width:${Math.round(state.stamina)}%"></i></div></div>` +
    `<div class="chip heat-${lv.id}">${lv.label} <div class="meter"><i style="width:${Math.round(state.heat)}%"></i></div></div>` +
    `<div class="chip rep-${repTier(state.rep).min}">${repTier(state.rep).label} <small>${state.rep}</small></div>`;
  const stall = document.getElementById("btnStall");
  stall.querySelector("span").textContent = state.stallOpen ? "Tutup lapak" : "Buka lapak";
}

function open(html) { panel.innerHTML = html; modal.style.display = "flex"; }
export function closeModal() { modal.style.display = "none"; panel.innerHTML = ""; }

const icon = (it) => `<img src="${ITEMS[it].icon}" alt="">`;
const wantChips = (wants, inv) =>
  Object.entries(wants).map(([it, q]) => {
    const have = Math.min(q, inv[it] || 0);
    return `<span class="chip" style="${have < q ? "opacity:.55" : ""}">${icon(it)}${q}× ${ITEMS[it].name}</span>`;
  }).join(" ");

let lastEmerg = null;
let saleTip = null, kulakTip = null;   // petunjuk tutorial di dalam dialog

// ───────── Kulakan ─────────
export function openKulakan(agent, onClose) {
  const qty = Object.fromEntries(ITEM_IDS.map((k) => [k, 0]));
  const render = () => {
    const stock = state.stock[agent.id];
    const cost = ITEM_IDS.reduce((s, k) => s + buyPrice(k, agent) * qty[k], 0);
    const add = ITEM_IDS.reduce((s, k) => s + ITEMS[k].slot * qty[k], 0);
    const used = slotsOf(state.inv);
    const rows = ITEM_IDS.map((k) => `
      <div class="row">${icon(k)}
        <div class="grow"><b>${ITEMS[k].name}</b><div class="sub">${fmtRp(buyPrice(k, agent))} per buah · stok di sini ${stock[k]} · memakan ${ITEMS[k].slot} petak · kamu punya ${state.inv[k]}${ITEMS[k].dailyMax ? ` · boleh beli hari ini ${state.today.bought[k] || 0}/${ITEMS[k].dailyMax}` : ""}</div></div>
        <div class="qty"><button class="btn" data-d="-1" data-k="${k}">−</button><b>${qty[k]}</b><button class="btn" data-d="1" data-k="${k}">+</button></div>
      </div>`).join("");
    open(`<h2>Belanja dagangan · ${agent.name}</h2>${kulakTip ? `<p class="tip">${kulakTip}</p>` : ""}${rows}
      <div class="row"><div class="grow">Total <b>${fmtRp(cost)}</b><div class="sub">Uangmu ${fmtRp(state.cash)} · nampan terisi ${used + add} dari ${CAPACITY} petak</div></div></div>
      <div class="btns"><button class="btn primary" id="doBuy" ${cost ? "" : "disabled"}>Beli</button><button class="btn" id="close">Tutup</button></div>`);
    panel.querySelectorAll("[data-k]").forEach((b) => b.addEventListener("click", () => {
      const k = b.dataset.k, next = Math.max(0, qty[k] + Number(b.dataset.d));
      const probe = { ...qty, [k]: next };
      const slots = ITEM_IDS.reduce((s, x) => s + ITEMS[x].slot * probe[x], 0);
      if (next > stock[k]) return toast("Stok di sini tidak cukup");
      if (next > dailyLeft(k, state.today.bought)) return toast(`Hari ini hanya boleh beli ${ITEMS[k].dailyMax} ${ITEMS[k].name.toLowerCase()}`);
      if (used + slots > CAPACITY + 1e-9) return toast("Nampan sudah penuh");
      qty[k] = next; render();
    }));
    $("close").addEventListener("click", () => { closeModal(); onClose && onClose(); });
    $("doBuy").addEventListener("click", () => {
      const cost2 = ITEM_IDS.reduce((s, k) => s + buyPrice(k, agent) * qty[k], 0);
      if (cost2 > state.cash) return toast("Uang tidak cukup");
      for (const k of ITEM_IDS) if (qty[k]) { const err = buy(agent, k, qty[k]); if (err) return toast(err); qty[k] = 0; }
      sfx("beli"); toast("Belanjaan sudah masuk nampan");
      updateHud(); render();
    });
  };
  render();
}

// ───────── Jualan + nego ─────────
export function openSale(npc, onDone) {
  const type = BUYER_TYPES[npc.typeId];
  let priceKey = "normal";
  let t = PITCH_SECONDS, timer = 0, bar;
  const sellable = fulfillable(npc.wants, state.inv);
  const hasStock = Object.keys(sellable).length > 0;

  const finish = (result) => {
    clearInterval(timer);
    sfx(result.ok ? "koin" : "tolak");
    const items = result.ok ? Object.entries(result.sold).map(([k, q]) => `${q}× ${ITEMS[k].name}`).join(", ") : "";
    open(`<h2 class="${result.ok ? "res-ok" : "res-bad"}">${result.ok ? "Laku!" : result.reason === "stok" ? "Barang habis" : "Tidak jadi beli"}</h2>
      <p>${result.ok ? `${items}<br><b>+${fmtRp(result.revenue)}</b>${result.fee ? `<br><span class="sub">Dipotong untuk pemilik barang titipan −${fmtRp(result.fee)}, kamu terima ${fmtRp(result.revenue - result.fee)}</span>` : ""}` : result.reason === "stok" ? "Barang yang dicari tidak ada di nampanmu." : `${type.label} pergi karena harganya kurang cocok. Coba harga yang lebih murah di pembeli berikutnya.`}</p>
      <div class="btns"><button class="btn primary" id="ok">Lanjut</button></div>`);
    $("ok").addEventListener("click", () => { closeModal(); onDone(result); });
  };

  const choose = (pitchKey) => {
    const r = trySale({ typeId: npc.typeId, wants: npc.wants, inv: state.inv, priceKey, pitchKey, rep: state.rep, heat: state.heat, bonus: saleBonus(npc, Date.now()) });
    if (r.ok) r.fee = recordSale(r.sold, r.revenue);
    updateHud();
    finish(r);
  };

  // Satu langkah: pemain hanya memilih harga; pitch otomatis memakai yang paling cocok dengan tipe pembeli.
  const render = () => {
    const prices = Object.entries(PRICE_OPTIONS).map(([k, o]) =>
      `<button class="btn ${k === "normal" ? "primary" : ""}" data-price="${k}" ${hasStock ? "" : "disabled"}>${o.label}<div class="sub">${fmtRp(total(sellable, k))}</div></button>`).join("");
    open(`<h2>${type.label} mau beli</h2>
      <div>${wantChips(npc.wants, state.inv)}</div>
      ${hasStock ? "" : `<p class="res-bad"><b>Barang yang dicari tidak ada di nampanmu.</b></p>`}
      ${saleTip ? `<p class="tip">${saleTip}</p>` : ""}
      <p class="sub" style="margin:10px 0 2px">Mau jual dengan harga berapa?</p><div class="btns" style="margin-top:2px">${prices}</div>
      <div class="bar"><i id="bar"></i></div>
      <div class="btns"><button class="btn" id="cancel">Batal</button></div>`);
    bar = $("bar");
    panel.querySelectorAll("[data-price]").forEach((b) => b.addEventListener("click", () => { priceKey = b.dataset.price; choose(type.pitch); }));
    $("cancel").addEventListener("click", () => { clearInterval(timer); closeModal(); onDone({ ok: false, reason: "batal" }); });
  };

  render();
  if (hasStock) {
    timer = setInterval(() => {
      t -= 0.1;
      if (bar) bar.style.width = Math.max(0, (t / PITCH_SECONDS) * 100) + "%";
      if (t <= 0) choose(null);
    }, 100);
  }
}

// ───────── Razia ─────────
export function openRazia(ctx, onChoose) {
  const kabur = Math.round(escapeChance({ stamina: state.stamina, slots: slotsOf(state.inv), heat: state.heat, nearAlley: ctx.nearAlley }) * 100);
  const sembunyi = Math.round(hideChance({ nearAlley: ctx.nearAlley }) * 100);
  const canPay = state.cash >= FINE;
  sfx("siren");
  open(`<h2 class="res-bad">Razia!</h2>
    <p>Petugas menghadangmu. Apa yang mau kamu lakukan?</p>
    <div class="btns" style="flex-direction:column">
      <button class="btn" data-c="kabur">Kabur <span class="sub">kemungkinan berhasil ${kabur}% · stamina −35 · kalau gagal, barangmu disita</span></button>
      <button class="btn" data-c="sembunyi">Sembunyi <span class="sub">kemungkinan berhasil ${sembunyi}% · lapak ditutup · kalau gagal, barangmu disita</span></button>
      <button class="btn primary" data-c="bayar" ${canPay ? "" : "disabled"}>Bayar denda ${fmtRp(FINE)} <span class="sub">${canPay ? "barangmu aman" : "uangmu kurang"}</span></button>
    </div>`);
  panel.querySelectorAll("[data-c]").forEach((b) => b.addEventListener("click", () => onChoose(b.dataset.c)));
}

export function openMessage(title, msg, onOk, bad = false) {
  open(`<h2 class="${bad ? "res-bad" : "res-ok"}">${title}</h2><p>${msg}</p><div class="btns"><button class="btn primary" id="ok">Lanjut</button></div>`);
  $("ok").addEventListener("click", () => { closeModal(); onOk && onOk(); });
}

// ───────── Tebus sitaan (Pos Penertiban) ─────────
export function openTebus(onClose) {
  const render = () => {
    const rows = state.confiscated.map((r, i) => {
      const cost = redeemCost(r);
      const list = Object.entries(r.items).map(([k, q]) => `${q}× ${ITEMS[k].name}`).join(", ");
      return `<div class="row"><div class="grow"><b>${list}</b><div class="sub">Ambil kembali paling lambat hari ${r.expiresDay}</div></div>
        <button class="btn primary" data-i="${i}">Tebus<div class="sub">${fmtRp(cost)}</div></button></div>`;
    }).join("");
    open(`<h2>Pos Penertiban · ambil barang yang disita</h2>${rows || "<p>Tidak ada barang yang disita.</p>"}
      <p class="sub">Uangmu ${fmtRp(state.cash)} · gorengan yang disita basi saat ganti hari.</p>
      <div class="btns"><button class="btn" id="close">Tutup</button></div>`);
    panel.querySelectorAll("[data-i]").forEach((b) => b.addEventListener("click", () => {
      const err = redeem(state, Number(b.dataset.i));
      if (err) return toast(err);
      save(); updateHud(); toast("Barang ditebus"); render();
    }));
    $("close").addEventListener("click", () => { closeModal(); onClose && onClose(); });
  };
  render();
}

// ───────── Rekap akhir hari ─────────
export function openRecap(r, onNext) {
  sfx("rekap");
  const laba = r.income - r.kulak - r.dibayar;
  open(`<h2>Hari ${r.day} selesai</h2>
    <div class="row"><div class="grow">Penjualan (${r.terjual} barang)</div><b>${fmtRp(r.income)}</b></div>
    <div class="row"><div class="grow">Belanja dagangan</div><b>−${fmtRp(r.kulak)}</b></div>
    <div class="row"><div class="grow">Biaya harian${r.dibayar < r.biaya ? " (uang kurang)" : ""}</div><b>−${fmtRp(r.dibayar)}</b></div>
    <div class="row"><div class="grow"><b>Laba bersih</b></div><b class="${laba >= 0 ? "res-ok" : "res-bad"}">${fmtRp(laba)}</b></div>
    ${r.basi ? `<p class="sub">${r.basi} gorengan basi dibuang.</p>` : ""}
    ${r.titipanBalik ? `<p class="sub">${r.titipanBalik} air titipan yang belum laku dikembalikan.</p>` : ""}
    ${r.hangus ? `<p class="sub res-bad">${r.hangus} paket barang yang disita hangus karena tidak diambil tepat waktu.</p>` : ""}
    <p>Uangmu sekarang <b>${fmtRp(r.kas)}</b></p>
    <div class="btns"><button class="btn primary" id="next">Mulai Hari ${r.day + 1}</button></div>`);
  $("next").addEventListener("click", () => { closeModal(); onNext(); });
}

export { saleChance }; // dipakai untuk debug/tuning di konsol

// Banner event live (di bawah topbar).
const eventbar = document.getElementById("eventbar");
export function updateEventBar() {
  const now = Date.now();
  const list = activeEvents.filter((e) => e.endsAt > now);
  eventbar.innerHTML = list.map((e) => `<div class="ev ev-${e.type}">${EVENT_TYPES[e.type].label} · ${AREA_LABEL[e.area]} · ${remainingText(e, now)}</div>`).join("");
}

// ───────── Momen kaget ─────────
const warnEl = document.getElementById("warn");
let warnTimer = 0;
export function warn(text, ms = 1600) {
  sfx("peringatan");
  warnEl.textContent = text; warnEl.style.display = "block";
  clearTimeout(warnTimer); warnTimer = setTimeout(() => (warnEl.style.display = "none"), ms);
}

export function openMoney(pk, onChoose) {
  sfx("uang");
  open(`<h2 class="res-ok">Ada uang jatuh!</h2>
    <p>Lembaran <b>${fmtRp(pk.amount)}</b> tergeletak di trotoar. Punya siapa?</p>
    <div class="btns" style="flex-direction:column">
      <button class="btn primary" data-c="balik">Cari pemiliknya dan kembalikan <span class="sub">reputasi +${MONEY_REP}</span></button>
      <button class="btn" data-c="simpan">Simpan <span class="sub">uangmu +${fmtRp(pk.amount)} · petugas makin waspada ${MONEY_HEAT} poin kalau ada petugas dekat</span></button>
    </div>`);
  panel.querySelectorAll("[data-c]").forEach((b) => b.addEventListener("click", () => { closeModal(); onChoose(b.dataset.c); }));
}

// Sultan: satu tombol terima/tolak, dengan batas waktu 10 dtk. onDone({ok, revenue, sold}) seperti penjualan biasa.
export function openSultan(npc, onDone) {
  const offer = sultanOffer(state.inv);
  if (!offer) { toast("Barang yang dicari sultan sudah tidak ada"); return onDone({ ok: false, reason: "batal" }); }
  let t = 10, timer = 0;
  const end = (r) => { clearInterval(timer); closeModal(); onDone(r); };
  open(`<h2>Pembeli Sultan</h2>
    <p>Mau borong <b>${offer.qty}× ${ITEMS[offer.item].name}</b> sekaligus.<br>Dia mau bayar 1,6 kali harga biasa: <b>${fmtRp(offer.total)}</b></p>
    <div class="bar"><i id="bar"></i></div>
    <div class="btns"><button class="btn primary" id="yes">Jual semua</button><button class="btn" id="no">Tolak</button></div>`);
  const bar = $("bar");
  timer = setInterval(() => { t -= 0.1; bar.style.width = Math.max(0, t * 10) + "%"; if (t <= 0) { toast("Sultan pergi karena kelamaan"); end({ ok: false, reason: "batal", gone: true }); } }, 100);
  $("yes").addEventListener("click", () => {
    if (!sellSultan(state, offer)) { toast("Stok berubah, penawaran batal"); return end({ ok: false, reason: "batal" }); }
    sfx("koin"); state.today.income += offer.total; state.today.terjual += offer.qty; state.rep = Math.min(100, state.rep + 2);
    save(); updateHud();
    end({ ok: true, sold: { [offer.item]: offer.qty }, revenue: offer.total, sultan: true });
  });
  $("no").addEventListener("click", () => end({ ok: false, reason: "batal" }));
}

// ───────── Tutorial ─────────
const tutorEl = document.getElementById("tutor");
let tutorKey = "";
export const setSaleTip = (t) => { saleTip = t; };
export const setKulakTip = (t) => { kulakTip = t; };

// card: { title, text, info, onAck, onSkip } atau null. Hanya digambar ulang bila isinya berubah.
export function setTutorial(card) {
  const key = card ? JSON.stringify([card.title, card.text, !!card.info]) : "";
  if (key === tutorKey) return;
  tutorKey = key;
  if (!card) { tutorEl.hidden = true; tutorEl.innerHTML = ""; return; }
  tutorEl.hidden = false;
  tutorEl.innerHTML = `<b>${card.title}</b><p>${card.text}</p><div class="tbtns">` +
    `<button class="btn skip" id="tSkip" type="button">Lewati tutorial</button>` +
    (card.info ? `<button class="btn primary" id="tAck" type="button">Mengerti</button>` : "") + `</div>`;
  document.getElementById("tSkip").onclick = () => card.onSkip();
  const ack = document.getElementById("tAck"); if (ack) ack.onclick = () => card.onAck();
}

// ───────── Mode Darurat ─────────
export function openDarurat(onClose) {
  const rows = () => {
    const sta = Math.round(state.stamina);
    open(`<h2>Bantuan Modal</h2>
      <p>Uangmu habis dan nampanmu kosong. Pilih salah satu cara untuk bangkit:</p>
      <div class="btns" style="flex-direction:column">
        <button class="btn primary" data-c="titipan">Ambil titipan ${TITIPAN_QTY} air <span class="sub">tanpa modal · setiap air yang laku, ${fmtRp(TITIPAN_FEE)} untuk pemilik barang · yang tidak laku dikembalikan saat tutup hari</span></button>
        <button class="btn" data-c="kerja" ${sta < SERABUTAN_STAMINA ? "disabled" : ""}>Kerja serabutan <span class="sub">dapat ${fmtRp(SERABUTAN_PAY)} · stamina −${SERABUTAN_STAMINA} (sekarang ${sta}) · waktu tetap berjalan</span></button>
        <button class="btn" data-c="batal">Nanti saja</button>
      </div>`);
    panel.querySelectorAll("[data-c]").forEach((b) => b.addEventListener("click", () => {
      const c = b.dataset.c;
      if (c === "batal") { closeModal(); return onClose && onClose(); }
      const err = c === "titipan" ? takeTitipan(state) : doSerabutan(state);
      if (err) { toast(err); return; }
      sfx("darurat"); save(); updateHud(); closeModal();
      toast(c === "titipan" ? `${TITIPAN_QTY} air titipan masuk nampan` : `Kerja serabutan selesai, +${fmtRp(SERABUTAN_PAY)}`);
      onClose && onClose();
    }));
  };
  rows();
}

// ───────── Isi nampan ─────────
export function openNampan(onClose) {
  // 10 petak; air = 1 petak penuh, gorengan dan tisu = setengah petak (dua barang per petak).
  const halves = [];
  for (const k of ITEM_IDS) for (let n = 0; n < state.inv[k] * ITEMS[k].slot * 2; n++) halves.push(k);
  const cells = Array.from({ length: CAPACITY }, (_, c) => [halves[c * 2], halves[c * 2 + 1]].filter(Boolean));
  const grid = cells.map((c) => {
    if (!c.length) return `<div class="cell empty"></div>`;
    const big = c.length === 2 && c[0] === c[1] && ITEMS[c[0]].slot === 1;   // 1 air memenuhi petak
    return `<div class="cell ${big ? "full" : ""}">${big ? icon(c[0]) : c.map(icon).join("")}</div>`;
  }).join("");
  const used = slotsOf(state.inv), have = ITEM_IDS.filter((k) => state.inv[k] > 0);
  const titipan = Math.min(state.titipan || 0, state.inv.air || 0);
  const rows = have.map((k) => `
    <div class="row">${icon(k)}
      <div class="grow"><b>${ITEMS[k].name}</b> × ${state.inv[k]}<div class="sub">${ITEMS[k].slot * state.inv[k]} petak · harga jual biasa ${fmtRp(sellPrice(k, "normal"))} per buah${k === "air" && titipan ? ` · ${titipan} titipan (${fmtRp(TITIPAN_FEE)} per buah untuk pemilik)` : ""}${ITEMS[k].spoils ? " · akan basi saat ganti hari" : ""}</div></div>
      <b>${fmtRp(sellPrice(k, "normal") * state.inv[k])}</b>
    </div>`).join("");
  const omzet = have.reduce((s, k) => s + sellPrice(k, "normal") * state.inv[k], 0);
  const modal0 = have.reduce((s, k) => s + ITEMS[k].kulak * state.inv[k], 0);
  open(`<h2>Nampan <small>terisi ${used % 1 ? used.toFixed(1) : used} dari ${CAPACITY} petak</small></h2>
    <div class="tray">${grid}</div>
    ${rows || `<p class="sub">Nampanmu kosong. Belanja dagangan dulu di Pasar Induk atau Cabang Distrik.</p>`}
    ${have.length ? `<div class="row"><div class="grow">Kalau semua laku <span class="sub">(harga biasa)</span><div class="sub">Modal belanja ${fmtRp(modal0)}</div></div><b>${fmtRp(omzet)}</b></div>` : ""}
    ${state.confiscated.length ? `<p class="sub res-bad">${state.confiscated.length} paket barangmu disita. Ambil kembali di Pos Penertiban.</p>` : ""}
    <div class="btns"><button class="btn primary" id="close">Tutup</button></div>`);
  $("close").addEventListener("click", () => { closeModal(); onClose && onClose(); });
}
