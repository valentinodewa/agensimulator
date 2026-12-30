// Musik dan efek suara, dibuat langsung dengan WebAudio (tanpa file audio, tanpa lisensi pihak lain).
// Bagian data (midi, pola) murni dan diuji; sisanya hanya jalan di browser setelah ada sentuhan pertama (aturan autoplay).

export const midiFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);

// Dua suasana musik. Satu langkah = 1/16 not; 4 birama x 16 langkah = 64 langkah. 0 = diam, angka = nada midi.
// santai: pentatonik mayor yang hangat. tegang: minor, lebih cepat (saat Heat tinggi).
const rep = (a, n) => Array.from({ length: n }, () => a).flat();
const _ = 0;
export const TRACKS = {
  santai: {
    bpm: 104,
    bass: rep([48, _, _, _, 55, _, _, _, 52, _, _, _, 55, _, _, _], 2).concat(rep([45, _, _, _, 52, _, _, _, 43, _, _, _, 50, _, _, _], 2)),
    lead: [
      72, _, 76, _, 79, _, 76, _, 74, _, 72, _, 69, _, _, _,
      72, _, 76, _, 81, _, 79, _, 76, _, 74, _, 72, _, _, _,
      69, _, 72, _, 76, _, 72, _, 71, _, 69, _, 67, _, _, _,
      67, _, 71, _, 74, _, 71, _, 72, _, 74, _, 72, _, _, _,
    ],
  },
  tegang: {
    bpm: 140,
    bass: rep([45, _, 45, _, 45, _, 48, _, 45, _, 45, _, 44, _, 43, _], 4),
    lead: [
      69, 72, 76, 72, 69, 72, 76, 72, 68, 71, 76, 71, 68, 71, 76, 71,
      67, 71, 74, 71, 67, 71, 74, 71, 66, 69, 74, 69, 66, 69, 74, 69,
      69, 72, 76, 72, 69, 72, 76, 72, 68, 71, 76, 71, 68, 71, 76, 71,
      65, 69, 72, 69, 65, 69, 72, 69, 64, 68, 71, 68, 64, 68, 71, 76,
    ],
  },
};

// Efek: daftar nada [mulai(detik), midi, durasi, gelombang, volume, geser-ke-midi?]
export const SFX = {
  klik:       [[0, 84, 0.04, "square", 0.5]],
  koin:       [[0, 83, 0.07, "square", 0.6], [0.07, 88, 0.2, "square", 0.6]],
  tolak:      [[0, 55, 0.22, "sawtooth", 0.5, 43]],
  beli:       [[0, 76, 0.05, "square", 0.5], [0.06, 79, 0.05, "square", 0.5], [0.12, 83, 0.09, "square", 0.5]],
  uang:       [[0, 79, 0.06, "triangle", 0.7], [0.06, 84, 0.06, "triangle", 0.7], [0.12, 91, 0.2, "triangle", 0.7]],
  peringatan: [[0, 76, 0.12, "triangle", 0.8], [0.15, 69, 0.12, "triangle", 0.8], [0.3, 76, 0.12, "triangle", 0.8]],
  siren:      [[0, 79, 0.18, "square", 0.55], [0.2, 72, 0.18, "square", 0.55], [0.4, 79, 0.18, "square", 0.55], [0.6, 72, 0.18, "square", 0.55]],
  naik:       [[0, 72, 0.08, "square", 0.5], [0.08, 76, 0.08, "square", 0.5], [0.16, 79, 0.08, "square", 0.5], [0.24, 84, 0.25, "square", 0.5]],
  rekap:      [[0, 72, 0.12, "triangle", 0.7], [0.14, 76, 0.12, "triangle", 0.7], [0.28, 79, 0.12, "triangle", 0.7], [0.42, 84, 0.4, "triangle", 0.7]],
  tabrak:     [[0, 52, 0.14, "sawtooth", 0.8, 36], [0.04, 40, 0.22, "square", 0.6, 30], [0.2, 84, 0.1, "triangle", 0.4], [0.32, 77, 0.1, "triangle", 0.4]],
  darurat:    [[0, 60, 0.12, "triangle", 0.6], [0.14, 67, 0.2, "triangle", 0.6]],
};

const KEY = "asongan_audio_v1";
const cfg = (() => { try { return { music: true, sfx: true, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { return { music: true, sfx: true }; } })();
const saveCfg = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch { /* abaikan */ } };

let ctx = null, master = null, musicBus = null, sfxBus = null, mood = "santai", step = 0, nextT = 0, timer = 0;

function tone(bus, t, midi, dur, type, vol, toMidi) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(midiFreq(midi), t);
  if (toMidi) o.frequency.exponentialRampToValueAtTime(midiFreq(toMidi), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(bus);
  o.start(t); o.stop(t + dur + 0.02);
}

function tick(t, s) {
  const tr = TRACKS[mood], len = tr.lead.length;
  const b = tr.bass[s % len], l = tr.lead[s % len], sd = 60 / tr.bpm / 4;
  if (b) tone(musicBus, t, b, sd * 3.6, "triangle", 0.5);
  if (l) tone(musicBus, t, l, sd * (mood === "tegang" ? 1.6 : 2.4), "square", 0.13);
  if (s % 4 === 2) tone(musicBus, t, 96, 0.03, "square", 0.04);   // hi-hat tipis
}

function schedule() {
  if (!ctx || !cfg.music) return;
  const sd = () => 60 / TRACKS[mood].bpm / 4;
  while (nextT < ctx.currentTime + 0.3) { tick(nextT, step); nextT += sd(); step++; }
}

function applyGains() {
  if (!ctx) return;
  musicBus.gain.value = cfg.music ? 0.16 : 0;
  sfxBus.gain.value = cfg.sfx ? 0.35 : 0;
}

// Panggil dari dalam sentuhan/klik pertama pengguna.
export function start() {
  if (ctx || typeof AudioContext === "undefined") { if (ctx && ctx.state === "suspended") ctx.resume(); return; }
  ctx = new AudioContext();
  master = ctx.createGain(); master.gain.value = 1; master.connect(ctx.destination);
  musicBus = ctx.createGain(); musicBus.connect(master);
  sfxBus = ctx.createGain(); sfxBus.connect(master);
  applyGains();
  nextT = ctx.currentTime + 0.1;
  timer = setInterval(schedule, 100);
  document.addEventListener("visibilitychange", () => { if (document.hidden) ctx.suspend(); else ctx.resume(); });
}

export function sfx(name) {
  if (!ctx || !cfg.sfx || !SFX[name]) return;
  const t0 = ctx.currentTime + 0.01;
  for (const [dt, m, d, type, v, to] of SFX[name]) tone(sfxBus, t0 + dt, m, d, type, v, to);
}

export function setMood(m) {
  if (m === mood || !TRACKS[m]) return;
  mood = m; step = 0;
  if (ctx) nextT = Math.max(nextT, ctx.currentTime + 0.05);
}

export const audioState = () => ({ music: cfg.music, sfx: cfg.sfx });
export function toggle(which) {
  cfg[which] = !cfg[which]; saveCfg(); applyGains();
  if (which === "music" && cfg.music && ctx) { step = 0; nextT = ctx.currentTime + 0.1; }
  return cfg[which];
}

// Bunyi klik untuk semua tombol, dan buka kunci audio pada sentuhan pertama.
if (typeof document !== "undefined") {
  const unlock = () => start();
  document.addEventListener("pointerdown", unlock, { passive: true });
  document.addEventListener("keydown", unlock);
  document.addEventListener("click", (e) => { if (e.target.closest && e.target.closest(".btn, #action")) sfx("klik"); });
}
