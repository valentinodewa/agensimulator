// Tutorial 5 menit pertama (GDD bagian 13). Digerakkan kejadian, bukan timer: langkah maju saat syaratnya terpenuhi.
// Logika murni (tanpa DOM) supaya teruji di Node; main.js menyuplai ctx dan menjalankan efek samping.
export const DONE = -1;

const info = (id, title, text) => ({ id, kind: "info", title, text, done: (c) => c.ack });
const goal = (id, title, text, done) => ({ id, kind: "goal", title, text, done });

// text boleh berisi {served} dan {need} (diisi saat tampil).
export const STEPS = [
  goal("pasar", "1 · Ambil dagangan", "Kamu punya uang Rp50.000. Ikuti panah ke Pasar Induk (tempat belanja termurah), lalu tekan tombol Belanja dagangan.",
    (c) => c.nearAgent === "agen_pasar_induk"),
  goal("kulakan", "2 · Belanja dagangan", "Nampanmu punya 10 petak: 1 air memakan 1 petak, gorengan dan tisu masing-masing setengah petak. Coba beli 3 air, 6 gorengan, 4 tisu (jadi 8 petak). Gorengan basi saat ganti hari, jadi jangan terlalu banyak.",
    (c) => c.slots >= 5 && !c.modalOpen),
  goal("layani", "3 · Layani pembeli ({served}/{need})", "Pembeli yang mau beli punya gambar barang di atas kepalanya. Dekati yang ditunjuk panah, dia akan berhenti. Tekan tombol Tawarkan dagangan, lalu pilih harga. Satu pembeli bisa membeli 2–3 barang sekaligus.",
    (c) => c.served >= c.need),
  goal("peron", "4 · Tempat terlarang", "Halaman peron stasiun adalah tempat yang dilarang untuk berjualan. Masuk ke sana (ikuti panah) untuk melihat apa akibatnya.",
    (c) => c.restricted),
  goal("jual_peron", "4 · Tempat terlarang", "Coba jual ke pembeli di sini. Setiap jualan di tempat terlarang membuat petugas makin waspada. Lihat batang waspada di bagian atas layar.",
    (c) => c.heat >= 6),
  info("info_heat", "Waspada petugas dan razia",
    "Makin penuh batang waspada, makin galak petugasnya: mulai waspada, lalu mengejarmu, lalu razia. Batang itu turun pelan kalau kamu berjualan di tempat yang boleh, dan turun cepat kalau lapak ditutup (tombol Tutup lapak). Kalau tertangkap, kamu bisa kabur, sembunyi, atau bayar denda Rp10.000."),
  goal("kaget", "5 · Kejadian tak terduga", "Di jalan bisa ada kendaraan ngebut, anjing di gang, banjir, mati lampu, sampai pembeli kaya (sultan). Sekarang ada uang jatuh di dekatmu, ambil (ikuti panah).",
    (c) => c.pickups >= 1),
  goal("tutup", "6 · Tutup hari", "Latihan cukup. Buka Menu (kanan atas), lalu pilih Tutup Hari untuk melihat untung-rugimu.",
    (c) => c.recap),
  info("selesai", "Tutorial selesai", "Mulai besok waktu berjalan normal, pembeli lebih ramai, dan petugas lebih teliti. Targetmu: kumpulkan uang Rp250.000 untuk naik ke tahap 2. Selamat berjualan!"),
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
