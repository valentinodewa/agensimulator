// Dasbor admin: kirim event (hujan/razia/konser), batalkan, kill switch, riwayat.
// Keamanan sebenarnya ada di database: hanya user di tabel `admins` yang lolos RPC admin_*.
import { signIn, signOut, currentUser, authConfigured } from "./auth.js";
import { rest, CloudError, serverNow } from "./cloud.js";
import { EVENT_TYPES, AREA_LABEL } from "./events.js";

const $ = (id) => document.getElementById(id);
let type = null, timer = null;

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const hhmm = (ms) => new Date(ms).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
const mmss = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
const say = (el, text, cls = "") => { el.textContent = text; el.className = "msg " + cls; };

function confirmDlg(text) {
  $("dmsg").textContent = text;
  const d = $("dlg"); d.returnValue = "";
  return new Promise((res) => { d.onclose = () => res(d.returnValue === "yes"); d.showModal(); });
}

function errText(e) {
  if (e instanceof CloudError) {
    if (e.code === "23P01") return "Area itu sudah punya event aktif. Batalkan dulu atau pilih area lain.";
    if (e.code === "42501") return "Akun ini bukan admin.";
    if (e.code === "network") return e.message;
  }
  return e.message || "Gagal";
}

// ───────── Tampilan ─────────
function buildForm() {
  $("types").innerHTML = Object.entries(EVENT_TYPES).map(([k, t]) => `<button class="btn" data-t="${k}" type="button">${t.label}<small>${esc(t.desc)}</small></button>`).join("");
  $("area").innerHTML = Object.entries(AREA_LABEL).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join("");
  document.querySelectorAll("[data-t]").forEach((b) => (b.onclick = () => {
    type = b.dataset.t;
    document.querySelectorAll("[data-t]").forEach((x) => x.classList.toggle("on", x === b));
    $("send").disabled = false;
  }));
}

async function refresh() {
  let rows;
  try { rows = await rest("/events?select=id,type,area,starts_at,ends_at,cancelled_at&order=starts_at.desc&limit=30"); }
  catch (e) { say($("smsg"), errText(e), "bad"); return; }
  const now = serverNow();
  const act = rows.filter((r) => !r.cancelled_at && Date.parse(r.ends_at) > now);
  $("activeList").innerHTML = act.length
    ? `<table>${act.map((r) => `<tr><td><span class="tag t-${r.type}">${EVENT_TYPES[r.type].label}</span></td><td>${esc(AREA_LABEL[r.area])}</td><td>sisa ${mmss(Date.parse(r.ends_at) - now)}</td><td><button class="btn" data-c="${r.id}" type="button">Batalkan</button></td></tr>`).join("")}</table>`
    : `<p class="muted">Tidak ada event aktif.</p>`;
  $("kill").disabled = !act.length;
  document.querySelectorAll("[data-c]").forEach((b) => (b.onclick = () => cancel(b.dataset.c)));
  $("hist").innerHTML = `<table><tr><th>Mulai</th><th>Event</th><th>Area</th><th>Status</th></tr>${rows.map((r) => {
    const st = r.cancelled_at ? "dibatalkan" : Date.parse(r.ends_at) > now ? "aktif" : "selesai";
    return `<tr><td>${hhmm(Date.parse(r.starts_at))}</td><td><span class="tag t-${r.type}">${EVENT_TYPES[r.type].label}</span></td><td>${esc(AREA_LABEL[r.area])}</td><td>${st}</td></tr>`;
  }).join("")}</table>`;
}

// ───────── Aksi (selalu dengan konfirmasi) ─────────
async function send() {
  const area = $("area").value, mins = Number($("mins").value);
  if (!type) return;
  const ok = await confirmDlg(`Kirim ${EVENT_TYPES[type].label} di ${AREA_LABEL[area]} selama ${mins} menit ke semua pemain?`);
  if (!ok) return;
  $("send").disabled = true;
  try {
    await rest("/rpc/admin_send_event", { method: "POST", body: { p_type: type, p_area: area, p_minutes: mins } });
    say($("smsg"), `${EVENT_TYPES[type].label} di ${AREA_LABEL[area]} dikirim.`, "ok");
  } catch (e) { say($("smsg"), errText(e), "bad"); }
  $("send").disabled = false; refresh();
}

async function cancel(id) {
  if (!(await confirmDlg("Batalkan event ini sekarang?"))) return;
  try { await rest("/rpc/admin_cancel_event", { method: "POST", body: { p_id: id } }); say($("smsg"), "Event dibatalkan.", "ok"); }
  catch (e) { say($("smsg"), errText(e), "bad"); }
  refresh();
}

async function kill() {
  if (!(await confirmDlg("Matikan SEMUA event yang sedang aktif di semua area?"))) return;
  try { const n = await rest("/rpc/admin_kill_all", { method: "POST", body: {} }); say($("smsg"), `${n} event dimatikan.`, "ok"); }
  catch (e) { say($("smsg"), errText(e), "bad"); }
  refresh();
}

// ───────── Sesi ─────────
async function enter() {
  const u = currentUser();
  $("login").classList.toggle("hidden", !!u);
  $("panel").classList.add("hidden");
  $("out").classList.toggle("hidden", !u);
  $("who").textContent = u ? u.email : "";
  clearInterval(timer);
  if (!u) return;
  try {
    const me = await rest(`/admins?select=user_id&user_id=eq.${u.id}`);
    if (!me.length) { $("login").classList.remove("hidden"); say($("lmsg"), "Akun ini bukan admin.", "bad"); signOut(); $("out").classList.add("hidden"); $("who").textContent = ""; return; }
  } catch (e) { $("login").classList.remove("hidden"); say($("lmsg"), errText(e), "bad"); return; }
  $("panel").classList.remove("hidden");
  refresh(); timer = setInterval(refresh, 5000);
}

buildForm();
$("send").onclick = send; $("kill").onclick = kill;
$("out").onclick = () => { signOut(); enter(); };
$("lf").onsubmit = async (e) => {
  e.preventDefault();
  if (!authConfigured()) return say($("lmsg"), "Isi src/config.js dulu (URL dan kunci anon Supabase).", "bad");
  say($("lmsg"), "Memproses…");
  try { await signIn($("em").value.trim(), $("pw").value); say($("lmsg"), ""); $("pw").value = ""; await enter(); }
  catch (err) { say($("lmsg"), err.message, "bad"); }
};
enter();
