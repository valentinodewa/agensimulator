# Game Design Document: Asongan Simulator

Dec 29, 2026 · @Bulan

Versi 2.3 (MVP siap prototipe, sudah termasuk patch). Game ekonomi jalanan di browser: mulai sebagai pedagang asongan, berkembang sampai jaringan warung.

## 1. Ringkasan dan arah visual

- **Platform:** Web browser (HP diutamakan, juga desktop). Simpan data di perangkat (`localStorage`), sinkron cloud opsional (Supabase/Firebase).
- **Genre:** Ekonomi jalanan di peta terbuka, stealth-survival. Multiplayer async dan live-ops menyusul setelah MVP.
- **Visual:** Pixel art ala Kairosoft / Dream House Days: langit biru dithered, ruko bertingkat, outline gelap, karakter chibi, hewan liar, sparkle dan aksen festival.
- **Logo:** ASONGAN SIMULATOR (topi kuning, handuk putih, nampan kayu berisi air mineral, snack, tisu) di tengah layar utama, tanpa menenggelamkan adegan jalanan.
- **Aturan aset:** Muat logo raster asli (`logo.png`/`logo.jpg` atau data URI), bukan SVG tiruan. Pisahkan layer `<canvas>` dari layer HUD/UI.
- **Target pemain:** Penggemar tycoon kasual dan humor jalanan lokal yang suka sesi singkat (5–15 menit).

## 2. Scope MVP

| Masuk MVP | Ditunda (setelah MVP) |
| --- | --- |
| Tier 1 (nampan, 10 slot) | Tier 2–4 (pikulan, gerobak, warung) |
| Air mineral, gorengan, tisu | Item lain, termasuk rokok |
| Warga, Ojol, Anak Kos, Pekerja Kantor | Pelajar dan Penonton Konser |
| Agen Pasar Induk dan Cabang Distrik | Agen Gang Tikus dan promo live-ops |
| Multi-buy dan nego 6–8 detik | Leaderboard dan klaim spot |
| Heat 4 level dan 3 respons razia | Dashboard admin |
| Momen kaget dasar | Season pass dan iklan |
| Save lokal | Cloud sync |

## 3. Core loop

1. **Kulakan:** Jalan ke toko agen, cek stok dan harga, isi nampan.
2. **Pilih rute:** Jalur aman atau berisiko, tergantung cuaca dan Heat.
3. **Jualan dan nego:** Layani pembeli sesuai jenisnya dan kondisi.
4. **Hadapi gangguan:** Momen kaget dan razia Satpol PP.
5. **Tutup hari:** Rekap laba, bayar biaya harian, simpan, tebus sitaan atau naik tier.

## 4. Ekonomi

Modal awal Rp50.000. Biaya harian Tier 1 Rp15.000.

| Item | Kulak | Jual normal | Slot | Untung per slot | Aturan |
| --- | --- | --- | --- | --- | --- |
| Air mineral (`water_std`) | Rp2.000 | Rp4.000 | 1 | Rp2.000 | Tahan cuaca |
| Gorengan (`snack_fried`) | Rp1.000 | Rp2.500 | 0,5 | Rp3.000 | Basi akhir hari, rusak kena hujan |
| Tisu (`tissue_pack`) | Rp1.500 | Rp3.000 | 0,5 | Rp3.000 | Maksimal 12 per hari |

**Acuan satu kali angkut:** 3 air + 6 gorengan + 4 tisu (8 dari 10 slot). Modal Rp18.000, omzet Rp39.000, laba kotor Rp21.000.

Tiga kali angkut yang habis terjual memberi laba bersih Rp48.000 per hari. Upgrade ke Tier 2 (Rp250.000) tercapai sekitar 6 hari game (±36 menit).

*Pantau saat tes:* gorengan tidak dibatasi, jadi cek apakah pemain cenderung memborong gorengan saja.

## 5. Toko agen

- **Pasar Induk:** Harga normal, stok tebal, agak jauh dari keramaian.
- **Cabang Distrik:** Dekat keramaian, harga kulak +10–15%, stok cepat habis.
- **Gang Tikus (setelah MVP):** Tersembunyi, stok langka, keluar dari sana menambah Heat.

## 6. Jualan dan nego

Tiap pembeli membeli 2–3 barang sekaligus, supaya waktu satu hari tidak habis untuk nego.

1. Pilih paket atau item (1 tap).
2. Atur harga: Normal (default), Murah -15%, atau Patok +25%.
3. Pilih pitch dalam 6–8 detik: Ramah/Lokal, Urgent/Cuaca, atau Borongan/Diskon.

| Pembeli | Minat | Sensitivitas harga | Pitch terbaik |
| --- | --- | --- | --- |
| Warga sekitar | Air, gorengan, tisu | Menengah | Ramah/Lokal |
| Ojol | Air, gorengan | Menengah, buru-buru | Urgent/Cuaca |
| Anak kos | Gorengan, tisu | Tinggi | Borongan/Diskon |
| Pekerja kantor | Air, tisu | Rendah–menengah | Ramah/Lokal |

