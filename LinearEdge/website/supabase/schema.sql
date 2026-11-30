-- Linear Edge partner portal — Supabase schema
-- Run once in Supabase → SQL Editor. Then make yourself admin (see bottom).

-- 1) Tables ---------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  company text not null default '',
  vat text,
  contact_name text,
  phone text,
  city text,
  partner_type text check (partner_type in ('contractor','architect','reseller')),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  tier text not null default 'standard' check (tier in ('standard','pro','dealer')),
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.prices (
  code text not null,
  tier text not null check (tier in ('standard','pro','dealer')),
  price numeric(10,2) not null,
  updated_at timestamptz not null default now(),
  primary key (code, tier)
);

create table if not exists public.requests (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('quote','order')),
  items jsonb not null,
  notes text,
  total numeric(12,2),
  status text not null default 'new' check (status in ('new','processing','quoted','confirmed','shipped','done','cancelled')),
  created_at timestamptz not null default now()
);

-- 2) Helpers ---------------------------------------------------------------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as
$$ select coalesce((select is_admin from public.profiles where id = auth.uid()), false) $$;

create or replace function public.my_tier() returns text
language sql stable security definer set search_path = public as
$$ select tier from public.profiles where id = auth.uid() and status = 'approved' $$;

-- Create a profile automatically when someone registers (data from the application form)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, company, vat, contact_name, phone, city, partner_type)
  values (new.id, new.email,
          coalesce(new.raw_user_meta_data->>'company',''), new.raw_user_meta_data->>'vat',
          new.raw_user_meta_data->>'contact_name', new.raw_user_meta_data->>'phone',
          new.raw_user_meta_data->>'city', nullif(new.raw_user_meta_data->>'partner_type',''));
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Partners can never change their own status / tier / admin flag
create or replace function public.protect_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    new.status := old.status; new.tier := old.tier; new.is_admin := old.is_admin;
  end if;
  return new;
end $$;
drop trigger if exists profiles_protect on public.profiles;
create trigger profiles_protect before update on public.profiles
  for each row execute function public.protect_profile();

-- 3) Row Level Security ------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.prices   enable row level security;
alter table public.requests enable row level security;

drop policy if exists "own profile or admin" on public.profiles;
create policy "own profile or admin" on public.profiles for select using (id = auth.uid() or public.is_admin());
drop policy if exists "update own or admin" on public.profiles;
create policy "update own or admin" on public.profiles for update using (id = auth.uid() or public.is_admin());

drop policy if exists "approved partners read their tier" on public.prices;
create policy "approved partners read their tier" on public.prices for select using (tier = public.my_tier() or public.is_admin());
drop policy if exists "admin writes prices" on public.prices;
create policy "admin writes prices" on public.prices for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "read own requests or admin" on public.requests;
create policy "read own requests or admin" on public.requests for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists "approved partners create requests" on public.requests;
create policy "approved partners create requests" on public.requests for insert with check (user_id = auth.uid() and public.my_tier() is not null);
drop policy if exists "admin updates requests" on public.requests;
create policy "admin updates requests" on public.requests for update using (public.is_admin());

-- 4) Starting prices (€/m excl. VAT) — EDIT in the admin page before launch ---------
insert into public.prices (code, tier, price)
select code, tier, round(base * mult, 2) from
  (values ('LE-SK100',9.9),('LE-SK80R',6.5),('LE-SK60O',9.9),('LE-SK80',5.4),('LE-TL22',5.9),('LE-TL32',6.9),('LE-TL50',8.9),
          ('LE-SL15',5.2),('LE-CC',10.5),('LE-HC',7.9),('LE-SG10',2.4),('LE-SG10L',4.9),('LE-ST65',12.9),('LE-ST25',3.9),('LE-STA',6.9)) p(code, base)
cross join (values ('standard',1.0),('pro',0.92),('dealer',0.85)) t(tier, mult)
on conflict (code, tier) do nothing;

-- 5) Make yourself admin: register once through the site's partner form, then run:
-- update public.profiles set is_admin = true, status = 'approved', tier = 'dealer' where email = 'info@linearedge.gr';
