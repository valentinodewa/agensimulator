import { TW, TH, project } from "./iso.js";
import { ground, buildings, props, zones, COLS, ROWS, isBlocked, roads, zebras } from "./map.js";

const SLAB = 0.07; // tebal lempeng bangunan (fraksi lebar) di bawah sudut bawah belah ketupat

// Objek berdiri (bangunan + props), dihitung sekali. Footprint [i0,i1) x [j0,j1).
function buildDrawables(sprites) {
  const list = [];
  for (const b of buildings) {
    const key = b.baliho ? b.id : b.sprite;            // baliho: gambar per slot (isi sponsor bisa berganti)
    const img = sprites[key];
    const bw = b.w ?? b.n, bh = b.h ?? b.n;   // footprint persegi (n) atau persegi panjang (w x h)
    const c = project(b.i + bw / 2, b.j + bh / 2);
    const bottom = project(b.i + bw, b.j + bh).y + img.width * SLAB;
    list.push({ get img() { return sprites[key]; }, x: c.x, y: bottom, i0: b.i, j0: b.j, i1: b.i + bw, j1: b.j + bh });
  }
  for (const p of props) {
    const img = sprites[p.sprite];
    const c = project(p.i + 0.5, p.j + 0.5);
    list.push({ img, x: c.x, y: c.y + 10, i0: p.i, j0: p.j, i1: p.i + 1, j1: p.j + 1 });
  }
  list.sort((a, b) => (a.i1 + a.j1) - (b.i1 + b.j1));
  return list;
}

// Aktor ada di depan objek bila berada di sisi "layar bawah" footprint-nya.
const inFront = (o, a) => a.i >= o.i1 || a.j >= o.j1;

// Penyetelan animasi tertabrak
export const HIT = { fly: 0.5, hop: 56, push: 0.9, spins: 1, shake: 7, shakeTime: 0.22 };

