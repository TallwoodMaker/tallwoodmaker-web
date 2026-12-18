-- TallWoodMaker Community (paid members' area behind COMMUNITY_OPEN).
--
-- Only new objects: nothing that exists today is changed. Premium keeps
-- its own tables (subscribers, premium_content).
--
-- Access model
--   * Members READ through their own session (anon key + their JWT), so the
--     row level security below is what decides who sees what.
--   * Every write goes through a server action that checks the member and
--     then uses the service role. Members have no direct write at all, so
--     no check in the server code can be skipped by calling the API.
--   * Billing data (community_memberships) is never readable by members.

-- ---------------------------------------------------------------------------
-- Members
-- ---------------------------------------------------------------------------

create table if not exists public.community_memberships (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  -- 'admin' is Tom (ADMIN_EMAIL): full access without a subscription.
  role text not null default 'member' check (role in ('member', 'admin')),
  stripe_customer_id text,
  stripe_subscription_id text unique,
  subscription_status text,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  -- One of the first 100 paying members (€6 / month for as long as they
  -- stay). A seat that was taken is never handed out again.
  founding boolean not null default false,
  blocked boolean not null default false,
  welcome_sent_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists community_memberships_customer_idx
  on public.community_memberships (stripe_customer_id);

alter table public.community_memberships enable row level security;
revoke all on public.community_memberships from anon, authenticated;

-- A founding seat is held while someone is in the Stripe checkout, so two
-- people can't both pay €6 for seat number 100.
create table if not exists public.community_founding_holds (
  user_id uuid primary key references auth.users (id) on delete cascade,
  expires_at timestamptz not null,
  -- Stripe live or test mode: test checkouts never use up real seats.
  livemode boolean not null default true
);

alter table public.community_founding_holds enable row level security;
revoke all on public.community_founding_holds from anon, authenticated;

-- One row per founding seat ever taken. No link to auth.users on purpose:
-- the seat stays taken after the member leaves or deletes the account
-- (user_id is then cleared).
create table if not exists public.community_founding_seats (
  id bigint generated always as identity primary key,
  user_id uuid unique,
  livemode boolean not null default true,
  taken_at timestamptz not null default now()
);

alter table public.community_founding_seats enable row level security;
revoke all on public.community_founding_seats from anon, authenticated;

-- Holds a founding seat for someone who is about to pay, or says no. One
-- at a time (advisory lock), so two people can never both get the last
-- seat. Someone who already had a seat does not get another one.
create or replace function public.community_claim_founding_hold(
  p_user uuid, p_minutes integer, p_livemode boolean, p_total integer
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  used integer;
begin
  perform pg_advisory_xact_lock(hashtext('community_founding_seats'));
  if exists (select 1 from public.community_founding_seats s where s.user_id = p_user) then
    return false;
  end if;
  select
    (select count(*) from public.community_founding_seats s where s.livemode = p_livemode)
    + (select count(*) from public.community_founding_holds h
       where h.livemode = p_livemode and h.expires_at > now() and h.user_id <> p_user)
  into used;
  if used >= p_total then
    return false;
  end if;
  insert into public.community_founding_holds (user_id, expires_at, livemode)
  values (p_user, now() + make_interval(mins => p_minutes), p_livemode)
  on conflict (user_id) do update
    set expires_at = excluded.expires_at, livemode = excluded.livemode;
  return true;
end;
$$;

revoke all on function public.community_claim_founding_hold(uuid, integer, boolean, integer)
  from public, anon, authenticated;
grant execute on function public.community_claim_founding_hold(uuid, integer, boolean, integer)
  to service_role;

-- What a member did and when, for the daily and monthly limits. Kept when
-- the post or comment itself is deleted, so deleting does not reset a limit.
create table if not exists public.community_usage (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('post', 'comment', 'look')),
  created_at timestamptz not null default now()
);

create index if not exists community_usage_idx
  on public.community_usage (user_id, kind, created_at desc);

alter table public.community_usage enable row level security;
revoke all on public.community_usage from anon, authenticated;

create table if not exists public.community_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 40),
  -- ISO 3166-1 alpha-2, optional.
  country text check (country is null or country ~ '^[A-Z]{2}$'),
  room text not null default 'home' check (room in ('home', 'shop')),
  is_tom boolean not null default false,
  -- Opt-in e-mails; off unless the member turns them on in the profile.
  notify_comments boolean not null default false,
  locale text,
  created_at timestamptz not null default now()
);

