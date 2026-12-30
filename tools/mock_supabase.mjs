// Server tiruan Supabase untuk menguji klien (BUKAN untuk produksi). Meniru perilaku skema:
// auth password+refresh, saves per user, events publik-baca, RPC admin dengan cek admin & satu event per area.
import http from "node:http";
const PORT = 54321;
const users = { "admin@test.id": { id: "u-admin", pw: "rahasia1", admin: true }, "pemain@test.id": { id: "u-pemain", pw: "rahasia1", admin: false } };
const tokens = new Map(), saves = new Map(), events = [];
let seq = 1;
const send = (res, code, body, extra = {}) => { res.writeHead(code, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "*", "Access-Control-Expose-Headers": "date", ...extra }); res.end(body === undefined ? "" : JSON.stringify(body)); };
const mkSession = (email) => { const u = users[email]; const t = "tok-" + seq++; const r = "ref-" + seq++; tokens.set(t, email); tokens.set(r, email); return { access_token: t, refresh_token: r, expires_in: Number(process.env.TOKEN_TTL || 3600), user: { id: u.id, email } }; };
const who = (req) => { const t = (req.headers.authorization || "").replace("Bearer ", ""); const e = tokens.get(t); return e ? { email: e, ...users[e] } : null; };

http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") return send(res, 204);
  const url = new URL(req.url, "http://x");
  let raw = ""; for await (const c of req) raw += c;
  const body = raw ? JSON.parse(raw) : {};
  const p = url.pathname, me = who(req), now = Date.now();
  if (p === "/auth/v1/token") {
    if (url.searchParams.get("grant_type") === "refresh_token") { const e = tokens.get(body.refresh_token); return e ? send(res, 200, mkSession(e)) : send(res, 400, { error_description: "Invalid Refresh Token" }); }
    const u = users[body.email]; return u && u.pw === body.password ? send(res, 200, mkSession(body.email)) : send(res, 400, { error_description: "Invalid login credentials" });
  }
  if (p === "/auth/v1/signup") { if (users[body.email]) return send(res, 422, { msg: "User already registered" }); if (body.password.length < 6) return send(res, 422, { msg: "Password should be at least 6 characters" }); users[body.email] = { id: "u-" + seq++, pw: body.password, admin: false }; return send(res, 200, mkSession(body.email)); }
  if (p === "/rest/v1/events") {
    const act = events.filter((e) => !e.cancelled_at && Date.parse(e.ends_at) > now);
    const rows = (url.searchParams.get("cancelled_at") ? act : [...events].reverse()).map(({ created_by, ...e }) => e);
    return send(res, 200, rows);
  }
  if (p === "/rest/v1/admins") return send(res, 200, me?.admin ? [{ user_id: me.id }] : []);
  if (p === "/rest/v1/saves") {
    if (!me) return send(res, 401, { message: "JWT required", code: "401" });
    if (req.method === "POST") { saves.set(me.id, { data: body.data, saved_at: body.saved_at }); return send(res, 201); }
    const s = saves.get(me.id); return send(res, 200, s ? [s] : []);
  }
  if (p.startsWith("/rest/v1/rpc/")) {
    if (!me?.admin) return send(res, 403, { code: "42501", message: "bukan admin" });
    const fn = p.split("/").pop();
    if (fn === "admin_send_event") {
      if (events.some((e) => e.area === body.p_area && !e.cancelled_at && Date.parse(e.ends_at) > now)) return send(res, 409, { code: "23P01", message: "conflicting key value violates exclusion constraint" });
      const e = { id: "ev-" + seq++, type: body.p_type, area: body.p_area, starts_at: new Date(now).toISOString(), ends_at: new Date(now + body.p_minutes * 60000).toISOString(), cancelled_at: null, created_by: me.id };
      events.push(e); return send(res, 200, e);
    }
    if (fn === "admin_cancel_event") { const e = events.find((x) => x.id === body.p_id && !x.cancelled_at); if (e) e.cancelled_at = new Date(now).toISOString(); return send(res, 200, e ? 1 : 0); }
    if (fn === "admin_kill_all") { let n = 0; for (const e of events) if (!e.cancelled_at && Date.parse(e.ends_at) > now) { e.cancelled_at = new Date(now).toISOString(); n++; } return send(res, 200, n); }
  }
  send(res, 404, { message: "tidak ada" });
}).listen(PORT, "127.0.0.1", () => console.log("mock supabase di :" + PORT));
