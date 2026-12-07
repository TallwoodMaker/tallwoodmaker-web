-- /ai: waitlist for the course "AI for Woodworkers" (opens January 2027).
-- Written by joinLaunchWaitlist in src/lib/launchWaitlist.ts.
-- Additive only: new allowed values and new columns, nothing removed.

-- 1. New lead source: an email that isn't in leads yet gets a row with it.
alter table public.leads drop constraint if exists leads_source_check;
alter table public.leads
  add constraint leads_source_check
  check (source in (
    'starter-list', 'workshop-pricing',
    'ad-build', 'ad-paid', 'ad-kitchen', 'course-waitlist',
    'ai-waitlist'
  ));

-- 2. New path: the page the form is on.
alter table public.leads drop constraint if exists leads_path_check;
alter table public.leads
  add constraint leads_path_check
  check (path in (
    'home', 'shop', 'general', 'workshop', 'start',
    'free-small-shop', 'free-first-client', 'free-kitchen-checklist', 'course',
    'ai'
  ));

alter table public.leads
  -- 3. Waitlist flag, set on every row of an email that joins on /ai (same
  -- idea as course_waitlist). Cleared again by unsubscribing.
  add column if not exists ai_waitlist boolean not null default false,
  add column if not exists ai_waitlist_at timestamptz,
  -- The required checkbox text exactly as shown, in the page language.
  -- Separate from consent_text, which is the newsletter consent.
  add column if not exists ai_waitlist_consent_text text,
  -- When the email with the 10 prompts last went out (repeat signups
  -- re-send it at most once an hour).
  add column if not exists ai_email_sent_at timestamptz;

notify pgrst, 'reload schema';