alter table public.community_profiles enable row level security;

create or replace function public.community_is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.community_memberships m
    where m.user_id = auth.uid() and m.role = 'admin' and not m.blocked
  );
$$;

-- Active member: an admin, or a paid subscription that is active right now.
-- Two days of slack after the period end cover the gap between Stripe
-- renewing and its webhook arriving.
create or replace function public.community_is_member()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.community_memberships m
    where m.user_id = auth.uid()
      and not m.blocked
      and (
        m.role = 'admin'
        or (
          m.subscription_status in ('active', 'trialing')
          and (
            m.current_period_end is null
            or m.current_period_end + interval '2 days' > now()
          )
        )
      )
  );
$$;

revoke all on function public.community_is_admin() from public, anon;
revoke all on function public.community_is_member() from public, anon;
grant execute on function public.community_is_admin() to authenticated, service_role;
grant execute on function public.community_is_member() to authenticated, service_role;

revoke all on public.community_profiles from anon, authenticated;
grant select on public.community_profiles to authenticated;

drop policy if exists "Members read profiles" on public.community_profiles;
create policy "Members read profiles" on public.community_profiles
  for select to authenticated
  using (user_id = auth.uid() or (select public.community_is_member()));

-- ---------------------------------------------------------------------------
-- Posts
-- ---------------------------------------------------------------------------

create table if not exists public.community_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.community_profiles (user_id) on delete cascade,
  type text not null check (type in (
    'from_the_job', 'build_of_the_month', 'look_at_this',
    'price_this_job', 'what_went_wrong', 'members_builds'
  )),
  room text not null check (room in ('home', 'shop', 'both')),
  title text not null check (char_length(title) between 1 and 160),
  body text not null default '',
  -- Language the text was written in (ISO 639-1), detected after saving.
  lang text not null default 'en',
  lang_detected boolean not null default false,
  -- Look at this: 'private' = only the author and Tom.
  visibility text not null default 'members' check (visibility in ('members', 'private')),
  -- Look at this: waiting / answered. Null for every other type.
  status text check (status in ('waiting', 'answered')),
  answer_body text,
  answer_lang text,
  answered_at timestamptz,
  -- Type specific texts and numbers (see src/lib/community/types.ts).
  fields jsonb not null default '{}'::jsonb,
  -- Price this job: set when Tom publishes the three numbers.
  revealed_at timestamptz,
  -- Tom's switch: show this post on the public /community page.
  show_public boolean not null default false,
  -- Moderation.
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists community_posts_feed_idx
  on public.community_posts (created_at desc);
create index if not exists community_posts_type_idx
  on public.community_posts (type, created_at desc);
create index if not exists community_posts_author_idx
  on public.community_posts (author_id, created_at desc);

alter table public.community_posts enable row level security;
revoke all on public.community_posts from anon, authenticated;
grant select on public.community_posts to authenticated;

drop policy if exists "Members read posts" on public.community_posts;
create policy "Members read posts" on public.community_posts
  for select to authenticated
  using (
    (select public.community_is_admin())
    or (
      (select public.community_is_member())
      and (
        author_id = auth.uid()
        or (not hidden and visibility = 'members')
      )
    )
  );

-- ---------------------------------------------------------------------------
-- Comments (one level of replies)
-- ---------------------------------------------------------------------------

create table if not exists public.community_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts (id) on delete cascade,
  parent_id uuid references public.community_comments (id) on delete cascade,
  author_id uuid not null references public.community_profiles (user_id) on delete cascade,
  body text not null check (char_length(body) between 1 and 4000),
  lang text not null default 'en',
  lang_detected boolean not null default false,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists community_comments_post_idx
  on public.community_comments (post_id, created_at);
