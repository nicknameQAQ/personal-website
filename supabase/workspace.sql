-- Run this once in the Supabase SQL Editor AFTER running supabase/fitness.sql.
-- It reuses private.is_fitness_owner() so all visitors can read public content
-- while only the single owner account in public.fitness_admin can write.

create table if not exists public.site_projects (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 1 and 120),
  subtitle text not null default '',
  kind text not null check (kind in ('project', 'contribution', 'experiment')),
  status text not null default '持续迭代中',
  summary text not null default '',
  highlights jsonb not null default '[]'::jsonb check (jsonb_typeof(highlights) = 'array'),
  stack jsonb not null default '[]'::jsonb check (jsonb_typeof(stack) = 'array'),
  repo_url text not null,
  demo_url text,
  year text not null default '2026',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.site_bookmarks (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 80),
  url text not null,
  description text not null default '',
  category text not null check (category in ('dev', 'ai', 'study', 'design', 'campus')),
  tags jsonb not null default '[]'::jsonb check (jsonb_typeof(tags) = 'array'),
  pinned boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.study_docs (
  id uuid primary key default gen_random_uuid(),
  folder text not null check (char_length(trim(folder)) between 1 and 60),
  title text not null check (char_length(trim(title)) between 1 and 140),
  content text not null default '',
  tags jsonb not null default '[]'::jsonb check (jsonb_typeof(tags) = 'array'),
  starred boolean not null default false,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists site_projects_sort_idx on public.site_projects (sort_order asc, created_at desc);
create index if not exists site_bookmarks_created_idx on public.site_bookmarks (pinned desc, created_at desc);
create index if not exists study_docs_updated_idx on public.study_docs (starred desc, updated_at desc);

alter table public.site_projects enable row level security;
alter table public.site_bookmarks enable row level security;
alter table public.study_docs enable row level security;

revoke all on public.site_projects, public.site_bookmarks, public.study_docs from anon, authenticated;
grant select on public.site_projects, public.site_bookmarks, public.study_docs to anon, authenticated;
grant insert, update, delete on public.site_projects, public.site_bookmarks, public.study_docs to authenticated;

drop policy if exists "site projects public read" on public.site_projects;
create policy "site projects public read" on public.site_projects for select to anon, authenticated using (true);
drop policy if exists "site projects owner insert" on public.site_projects;
create policy "site projects owner insert" on public.site_projects for insert to authenticated with check ((select private.is_fitness_owner()));
drop policy if exists "site projects owner update" on public.site_projects;
create policy "site projects owner update" on public.site_projects for update to authenticated using ((select private.is_fitness_owner())) with check ((select private.is_fitness_owner()));
drop policy if exists "site projects owner delete" on public.site_projects;
create policy "site projects owner delete" on public.site_projects for delete to authenticated using ((select private.is_fitness_owner()));

drop policy if exists "site bookmarks public read" on public.site_bookmarks;
create policy "site bookmarks public read" on public.site_bookmarks for select to anon, authenticated using (true);
drop policy if exists "site bookmarks owner insert" on public.site_bookmarks;
create policy "site bookmarks owner insert" on public.site_bookmarks for insert to authenticated with check ((select private.is_fitness_owner()));
drop policy if exists "site bookmarks owner update" on public.site_bookmarks;
create policy "site bookmarks owner update" on public.site_bookmarks for update to authenticated using ((select private.is_fitness_owner())) with check ((select private.is_fitness_owner()));
drop policy if exists "site bookmarks owner delete" on public.site_bookmarks;
create policy "site bookmarks owner delete" on public.site_bookmarks for delete to authenticated using ((select private.is_fitness_owner()));

drop policy if exists "study docs public read" on public.study_docs;
create policy "study docs public read" on public.study_docs for select to anon, authenticated using (true);
drop policy if exists "study docs owner insert" on public.study_docs;
create policy "study docs owner insert" on public.study_docs for insert to authenticated with check ((select private.is_fitness_owner()));
drop policy if exists "study docs owner update" on public.study_docs;
create policy "study docs owner update" on public.study_docs for update to authenticated using ((select private.is_fitness_owner())) with check ((select private.is_fitness_owner()));
drop policy if exists "study docs owner delete" on public.study_docs;
create policy "study docs owner delete" on public.study_docs for delete to authenticated using ((select private.is_fitness_owner()));
