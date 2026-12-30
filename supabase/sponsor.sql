-- Sponsor baliho: gambar iklan per slot (BL-01 .. BL-12). Jalankan SEKALI di Supabase > SQL Editor (aman diulang).
-- Pemain boleh MEMBACA slot aktif; hanya admin (tabel public.admins) yang boleh mengunggah/mengubah.

create table if not exists public.sponsor_slots (
  id         text primary key check (id ~ '^BL-[0-9]{2}$'),
  image_url  text,
  active     boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);
alter table public.sponsor_slots enable row level security;
drop policy if exists sponsor_read on public.sponsor_slots;
create policy sponsor_read on public.sponsor_slots for select to anon, authenticated using (true);
grant select on public.sponsor_slots to anon, authenticated;
-- Tidak ada policy insert/update/delete: tulis hanya lewat RPC di bawah.

create or replace function public.admin_set_sponsor(p_id text, p_url text, p_active boolean)
returns public.sponsor_slots language plpgsql security definer set search_path = public as $$
declare r public.sponsor_slots;
begin
  if not public.is_admin() then raise exception 'bukan admin' using errcode = '42501'; end if;
  if p_url is not null and p_url !~ '^https://[^ ]+$' then raise exception 'url tidak valid' using errcode = '22023'; end if;
  insert into public.sponsor_slots (id, image_url, active, updated_at, updated_by)
  values (p_id, p_url, coalesce(p_active, false) and p_url is not null, now(), auth.uid())
  on conflict (id) do update
     set image_url = excluded.image_url, active = excluded.active, updated_at = now(), updated_by = auth.uid()
  returning * into r;
  return r;
end $$;
revoke all on function public.admin_set_sponsor(text, text, boolean) from public, anon;
grant execute on function public.admin_set_sponsor(text, text, boolean) to authenticated;

-- Tempat gambar: bucket publik (dibaca siapa saja lewat URL), tulis hanya admin, maks 1 MB, hanya PNG/JPG/WebP.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('sponsor', 'sponsor', true, 1048576, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 1048576, allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp'];

drop policy if exists sponsor_obj_insert on storage.objects;
drop policy if exists sponsor_obj_update on storage.objects;
drop policy if exists sponsor_obj_delete on storage.objects;
create policy sponsor_obj_insert on storage.objects for insert to authenticated with check (bucket_id = 'sponsor' and public.is_admin());
create policy sponsor_obj_update on storage.objects for update to authenticated using (bucket_id = 'sponsor' and public.is_admin());
create policy sponsor_obj_delete on storage.objects for delete to authenticated using (bucket_id = 'sponsor' and public.is_admin());
