// Masukan gerak: WASD/panah + joystick melayang (sentuh atau seret mouse).
const KEYS = {
  ArrowUp: "u", KeyW: "u", ArrowDown: "d", KeyS: "d",
  ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r",
};
const STICK_RADIUS = 60;

export function createInput(canvas) {
  const down = new Set();
  let shift = false, dashBtn = false;
  let stick = null; // { id, ox, oy, x, y }

  addEventListener("keydown", (e) => {
    if ((e.code || "").startsWith("Shift")) shift = true;
    if (KEYS[e.code]) { down.add(KEYS[e.code]); e.preventDefault(); }
  });
  addEventListener("keyup", (e) => {
    if ((e.code || "").startsWith("Shift")) shift = false;
    if (KEYS[e.code]) down.delete(KEYS[e.code]);
  });
  addEventListener("blur", () => { down.clear(); shift = false; dashBtn = false; stick = null; hideStick(); });

  const base = document.getElementById("stickBase");
  const knob = document.getElementById("stickKnob");
  const place = (el, x, y) => { el.style.left = x + "px"; el.style.top = y + "px"; };
  function hideStick() { base.style.display = knob.style.display = "none"; }

  canvas.addEventListener("pointerdown", (e) => {
    if (stick) return;
    stick = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY };
    canvas.setPointerCapture(e.pointerId);
    base.style.display = knob.style.display = "block";
    place(base, stick.ox, stick.oy);
    place(knob, stick.ox, stick.oy);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!stick || e.pointerId !== stick.id) return;
    stick.x = e.clientX; stick.y = e.clientY;
    const dx = stick.x - stick.ox, dy = stick.y - stick.oy;
    const len = Math.hypot(dx, dy) || 1;
    const k = Math.min(len, STICK_RADIUS) / len;
    place(knob, stick.ox + dx * k, stick.oy + dy * k);
  });
  const end = (e) => { if (stick && e.pointerId === stick.id) { stick = null; hideStick(); } };
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);

  // Vektor gerak di layar: x kanan, y bawah, panjang <= 1.
  return {
    setDashButton(on) { dashBtn = on; },
    dashHeld: () => shift || dashBtn,
    vector() {
      if (stick) {
        const dx = stick.x - stick.ox, dy = stick.y - stick.oy;
        const len = Math.hypot(dx, dy);
        if (len < 8) return { x: 0, y: 0 };
        const m = Math.min(len, STICK_RADIUS) / STICK_RADIUS;
        return { x: (dx / len) * m, y: (dy / len) * m };
      }
      const x = (down.has("r") ? 1 : 0) - (down.has("l") ? 1 : 0);
      const y = (down.has("d") ? 1 : 0) - (down.has("u") ? 1 : 0);
      const len = Math.hypot(x, y);
      return len ? { x: x / len, y: y / len } : { x: 0, y: 0 };
    },
  };
}
