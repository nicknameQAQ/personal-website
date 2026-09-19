-- Run this once in the Supabase SQL Editor. After creating the owner, insert
-- their auth.users UUID into fitness_admin as described in README.md.

create schema if not exists private;

create table if not exists public.fitness_admin (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.fitness_admin enable row level security;
revoke all on public.fitness_admin from anon, authenticated;

create or replace function private.is_fitness_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.fitness_admin
    where user_id = (select auth.uid())
  );
$$;

revoke all on function private.is_fitness_owner() from public;
grant usage on schema private to authenticated;
grant execute on function private.is_fitness_owner() to authenticated;

create table if not exists public.fitness_plans (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 80),
  exercises jsonb not null check (jsonb_typeof(exercises) = 'array' and jsonb_array_length(exercises) > 0),
  created_at timestamptz not null default now()
);

create table if not exists public.fitness_records (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid references public.fitness_plans(id) on delete set null,
  plan_name text not null check (char_length(trim(plan_name)) between 1 and 80),
  exercises jsonb not null check (jsonb_typeof(exercises) = 'array' and jsonb_array_length(exercises) > 0),
  trained_on date not null,
  created_at timestamptz not null default now()
);

create index if not exists fitness_records_created_at_idx on public.fitness_records (created_at desc);
create index if not exists fitness_records_trained_on_idx on public.fitness_records (trained_on);

alter table public.fitness_plans enable row level security;
alter table public.fitness_records enable row level security;

revoke all on public.fitness_plans, public.fitness_records from anon, authenticated;
grant select on public.fitness_plans, public.fitness_records to anon, authenticated;
grant insert, update, delete on public.fitness_plans to authenticated;
grant insert, delete on public.fitness_records to authenticated;

drop policy if exists "fitness plans public read" on public.fitness_plans;
create policy "fitness plans public read" on public.fitness_plans for select to anon, authenticated using (true);
drop policy if exists "fitness plans owner insert" on public.fitness_plans;
create policy "fitness plans owner insert" on public.fitness_plans for insert to authenticated with check ((select private.is_fitness_owner()));
drop policy if exists "fitness plans owner update" on public.fitness_plans;
create policy "fitness plans owner update" on public.fitness_plans for update to authenticated using ((select private.is_fitness_owner())) with check ((select private.is_fitness_owner()));
drop policy if exists "fitness plans owner delete" on public.fitness_plans;
create policy "fitness plans owner delete" on public.fitness_plans for delete to authenticated using ((select private.is_fitness_owner()));

drop policy if exists "fitness records public read" on public.fitness_records;
create policy "fitness records public read" on public.fitness_records for select to anon, authenticated using (true);
drop policy if exists "fitness records owner insert" on public.fitness_records;
create policy "fitness records owner insert" on public.fitness_records for insert to authenticated
  with check ((select private.is_fitness_owner()) and trained_on = (now() at time zone 'Asia/Shanghai')::date);
drop policy if exists "fitness records owner delete" on public.fitness_records;
create policy "fitness records owner delete" on public.fitness_records for delete to authenticated using ((select private.is_fitness_owner()));
