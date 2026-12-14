-- Initial schema for Destino nas Mãos. Review and run in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.readings (
  id uuid primary key default gen_random_uuid(),
  email text,
  status text not null default 'awaiting_payment' check (status in ('awaiting_payment','paid','processing','completed','failed','expired')),
  amount_cents integer not null default 990 check (amount_cents = 990),
  asaas_checkout_id text unique,
  asaas_payment_id text unique,
  image_path text,
  report_json jsonb,
  report_text text,
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  completed_at timestamptz,
  image_delete_at timestamptz
);

alter table public.readings enable row level security;
-- No public policies are intentionally created. Access must go through trusted server routes.

create table if not exists public.asaas_webhook_events (
  id text primary key,
  event_name text not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  payload jsonb not null
);

alter table public.asaas_webhook_events enable row level security;
-- Service role only; never expose SUPABASE_SERVICE_ROLE_KEY in the browser.
