-- Daymark: skema lengkap (Supabase PostgreSQL)

begin;

-- 1. TABEL
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.todos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 120),
  description text not null default '',
  completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. KOLOM TAMBAHAN
alter table public.todos
  alter column user_id set default auth.uid(),
  add column if not exists updated_at timestamptz not null default now(),
  add column if not exists due_date date,
  add column if not exists completed_at timestamptz,
  add column if not exists start_date date,            -- terisi = tugas harian
  add column if not exists done_dates date[] not null default '{}',
  add column if not exists late_dates date[] not null default '{}';

-- 3. CONSTRAINT
alter table public.todos drop constraint if exists todos_description_length;
alter table public.todos add constraint todos_description_length
  check (char_length(description) <= 500);

alter table public.todos drop constraint if exists todos_daily_range;
alter table public.todos add constraint todos_daily_range check (
  start_date is null or
  (due_date is not null and due_date >= start_date and due_date - start_date < 366)
);

-- 4. INDEX
create index if not exists todos_user_created_idx
  on public.todos (user_id, created_at desc);

-- 5. FUNGSI DAN TRIGGER
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists set_todos_updated_at on public.todos;
create trigger set_todos_updated_at before update on public.todos
for each row execute function public.set_updated_at();

create or replace function public.set_completed_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  if not new.completed then
    new.completed_at = null;
  elsif tg_op = 'INSERT' then
    new.completed_at = now();
  elsif not old.completed then
    new.completed_at = now();
  else
    new.completed_at = old.completed_at;
  end if;
  return new;
end;
$$;

drop trigger if exists set_todos_completed_at on public.todos;
create trigger set_todos_completed_at before insert or update on public.todos
for each row execute function public.set_completed_at();

-- Profil otomatis saat pengguna mendaftar
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, username)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'username', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- Profil untuk akun yang sudah terlanjur ada
insert into public.profiles (id, username)
select id, coalesce(raw_user_meta_data ->> 'username', '') from auth.users
on conflict (id) do nothing;

-- 6. ROW LEVEL SECURITY
alter table public.profiles enable row level security;
alter table public.todos enable row level security;

drop policy if exists "Users can view their own profile" on public.profiles;
create policy "Users can view their own profile" on public.profiles
for select to authenticated using ((select auth.uid()) = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile" on public.profiles
for update to authenticated
using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

drop policy if exists "own todos" on public.todos;
drop policy if exists "Users can view their own todos" on public.todos;
create policy "Users can view their own todos" on public.todos
for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own todos" on public.todos;
create policy "Users can create their own todos" on public.todos
for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own todos" on public.todos;
create policy "Users can update their own todos" on public.todos
for update to authenticated
using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own todos" on public.todos;
create policy "Users can delete their own todos" on public.todos
for delete to authenticated using ((select auth.uid()) = user_id);

-- 7. HAK AKSES
revoke all on public.profiles, public.todos from anon;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.todos to authenticated;

commit;

-- Muat ulang skema API
notify pgrst, 'reload schema';