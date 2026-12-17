-- Tailored CV MVP schema. Run in the Supabase SQL editor or with `supabase db push`.
-- Choose an EU region for the project (GDPR).

-- Master profile: one per user for now (coach mode adds more in phase 3).
-- Stored as JSONB of small items with stable ids (see src/lib/types.ts),
-- so every tailored line can point back to the achievement it came from.
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references auth.users (id) on delete cascade,
  data jsonb not null,
  locale text,
  plan text not null default 'free',
  updated_at timestamptz not null default now(),
  unique (owner)
);

create table if not exists public.job_listings (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references auth.users (id) on delete cascade,
  source_url text,
  raw_text text not null,
  parsed jsonb not null,
  language text,
  created_at timestamptz not null default now()
);

-- Every generated version is kept.
create table if not exists public.tailored_cvs (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references auth.users (id) on delete cascade,
  listing_id uuid references public.job_listings (id) on delete set null,
  language text not null,
  template text not null,
  data jsonb not null, -- TailoredCv: selected item ids, rewrites, fit score, ATS report
  fit_score int,
  version int not null default 1,
  created_at timestamptz not null default now()
);

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references auth.users (id) on delete cascade,
  tailored_cv_id uuid references public.tailored_cvs (id) on delete cascade,
  status text not null default 'applied' check (status in ('applied', 'interview', 'offer', 'rejected')),
  applied_at date default current_date,
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.job_listings enable row level security;
alter table public.tailored_cvs enable row level security;
alter table public.applications enable row level security;

create policy "own profiles" on public.profiles for all using (owner = auth.uid()) with check (owner = auth.uid());
create policy "own listings" on public.job_listings for all using (owner = auth.uid()) with check (owner = auth.uid());
create policy "own cvs" on public.tailored_cvs for all using (owner = auth.uid()) with check (owner = auth.uid());
create policy "own applications" on public.applications for all using (owner = auth.uid()) with check (owner = auth.uid());

-- Free-tier AI caps, per user or IP per day. Only the service role touches this.
create table if not exists public.ai_usage (
  subject text not null,
  kind text not null,
  day date not null,
  count int not null default 0,
  primary key (subject, kind, day)
);
alter table public.ai_usage enable row level security;

create or replace function public.take_ai_quota(p_subject text, p_kind text, p_day date, p_cap int)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  n int;
begin
  insert into ai_usage (subject, kind, day, count) values (p_subject, p_kind, p_day, 1)
  on conflict (subject, kind, day) do update set count = ai_usage.count + 1
  returning count into n;
  return n <= p_cap;
end;
$$;

revoke all on function public.take_ai_quota(text, text, date, int) from public, anon, authenticated;
