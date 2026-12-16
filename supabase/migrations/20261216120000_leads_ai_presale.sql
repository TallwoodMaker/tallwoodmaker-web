-- Founding member pre-sale of "AI for Woodworkers" (€97, sold on /ai).
-- Written by fulfillPresaleOrder in src/lib/presaleOrder.ts; counted by
-- countAiPresaleOrders in src/lib/aiPresale.ts (places left on /ai).
-- Additive only: one new allowed value and new columns, nothing removed.

-- 1. A buyer who isn't in leads yet gets a row with this source.
alter table public.leads drop constraint if exists leads_source_check;
alter table public.leads
  add constraint leads_source_check
  check (source in (
    'starter-list', 'workshop-pricing',
    'ad-build', 'ad-paid', 'ad-kitchen', 'course-waitlist',
    'ai-waitlist', 'ai-toolkit', 'zero-waitlist', 'ai-presale'
  ));

alter table public.leads
  -- 2. The buyer's founding order: the flag, when it was paid, and the
  -- Stripe Checkout Session (also the "this order is handled" marker).
  -- Set on every row of the buyer's email.
  add column if not exists ai_presale boolean not null default false,
  add column if not exists ai_presale_at timestamptz,
  add column if not exists ai_presale_session text;

create index if not exists leads_ai_presale_session_idx
  on public.leads (ai_presale_session)
  where ai_presale_session is not null;

notify pgrst, 'reload schema';