create index if not exists community_comments_author_idx
  on public.community_comments (author_id, created_at desc);

alter table public.community_comments enable row level security;
revoke all on public.community_comments from anon, authenticated;
grant select on public.community_comments to authenticated;

-- The post check runs under the reader's own rights, so a comment is
-- visible only where its post is (private requests stay private).
drop policy if exists "Members read comments" on public.community_comments;
create policy "Members read comments" on public.community_comments
  for select to authenticated
  using (
    (select public.community_is_admin())
    or (
      (select public.community_is_member())
      and (author_id = auth.uid() or not hidden)
      and exists (select 1 from public.community_posts p where p.id = post_id)
    )
  );

-- ---------------------------------------------------------------------------
-- "I built it" results under a Build of the month
-- ---------------------------------------------------------------------------

create table if not exists public.community_builds (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts (id) on delete cascade,
  author_id uuid not null references public.community_profiles (user_id) on delete cascade,
  body text not null default '',
  time_spent text not null default '',
  material_cost text not null default '',
  would_change text not null default '',
  lang text not null default 'en',
  lang_detected boolean not null default false,
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  unique (post_id, author_id)
);

alter table public.community_builds enable row level security;
revoke all on public.community_builds from anon, authenticated;
grant select on public.community_builds to authenticated;

drop policy if exists "Members read builds" on public.community_builds;
create policy "Members read builds" on public.community_builds
  for select to authenticated
  using (
    (select public.community_is_admin())
    or (
      (select public.community_is_member())
      and (author_id = auth.uid() or not hidden)
      and exists (select 1 from public.community_posts p where p.id = post_id)
    )
  );

-- ---------------------------------------------------------------------------
-- Photos and PDFs (files live in the private bucket 'community-media')
-- ---------------------------------------------------------------------------

