-- AI Toolkit for Woodworkers (€19, sold on /ai/thanks).
-- Written by fulfillToolkitOrder in src/lib/toolkitOrder.ts.
-- Additive only: one new allowed value and new columns, nothing removed.

-- 1. A buyer who isn't in leads yet gets a row with this source.
alter table public.leads drop constraint if exists leads_source_check;
alter table public.leads
  add constraint leads_source_check
  check (source in (
    'starter-list', 'workshop-pricing',
    'ad-build', 'ad-paid', 'ad-kitchen', 'course-waitlist',
    'ai-waitlist', 'ai-toolkit'
  ));

alter table public.leads
  -- 2. The buyer's latest toolkit purchase: when, the single-use Stripe
  -- promotion code that takes the €19 off the course, and the Stripe
  -- Checkout Session (also the "this order is handled" marker).
  add column if not exists ai_toolkit_purchased_at timestamptz,
  add column if not exists ai_toolkit_promo_code text,
  add column if not exists ai_toolkit_session_id text;

create index if not exists leads_ai_toolkit_session_id_idx
  on public.leads (ai_toolkit_session_id)
  where ai_toolkit_session_id is not null;

notify pgrst, 'reload schema';
