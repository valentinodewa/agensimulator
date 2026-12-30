import fs from "node:fs";
const d = JSON.parse(fs.readFileSync("data/wonokromo_osm.json", "utf8"));
const lat0 = -7.3019, lon0 = 112.7391, mLat = 110574, mLon = 111320 * Math.cos(lat0 * Math.PI / 180);
const X = (lon) => (lon - lon0) * mLon, Y = (lat) => -(lat - lat0) * mLat;
const W = 1100, S = 1; // 1 px = 1 m
const path = (g) => !g ? "" : g.map((p, k) => (k ? "L" : "M") + X(p.lon).toFixed(1) + " " + Y(p.lat).toFixed(1)).join("");
const out = [];
const col = { trunk: "#d33", primary: "#e83", secondary: "#db0", tertiary: "#ccc", residential: "#999", living_street: "#aaa", service: "#bbb", footway: "#7a7", trunk_link: "#d66", primary_link: "#eb7", tertiary_link: "#ccc" };
const wd = { trunk: 6, primary: 6, secondary: 5, tertiary: 4, residential: 3, living_street: 2.5, service: 1.5, footway: 1, trunk_link: 3, primary_link: 3, tertiary_link: 3 };
for (const e of d.elements) if (e.tags?.building) out.push(`<path d="${path(e.geometry)}Z" fill="#e8d9c0" stroke="#b9a37c" stroke-width=".4"/>`);
for (const e of d.elements) if (e.tags?.waterway || e.tags?.natural === "water") out.push(`<path d="${path(e.geometry)}" fill="${e.tags.natural ? "#bde" : "none"}" stroke="#58c" stroke-width="${e.tags.waterway ? 14 : 1}" opacity=".7"/>`);
for (const e of d.elements) if (e.tags?.leisure || e.tags?.landuse) out.push(`<path d="${path(e.geometry)}Z" fill="#cfe8bd" opacity=".6"/>`);
for (const e of d.elements) if (e.tags?.highway && col[e.tags.highway]) out.push(`<path d="${path(e.geometry)}" fill="none" stroke="${col[e.tags.highway]}" stroke-width="${wd[e.tags.highway]}"/>`);
for (const e of d.elements) if (e.tags?.railway && e.tags.railway !== "abandoned") out.push(`<path d="${path(e.geometry)}" fill="none" stroke="#222" stroke-width="3" stroke-dasharray="6 3"/>`);
for (const e of d.elements) if (e.type === "node" && e.tags?.name) out.push(`<text x="${X(e.lon).toFixed(0)}" y="${Y(e.lat).toFixed(0)}" font-size="11" fill="#003">${e.tags.name.replace(/&/g,"")}</text>`);
// grid every 100 m
for (let m = -600; m <= 600; m += 100) out.push(`<path d="M${m} -600V600M-600 ${m}H600" stroke="#0003" stroke-width=".5"/><text x="${m}" y="-590" font-size="9">${m}</text><text x="-598" y="${m}" font-size="9">${m}</text>`);
fs.writeFileSync("data/preview.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-600 -600 1200 1200" width="1100" height="1100"><rect x="-600" y="-600" width="1200" height="1200" fill="#f7f4ec"/>${out.join("")}</svg>`);