create table if not exists public.community_media (
  id uuid primary key default gen_random_uuid(),
  -- Always the post the file belongs to, also for a build's photos.
  post_id uuid not null references public.community_posts (id) on delete cascade,
  build_id uuid references public.community_builds (id) on delete cascade,
  owner_id uuid not null references public.community_profiles (user_id) on delete cascade,
  kind text not null check (kind in ('image', 'pdf')),
  -- 'photo' (default), 'plan' / 'cutlist' (Build of the month downloads),
  -- 'answer' (Tom's reply to a Look at this).
  role text not null default 'photo' check (role in ('photo', 'plan', 'cutlist', 'answer', 'reveal')),
  path text not null unique,
  name text,
  width integer,
  height integer,
  bytes integer,
  sort integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists community_media_post_idx
  on public.community_media (post_id, sort);

alter table public.community_media enable row level security;
revoke all on public.community_media from anon, authenticated;
grant select on public.community_media to authenticated;

drop policy if exists "Members read media" on public.community_media;
create policy "Members read media" on public.community_media
  for select to authenticated
  using (
    (select public.community_is_admin())
    or (
      (select public.community_is_member())
      and exists (select 1 from public.community_posts p where p.id = post_id)
    )
  );

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'community-media', 'community-media', false, 20971520,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do nothing;
-- No storage policies: the bucket is private and only the server (service
-- role) reads and writes it. Members get short-lived signed links for files
-- whose community_media row they are allowed to see.

-- ---------------------------------------------------------------------------
-- Videos (Bunny Stream) and their captions
-- ---------------------------------------------------------------------------

create table if not exists public.community_videos (
  -- Bunny Stream video GUID.
  id text primary key,
  post_id uuid references public.community_posts (id) on delete cascade,
  -- 'post' = the post's own video, 'answer' = Tom's reply to a Look at
  -- this, 'reveal' = why the price was what it was.
  purpose text not null default 'post' check (purpose in ('post', 'answer', 'reveal')),
  status text not null default 'uploading' check (status in ('uploading', 'processing', 'ready', 'failed')),
  captions_status text not null default 'none' check (captions_status in ('none', 'pending', 'translating', 'ready', 'failed')),
  captions_langs text[] not null default '{}',
  captions_error text,
  transcript text,
  transcript_lang text,
  duration integer,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists community_videos_post_idx
  on public.community_videos (post_id);

alter table public.community_videos enable row level security;
revoke all on public.community_videos from anon, authenticated;
grant select on public.community_videos to authenticated;

drop policy if exists "Members read videos" on public.community_videos;
create policy "Members read videos" on public.community_videos
  for select to authenticated
  using (
    (select public.community_is_admin())
    or (
      (select public.community_is_member())
      and exists (select 1 from public.community_posts p where p.id = post_id)
    )
  );

-- ---------------------------------------------------------------------------
-- Price this job: one guess per member, nobody sees anyone else's
-- ---------------------------------------------------------------------------

create table if not exists public.community_guesses (
  post_id uuid not null references public.community_posts (id) on delete cascade,
  user_id uuid not null references public.community_profiles (user_id) on delete cascade,
  amount_eur numeric(10, 2) not null check (amount_eur > 0 and amount_eur < 10000000),
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

alter table public.community_guesses enable row level security;
revoke all on public.community_guesses from anon, authenticated;
grant select on public.community_guesses to authenticated;

drop policy if exists "Members read own guess" on public.community_guesses;
create policy "Members read own guess" on public.community_guesses
  for select to authenticated
  using (user_id = auth.uid() and (select public.community_is_member()));

-- All guesses of a job, amounts only and no names, and only once Tom has
-- published the real numbers.
create or replace function public.community_guess_amounts(p_post uuid)
returns setof numeric
language sql
stable
security definer
set search_path = public
as $$
  select g.amount_eur
  from public.community_guesses g
  join public.community_posts p on p.id = g.post_id
  where g.post_id = p_post
    and p.revealed_at is not null
    and not p.hidden
    and public.community_is_member()
  order by g.amount_eur;
$$;

revoke all on function public.community_guess_amounts(uuid) from public, anon;
grant execute on function public.community_guess_amounts(uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Reports, translations, settings, partner codes
-- ---------------------------------------------------------------------------

create table if not exists public.community_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.community_profiles (user_id) on delete set null,
  post_id uuid references public.community_posts (id) on delete cascade,
  comment_id uuid references public.community_comments (id) on delete cascade,
  build_id uuid references public.community_builds (id) on delete cascade,
  reason text not null default '',
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.community_reports enable row level security;
revoke all on public.community_reports from anon, authenticated;

-- One row per text and language: a text is translated into a language once.
create table if not exists public.community_translations (
  entity text not null check (entity in ('post', 'comment', 'build', 'video')),
  entity_id text not null,
  field text not null,
  lang text not null,
  -- Hash of the original text; a changed original gets a new translation.
  source_hash text not null,
  text text not null,
  created_at timestamptz not null default now(),
  primary key (entity, entity_id, field, lang)
);

alter table public.community_translations enable row level security;
revoke all on public.community_translations from anon, authenticated;

create table if not exists public.community_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.community_settings enable row level security;
revoke all on public.community_settings from anon, authenticated;

insert into public.community_settings (key, value)
values ('look_at_this_per_month', '1'::jsonb)
on conflict (key) do nothing;

-- Partner discount codes in the Library. Entered by Tom in the admin.
create table if not exists public.community_partner_codes (
  id uuid primary key default gen_random_uuid(),
  partner text not null,
  description text not null default '',
  code text not null,
  url text,
  active boolean not null default true,
  sort integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.community_partner_codes enable row level security;
revoke all on public.community_partner_codes from anon, authenticated;
grant select on public.community_partner_codes to authenticated;

drop policy if exists "Members read partner codes" on public.community_partner_codes;
create policy "Members read partner codes" on public.community_partner_codes
  for select to authenticated
  using (
    (select public.community_is_admin())
    or (active and (select public.community_is_member()))
  );

-- Sends of the one-off "The community is open" e-mail to the waitlist, so
-- a second run never writes to the same person twice.
create table if not exists public.community_open_email_sends (
  email text primary key,
  sent_at timestamptz not null default now()
);

alter table public.community_open_email_sends enable row level security;
revoke all on public.community_open_email_sends from anon, authenticated;

notify pgrst, 'reload schema';
