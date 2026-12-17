-- =====================================================================
-- Bezaleel Electrical Solution - database setup for Supabase
-- Paste this whole file in: Supabase dashboard > SQL Editor > New query > Run
-- Safe to run once on a new project.
-- =====================================================================

-- ---------- tables ----------
create table if not exists public.profiles (
  id         bigint generated always as identity primary key,
  auth_id    uuid unique references auth.users(id) on delete cascade,
  email      text not null unique,
  name       text not null default '',
  role       text not null default 'user' check (role in ('user','electrician','admin')),
  st         text not null default 'Active',
  phone      text,
  addr       text,
  photo      text,
  created_at timestamptz not null default now()
);
create table if not exists public.services (id bigint primary key, data jsonb not null);
create table if not exists public.gallery  (id bigint primary key, data jsonb not null);
create table if not exists public.settings (key text primary key, value jsonb not null);
create table if not exists public.requests (
  id         bigint primary key,
  uid        bigint references public.profiles(id) on delete set null,
  status     text not null default 'New',
  data       jsonb not null,
  created_at timestamptz not null default now()
);
create table if not exists public.counters (name text primary key, next bigint not null);
insert into public.counters(name,next) values ('requests',1) on conflict (name) do nothing;

-- ---------- helper functions ----------
create or replace function public.my_profile_id() returns bigint
language sql stable security definer set search_path = public as
$$ select id from public.profiles where auth_id = auth.uid() $$;

create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as
$$ select role from public.profiles where auth_id = auth.uid() and st = 'Active' $$;

-- ---------- a profile is created automatically for every new account ----------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(auth_id, email, name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'name',''));
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- customers can edit their details but never their own role/status ----------
create or replace function public.guard_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and coalesce(public.my_role(),'') <> 'admin' then
    new.role := old.role; new.st := old.st; new.email := old.email; new.auth_id := old.auth_id;
  end if;
  new.id := old.id;
  return new;
end $$;
drop trigger if exists guard_profile on public.profiles;
create trigger guard_profile before update on public.profiles
  for each row execute function public.guard_profile();

-- ---------- keep the request counter ahead of the highest request number ----------
create or replace function public.bump_counter() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.counters set next = greatest(next, new.id + 1) where name = 'requests';
  return new;
end $$;
drop trigger if exists bump_counter on public.requests;
create trigger bump_counter after insert on public.requests
  for each row execute function public.bump_counter();

-- ---------- row level security ----------
alter table public.profiles enable row level security;
alter table public.services enable row level security;
alter table public.gallery  enable row level security;
alter table public.settings enable row level security;
alter table public.requests enable row level security;
alter table public.counters enable row level security;

-- profiles: you see and edit yourself; the admin sees and edits everyone
drop policy if exists profiles_read   on public.profiles;
drop policy if exists profiles_update on public.profiles;
create policy profiles_read   on public.profiles for select to authenticated
  using (auth_id = auth.uid() or public.my_role() = 'admin');
create policy profiles_update on public.profiles for update to authenticated
  using (auth_id = auth.uid() or public.my_role() = 'admin')
  with check (auth_id = auth.uid() or public.my_role() = 'admin');

-- services, gallery, settings: everyone can read, only the admin can change
drop policy if exists services_read  on public.services;
drop policy if exists services_write on public.services;
create policy services_read  on public.services for select to anon, authenticated using (true);
create policy services_write on public.services for all to authenticated
  using (public.my_role() = 'admin') with check (public.my_role() = 'admin');

drop policy if exists gallery_read  on public.gallery;
drop policy if exists gallery_write on public.gallery;
create policy gallery_read  on public.gallery for select to anon, authenticated using (true);
create policy gallery_write on public.gallery for all to authenticated
  using (public.my_role() = 'admin') with check (public.my_role() = 'admin');

drop policy if exists settings_read  on public.settings;
drop policy if exists settings_write on public.settings;
create policy settings_read  on public.settings for select to anon, authenticated using (true);
create policy settings_write on public.settings for all to authenticated
  using (public.my_role() = 'admin') with check (public.my_role() = 'admin');

