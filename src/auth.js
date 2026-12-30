// Akun lewat Supabase Auth (GoTrue REST). Tanpa SDK; sesi disimpan di localStorage.
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

const KEY = "asongan_session_v1";
export const authConfigured = () => !!(SUPABASE_URL && SUPABASE_ANON_KEY);

let session = null;
try { session = JSON.parse(localStorage.getItem(KEY)); } catch { /* sesi rusak: abaikan */ }

// Pengguna dianggap masuk selama ada refresh token; token akses diperbarui otomatis di getToken().
export const currentUser = () => (session && session.refresh_token ? session.user : null);

// Token akses yang masih berlaku (diperbarui bila < 60 dtk lagi habis), atau null bila tamu / gagal.
let refreshing = null;
export async function getToken() {
  if (!session) return null;
  if (session.expires_at * 1000 - Date.now() > 60000) return session.access_token;
  if (!refreshing) {
    refreshing = call("/token?grant_type=refresh_token", { refresh_token: session.refresh_token })
      .then((d) => { store({ ...d, expires_at: Math.floor(Date.now() / 1000) + (d.expires_in || 3600) }); })
      .catch((e) => { if (/tidak bisa terhubung/i.test(e.message)) return; store(null); }) // sesi dicabut: keluar; jaringan putus: pakai token lama
      .finally(() => { refreshing = null; });
  }
  await refreshing;
  return session ? session.access_token : null;
}

function store(s) {
  session = s;
  if (s) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY);
}

async function call(path, body) {
  if (!authConfigured()) throw new Error("Backend belum dikonfigurasi");
  let res;
  try {
    res = await fetch(SUPABASE_URL + "/auth/v1" + path, {
      method: "POST",
      headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch { throw new Error("Tidak bisa terhubung ke server"); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(friendly(data.msg || data.error_description || data.message || ""));
  return data;
}

const friendly = (m) => {
  const t = m.toLowerCase();
  if (t.includes("invalid login")) return "Email atau kata sandi salah";
  if (t.includes("already registered")) return "Email sudah terdaftar, silakan masuk";
  if (t.includes("password") && t.includes("6")) return "Kata sandi minimal 6 karakter";
  if (t.includes("email not confirmed")) return "Email belum dikonfirmasi, cek kotak masuk";
  if (t.includes("valid email") || t.includes("invalid format")) return "Format email tidak valid";
  return m || "Gagal, coba lagi";
};

export async function signIn(email, password) {
  const d = await call("/token?grant_type=password", { email, password });
  store({ ...d, expires_at: Math.floor(Date.now() / 1000) + (d.expires_in || 3600) });
  return d.user;
}

// Mengembalikan { user, needsConfirm }: bila proyek mewajibkan konfirmasi email, belum ada sesi.
export async function signUp(email, password) {
  const d = await call("/signup", { email, password });
  if (d.access_token) {
    store({ ...d, expires_at: Math.floor(Date.now() / 1000) + (d.expires_in || 3600) });
    return { user: d.user, needsConfirm: false };
  }
  return { user: null, needsConfirm: true };
}

export const signOut = () => store(null);
