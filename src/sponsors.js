// Gambar sponsor baliho: tabel sponsor_slots (publik dibaca, hanya admin menulis). Gagal/offline = papan "TERSEDIA".
import { rest } from "./cloud.js";
import { authConfigured } from "./auth.js";

export const SPONSOR_BUCKET = "sponsor";

const loadImg = (url) => new Promise((ok) => {
  const im = new Image(); im.crossOrigin = "anonymous";
  im.onload = () => ok(im); im.onerror = () => ok(null); im.src = url;
});

// slots = entri baliho dari peta; paint(id, model, img|null) dari assets.paintBaliho.
export async function loadSponsors(slots, paint) {
  if (!authConfigured()) return;
  let rows;
  try { rows = await rest("/sponsor_slots?select=id,image_url,updated_at&active=eq.true&image_url=not.is.null"); } catch { return; }
  const byId = Object.fromEntries(slots.map((s) => [s.id, s]));
  await Promise.all(rows.filter((r) => byId[r.id]).map(async (r) => {
    const img = await loadImg(`${r.image_url}${r.image_url.includes("?") ? "&" : "?"}v=${encodeURIComponent(r.updated_at)}`);
    if (img) paint(r.id, byId[r.id].sprite, img);
  }));
}
