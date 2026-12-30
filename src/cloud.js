// Koneksi ke Supabase (PostgREST): save awan dan event live. Tanpa SDK.
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";
import { authConfigured, getToken, currentUser } from "./auth.js";

export class CloudError extends Error { constructor(msg, code) { super(msg); this.code = code; } }

// endsAt disimpan dalam jam perangkat (dikurangi selisih), jadi cukup dibanding Date.now().
// Selisih jam server - jam perangkat (ms), dari header Date, supaya hitung mundur event tidak melenceng.
let skewMs = 0;
export const serverNow = () => Date.now() + skewMs;

export async function rest(path, { method = "GET", body, headers = {} } = {}) {
  if (!authConfigured()) throw new CloudError("Backend belum dikonfigurasi", "config");
  const token = await getToken();
  let res;
  try {
    res = await fetch(SUPABASE_URL + "/rest/v1" + path, {
      method,
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: "Bearer " + (token || SUPABASE_ANON_KEY), "Content-Type": "application/json", ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
      keepalive: method !== "GET" && JSON.stringify(body || "").length < 60000,
    });
  } catch { throw new CloudError("Tidak bisa terhubung ke server", "network"); }
  const d = res.headers.get("date"); if (d) skewMs = Date.parse(d) - Date.now();
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new CloudError(data?.message || "Permintaan gagal", data?.code || String(res.status));
  return data;
}

// ───────── Event live ─────────
export async function fetchActiveEvents() {
  const nowIso = new Date(serverNow()).toISOString();
  const rows = await rest(`/events?select=id,type,area,starts_at,ends_at&cancelled_at=is.null&ends_at=gt.${encodeURIComponent(nowIso)}&order=starts_at`);
  return rows.map((r) => ({ id: r.id, type: r.type, area: r.area, endsAt: Date.parse(r.ends_at) - skewMs }));
}

// ───────── Save awan ─────────
export async function pullSave() {
  const u = currentUser(); if (!u) return null;
  const rows = await rest(`/saves?select=data,saved_at&user_id=eq.${u.id}`);
  return rows[0] ? { data: rows[0].data, savedAt: rows[0].saved_at } : null;
}

export async function pushSave(data, savedAt) {
  const u = currentUser(); if (!u) return;
  await rest("/saves?on_conflict=user_id", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: { user_id: u.id, data, saved_at: savedAt, updated_at: new Date().toISOString() },
  });
}
