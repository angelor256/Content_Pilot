-- ContentPilot — Content Calendar & Library (Phase 7)
-- Run AFTER 0004_ai_usage.sql.

alter table public.content_items
  add column title text check (char_length(btrim(title)) between 1 and 120);

-- A scheduled or published piece must have a date.
alter table public.content_items
  add constraint content_items_dated check (status in ('draft', 'ready') or scheduled_at is not null);

-- Keep scheduling dates sane (planning only — nothing is published automatically).
alter table public.content_items
  add constraint content_items_date_range check (scheduled_at is null or scheduled_at between timestamptz '2020-01-01' and timestamptz '2100-01-01');

create index content_items_brand_idx on public.content_items (workspace_id, brand_id, scheduled_at);