-- requests: anyone can send one (guests too); customers see their own; admin and electricians see all
drop policy if exists req_insert on public.requests;
drop policy if exists req_read   on public.requests;
drop policy if exists req_update on public.requests;
drop policy if exists req_delete on public.requests;
create policy req_insert on public.requests for insert to anon, authenticated
  with check (uid is null or uid = public.my_profile_id());
create policy req_read on public.requests for select to authenticated
  using (uid = public.my_profile_id() or public.my_role() in ('admin','electrician'));
create policy req_update on public.requests for update to authenticated
  using (uid = public.my_profile_id() or public.my_role() in ('admin','electrician'))
  with check (uid = public.my_profile_id() or public.my_role() in ('admin','electrician'));
create policy req_delete on public.requests for delete to authenticated
  using (public.my_role() = 'admin');

-- counters: public read (so new requests get the next number)
drop policy if exists counters_read on public.counters;
create policy counters_read on public.counters for select to anon, authenticated using (true);

-- Starting services and gallery (copied from the site defaults)
insert into public.services(id,data) values(1,'{"n":"Lighting installation","d":"Indoor, outdoor and decorative lighting fitted safely and neatly.","p":30000,"i":"img/lights.jpg"}'::jsonb) on conflict (id) do nothing;
insert into public.services(id,data) values(2,'{"n":"CCTV installation","d":"Cameras, recorders and remote viewing to secure your property.","p":72000,"i":"img/cctv.jpg"}'::jsonb) on conflict (id) do nothing;
insert into public.services(id,data) values(3,'{"n":"Solar installation","d":"Solar panels, inverters and batteries sized for your needs.","p":180000,"i":"img/solar.jpg"}'::jsonb) on conflict (id) do nothing;
insert into public.services(id,data) values(4,'{"n":"House wiring","d":"New wiring, rewiring and distribution boards to safety standards.","p":90000,"i":"img/wiring.jpg"}'::jsonb) on conflict (id) do nothing;
insert into public.services(id,data) values(5,'{"n":"AC installation & repair","d":"Supply, fitting, servicing and repair of air conditioners.","p":48000,"i":"img/ac.jpg"}'::jsonb) on conflict (id) do nothing;
insert into public.services(id,data) values(6,'{"n":"Fault finding & repair","d":"Tripping breakers, dead sockets and flickering lights diagnosed and fixed.","p":18000,"i":"img/repair.jpg"}'::jsonb) on conflict (id) do nothing;
insert into public.gallery(id,data) values(1,'{"src":"img/lights.jpg","type":"image","cat":"lights","cap":"Living room lighting","by":"Bezaleel"}'::jsonb) on conflict (id) do nothing;
insert into public.gallery(id,data) values(2,'{"src":"img/lights2.jpg","type":"image","cat":"lights","cap":"Decorative lights","by":"Bezaleel"}'::jsonb) on conflict (id) do nothing;
insert into public.gallery(id,data) values(3,'{"src":"img/cctv.jpg","type":"image","cat":"cctv","cap":"CCTV camera install","by":"Bezaleel"}'::jsonb) on conflict (id) do nothing;
insert into public.gallery(id,data) values(4,'{"src":"img/solar.jpg","type":"image","cat":"solar","cap":"Solar panels","by":"Bezaleel"}'::jsonb) on conflict (id) do nothing;
insert into public.gallery(id,data) values(5,'{"src":"img/solar2.jpg","type":"image","cat":"solar","cap":"Solar and inverter","by":"Bezaleel"}'::jsonb) on conflict (id) do nothing;
insert into public.gallery(id,data) values(6,'{"src":"img/ac.jpg","type":"image","cat":"ac","cap":"AC installation","by":"Bezaleel"}'::jsonb) on conflict (id) do nothing;
insert into public.gallery(id,data) values(7,'{"src":"img/wiring.jpg","type":"image","cat":"wiring","cap":"Wiring work","by":"Bezaleel"}'::jsonb) on conflict (id) do nothing;

-- =====================================================================
-- AFTER you create your own account on the site, make yourself the admin
-- (replace the email, then run only this line):
--   update public.profiles set role = 'admin' where email = 'you@example.com';
-- =====================================================================
