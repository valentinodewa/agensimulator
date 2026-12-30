import fs from "node:fs";
const d = JSON.parse(fs.readFileSync("data/wonokromo_osm.json", "utf8"));
const lat0 = -7.3019281, lon0 = 112.7390947, mLat = 110574, mLon = 111320 * Math.cos(lat0 * Math.PI / 180);
const B = 128 * Math.PI / 180, cu = [Math.sin(B), -Math.cos(B)], cv = [-cu[1], cu[0]]; // (east, south)
const xy = (p) => [(p.lon - lon0) * mLon, -(p.lat - lat0) * mLat];
export const uv = (p) => { const [x, y] = xy(p); return [x * cu[0] + y * cu[1], x * cv[0] + y * cv[1]]; };
const line = (e) => e.geometry.map(uv).map((a) => a.map((n) => Math.round(n)).join(",")).join(" ");
if (process.argv[2] === "roads") {
  for (const e of d.elements) if (e.tags?.highway && ["trunk","primary","secondary","tertiary"].includes(e.tags.highway) && e.geometry) console.log(e.tags.highway, e.tags.name, e.tags.oneway ? "1w" : "", "|", line(e));
} else if (process.argv[2] === "misc") {
  for (const e of d.elements) if (e.type === "node" && e.tags?.name) console.log(e.tags.name, uv(e).map(Math.round).join(","));
  for (const e of d.elements) if (e.tags?.waterway === "river") console.log("river", e.tags.name, "|", line(e));
  for (const e of d.elements) if (e.tags?.railway === "rail" || e.tags?.railway === "platform") console.log(e.tags.railway, "|", line(e));
}
