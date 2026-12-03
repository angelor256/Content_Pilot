-- ContentPilot — AI usage tracking (Phase 5)
-- Run AFTER 0003_content_studio.sql.
--
-- `usage_events` and `ai_generations` are write-protected from clients, and the app never holds the
-- service-role key. Writes therefore go through these SECURITY DEFINER functions, which check the
-- caller's role, enforce the plan quota atomically and rate-limit. Plan limits below are placeholders
-- until subscriptions arrive in Phase 8 (they will move to a plans table).

create function public.ai_plan_limit(p_plan text) returns integer
language sql immutable set search_path = '' as $$
  select case p_plan when 'free' then 30 when 'creator' then 300 when 'business' then 1000 when 'business_plus' then 3000 else 0 end
$$;

-- Usage this calendar month (UTC) for any member of the workspace.
create function public.ai_usage_summary(p_workspace uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_plan text; v_used integer;
begin
  if auth.uid() is null or not public.is_workspace_member(p_workspace) then
    raise exception 'must be a workspace member' using errcode = '42501';
  end if;
  select plan into v_plan from public.workspaces where id = p_workspace;
  select coalesce(sum(quantity), 0) into v_used from public.usage_events
    where workspace_id = p_workspace and event_type = 'ai_text' and created_at >= date_trunc('month', now());
  return jsonb_build_object('used', v_used, 'limit', public.ai_plan_limit(v_plan), 'plan', v_plan);
end $$;

-- Reserves one AI text credit BEFORE calling the provider. The workspace row lock serialises concurrent
-- requests so the quota cannot be overshot. Returns {ok:false, reason:'forbidden'|'quota'|'rate'} when refused.
create function public.reserve_ai_usage(p_workspace uuid, p_brand uuid, p_kind text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_plan text; v_used integer; v_limit integer; v_recent integer; v_id uuid;
begin
  if auth.uid() is null or not public.has_workspace_role(p_workspace, array['owner','admin','editor']::public.workspace_role[]) then
    return jsonb_build_object('ok', false, 'reason', 'forbidden');
  end if;
  if p_kind not in ('caption', 'rewrite', 'ideas') then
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

-- Gives the credit back when the provider failed (only recent AI events, only by editors of that workspace).
create function public.release_ai_usage(p_event uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.usage_events e
  where e.id = p_event and e.event_type = 'ai_text' and e.created_at > now() - interval '15 minutes'
    and auth.uid() is not null
    and public.has_workspace_role(e.workspace_id, array['owner','admin','editor']::public.workspace_role[]);
$$;

-- History of what was generated (for audit/support). Prompt and result are size-capped.
create function public.log_ai_generation(p_workspace uuid, p_brand uuid, p_type text, p_prompt text, p_result jsonb, p_model text, p_status text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not public.has_workspace_role(p_workspace, array['owner','admin','editor']::public.workspace_role[]) then
    raise exception 'must be an editor of this workspace' using errcode = '42501';
  end if;
  if p_status not in ('succeeded', 'failed') then raise exception 'invalid input: status' using errcode = '22023'; end if;
  insert into public.ai_generations (workspace_id, brand_id, generation_type, prompt, result, model, status)
  values (p_workspace, p_brand, left(p_type, 40), left(p_prompt, 4000),
          case when p_result is not null and octet_length(p_result::text) <= 50000 then p_result end,
          left(p_model, 80), p_status);
end $$;

revoke all on function public.ai_plan_limit(text), public.ai_usage_summary(uuid), public.reserve_ai_usage(uuid, uuid, text),
  public.release_ai_usage(uuid), public.log_ai_generation(uuid, uuid, text, text, jsonb, text, text) from public, anon;
grant execute on function public.ai_plan_limit(text), public.ai_usage_summary(uuid), public.reserve_ai_usage(uuid, uuid, text),
  public.release_ai_usage(uuid), public.log_ai_generation(uuid, uuid, text, text, jsonb, text, text) to authenticated;

-- Saved captions (content_items drafts): cap the text and the number of items per workspace.
alter table public.content_items add constraint content_items_caption_len check (char_length(caption) <= 5000);

create function public.enforce_content_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.content_items where workspace_id = new.workspace_id) >= 2000 then
    raise exception 'content limit reached' using errcode = '54000';
  end if;
  return new;
end $$;
create trigger content_items_limit before insert on public.content_items
  for each row execute function public.enforce_content_limit();
revoke all on function public.enforce_content_limit() from public, anon, authenticated;
