-- Compass Learning Platform schema for Lovable Cloud / Supabase.
-- Enable UUID generation if your project has not already done so.
create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  avatar_url text,
  role text not null default 'learner' check (role in ('learner', 'manager', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.course_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id text not null,
  module_id text not null,
  lesson_id text not null,
  completion_percent numeric not null default 0 check (completion_percent >= 0 and completion_percent <= 100),
  completed_lessons text[] not null default '{}',
  last_visited text,
  updated_at timestamptz not null default now(),
  unique (user_id, course_id, module_id, lesson_id)
);

create table if not exists public.course_responses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id text not null,
  lesson_id text not null,
  response_key text not null,
  response jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  unique (user_id, course_id, lesson_id, response_key)
);

create table if not exists public.assessment_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id text not null,
  assessment_type text not null,
  scores jsonb not null default '{}'::jsonb,
  interpretation text,
  created_at timestamptz not null default now()
);

create table if not exists public.saved_artifacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id text not null,
  artifact_type text not null,
  title text not null,
  file_url text,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.course_progress enable row level security;
alter table public.course_responses enable row level security;
alter table public.assessment_results enable row level security;
alter table public.saved_artifacts enable row level security;

create policy "profiles are owned by user" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

create policy "course_progress owned rows" on public.course_progress
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "course_responses owned rows" on public.course_responses
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "assessment_results owned rows" on public.assessment_results
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "saved_artifacts owned rows" on public.saved_artifacts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
