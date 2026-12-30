import fs from "node:fs";
const d = JSON.parse(fs.readFileSync("data/wonokromo_osm.json", "utf8"));
const lat0 = -7.3019281, lon0 = 112.7390947, mLat = 110574, mLon = 111320 * Math.cos(lat0 * Math.PI / 180);
const X = (p) => (p.lon - lon0) * mLon, Y = (p) => -(p.lat - lat0) * mLat; // y turun = selatan
const hw = (e) => e.tags?.highway && ["trunk", "primary", "secondary", "tertiary"].includes(e.tags.highway) && e.geometry;
function near(e, cx, cy, r) { // titik terdekat pada way
  let best = null;
  for (let k = 0; k + 1 < e.geometry.length; k++) {
    const a = e.geometry[k], b = e.geometry[k + 1]; const ax = X(a), ay = Y(a), bx = X(b), by = Y(b);
    const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((cx - ax) * dx + (cy - ay) * dy) / (dx * dx + dy * dy || 1)));
    const px = ax + t * dx, py = ay + t * dy, dist = Math.hypot(px - cx, py - cy);
    if (!best || dist < best.dist) best = { dist, px, py, brg: (Math.atan2(dx, -dy) * 180 / Math.PI + 360) % 180 };
  }
  return best && best.dist < r ? best : null;
}
console.log("--- jalan besar dalam 120 m dari stasiun & sepanjang sumbu");
for (const [name, cx, cy] of [["di stasiun", 0, 0], ["utara 100m", 0, -100], ["selatan 150m", 0, 150], ["barat 100m", -100, 0], ["timur 100m", 100, 0], ["selatan 300m", 0, 300]]) {
  console.log("@", name);
  for (const e of d.elements) if (hw(e)) { const n = near(e, cx, cy, 90); if (n) console.log("  ", e.tags.name, e.tags.highway, "x", n.px.toFixed(0), "y", n.py.toFixed(0), "bearing", n.brg.toFixed(0)); }
}
console.log("--- rel");
for (const e of d.elements) if (e.tags?.railway === "rail") { const g = e.geometry; console.log(g.length, "dari", X(g[0]).toFixed(0), Y(g[0]).toFixed(0), "ke", X(g.at(-1)).toFixed(0), Y(g.at(-1)).toFixed(0)); }
console.log("--- sungai");
for (const e of d.elements) if (e.tags?.waterway) { const g = e.geometry; console.log(e.tags.waterway, e.tags.name || "", g.length, "dari", X(g[0]).toFixed(0), Y(g[0]).toFixed(0), "ke", X(g.at(-1)).toFixed(0), Y(g.at(-1)).toFixed(0)); }
console.log("--- water polys");
for (const e of d.elements) if (e.tags?.natural === "water" && e.geometry) { const g = e.geometry; const xs = g.map(X), ys = g.map(Y); console.log(e.tags.name||"", Math.min(...xs).toFixed(0), Math.max(...xs).toFixed(0), Math.min(...ys).toFixed(0), Math.max(...ys).toFixed(0)); }
console.log("--- leisure/landuse");
for (const e of d.elements) if ((e.tags?.leisure || e.tags?.landuse) && e.geometry) { const g = e.geometry; const xs = g.map(X), ys = g.map(Y); console.log(JSON.stringify(e.tags).slice(0, 70), Math.min(...xs).toFixed(0), Math.max(...xs).toFixed(0), Math.min(...ys).toFixed(0), Math.max(...ys).toFixed(0)); }
