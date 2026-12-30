import fs from "node:fs";
const d = JSON.parse(fs.readFileSync("data/wonokromo_osm.json", "utf8"));
const els = d.elements;
const cnt = {};
for (const e of els) { const k = e.tags?.highway ? "hw:" + e.tags.highway : e.tags?.railway ? "rail:" + e.tags.railway : e.tags?.building ? "bld" : e.tags?.waterway ? "ww:" + e.tags.waterway : e.type + ":" + Object.keys(e.tags || {})[0]; cnt[k] = (cnt[k] || 0) + 1; }
console.log(cnt);
const named = {};
for (const e of els) if (e.tags?.highway && e.tags.name && ["primary","secondary","tertiary","trunk","residential","unclassified"].includes(e.tags.highway)) {
  const k = e.tags.name + " (" + e.tags.highway + (e.tags.oneway === "yes" ? ",1way" : "") + ")";
  const g = e.geometry; const m = g.reduce((a, p) => [a[0] + p.lat / g.length, a[1] + p.lon / g.length], [0, 0]);
  (named[k] ||= []).push(m.map((x) => +x.toFixed(4)).join(","));
}
for (const [k, v] of Object.entries(named)) console.log(k, v.length, v[0]);
console.log("--- nodes with names");
for (const e of els) if (e.type === "node" && e.tags?.name) console.log(e.tags.name, e.lat.toFixed(4), e.lon.toFixed(4), e.tags.amenity || e.tags.railway || e.tags.shop || e.tags.public_transport || "");
console.log("--- rail");
for (const e of els) if (e.tags?.railway) console.log(e.tags.railway, e.tags.name || "", e.geometry.length, e.geometry[0].lat.toFixed(4), e.geometry[0].lon.toFixed(4), e.geometry.at(-1).lat.toFixed(4), e.geometry.at(-1).lon.toFixed(4));
console.log("--- water/leisure/landuse");
for (const e of els) if (e.tags?.waterway || e.tags?.natural || e.tags?.leisure || e.tags?.landuse) console.log(JSON.stringify(e.tags).slice(0,100), e.geometry?.length);