- **Pembeli jadi beli jika:** harga sesuai harapan, pitch cocok konteks, reputasi tinggi.
- **Pembeli batal jika:** markup terlalu tinggi, Heat sekitar tinggi, barang rusak, atau waktu habis.

## 7. Stamina

Maksimal 100 di Tier 1.

| Aktivitas | Perubahan |
| --- | --- |
| Jalan | -0,2 per detik |
| Jalan saat overload (lebih dari 8 slot) | -0,35 per detik |
| Lari/dash | -10 per detik |
| Makan air / gorengan sendiri | +15 / +20 |
| Istirahat di tempat teduh, lapak tutup | +4 per detik |
| Ganti hari | Penuh |

## 8. Heat dan razia

| Heat | Status | Efek |
| --- | --- | --- |
| 0–24 | Aman | Patroli mengabaikan |
| 25–49 | Waspada | Radius pandang petugas melebar |
| 50–74 | Dikejar | Petugas mengejar |
| 75–100 | Razia gabungan | Blokade dan penertiban ketat |

- **Naik:** jualan di zona larangan +4 sampai +8 per tick; transaksi saat Heat 50 ke atas +10.
- **Turun:** -1 per detik saat tidak terlihat dan lapak tutup; -15 saat ganti hari; jadi 10 setelah bayar denda.

**Tiga respons razia:**

1. **Kabur:** Lari ke gang sempit. Risiko stamina cepat habis dan barang jatuh jika overload.
2. **Sembunyi:** Tutup lapak dan masuk blind spot. Risiko kehilangan spot.
3. **Bayar:** Denda di tempat, barang tidak disita.

## 9. Denda, sitaan, dan tebusan (Tier 1)

| Pilihan | Aturan | Rugi (satu angkut penuh) |
| --- | --- | --- |
| Bayar di tempat | Rp10.000 | Rp10.000 |
| Disita lalu ditebus | 50% nilai kulak + Rp5.000 | Rp14.000 |
| Dibiarkan hangus | Lewat 3 hari game | Rp18.000 |

- Batas tebus 3 hari game (±18 menit).
- Gorengan sitaan basi saat ganti hari. Tebusan hari berikutnya hanya menghitung barang yang masih bisa diambil.
- **Kas habis dan barang disita:** Mode Darurat memberi 3 slot titipan (misalnya 3 air, dipotong fee setelah laku) atau kerja serabutan.

## 10. Momen kaget

Semua punya tanda peringatan 1–1,5 detik dan batas harian.

| Momen | Efek |
| --- | --- |
| Terserempet saat nyebrang | Stamina -25 sampai -40, 1–2 barang rusak |
| Klakson beruntun | Stun 1,5 detik |
| Banjir dadakan | Jalan melambat, gorengan bisa rusak |
| Nemu uang jatuh | Balikin: reputasi naik. Simpan: kas naik, Heat +5 jika ada petugas |
| Pembeli sultan | Borong stok dengan harga tinggi, waktu terbatas |
| Anjing/kucing mengejar | Muncul saat bawa gorengan lama di gang |
| Mati lampu di gang | Pandangan gelap, Heat turun lebih cepat, risiko copet |

## 11. Waktu dan reputasi

- **Satu hari game:** 6 menit nyata (pagi, siang, sore, malam).
- **Akhir hari:** Jam 00:00 atau tombol Tutup Hari. Gorengan basi, biaya harian dipotong, batas tisu direset, auto-save.
- **Alasan balik besok:** Misi harian waktu nyata serta rotasi cuaca dan event.

Reputasi bernilai 0–100, mulai dari 0.

| Reputasi | Aturan |
| --- | --- |
| Naik | +1 per transaksi berhasil |
| Turun | -5 per kena razia |
| Peluang beli | +0,15% per poin (maksimal +15%) |
| Toleransi markup | Sekitar +5% tiap 25 poin |
| Akses (setelah MVP) | Gang Tikus terbuka di reputasi 30 |

## 12. Kontrol

| Aksi | HP | Desktop |
| --- | --- | --- |
| Gerak | Joystick virtual atau tap-to-move | WASD / panah |
| Dash/selip | Tombol Dash | Shift |
| Interaksi, kulakan, nego | Tombol Nego / Agen | E atau klik |
| Tutup lapak | Tombol Tutup Lapak | Space atau X |
| Peta | Tombol Peta | M |
| Jeda/menu | Tombol Menu | Esc |

Tombol HP minimal 48×48 px, getar bisa dimatikan.

## 13. Tutorial 5 menit pertama

| Menit | Isi |
| --- | --- |
| 0:00–0:45 | Terima modal, panah menuju Pasar Induk |
| 0:45–1:45 | Kulakan pertama, kenali slot |
| 1:45–3:15 | Layani 2–3 pembeli dengan multi-buy dan nego |
| 3:15–4:15 | Rasakan Heat dan momen kaget ringan |
| 4:15–5:00 | Tutup hari dan rekap |

