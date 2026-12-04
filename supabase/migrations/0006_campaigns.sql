-- ContentPilot — Campaign Planner (Phase 6)
-- Run AFTER 0005_calendar.sql.

alter table public.campaigns
  add column idea text check (char_length(idea) <= 1000),
  add column audience text check (char_length(audience) <= 300),
  add column platforms text[] not null default '{instagram}'
    check (platforms <@ array['instagram', 'facebook']::text[] and cardinality(platforms) between 1 and 2);

alter table public.campaigns
  add constraint campaigns_objective_valid check (objective is null or objective in
    ('Brand awareness', 'Sales', 'Engagement', 'Product launch', 'Seasonal promotion', 'Lead generation', 'Customer retention')),
  add constraint campaigns_max_length check (end_date is null or start_date is null or end_date - start_date <= 120);

-- Temporary caps until plans arrive in Phase 8: 50 campaigns per workspace, 120 pieces per campaign.
create function public.enforce_campaign_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.campaigns where workspace_id = new.workspace_id) >= 50 then
    raise exception 'campaign limit reached' using errcode = '54000';
  end if;
  return new;
end $$;
create trigger campaigns_limit before insert on public.campaigns
  for each row execute function public.enforce_campaign_limit();

create function public.enforce_campaign_pieces_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.campaign_id is not null and (select count(*) from public.content_items where campaign_id = new.campaign_id) >= 120 then
    raise exception 'campaign pieces limit reached' using errcode = '54000';
  end if;
  return new;
end $$;
create trigger content_items_campaign_limit before insert on public.content_items
  for each row execute function public.enforce_campaign_pieces_limit();
revoke all on function public.enforce_campaign_limit(), public.enforce_campaign_pieces_limit() from public, anon, authenticated;

-- AI campaign plans consume one text credit like any other generation: allow the new kind.
create or replace function public.reserve_ai_usage(p_workspace uuid, p_brand uuid, p_kind text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_plan text; v_used integer; v_limit integer; v_recent integer; v_id uuid;
begin
  if auth.uid() is null or not public.has_workspace_role(p_workspace, array['owner','admin','editor']::public.workspace_role[]) then
    return jsonb_build_object('ok', false, 'reason', 'forbidden');
  end if;
  if p_kind not in ('caption', 'rewrite', 'ideas', 'campaign') then
    raise exception 'invalid input: kind' using errcode = '22023';
  end if;
  if p_brand is not null and not exists (select 1 from public.brands where id = p_brand and workspace_id = p_workspace) then
    raise exception 'invalid input: brand' using errcode = '22023';
  end if;

  select plan into v_plan from public.workspaces where id = p_workspace for update;
  v_limit := public.ai_plan_limit(v_plan);
  select coalesce(sum(quantity), 0) into v_used from public.usage_events
    where workspace_id = p_workspace and event_type = 'ai_text' and created_at >= date_trunc('month', now());
  if v_used >= v_limit then
    return jsonb_build_object('ok', false, 'reason', 'quota', 'used', v_used, 'limit', v_limit);
  end if;
  select count(*) into v_recent from public.usage_events
    where workspace_id = p_workspace and event_type = 'ai_text' and created_at > now() - interval '1 minute';
  if v_recent >= 10 then
    return jsonb_build_object('ok', false, 'reason', 'rate', 'used', v_used, 'limit', v_limit);
  end if;

  insert into public.usage_events (workspace_id, event_type, metadata)
    values (p_workspace, 'ai_text', jsonb_build_object('kind', p_kind, 'brand_id', p_brand, 'user_id', auth.uid()))
    returning id into v_id;
  return jsonb_build_object('ok', true, 'event_id', v_id, 'used', v_used + 1, 'limit', v_limit);
end $$;
