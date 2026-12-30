import { loadAssets } from "./assets.js";
import { createInput } from "./input.js";
import { createRenderer, HIT } from "./render.js";
import { player, updatePlayer } from "./player.js";
import { project, TW, TH } from "./iso.js";
import { COLS, ROWS, buildings, isRestricted, nearAlley, alleySpawn, playerStart, peronTarget } from "./map.js";
import { AGENTS, DAY_SECONDS, ITEMS, START_CASH } from "./data.js";
import { state, load, reset, save, endDay, applyRemote, setAfterSave } from "./state.js";
import { slotsOf } from "./economy.js";
import { isEmergency } from "./darurat.js";
import { setMood, sfx } from "./audio.js";
import { openGenderSelect, openWardrobe } from "./wardrobe.js";
import { applyRazia, transactionHeat, stepStamina, canDash, eat, clampHeat, STAMINA_MAX, HEAT_COOL, LOW_STAMINA } from "./heat.js";
import { npcs, seedNpcs, updateNpcs, nearestBuyer, toActor, spawnSultan, sultanAlive, spawnGuide } from "./npc.js";
import { STEPS, DONE, evaluate, fillText } from "./tutorial.js";
import { createMoments } from "./moments.js";
import { officers, resetOfficers, updateOfficers, coolDown, officerActor } from "./officers.js";
import { openHome } from "./home.js";
import { loadSponsors } from "./sponsors.js";
import { currentUser, authConfigured } from "./auth.js";
import { fetchActiveEvents, pullSave, pushSave } from "./cloud.js";
import { setActive, active as activeEvents, EVENT_TYPES, AREA_LABEL, effectiveHeat } from "./events.js";
import { setTutorial, setSaleTip, setKulakTip, warn, openMoney, openSultan, updateEventBar, updateHud, setAction, triggerAction, isModalOpen, openKulakan, openSale, openRecap, openRazia, openMessage, openTebus, openDarurat, openNampan, toast } from "./ui.js";

const params = new URLSearchParams(location.search);
const debug = params.has("debug");
if (params.has("resetall")) { try { localStorage.removeItem("asongan_profile_v1"); } catch { /* abaikan */ } }   // khusus uji: hapus juga gender
if (params.has("reset") || params.has("resetall")) reset(); else load();

const canvas = document.getElementById("game");
const hud = document.getElementById("hud");
const view = { W: 0, H: 0, dpr: 1, cssW: 0, cssH: 0 };
const cam = { x: 0, y: 0, zoom: 1 };

function resize() {
  view.dpr = Math.min(devicePixelRatio || 1, 2);
  view.cssW = innerWidth; view.cssH = innerHeight;
  view.W = canvas.width = Math.round(innerWidth * view.dpr);
  view.H = canvas.height = Math.round(innerHeight * view.dpr);
  cam.zoom = Math.min(1.1, Math.max(0.38, innerWidth / 1700)); // kamera jauh: ±13 tile terlihat melebar
}
addEventListener("resize", resize);
resize();

// Kamera tidak keluar dari tepi peta (bila peta lebih kecil dari layar, ditengahkan)
function clampCam() {
  const minX = -ROWS * TW / 2, maxX = COLS * TW / 2;
  const minY = 0, maxY = (COLS + ROWS) * TH / 2 + 60;
  const hw = view.cssW / 2 / cam.zoom, hh = view.cssH / 2 / cam.zoom;
  cam.x = maxX - minX <= hw * 2 ? (minX + maxX) / 2 : Math.min(maxX - hw, Math.max(minX + hw, cam.x));
  cam.y = maxY - minY <= hh * 2 ? (minY + maxY) / 2 : Math.min(maxY - hh, Math.max(minY + hh, cam.y));
}

// Jarak dari pemain ke footprint bangunan (0 bila di dalamnya)
const buildingById = Object.fromEntries(buildings.map((b) => [b.id, b]));
function distToBuilding(b, p) {
  const dx = Math.max(b.i - p.i, 0, p.i - (b.i + b.n));
  const dy = Math.max(b.j - p.j, 0, p.j - (b.j + b.n));
  return Math.hypot(dx, dy);
}
const AGENT_RANGE = 1.0;
const POS_RANGE = 1.2;

function nearestAgent(p) {
  let best = null, bd = AGENT_RANGE;
  for (const a of AGENTS) {
    const d = distToBuilding(buildingById[a.id], p);
    if (d <= bd) { bd = d; best = a; }
  }
  return best;
}

