// Layar Home: Main / Lanjutkan, Konek Akun. Dunia game tetap berjalan di belakangnya.
import { audioState, toggle } from "./audio.js";
import { currentUser, authConfigured, signIn, signUp, signOut } from "./auth.js";

const root = document.getElementById("home");
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

// opts: { getSave(): {day, cash} | null, onPlay(), onNew(), onAuth(): Promise (dipanggil setelah masuk/daftar) }
export function openHome(opts) {
  root.hidden = false; document.body.classList.add("in-home");
  main(opts);
}
export const closeHome = () => { root.hidden = true; document.body.classList.remove("in-home"); };

function shell(inner) {
  root.innerHTML = `<div class="home-card"><img class="logo" src="assets/logo/logo_512.png" alt="Asongan Simulator"><div class="home-body">${inner}</div></div>`;
}

function main(opts) {
  const u = currentUser();
  const s = opts.getSave();
  shell(`
    <div class="home-btns">
      ${s ? `<button class="btn primary big" id="hPlay">Lanjutkan<div class="sub">Hari ${s.day} · Rp${s.cash.toLocaleString("id-ID")}</div></button>
             <button class="btn big" id="hNew">Main Baru</button>`
          : `<button class="btn primary big" id="hPlay">Main</button>`}
      ${s && opts.onEndDay ? `<button class="btn big" id="hEnd">Tutup Hari<div class="sub">Lihat rekap laba dan lanjut ke besok</div></button>` : ""}
      ${opts.canDress ? `<button class="btn big" id="hDress">Ganti Penampilan</button>` : ""}
      <div class="home-snd"><button class="btn" id="hMus">Musik: ${audioState().music ? "nyala" : "mati"}</button><button class="btn" id="hSfx">Efek: ${audioState().sfx ? "nyala" : "mati"}</button></div>
      <button class="btn big" id="hAcc">${u ? "Akun" : "Konek Akun"}<div class="sub">${u ? esc(u.email) : "Simpan kemajuan di semua perangkat"}</div></button>
    </div>
    <p class="home-foot">Versi awal · Tier 1 · Stasiun Wonokromo<br><small>Peta: interpretasi dari data © OpenStreetMap contributors (ODbL)</small></p>`);
  document.getElementById("hPlay").onclick = () => { closeHome(); opts.onPlay(); };
  const n = document.getElementById("hNew");
  if (n) n.onclick = () => confirmNew(opts);
  const e = document.getElementById("hEnd");
  if (e) e.onclick = () => { closeHome(); opts.onEndDay(); };
  const d = document.getElementById("hDress");
  if (d) d.onclick = () => { closeHome(); opts.onWardrobe(); };
  document.getElementById("hMus").onclick = () => { toggle("music"); main(opts); };
  document.getElementById("hSfx").onclick = () => { toggle("sfx"); main(opts); };
  document.getElementById("hAcc").onclick = () => account(opts);
}

function confirmNew(opts) {
  shell(`<h2>Mulai dari awal?</h2><p class="sub">Kemajuan Hari ${opts.getSave().day} akan dihapus${currentUser() ? ", termasuk save di akunmu" : " dari perangkat ini"}.</p>
    <div class="home-btns"><button class="btn primary big" id="yes">Ya, main baru</button><button class="btn big" id="no">Batal</button></div>`);
  document.getElementById("yes").onclick = () => { closeHome(); opts.onNew(); };
  document.getElementById("no").onclick = () => main(opts);
}

function account(opts, mode = "masuk", msg = "") {
  const u = currentUser();
  if (u) {
    shell(`<h2>Akun</h2><p>${esc(u.email)}</p>
      <p class="sub">Terhubung. Kemajuan disimpan otomatis ke akun ini.</p>
      <div class="home-btns"><button class="btn big" id="out">Keluar</button><button class="btn big" id="back">Kembali</button></div>`);
    document.getElementById("out").onclick = () => { signOut(); main(opts); };
    document.getElementById("back").onclick = () => main(opts);
    return;
  }
  const off = !authConfigured();
  shell(`<h2>Konek Akun</h2>
    <div class="tabs"><button class="btn ${mode === "masuk" ? "on" : ""}" data-m="masuk">Masuk</button><button class="btn ${mode === "daftar" ? "on" : ""}" data-m="daftar">Daftar</button></div>
    ${off ? `<p class="res-bad sub">Server akun belum diatur. Isi <b>src/config.js</b> dengan URL dan kunci anon Supabase. Sementara itu kamu tetap bisa main sebagai tamu.</p>` : ""}
    <form id="f" class="form">
      <input id="em" type="email" autocomplete="email" placeholder="Email" required ${off ? "disabled" : ""}>
      <input id="pw" type="password" autocomplete="${mode === "masuk" ? "current-password" : "new-password"}" placeholder="Kata sandi (min. 6 karakter)" minlength="6" required ${off ? "disabled" : ""}>
      <p id="msg" class="sub ${msg ? "" : "hidden"}">${esc(msg)}</p>
      <button class="btn primary big" id="go" ${off ? "disabled" : ""}>${mode === "masuk" ? "Masuk" : "Daftar"}</button>
    </form>
    <div class="home-btns"><button class="btn big" id="back">Kembali</button></div>`);
  document.querySelectorAll("[data-m]").forEach((b) => (b.onclick = () => account(opts, b.dataset.m)));
  document.getElementById("back").onclick = () => main(opts);
  document.getElementById("f").onsubmit = async (e) => {
    e.preventDefault();
    const go = document.getElementById("go"), m = document.getElementById("msg");
    const email = document.getElementById("em").value.trim(), pw = document.getElementById("pw").value;
    go.disabled = true; m.classList.remove("hidden"); m.textContent = "Memproses…";
    try {
      if (mode === "masuk") { await signIn(email, pw); m.textContent = "Menyinkronkan…"; await opts.onAuth(); main(opts); }
      else {
        const r = await signUp(email, pw);
        if (r.needsConfirm) account(opts, "masuk", "Pendaftaran berhasil. Cek email untuk konfirmasi, lalu masuk.");
        else { m.textContent = "Menyinkronkan…"; await opts.onAuth(); main(opts); }
      }
    } catch (err) { m.textContent = err.message; m.className = "sub res-bad"; go.disabled = false; }
  };
}