export function createRenderer(canvas, assets) {
  const ctx = canvas.getContext("2d");
  const drawables = buildDrawables(assets.sprites);

  function drawImg(img, x, y) { ctx.drawImage(img, Math.round(x - img.width / 2), Math.round(y - img.height)); }

  function drawGround(view) {
    for (let j = 0; j < ROWS; j++) {
      for (let i = 0; i < COLS; i++) {
        const p = project(i, j);
        if (p.x < view.l - TW || p.x > view.r + TW || p.y < view.t - TH * 2 || p.y > view.b + TH) continue;
        const g = ground[j][i];
        if (g.t === "air" || g.t === "rel") { drawProc(g.t, i, j, p); continue; }
        const img = assets.sprites[g.t];
        if (g.f) {
          ctx.save();
          ctx.translate(Math.round(p.x), Math.round(p.y));
          ctx.scale(-1, 1);
          ctx.drawImage(img, -TW / 2, 0);
          ctx.restore();
        } else {
          ctx.drawImage(img, Math.round(p.x - TW / 2), Math.round(p.y));
        }
      }
    }
  }

  // Air sungai dan rel kereta tidak punya gambar: digambar sebagai belah ketupat prosedural.
  function drawProc(type, i, j, p) {
    const x = p.x, y = p.y, hw = TW / 2, hh = TH / 2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + hw, y + hh); ctx.lineTo(x, y + 2 * hh); ctx.lineTo(x - hw, y + hh); ctx.closePath();
    if (type === "air") {
      ctx.fillStyle = ((i + j) & 1) ? "#3f7fb0" : "#3a78a8"; ctx.fill();
      const k = (i * 7 + j * 13) % 5;                                   // kilau tetap, tidak berkedip
      if (k < 2) { ctx.strokeStyle = "rgba(210,235,255,.45)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 18 + k * 9, y + hh); ctx.lineTo(x + 2 + k * 9, y + hh - 5); ctx.stroke(); }
      return;
    }
    ctx.fillStyle = "#8a7d6a"; ctx.fill();                              // kerikil
    ctx.save(); ctx.clip();
    // bantalan melintang (arah i) dan dua batang rel memanjang (arah j)
    ctx.strokeStyle = "#4a3a28"; ctx.lineWidth = 7;
    for (const t of [0.2, 0.7]) { const a = project(i, j + t), b = project(i + 1, j + t); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
    ctx.strokeStyle = "#d4d8dc"; ctx.lineWidth = 4;
    for (const t of [0.3, 0.7]) { const a = project(i + t, j), b = project(i + t, j + 1); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
    ctx.restore();
  }

  // Marka jalan digambar dari daftar jalan: garis tengah putus-putus kuning + garis tepi putih,
  // terputus di perempatan dan zebra, sehingga rapi di setiap sambungan tile.
  const crossed = (r, t) => roads.some((o) => o.axis !== r.axis && t >= o.at && t < o.at + o.w);     // t = posisi sepanjang r
  const onZebra = (i, j) => zebras.some((z) => i >= z.i && i < z.i + z.len && Math.floor(j) === z.j);
  function seg(i0, j0, i1, j1) {
    const a = project(i0, j0), b = project(i1, j1);
    ctx.beginPath(); ctx.moveTo(a.x, a.y + 3); ctx.lineTo(b.x, b.y + 3); ctx.stroke();
  }
  // Satu garis marka sepanjang jalan: pos = koordinat melintang, t = tile ke-t sepanjang jalan.
  function line(r, pos, t, f0, f1) { if (r.axis === "h") seg(t + f0, pos, t + f1, pos); else seg(pos, t + f0, pos, t + f1); }
  function drawMarks() {
    ctx.lineCap = "butt";
    for (const r of roads) {
      for (let t = r.a; t <= r.b; t++) {
        if (crossed(r, t)) continue;
        if (r.axis === "v" && zebras.some((z) => z.i === r.at && z.j === t)) continue;
        const c = r.at + r.w / 2, e0 = r.at + 0.08, e1 = r.at + r.w - 0.08;
        ctx.strokeStyle = "rgba(240,240,230,.8)"; ctx.lineWidth = 2;
        line(r, e0, t, 0, 1); line(r, e1, t, 0, 1);
        if (r.w === 2) {                                   // jalan 2 lajur: garis tengah kuning putus-putus
          ctx.strokeStyle = "#e6b52e"; ctx.lineWidth = 3;
          if (t % 2 === 0) line(r, c, t, 0.15, 0.85);
        } else {                                           // jalan besar: marka ganda kuning + lajur putus-putus putih
          ctx.strokeStyle = "#e6b52e"; ctx.lineWidth = 2.5; line(r, c - 0.07, t, 0, 1); line(r, c + 0.07, t, 0, 1);
          ctx.strokeStyle = "rgba(240,240,230,.75)"; ctx.lineWidth = 2;
          if (t % 2 === 0) { line(r, r.at + r.w / 4, t, 0.15, 0.85); line(r, r.at + 3 * r.w / 4, t, 0.15, 0.85); }
        }
      }
    }
  }

  // a = { i, j, sheet, row, frame, flip, bubble? }
  function drawSpriteActor(a) {
    const img = assets.sprites[a.sprite], f = project(a.i, a.j);
    ctx.fillStyle = "rgba(0,0,0,.28)";
    ctx.beginPath(); ctx.ellipse(f.x, f.y, img.width * 0.34, img.width * 0.13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.translate(Math.round(f.x), Math.round(f.y + 4));
    if (a.flip) ctx.scale(-1, 1);
    ctx.drawImage(img, -img.width / 2, -img.height);
    ctx.restore();
    if (a.bubbleText) bubble(f.x, f.y - img.height - 18, a.bubbleText, a.bubbleColor || "#d63a2a");
  }
  function bubble(bx, by, text, color) {
    ctx.fillStyle = color; ctx.strokeStyle = "#fff"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(bx, by, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.font = "bold 24px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(text, bx, by + 1);
  }

  // Pose tertabrak, k = 0..1. Terpental ke samping sambil salto sekali, mendarat (gepeng sebentar), lalu pusing berbintang.
  // Angka penyetelan ada di HIT (satuan: tile / piksel / fraksi animasi).
  function hitPose({ k, light, di, dj }) {
    const e = (x) => 1 - (1 - x) * (1 - x);                 // ease-out
    if (light) return { push: 0, hop: 14 * Math.sin(Math.PI * Math.min(1, k * 1.4)), rot: Math.sin(k * 22) * 0.08 * (1 - k), blink: false, stars: 0, sx: 1, sy: 1 };
    const fly = Math.min(1, k / HIT.fly);
    const dirSign = (di - dj) >= 0 ? 1 : -1;                // putar searah arah terpental di layar
    const land = k >= HIT.fly && k < HIT.fly + 0.12 ? Math.sin(Math.PI * (k - HIT.fly) / 0.12) : 0;   // gepeng saat mendarat
    return {
      push: HIT.push * Math.sin(Math.PI * Math.min(1, k / 0.7)),
      hop: HIT.hop * Math.sin(Math.PI * fly),
      rot: k < HIT.fly ? dirSign * Math.PI * 2 * HIT.spins * e(fly) : Math.sin(k * 26) * 0.14 * (1 - k),
      blink: k > 0.2 && Math.floor(k * 14) % 2 === 0,
      stars: k > HIT.fly - 0.05 ? k : 0,
      sx: 1 + 0.14 * land, sy: 1 - 0.16 * land,
    };
  }
  function drawStars(x, y, k) {
    ctx.fillStyle = "#ffd23a"; ctx.strokeStyle = "#8a5a1f"; ctx.lineWidth = 1.5;
    for (let n = 0; n < 3; n++) {
      const ang = k * 14 + (n * Math.PI * 2) / 3, sx = x + Math.cos(ang) * 22, sy = y + Math.sin(ang) * 7;
      ctx.beginPath();
      for (let p = 0; p < 10; p++) { const rr = p % 2 ? 3 : 7, aa = (p * Math.PI) / 5 - Math.PI / 2; ctx.lineTo(sx + Math.cos(aa) * rr, sy + Math.sin(aa) * rr); }
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }

  function drawActor(a, alpha = 1) {
    if (a.sprite) return drawSpriteActor(a);
    const sh = assets.sheets[a.sheet];
    const pose = a.hit ? hitPose(a.hit) : null;   // animasi tertabrak (pemain)
    const f = pose ? project(a.i + a.hit.di * pose.push, a.j + a.hit.dj * pose.push) : project(a.i, a.j);
    if (alpha === 1) {
      ctx.fillStyle = "rgba(0,0,0,.28)";
      ctx.beginPath();
      const sq = pose ? Math.max(0.55, 1 - pose.hop / 110) : 1;
      ctx.ellipse(f.x, f.y, 24 * sq, 10 * sq, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = pose && pose.blink ? alpha * 0.45 : alpha;
    ctx.save();
    ctx.translate(Math.round(f.x), Math.round(f.y - (pose ? pose.hop : 0)));
    if (pose && (pose.rot || pose.sy !== 1)) { ctx.translate(0, -sh.frameH / 2); ctx.rotate(pose.rot); ctx.translate(0, sh.frameH / 2); ctx.scale(pose.sx, pose.sy); }
    if (a.flip) ctx.scale(-1, 1);
    ctx.drawImage(sh.atlas, a.frame * sh.frameW, sh.rows[a.row] * sh.frameH, sh.frameW, sh.frameH,
      -sh.frameW / 2, -sh.frameH + 4, sh.frameW, sh.frameH);
    ctx.restore();
    ctx.globalAlpha = 1;
    if (pose && pose.stars) drawStars(f.x, f.y - pose.hop - sh.frameH - 4, pose.stars);
    if (a.bubbleText) bubble(f.x, f.y - sh.frameH - 26, a.bubbleText, a.bubbleColor || "#d63a2a");
    if (a.bubble) {
      const ico = assets.sprites["ico_" + a.bubble];
      const bx = f.x, by = f.y - sh.frameH - 8;
      ctx.fillStyle = "rgba(255,255,255,.92)";
      ctx.strokeStyle = "rgba(0,0,0,.45)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bx, by - 18, 24, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.drawImage(ico, Math.round(bx - ico.width / 2), Math.round(by - 18 - ico.height / 2));
    }
  }

  const diamond4 = (i0, j0, i1, j1, dy = 2) => {
    const a = project(i0, j0), b = project(i1, j0), c = project(i1, j1), d = project(i0, j1);
    ctx.beginPath(); ctx.moveTo(a.x, a.y + dy); ctx.lineTo(b.x, b.y + dy); ctx.lineTo(c.x, c.y + dy); ctx.lineTo(d.x, d.y + dy); ctx.closePath();
  };
  // Banjir: lapisan air biru di sel yang tidak terhalang + riak.
  function drawFlood(fl, tms) {
    ctx.save();
    for (let j = fl.j0; j < fl.j1; j++) for (let i = fl.i0; i < fl.i1; i++) {
      if (isBlocked(i + 0.5, j + 0.5)) continue;
      diamond4(i, j, i + 1, j + 1);
      ctx.fillStyle = "rgba(70,140,215,.42)"; ctx.fill();
      const p = project(i + 0.5, j + 0.5), w = 8 + 5 * Math.sin(tms / 400 + i * 1.7 + j * 2.3);
      ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(p.x, p.y + 32, w, w * 0.4, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }
  // Uang jatuh: lembaran hijau melayang dengan kilau.
  function drawPickup(pk, tms) {
    const f = project(pk.i, pk.j), bob = Math.sin(tms / 250) * 3, pulse = 0.5 + 0.5 * Math.sin(tms / 300);
    ctx.save();
    ctx.fillStyle = `rgba(255,235,120,${0.25 + 0.2 * pulse})`;
    ctx.beginPath(); ctx.ellipse(f.x, f.y, 26, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.translate(f.x, f.y - 16 - bob); ctx.rotate(-0.2);
    ctx.fillStyle = "#6bbf5a"; ctx.strokeStyle = "#2f6f2a"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(-16, -9, 32, 18, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#e9f7d5"; ctx.font = "bold 13px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("Rp", 0, 1);
    ctx.restore();
    bubble(f.x, f.y - 56 - bob, "$", "#2f9e44");
  }

  // Panah tutorial: melayang di atas target; bila di luar layar, menempel di tepi dan menunjuk ke arahnya.
  function drawArrow(t, cam, z, W, H) {
    const pt = project(t.i, t.j), tx = (pt.x - cam.x) * z + W / 2, ty = (pt.y - 40 - cam.y) * z + H / 2 - 60 * z;
    const m = 44, mt = 84, cx = W / 2, cy = H / 2;     // mt: lewati HUD atas
    const inside = tx > m && tx < W - m && ty > mt && ty < H - m;
    let x = tx, y = ty, ang = Math.PI / 2;               // 0 = kanan; PI/2 = bawah
    if (!inside) {
      const dx = tx - cx, dy = ty - cy, k = Math.min((W / 2 - m) / Math.abs(dx || 1e-6), (dy < 0 ? cy - mt : H / 2 - m) / Math.abs(dy || 1e-6));
      x = cx + dx * k; y = cy + dy * k; ang = Math.atan2(dy, dx);
    } else y += Math.sin(performance.now() / 180) * 8 * z;
    const s = Math.max(1, z * 1.3) * (window.devicePixelRatio > 1 ? 1.2 : 1);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.translate(x, y); ctx.rotate(ang);
    ctx.fillStyle = "#ffcc33"; ctx.strokeStyle = "#5a3a0a"; ctx.lineWidth = 4 * s; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(22 * s, 0); ctx.lineTo(-6 * s, -18 * s); ctx.lineTo(-6 * s, -7 * s); ctx.lineTo(-22 * s, -7 * s);
    ctx.lineTo(-22 * s, 7 * s); ctx.lineTo(-6 * s, 7 * s); ctx.lineTo(-6 * s, 18 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // Kotak layar aktor menimpa objek di depannya? (untuk siluet tembus pandang)
  function occluded(a, front) {
    const sh = assets.sheets[a.sheet];
    const f = project(a.i, a.j);
    const l = f.x - sh.frameW / 2, r = f.x + sh.frameW / 2, t = f.y - sh.frameH, b = f.y;
    return front.some((o) => {
      const ol = o.x - o.img.width / 2, orr = o.x + o.img.width / 2, ot = o.y - o.img.height;
      return l < orr && r > ol && t < o.y && b > ot;
    });
  }

  function diamond(i0, j0, i1, j1) {
    const a = project(i0, j0), b = project(i1, j0), c = project(i1, j1), d = project(i0, j1);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath();
  }

  function drawDebug() {
    ctx.save();
    ctx.lineWidth = 2;
    for (const z of zones) {
      diamond(z.i0, z.j0, z.i1 + 1, z.j1 + 1);
      ctx.strokeStyle = z.restricted ? "rgba(255,60,60,.9)" : "rgba(255,255,0,.7)";
      ctx.stroke();
      const c = project((z.i0 + z.i1 + 1) / 2, (z.j0 + z.j1 + 1) / 2);
      ctx.fillStyle = "#fff"; ctx.font = "14px monospace"; ctx.textAlign = "center";
      ctx.fillText(z.label, c.x, c.y);
    }
    ctx.fillStyle = "rgba(255,0,0,.25)";
    for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
      if (isBlocked(i + 0.5, j + 0.5)) { diamond(i, j, i + 1, j + 1); ctx.fill(); }
    }
    ctx.restore();
  }

  return {
    ctx,
    // actors: daftar aktor; aktor ber-flag `isPlayer` mendapat siluet saat tertutup.
    draw(cam, actors, W, H, dpr, debug, fx = {}) {
      const z = cam.zoom * dpr;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = "#1d2030";
      ctx.fillRect(0, 0, W, H);
      ctx.setTransform(z, 0, 0, z, W / 2 - cam.x * z, H / 2 - cam.y * z);
      const hw = W / 2 / z, hh = H / 2 / z;
      const view = { l: cam.x - hw, r: cam.x + hw, t: cam.y - hh, b: cam.y + hh };

      drawGround(view);
      drawMarks();
      const tms = performance.now();
      if (fx.flood) drawFlood(fx.flood, tms);
      for (const pk of fx.pickups || []) drawPickup(pk, tms);
      if (debug) drawDebug();

      // Aktor digambar tepat sebelum objek pertama yang ada di depannya.
      const pending = actors.slice().sort((a, b) => (a.i + a.j) - (b.i + b.j));
      const shown = [];
      for (const o of drawables) {
        if (o.x < view.l - 900 || o.x > view.r + 900 || o.y < view.t - 100 || o.y > view.b + 900) continue;
        for (let k = 0; k < pending.length;) {
          if (!inFront(o, pending[k])) { drawActor(pending[k]); pending.splice(k, 1); } else k++;
        }
        drawImg(o.img, o.x, o.y);
        shown.push(o);
      }
      for (const a of pending) drawActor(a);

      for (const a of actors) {
        if (!a.isPlayer) continue;
        const front = shown.filter((o) => !inFront(o, a));
        if (occluded(a, front)) drawActor({ ...a, bubble: null }, 0.4);
      }

      if (fx.arrow) drawArrow(fx.arrow, cam, z, W, H);

      if (fx.dark) { // mati lampu: gelap dengan lingkaran terang di sekitar pemain
        const pp = project(fx.dark.i, fx.dark.j), sx = (pp.x - cam.x) * z + W / 2, sy = (pp.y - 40 - cam.y) * z + H / 2;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        const g = ctx.createRadialGradient(sx, sy, 90 * z, sx, sy, 280 * z);
        g.addColorStop(0, "rgba(6,10,28,0)"); g.addColorStop(1, `rgba(6,10,28,${fx.dark.alpha})`);
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      }
    },
  };
}