## 14. Audio dan batasan konten

- **Musik:** 2–3 loop ringan (siang, ramai/razia, tutup hari).
- **Efek suara:** deal, radar Heat, peringatan klakson/sirine. Volume musik dan efek terpisah.
- **Satpol PP:** Digambarkan wajar dan prosedural, tanpa kekerasan berlebihan atau karikatur merendahkan.
- **Rokok (setelah MVP):** Dirilis bersamaan dengan NPC Pelajar. Penjualan ke pelajar diblokir di engine dan UI.

## 15. Save dan database

MVP hanya memakai `localStorage` (`asongan_save_v1`) dengan nomor versi dan export/import kode. Skema di bawah disiapkan untuk cloud sync setelah MVP, saat end day atau simpan manual. Jika data bentrok, server yang menang.

```sql
create table player_saves (
  player_id uuid primary key,
  season_id text not null default 'season_1',
  day_count int not null default 1,
  cash_idr bigint not null default 50000,
  tier int not null default 1,
  stamina numeric(5,2) not null default 100,
  heat int not null default 0,
  reputation int not null default 0,
  inventory_json jsonb not null default '[]'::jsonb,
  daily_tissue_sold int not null default 0,
  emergency_loan_slots int not null default 0,
  save_version int not null default 1,
  updated_at timestamptz not null default now()
);

create table confiscated_items (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references player_saves(player_id) on delete cascade,
  tier_at_seizure int not null,
  items_json jsonb not null,
  base_buy_value_idr bigint not null,
  redeem_fee_idr bigint not null,
  expires_at_day int not null,
  status text not null default 'pending' -- pending | redeemed | forfeited
);

create table agent_inventory (
  agent_id text not null,
  item_id text not null,
  stock_qty int not null,
  price_multiplier numeric(4,2) not null default 1.00,
  updated_at timestamptz not null default now(),
  primary key (agent_id, item_id)
);

create table agent_promos (
  promo_id text primary key,
  agent_id text not null,
  item_id text not null,
  discount_pct int not null,
  total_quota int not null,
  remaining_quota int not null,
  max_per_player int not null,
  starts_at timestamptz not null,
  expires_at timestamptz not null,
  is_active boolean not null default false
);

create table world_events (
  event_id text primary key,
  preset text not null, -- concert | demo | raid | rain | festival | gridlock
  sector_id text not null,
  radius int not null,
  chaos_multiplier numeric(4,2) not null default 1.00,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  is_active boolean not null default false
);

create table spot_claims (
  spot_id text primary key,
  owner_player_id uuid references player_saves(player_id),
  claimed_at timestamptz not null default now(),
  cooldown_until timestamptz
);
```

## 16. Referensi setelah MVP

Angka di bagian ini belum diseimbangkan ulang dan perlu dites sebelum dipakai.

### Tier

| Tier | Stamina | Slot | Gerak di gang | Deteksi | Upgrade | Biaya harian | Denda | Tebusan |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 Kaki | 100 | 10 | Bisa selip | Kecil | - | Rp15.000 | Lihat bagian 9 | Lihat bagian 9 |
| 2 Pikulan | 120 | 25 + suhu | Terbatas | Sedang | Rp250.000 | Rp25.000 | Rp60.000 | 60% kulak + Rp40.000 |
| 3 Gerobak | 140 | 60 + display | Tidak bisa | Besar | Rp900.000 | Rp45.000 | Rp150.000 | 60% kulak + Rp120.000 |
| 4 Warung | 150 | Gudang + kurir | Bebas di area warung | Aman (izin) | Rp5.000.000 | Rp120.000 per cabang | Rp300.000 | Warung dibekukan 1 siklus |

Jika gerobak Tier 3 disita, pemain turun ke Tier 1 sampai ditebus.

### Item tambahan

| Item | Kulak | Jual | Slot |
| --- | --- | --- | --- |
| Kopi panas | Rp2.500 | Rp6.000 | 1 |
| Es teh | Rp2.000 | Rp5.000 | 1 |
| Energy drink (stamina +40) | Rp5.000 | Rp9.000 | 0,5 |
| Rokok (menaikkan Heat) | Rp18.000 | Rp24.000 | 0,5 |
| Jas hujan | Rp6.000 | Rp15.000 | 1 |
| Powerbank/kabel | Rp12.000 | Rp25.000 | 0,5 |

### Fitur lanjutan

- **Combo (Tier 3–4):** Paket Nongkrong, Konser, Lembur.
- **Async:** Klaim spot, kuota pasar bersama, leaderboard distrik, season. Butuh server sebagai penentu agar tidak mudah dicurangi.
- **Admin:** Kill switch, event builder, promo agen builder, chaos multiplier, live map, audit log.
- **Monetisasi:** Kosmetik, season pass ringan, iklan rewarded opsional, paket event brand. Tanpa pay-to-win.
- **Endgame:** Dominasi distrik, rantai suplai sendiri, waralaba, Hall of Fame.
