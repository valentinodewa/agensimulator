import { screenDirToGrid } from "./iso.js";
import { playerStart } from "./map.js";
import { moveEntity } from "./collision.js";

const SPEED = 3.2;       // tile per detik
const DASH_MUL = 1.8;
const WALK_FPS = 8;

export const player = {
  i: playerStart.i,
  j: playerStart.j,
  facing: "depan",   // depan (menghadap penonton) | belakang
  flip: false,       // sprite digambar menghadap kiri; flip = menghadap kanan
  moving: false,
  dashing: false,
  frame: 0,          // 0 idle, 1-4 jalan
  _t: 0,
};

// v: vektor layar (analog). opts: { dash, slow } -> kecepatan x1.8 saat lari, x0.6 saat lelah.
export function updatePlayer(dt, v, { dash = false, slow = false, mul = 1 } = {}) {
  const p = player;
  p.moving = v.x !== 0 || v.y !== 0;
  p.dashing = p.moving && dash;
  if (p.moving) {
    const m = Math.min(1, Math.hypot(v.x, v.y)); // 0..1 (joystick analog)
    const d = screenDirToGrid(v.x, v.y);
    const step = SPEED * m * dt * (p.dashing ? DASH_MUL : 1) * (slow ? 0.6 : 1) * mul;
    moveEntity(p, d.di * step, d.dj * step);

    if (Math.abs(v.y) > 0.15) p.facing = v.y > 0 ? "depan" : "belakang";
    if (Math.abs(v.x) > 0.15) p.flip = v.x > 0;
    p._t += dt * (p.dashing ? 1.6 : 1);
    p.frame = 1 + (Math.floor(p._t * WALK_FPS) % 4);
  } else {
    p.frame = 0;
    p._t = 0;
  }
}
