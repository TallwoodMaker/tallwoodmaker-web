-- /from-zero: waitlist for the course "Furniture From Zero" (opens February
-- 2027). Written by joinLaunchWaitlist in src/lib/launchWaitlist.ts, the
-- same way as the /ai waitlist.
-- Additive only: new allowed values and new columns, nothing removed.

-- 1. New lead source: an email that isn't in leads yet gets a row with it.
alter table public.leads drop constraint if exists leads_source_check;
alter table public.leads
  add constraint leads_source_check
  check (source in (
    'starter-list', 'workshop-pricing',
    'ad-build', 'ad-paid', 'ad-kitchen', 'course-waitlist',
    'ai-waitlist', 'ai-toolkit', 'zero-waitlist'
  ));

-- 2. New path: the page the form is on.
alter table public.leads drop constraint if exists leads_path_check;
alter table public.leads
  add constraint leads_path_check
  check (path in (
    'home', 'shop', 'general', 'workshop', 'start',
    'free-small-shop', 'free-first-client', 'free-kitchen-checklist', 'course',
    'ai', 'from-zero'
  ));

alter table public.leads
  -- 3. Waitlist flag, set on every row of an email that joins on
  -- /from-zero. Cleared again by unsubscribing.
  add column if not exists zero_waitlist boolean not null default false,
  add column if not exists zero_waitlist_at timestamptz,
  -- The required checkbox text exactly as shown, in the page language.
  add column if not exists zero_waitlist_consent_text text,
  -- When the confirmation email went out.
  add column if not exists zero_email_sent_at timestamptz;

notify pgrst, 'reload schema';
