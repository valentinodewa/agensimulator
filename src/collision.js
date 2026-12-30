// Gerak dengan tabrakan sel (dipakai pemain dan petugas). Sumbu dipisah supaya bisa menyusur dinding.
import { isBlocked } from "./map.js";

export const RADIUS = 0.22; // tile

export function isFree(i, j, r = RADIUS) {
  return !(isBlocked(i - r, j - r) || isBlocked(i + r, j - r) || isBlocked(i - r, j + r) || isBlocked(i + r, j + r));
}

export function moveEntity(e, di, dj) {
  if (isFree(e.i + di, e.j)) e.i += di;
  if (isFree(e.i, e.j + dj)) e.j += dj;
}