async function start() {
  const slots = buildings.filter((b) => b.baliho);
  const assets = await loadAssets(buildings.filter((b) => !b.baliho).map((b) => b.sprite), slots);
  document.getElementById("loading").remove();
  const avatarOn = await assets.avatarReady();   // fitur dandan aktif hanya bila kedua badan sudah ada
  if (avatarOn && state.gender) await assets.setLook(state.gender, state.outfit);
  loadSponsors(slots, assets.paintBaliho);
  const input = createInput(canvas);
  const renderer = createRenderer(canvas, assets);
  seedNpcs(9, playerStart);
  resetOfficers();
  const moments = createMoments({ state, player, officers, hooks: { warn, toast, spawnSultan: () => spawnSultan(), sultanAlive } });
  if (debug) window.__moments = moments;

  const p0 = project(player.i, player.j);
  cam.x = p0.x; cam.y = p0.y - 40;
  clampCam();

  if (params.has("notut")) state.tutorial = DONE;
  let busy = true; // dialog / rekap / Home terbuka -> dunia berhenti
  let wasRestricted = false;

  addEventListener("keydown", (e) => {
    if ((e.code === "KeyE" || e.code === "Enter") && !isModalOpen() && !e.repeat) triggerAction();
  });

  // Tombol kontrol: Lari (tahan), Tutup/Buka lapak, Makan
  const btnDash = document.getElementById("btnDash");
  const dash = (on) => { input.setDashButton(on); btnDash.classList.toggle("hold", on); };
  btnDash.addEventListener("pointerdown", (e) => { e.preventDefault(); btnDash.setPointerCapture(e.pointerId); dash(true); });
  for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) btnDash.addEventListener(ev, () => dash(false));
  document.getElementById("btnStall").addEventListener("click", () => {
    if (busy) return;
    state.stallOpen = !state.stallOpen;
    toast(state.stallOpen ? "Lapak dibuka" : "Lapak ditutup: kamu istirahat dan petugas jadi tenang");
    save(); updateHud();
  });
  document.getElementById("btnTray").addEventListener("click", () => {
    if (busy || isModalOpen()) return;
    busy = true; openNampan(() => { busy = false; });
  });
  document.getElementById("btnEat").addEventListener("click", () => {
    if (busy) return;
    const it = state.inv.gorengan > 0 ? "gorengan" : state.inv.air > 0 ? "air" : null;
    if (!it) return toast("Tidak ada yang bisa dimakan");
    if (state.stamina >= STAMINA_MAX) return toast("Stamina masih penuh");
    eat(state, it);
    toast(`+${ITEMS[it].eat} stamina (${ITEMS[it].name})`);
    save(); updateHud();
  });

  function updateAction() {
    if (busy) return setAction(null);
    if (state.stallOpen) {
      const buyer = nearestBuyer(player);
      if (buyer) return setAction(buyer.sultan ? "Layani Sultan" : "Tawarkan dagangan", () => (buyer.sultan ? sellToSultan(buyer) : sellTo(buyer)), buyer.sultan ? "bintang" : "tawar");
    }
    if (!tutOn() && isEmergency(state)) return setAction("Bantuan Modal", () => { busy = true; openDarurat(() => { busy = false; }); }, "modal");
    if (state.confiscated.length && distToBuilding(buildingById.pos_penertiban, player) <= POS_RANGE) {
      return setAction("Ambil barang disita", () => { busy = true; openTebus(() => { busy = false; }); }, "tebus");
    }
    const agent = nearestAgent(player);
    if (agent) return setAction("Belanja dagangan", () => { busy = true; openKulakan(agent, () => { busy = false; }); }, "belanja", agent.name);
    setAction(null);
  }

  function sellToSultan(npc) {
    busy = true; npc.mode = "talk";
    openSultan(npc, (r) => {
      busy = false; npc.mode = "walk";
      if (!r.ok) return;
      npcs.splice(npcs.indexOf(npc), 1);
      const add = transactionHeat({ restricted: isRestricted(player.i, player.j), heat: state.heat });
      if (add) state.heat = clampHeat(state.heat + add);
      toast(`Sultan memborong! +Rp${r.revenue.toLocaleString("id-ID")}`);
      save(); updateHud();
    });
  }

  function openPickup(pk) {
    busy = true;
    openMoney(pk, (choice) => {
      busy = false;
      const r = moments.resolvePickup(pk, choice); tutPickups++;
      toast(r.kind === "balik" ? `Pemiliknya berterima kasih! Reputasi +${r.rep}` : `Uang disimpan +Rp${r.cash.toLocaleString("id-ID")}${r.heat ? ` · petugas makin waspada (+${r.heat})` : ""}`);
      save(); updateHud();
    });
  }

  function sellTo(npc) {
    busy = true; npc.mode = "talk";
    openSale(npc, (r) => {
      busy = false; npc.mode = "walk";
      if (r.reason === "batal") return toast("Dibatalkan");
      npc.wants = null; npc.stand = false; npc.expires = Date.now() + 8000; // sudah dilayani (laku/tolak)
      tutServed++;
      if (r.ok) {
        const restricted = isRestricted(player.i, player.j);
        const add = transactionHeat({ restricted, heat: state.heat });
        if (add) { state.heat = clampHeat(state.heat + add); if (restricted) toast("Jualan di tempat terlarang! Petugas makin waspada"); }
        save(); updateHud();
      }
    });
  }

  function startRazia() {
    busy = true;
    const near = nearAlley(player.i, player.j);
    openRazia({ nearAlley: near }, (choice) => {
      const res = applyRazia(state, choice, { nearAlley: near });
      if (res.kind === "error") return toast(res.msg);
      if (res.kind === "escaped") { player.i = alleySpawn.i; player.j = alleySpawn.j; }
      coolDown(player);
      save(); updateHud();
      const bad = res.kind === "confiscated";
      const title = { escaped: "Lolos!", hidden: "Aman", paid: "Denda dibayar", confiscated: "Disita" }[res.kind];
      openMessage(title, res.msg, () => { busy = false; }, bad);
    });
  }

  function closeDay() {
    busy = true;
    tutRecap = true;
    if (tutOn() && stepId() !== "tutup") state.tutorial = DONE;   // tutup hari lebih awal = tutorial dilewati
    const recap = endDay(); flushPush();
    openRecap(recap, () => { busy = false; updateHud(); });
  }

  function updateSurvival(dt, seen, restricted, extraCool = 0) {
    const was = state.stamina, wasExhausted = state.exhausted;
    stepStamina(state, dt, { moving: player.moving, dashing: player.dashing });
    if (state.exhausted && !wasExhausted) toast("Kehabisan napas! Jalan melambat. Makan atau tutup lapak untuk istirahat");
    else if (was > LOW_STAMINA && state.stamina <= LOW_STAMINA) toast("Stamina tipis. Makan, atau tutup lapak dan diam untuk istirahat");
    if (!seen && extraCool) state.heat = clampHeat(state.heat - extraCool * dt);   // mati lampu di gang
    if (!seen) {
      if (!state.stallOpen) state.heat = clampHeat(state.heat - dt);                 // lapak tutup: -1/detik
      else if (!restricted) state.heat = clampHeat(state.heat - HEAT_COOL * dt);     // di luar zona larangan: reda pelan
    }
  }

  // ───────── Save awan: dorong tertunda (15 dtk) agar tidak tiap transaksi; sinkron saat masuk ─────────
  let pushT = null;
  const snapshot = () => JSON.parse(JSON.stringify(state));
  function flushPush() {
    clearTimeout(pushT); pushT = null;
    if (currentUser()) pushSave(snapshot(), state.savedAt).catch(() => {});
  }
  setAfterSave(() => { if (currentUser() && !pushT) pushT = setTimeout(flushPush, 15000); });
  async function syncCloud() {
    if (!currentUser()) return;
    try {
      const remote = await pullSave();
      if (remote && remote.savedAt > state.savedAt && applyRemote(remote.data, remote.savedAt)) { resetWorld(); updateHud(); toast("Kemajuan dimuat dari akun"); if (avatarOn && state.gender) assets.setLook(state.gender, state.outfit); }
      else if (!remote || state.savedAt > remote.savedAt) await pushSave(snapshot(), state.savedAt);
    } catch { toast("Sinkron akun gagal, dicoba lagi nanti"); }
  }

  // ───────── Event live: polling 10 dtk (tamu pun menerima) ─────────
  let seenEv = new Set(), firstPoll = true;
  async function pollEvents() {
    try {
      const list = await fetchActiveEvents();
      for (const e of list) if (!seenEv.has(e.id) && !firstPoll) toast(`${EVENT_TYPES[e.type].label} di ${AREA_LABEL[e.area]}! ${EVENT_TYPES[e.type].desc}`);
      seenEv = new Set(list.map((e) => e.id)); firstPoll = false;
      setActive(list); updateEventBar();
    } catch { /* offline: event lama kedaluwarsa sendiri lewat endsAt */ }
  }
  if (authConfigured()) { pollEvents(); setInterval(pollEvents, 10000); if (currentUser()) syncCloud().then(() => { if (homeOpen) showHome(); }); }

  // ───────── Tutorial (src/tutorial.js): langkah maju sesuai kejadian; jam dibekukan selama tutorial ─────────
  const TUT_NEED = 3;
  let tutServed = 0, tutPickups = 0, tutRecap = false, tutAck = false, guide = null, lastStep = null;
  const tutOn = () => state.tutorial >= 0;
  const stepId = () => STEPS[state.tutorial]?.id;
  const centerOf = (id) => { const b = buildingById[id]; return { i: b.i + b.n / 2, j: b.j + b.n / 2 }; };
  const skipTutorial = () => { state.tutorial = DONE; setTutorial(null); setSaleTip(null); setKulakTip(null); moments.setQuiet(false); save(); updateHud(); };

  function tutorialTick() {
    if (!tutOn()) { moments.setQuiet(false); return; }
    moments.setQuiet(true);
    const ctx = { nearAgent: nearestAgent(player)?.id || null, slots: slotsOf(state.inv), modalOpen: isModalOpen(), served: tutServed, need: TUT_NEED,
      restricted: isRestricted(player.i, player.j), heat: state.heat, pickups: tutPickups, recap: tutRecap, ack: tutAck };
    const r = evaluate(state.tutorial, ctx);
    if (r.ackUsed) tutAck = false;
    if (r.step !== state.tutorial) { state.tutorial = r.step; save(); }
    if (!tutOn()) { setTutorial(null); setSaleTip(null); setKulakTip(null); moments.setQuiet(false); toast("Tutorial selesai!"); return; }

    const id = stepId(), s = STEPS[state.tutorial];
    const noStock = slotsOf(state.inv) === 0 && (id === "layani" || id === "jual_peron");
    let target = null;
    if (id === "pasar" || noStock) target = centerOf("agen_pasar_induk");
    else if (id === "peron") target = peronTarget;
    if (id === "layani" || id === "jual_peron") {
      if (!noStock && state.stallOpen && !(guide && npcs.includes(guide) && guide.wants)) guide = spawnGuide(player, state.inv);
      if (!noStock && guide && guide.wants) target = guide;
    }
    if (id === "kaget") {
      if (lastStep !== "kaget" || (!moments.fx().pickups.length && !isModalOpen())) moments.trigger("uang");
      const pk = moments.fx().pickups[0]; if (pk) target = pk;
    }
    lastStep = id;
    setKulakTip(id === "kulakan" ? "Tutorial: tekan + sampai 3 air, 6 gorengan, 4 tisu (8 petak, sekitar Rp18.000), lalu tekan Beli." : null);
    setSaleTip(id === "layani" || id === "jual_peron" ? "Tips: anak kos peka harga, coba Murah. Pekerja kantor tidak peka, coba Patok. Warga dan ojol: Normal." : null);
    setTutorial(isModalOpen() ? null : {
      title: fillText(s.title, ctx),
      text: noStock ? "Barangmu habis. Kembali ke Pasar Induk (panah) dan kulakan lagi." : fillText(s.text, ctx),
      info: s.kind === "info", onAck: () => { tutAck = true; }, onSkip: skipTutorial,
    });
    tutTarget = target;
  }
  let tutTarget = null;

  function resetWorld() {
    player.i = playerStart.i; player.j = playerStart.j;
    npcs.length = 0; seedNpcs(9, playerStart); resetOfficers();
    const p = project(player.i, player.j); cam.x = p.x; cam.y = p.y - 40;
  }
  let homeOpen = false, demoT = 0, hasPlayed = false;
  const startPlay = () => {
    const go = () => { hasPlayed = true; busy = false; homeOpen = false; };
    if (avatarOn && !state.gender) openGenderSelect(assets, go);   // pemain baru: pilih gender dulu (terkunci selamanya)
    else go();
  };
  function showHome() {
    busy = true; homeOpen = true;
    openHome({
      getSave: () => (state.day > 1 || state.cash !== START_CASH || state.today.terjual || state.today.kulak || slotsOf(state.inv) ? { day: state.day, cash: state.cash } : null),
      onAuth: syncCloud,
      onEndDay: () => { homeOpen = false; closeDay(); },
      canDress: avatarOn && !!state.gender && hasPlayed,   // dandan ada di menu dalam game, bukan di layar depan
      onWardrobe: () => openWardrobe(assets, { onClose: showHome }),
      onPlay: startPlay,
      onNew: () => { reset(); resetWorld(); updateHud(); startPlay(); },
    });
  }
  document.getElementById("btnMenu").addEventListener("click", () => { if (!isModalOpen()) { save(); flushPush(); showHome(); } });
  if (params.has("nohome")) { hasPlayed = true; busy = false; } else showHome();

  let wasHit = false;
  let last = performance.now(), hudT = 0, fpsT = 0, fpsN = 0, fps = 0;
  updateHud();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (!busy) {
      const mm = moments.update(dt);
      const v = mm.stunned ? { x: 0, y: 0 } : input.vector();
      const dashing = input.dashHeld() && canDash(state) && !mm.stunned;
      updatePlayer(dt, v, { dash: dashing, slow: state.exhausted, mul: mm.speedMul });
      updateNpcs(dt, player, Date.now(), state.stallOpen);
      const { seen, caught } = updateOfficers(dt, player, effectiveHeat(state.heat, player, Date.now()));
      const restricted = isRestricted(player.i, player.j);
      updateSurvival(dt, seen, restricted, mm.extraHeatCool);
      if (restricted && !wasRestricted) toast("Tempat terlarang berjualan: kalau jualan di sini, petugas makin waspada");
      wasRestricted = restricted;

      if (!tutOn()) state.clock += dt / DAY_SECONDS;   // jam dibekukan selama tutorial
      if (state.clock >= 1) closeDay();
      else if (caught) startRazia();
      else if (mm.pickup) openPickup(mm.pickup);
    }
    else if (homeOpen) { // latar Home: dunia tetap hidup, kamera melayang pelan
      demoT += dt;
      updateNpcs(dt, player);
      updateOfficers(dt, player, 0);
    }
    if (!homeOpen) tutorialTick(); else setTutorial(null);
    updateAction();
    hudT += dt;
    if (hudT > 0.25) { hudT = 0; updateHud(); updateEventBar(); setMood(state.heat >= 50 || officers.some((o) => o.mode === "chase") ? "tegang" : "santai"); }

    const pp = project(player.i, player.j);
    const k = 1 - Math.exp(-8 * dt); // peredaman kamera
    const ox = homeOpen ? Math.cos(demoT * 0.22) * 520 : 0, oy = homeOpen ? Math.sin(demoT * 0.33) * 120 : 0;
    cam.x += (pp.x + ox - cam.x) * k;
    cam.y += (pp.y - 40 + oy - cam.y) * k;
    clampCam();

    const hf = moments.hitFx();
    const shake = hf && !hf.light && hf.k < HIT.shakeTime ? HIT.shake * (1 - hf.k / HIT.shakeTime) : 0;
    const drawCam = shake ? { ...cam, x: cam.x + (Math.random() - 0.5) * 2 * shake, y: cam.y + (Math.random() - 0.5) * 2 * shake } : cam;
    const playerActor = {
      isPlayer: true, i: player.i, j: player.j, sheet: "pemain_jalan",
      row: player.facing + "_kiri", frame: player.frame, flip: player.flip, hit: hf,
    };
    if (playerActor.hit && !wasHit) sfx("tabrak");
    wasHit = !!playerActor.hit;
    renderer.draw(drawCam, [playerActor, ...npcs.map(toActor), ...officers.map(officerActor), ...moments.actors()], view.W, view.H, view.dpr, debug, { ...moments.fx(), arrow: tutOn() && !homeOpen ? tutTarget : null });

    if (debug) {
      fpsN++; fpsT += dt;
      if (fpsT >= 0.5) { fps = Math.round(fpsN / fpsT); fpsN = 0; fpsT = 0; }
      hud.textContent = `fps ${fps}\ni ${player.i.toFixed(2)}  j ${player.j.toFixed(2)}\nnpc ${npcs.length} petugas ${officers.length}\nheat ${state.heat.toFixed(0)} stamina ${state.stamina.toFixed(0)}`;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  addEventListener("pagehide", () => { save(); flushPush(); });
}

start().catch((e) => {
  document.getElementById("loading").textContent = "Gagal memuat: " + e.message;
  console.error(e);
});
