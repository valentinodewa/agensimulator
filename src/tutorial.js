// Tutorial 5 menit pertama (GDD bagian 13). Digerakkan kejadian, bukan timer: langkah maju saat syaratnya terpenuhi.
// Logika murni (tanpa DOM) supaya teruji di Node; main.js menyuplai ctx dan menjalankan efek samping.
export const DONE = -1;

const info = (id, title, text) => ({ id, kind: "info", title, text, done: (c) => c.ack });
const goal = (id, title, text, done) => ({ id, kind: "goal", title, text, done });

// text boleh berisi {served} dan {need} (diisi saat tampil).
export const STEPS = [
  goal("pasar", "1 · Ambil dagangan", "Kamu punya Rp50.000. Ikuti panah ke Pasar Induk (grosir termurah), lalu tekan tombol Kulakan.",
    (c) => c.nearAgent === "agen_pasar_induk"),
  goal("kulakan", "2 · Kulakan", "Nampan hanya 10 slot: air 1 slot, gorengan dan tisu 0,5. Coba beli 3 air, 6 gorengan, 4 tisu (8 slot). Gorengan basi saat ganti hari, jangan kebanyakan.",
    (c) => c.slots >= 5 && !c.modalOpen),
  goal("layani", "3 · Layani pembeli ({served}/{need})", "Pembeli berminat punya gelembung ikon. Dekati yang ditunjuk panah sampai tombol Tawarkan muncul, lalu pilih harga. Satu pembeli bisa beli 2–3 barang sekaligus.",
    (c) => c.served >= c.need),
  goal("peron", "4 · Kenali Heat", "Halaman peron adalah zona larangan berjualan. Masuk ke sana (ikuti panah) untuk merasakan Heat.",
    (c) => c.restricted),
  goal("jual_peron", "4 · Kenali Heat", "Layani pembeli di sini. Setiap transaksi di zona larangan menaikkan Heat, lihat meter di atas.",
    (c) => c.heat >= 6),
  info("info_heat", "Heat dan razia",
    "Heat 25+ petugas waspada, 50+ mengejar, 75+ razia. Heat turun pelan di luar zona larangan, dan cepat saat lapak ditutup (tombol Tutup). Kalau tertangkap: kabur, sembunyi, atau bayar denda Rp10.000."),
  goal("kaget", "5 · Kejadian tak terduga", "Di jalan bisa ada kendaraan ngebut, anjing di gang, banjir, mati lampu, sampai pembeli sultan. Sekarang ada uang jatuh di dekatmu, ambil (ikuti panah).",
    (c) => c.pickups >= 1),
  goal("tutup", "6 · Tutup hari", "Cukup latihannya. Buka Menu (kanan atas) lalu pilih Tutup Hari untuk melihat rekap laba.",
    (c) => c.recap),
  info("selesai", "Tutorial selesai", "Mulai besok jam berjalan normal, pembeli lebih ramai, dan petugas lebih jeli. Target: kas Rp250.000 untuk naik ke Tier 2. Selamat berjualan!"),
];

export const stepOf = (i) => STEPS[i] || null;
export const fillText = (s, ctx) => s.replace("{served}", Math.min(ctx.served, ctx.need)).replace("{need}", ctx.need);

// Maju selama langkah sekarang terpenuhi. `ack` (klik "Mengerti") hanya dipakai untuk SATU langkah info.
// Mengembalikan { step, ackUsed }.
export function evaluate(step, ctx) {
  let ackUsed = false;
  while (step >= 0 && step < STEPS.length) {
    const s = STEPS[step];
    const ok = s.kind === "info" ? ctx.ack && !ackUsed : s.done(ctx);
    if (!ok) break;
    if (s.kind === "info") ackUsed = true;
    step++;
  }
  return { step: step >= STEPS.length ? DONE : step, ackUsed };
}
