-- Chess Puzzle Trainer — initial schema
-- Run in Supabase SQL editor (or via `supabase db push`).

create extension if not exists "pgcrypto";

-- ────────────────────────────────────────────────────────────
-- profiles: per-user settings, mirrors auth.users.id
-- ────────────────────────────────────────────────────────────
create table if not exists public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  email        text,
  display_name text,
  is_admin     boolean not null default false,
  created_at   timestamptz not null default now()
);

-- Auto-create a profile row when a user signs up.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, email, display_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ────────────────────────────────────────────────────────────
-- plans: subscription plans (admin-editable, no code changes)
-- ────────────────────────────────────────────────────────────
create table if not exists public.plans (
  id                text primary key,            -- e.g. 'monthly', 'annual'
  name              text not null,
  description       text,
  price_cents       integer not null default 0,
  currency          text not null default 'usd',
  interval          text not null default 'month', -- 'month' | 'year' | 'one_time'
  stripe_price_id   text,                        -- filled in once Stripe is wired
  is_active         boolean not null default true,
  sort_order        integer not null default 0,
  features          jsonb not null default '[]'::jsonb,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- ────────────────────────────────────────────────────────────
-- packs: groups of puzzles (a "lesson")
-- ────────────────────────────────────────────────────────────
create table if not exists public.packs (
  id              uuid primary key default gen_random_uuid(),
  slug            text unique not null,
  name            text not null,
  description     text,
  category        text not null default 'tactics',  -- tactics | endgames | openings | other
  topic           text,                              -- free-form tag (Forks, Pins, etc.)
  lesson_number   integer,
  is_free         boolean not null default true,
  preview_count   integer not null default 0,        -- # of puzzles non-subscribers can play
  youtube_id      text,
  cover_image_url text,
  sort_order      integer not null default 0,
  is_published    boolean not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index if not exists packs_category_idx on public.packs(category);
create index if not exists packs_published_idx on public.packs(is_published);

-- ────────────────────────────────────────────────────────────
-- puzzles: each puzzle inside a pack
-- ────────────────────────────────────────────────────────────
create table if not exists public.puzzles (
  id            uuid primary key default gen_random_uuid(),
  pack_id       uuid not null references public.packs(id) on delete cascade,
  position      integer not null default 0,        -- order within pack
  type          text not null check (type in ('move','mc')),
  fen           text not null,
  prompt        text,
  -- move puzzles:
  solution_uci  text,                              -- e.g. 'e2e4' or 'e7e8q'
  solution_san  text,
  -- multiple-choice puzzles:
  question      text,
  options       jsonb,                             -- [{text, correct}]
  -- shared:
  explanation   text,
  source_pgn    text,
  created_at    timestamptz not null default now()
);

create index if not exists puzzles_pack_idx on public.puzzles(pack_id, position);

-- ────────────────────────────────────────────────────────────
-- attempts: every solve attempt (powers analytics)
-- ────────────────────────────────────────────────────────────
create table if not exists public.attempts (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  puzzle_id       uuid not null references public.puzzles(id) on delete cascade,
  pack_id         uuid not null references public.packs(id) on delete cascade,
  is_correct      boolean not null,
  used_show_answer boolean not null default false,
  ms_to_solve     integer,
  attempted_move  text,
  created_at      timestamptz not null default now()
);

create index if not exists attempts_user_idx on public.attempts(user_id, created_at desc);
create index if not exists attempts_puzzle_idx on public.attempts(puzzle_id);
create index if not exists attempts_pack_idx on public.attempts(pack_id);

-- ────────────────────────────────────────────────────────────
-- mistakes: puzzles flagged for "Review Mistakes"
-- ────────────────────────────────────────────────────────────
create table if not exists public.mistakes (
  user_id    uuid not null references auth.users(id) on delete cascade,
  puzzle_id  uuid not null references public.puzzles(id) on delete cascade,
  resolved   boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (user_id, puzzle_id)
);

-- ────────────────────────────────────────────────────────────
-- subscriptions: user → plan binding (driven by Stripe webhook later)
-- ────────────────────────────────────────────────────────────
create table if not exists public.subscriptions (
  id                       uuid primary key default gen_random_uuid(),
  user_id                  uuid not null references auth.users(id) on delete cascade,
  plan_id                  text references public.plans(id),
  status                   text not null default 'inactive', -- active | trialing | past_due | canceled | inactive
  stripe_customer_id       text,
  stripe_subscription_id   text unique,
  current_period_end       timestamptz,
  cancel_at_period_end     boolean not null default false,
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now()
);

create index if not exists subs_user_idx on public.subscriptions(user_id);

-- Helper: does this user currently have an active subscription?
create or replace function public.is_subscribed(uid uuid)
returns boolean language sql stable as $$
  select exists(
    select 1 from public.subscriptions
    where user_id = uid
      and status in ('active','trialing')
      and (current_period_end is null or current_period_end > now())
  );
$$;

-- ────────────────────────────────────────────────────────────
-- RLS
-- ────────────────────────────────────────────────────────────
alter table public.profiles      enable row level security;
alter table public.plans         enable row level security;
alter table public.packs         enable row level security;
alter table public.puzzles       enable row level security;
alter table public.attempts      enable row level security;
alter table public.mistakes      enable row level security;
alter table public.subscriptions enable row level security;

-- profiles: each user reads/updates their own row
drop policy if exists profiles_self_read   on public.profiles;
drop policy if exists profiles_self_update on public.profiles;
create policy profiles_self_read   on public.profiles for select using (auth.uid() = id);
create policy profiles_self_update on public.profiles for update using (auth.uid() = id);

-- plans: anyone can read active plans; admins write (via service role)
drop policy if exists plans_public_read on public.plans;
create policy plans_public_read on public.plans for select using (is_active = true);

-- packs: anyone (incl. anon) can read published packs
drop policy if exists packs_public_read on public.packs;
create policy packs_public_read on public.packs for select using (is_published = true);

-- puzzles: read if pack is published. Free packs → all puzzles.
-- Premium packs → first preview_count puzzles for everyone, rest for subscribers/admins.
drop policy if exists puzzles_read on public.puzzles;
create policy puzzles_read on public.puzzles for select using (
  exists (
    select 1 from public.packs p
    where p.id = puzzles.pack_id
      and p.is_published = true
      and (
        p.is_free
        or puzzles.position < p.preview_count
        or public.is_subscribed(auth.uid())
        or exists (select 1 from public.profiles pr where pr.id = auth.uid() and pr.is_admin = true)
      )
  )
);

-- attempts / mistakes: each user reads/writes only their own
drop policy if exists attempts_self_rw on public.attempts;
create policy attempts_self_rw on public.attempts for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists mistakes_self_rw on public.mistakes;
create policy mistakes_self_rw on public.mistakes for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- subscriptions: user reads their own; writes only via service role
drop policy if exists subs_self_read on public.subscriptions;
create policy subs_self_read on public.subscriptions for select using (auth.uid() = user_id);

-- updated_at trigger
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;

drop trigger if exists packs_touch on public.packs;
create trigger packs_touch before update on public.packs
for each row execute function public.touch_updated_at();

drop trigger if exists plans_touch on public.plans;
create trigger plans_touch before update on public.plans
for each row execute function public.touch_updated_at();

drop trigger if exists subs_touch on public.subscriptions;
create trigger subs_touch before update on public.subscriptions
for each row execute function public.touch_updated_at();
