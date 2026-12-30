// Event live dari admin: hujan, razia, konser. Murni (kecuali polling), supaya efeknya bisa diuji di Node.
import { zones } from "./map.js";

export const EVENT_TYPES = {
  hujan:  { label: "Hujan",  desc: "Separuh pembeli berteduh, yang tersisa lebih mudah dibujuk" },
  razia:  { label: "Razia",  desc: "Petugas memburu pemain di area ini" },
  konser: { label: "Konser", desc: "Pembeli membludak di area ini" },
};
export const AREA_LABEL = Object.fromEntries(zones.map((z) => [z.id, z.label.replace(" (larangan)", "")]));

export const active = [];   // [{ id, type, area, endsAt(ms) }]
export const setActive = (list) => { active.length = 0; active.push(...list); };

const zoneById = Object.fromEntries(zones.map((z) => [z.id, z]));
export const inArea = (areaId, i, j) => {
  const z = zoneById[areaId];
  return !!z && i >= z.i0 && i < z.i1 + 1 && j >= z.j0 && j < z.j1 + 1;
};
const live = (now) => active.filter((e) => e.endsAt > now);

export const eventAt = (type, i, j, now = Date.now()) => live(now).find((e) => e.type === type && inArea(e.area, i, j)) || null;
export const zonesWith = (type, now = Date.now()) => live(now).filter((e) => e.type === type).map((e) => zoneById[e.area]);

// Efek ke gameplay ──────────────────────────────────────────
// Hujan: pembeli ber-id genap berteduh (tak terlihat, tak bisa ditawari).
export const shelters = (npc, now) => npc.id % 2 === 0 && !!eventAt("hujan", npc.i, npc.j, now);
// Hujan: pembeli yang tersisa +0,10 peluang beli bila pemain di area hujan.
export const saleBonus = (p, now) => (eventAt("hujan", p.i, p.j, now) ? 0.1 : 0);
// Razia: Heat efektif minimal 75 selama pemain berada di area razia.
export const effectiveHeat = (heat, p, now) => (eventAt("razia", p.i, p.j, now) ? Math.max(heat, 75) : heat);

export const remainingText = (e, now = Date.now()) => {
  const s = Math.max(0, Math.round((e.endsAt - now) / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
