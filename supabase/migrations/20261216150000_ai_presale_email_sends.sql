-- Scheduled emails to the "AI for Woodworkers" waitlist during the founding
-- member pre-sale (src/config/aiPresaleEmails.ts, sent by
-- src/lib/aiPresaleEmails.ts from the /api/cron/presale-emails cron).
-- One row per email and person: the primary key is what makes sure nobody
-- gets the same email twice. Additive only.

create table if not exists public.ai_presale_email_sends (
  -- `id` of the email in src/config/aiPresaleEmails.ts
  email_id text not null,
  -- sha256 (hex) of the recipient's lowercased address, not the address
  -- itself, so this table holds no contact data of its own.
  recipient_hash text not null,
  sent_at timestamptz not null default now(),
  primary key (email_id, recipient_hash)
);

-- Service role only (the cron and /admin).
alter table public.ai_presale_email_sends enable row level security;
revoke all on public.ai_presale_email_sends from anon, authenticated;

notify pgrst, 'reload schema';
