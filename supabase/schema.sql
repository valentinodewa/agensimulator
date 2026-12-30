-- Asongan Simulator: skema Supabase. Jalankan sekali di SQL Editor (proyek baru).
-- Aman dijalankan ulang: memakai "if not exists" / "or replace" / drop policy.

create extension if not exists btree_gist;

-- ───────── Save awan: satu baris per pemain, hanya pemiliknya yang bisa baca/tulis ─────────
create table if not exists public.saves (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  data       jsonb  not null check (pg_column_size(data) < 20000),
  saved_at   bigint not null,                       -- Date.now() klien, untuk memilih yang lebih baru
  updated_at timestamptz not null default now()
);
alter table public.saves enable row level security;
drop policy if exists saves_select_own on public.saves;
drop policy if exists saves_insert_own on public.saves;
drop policy if exists saves_update_own on public.saves;
create policy saves_select_own on public.saves for select to authenticated using (auth.uid() = user_id);
create policy saves_insert_own on public.saves for insert to authenticated with check (auth.uid() = user_id);
create policy saves_update_own on public.saves for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ───────── Admin: daftar user_id yang boleh mengirim event ─────────
-- Tambah admin lewat SQL Editor saja:  insert into public.admins values ('<uuid user>');
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.admins enable row level security;
drop policy if exists admins_self on public.admins;
create policy admins_self on public.admins for select to authenticated using (auth.uid() = user_id);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid())
$$;

-- ───────── Event live. Riwayat = tabel ini (tidak ada yang dihapus). ─────────
create table if not exists public.events (
  id           uuid primary key default gen_random_uuid(),
  type         text not null check (type in ('hujan', 'razia', 'konser')),
  area         text not null check (area in ('peron', 'depan_stasiun', 'pusat_grosir', 'jalan_raya', 'gang_belakang')),
  starts_at    timestamptz not null default now(),
  ends_at      timestamptz not null,
  cancelled_at timestamptz,
  cancelled_by uuid references auth.users(id),
  created_by   uuid not null references auth.users(id),
  check (ends_at > starts_at and ends_at <= starts_at + interval '60 minutes'),
  check (cancelled_at is null or (cancelled_at >= starts_at and cancelled_at <= ends_at)),
  -- Satu event aktif per area: rentang waktu dua event di area yang sama tidak boleh beririsan.
  constraint one_event_per_area exclude using gist (
    area with =,
    tstzrange(starts_at, coalesce(cancelled_at, ends_at), '[)') with &&
  )
);
create index if not exists events_active_idx on public.events (ends_at desc);

alter table public.events enable row level security;
drop policy if exists events_read on public.events;
-- Semua pemain (termasuk tamu) boleh membaca. Tidak ada policy insert/update/delete: hanya RPC di bawah.
create policy events_read on public.events for select to anon, authenticated using (true);

create or replace function public.admin_send_event(p_type text, p_area text, p_minutes int)
returns public.events language plpgsql security definer set search_path = public as $$
declare r public.events;
begin
  if not public.is_admin() then raise exception 'bukan admin' using errcode = '42501'; end if;
  if p_minutes is null or p_minutes < 1 or p_minutes > 60 then raise exception 'durasi 1-60 menit' using errcode = '22023'; end if;
  insert into public.events (type, area, starts_at, ends_at, created_by)
  values (p_type, p_area, now(), now() + make_interval(mins => p_minutes), auth.uid())
  returning * into r;
  return r;   -- area yang sudah punya event aktif ditolak constraint one_event_per_area (23P01)
end $$;

create or replace function public.admin_cancel_event(p_id uuid)
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not public.is_admin() then raise exception 'bukan admin' using errcode = '42501'; end if;
  update public.events set cancelled_at = now(), cancelled_by = auth.uid()
   where id = p_id and cancelled_at is null and ends_at > now();
  get diagnostics n = row_count;
  return n;
end $$;

-- Kill switch: batalkan semua event yang sedang aktif. Mengembalikan jumlah yang dibatalkan.
create or replace function public.admin_kill_all()
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not public.is_admin() then raise exception 'bukan admin' using errcode = '42501'; end if;
  update public.events set cancelled_at = now(), cancelled_by = auth.uid()
   where cancelled_at is null and ends_at > now();
  get diagnostics n = row_count;
  return n;
end $$;

revoke all on function public.admin_send_event(text, text, int) from public, anon;
revoke all on function public.admin_cancel_event(uuid) from public, anon;
revoke all on function public.admin_kill_all() from public, anon;
grant execute on function public.admin_send_event(text, text, int) to authenticated;
grant execute on function public.admin_cancel_event(uuid) to authenticated;
grant execute on function public.admin_kill_all() to authenticated;

-- ───────── Gender terkunci selamanya ─────────
-- Setelah save awan punya gender, nilai itu tidak bisa diubah lagi lewat update (klien yang diubah-ubah pun tetap ditolak).
create or replace function public.keep_gender() returns trigger
language plpgsql as $$
begin
  if old.data ? 'gender' and old.data->>'gender' is not null and (new.data->>'gender') is distinct from (old.data->>'gender') then
    new.data := jsonb_set(new.data, '{gender}', old.data->'gender');
    if old.data ? 'outfit' and not (new.data ? 'outfit') then new.data := jsonb_set(new.data, '{outfit}', old.data->'outfit'); end if;
  end if;
  return new;
end $$;
drop trigger if exists saves_keep_gender on public.saves;
create trigger saves_keep_gender before update on public.saves for each row execute function public.keep_gender();

-- ───────── Hak akses tabel (proyek Supabase baru tidak memberi hak ini otomatis) ─────────
-- RLS tetap berlaku: policy di atas yang menentukan baris mana yang boleh dilihat/diubah.
grant usage on schema public to anon, authenticated;
grant select on public.events to anon, authenticated;
grant select, insert, update on public.saves to authenticated;
grant select on public.admins to authenticated;
