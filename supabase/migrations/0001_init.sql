-- ContentPilot — initial multi-tenant schema (Phase 2)
-- Tenancy model: a workspace has members (with roles) and brands; every tenant row
-- carries workspace_id. RLS is enabled on EVERY table. Clients can never change
-- membership, plan or usage directly — those go through SECURITY DEFINER functions
-- or the server-side service role.

create type public.workspace_role as enum ('owner', 'admin', 'editor', 'viewer');

-- ─── helpers ────────────────────────────────────────────────────────────────
create function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ─── profiles ───────────────────────────────────────────────────────────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text check (char_length(full_name) <= 120),
  avatar_url text,
  preferred_language text not null default 'en' check (preferred_language in ('en', 'es')),
  created_at timestamptz not null default now()
);

-- ─── workspaces & membership ────────────────────────────────────────────────
create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 80),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  plan text not null default 'free' check (plan in ('free', 'creator', 'business', 'business_plus')),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.workspace_members (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.workspace_role not null,
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);
create index workspace_members_user_idx on public.workspace_members (user_id);

-- Role checks. SECURITY DEFINER so policies can consult membership without recursive RLS.
create function public.has_workspace_role(ws uuid, roles public.workspace_role[])
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.workspace_members m
    where m.workspace_id = ws and m.user_id = auth.uid() and m.role = any (roles)
  );
$$;

create function public.is_workspace_member(ws uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.workspace_members m
    where m.workspace_id = ws and m.user_id = auth.uid()
  );
$$;

create function public.shares_workspace_with(other uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.workspace_members a
    join public.workspace_members b on a.workspace_id = b.workspace_id
    where a.user_id = auth.uid() and b.user_id = other
  );
$$;

-- ─── brands & assets ────────────────────────────────────────────────────────
create table public.brands (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  industry text,
  description text,
  target_audience text,
  tone_of_voice jsonb not null default '[]'::jsonb,
  colors jsonb not null default '{}'::jsonb,
  typography jsonb not null default '{}'::jsonb,
  logo_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, workspace_id) -- target for composite tenant-safe FKs
);
create index brands_workspace_idx on public.brands (workspace_id);
create trigger brands_updated before update on public.brands
  for each row execute function public.set_updated_at();

create table public.brand_assets (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  brand_id uuid not null,
  asset_type text not null check (asset_type in ('logo', 'product', 'promo', 'background', 'generated', 'other')),
  file_url text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  foreign key (brand_id, workspace_id) references public.brands (id, workspace_id) on delete cascade
);
create index brand_assets_brand_idx on public.brand_assets (brand_id);
create index brand_assets_workspace_idx on public.brand_assets (workspace_id);

-- ─── campaigns, designs, content ────────────────────────────────────────────
create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  brand_id uuid not null,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  objective text,
  start_date date,
  end_date date,
  status text not null default 'draft' check (status in ('draft', 'planned', 'active', 'completed')),
  created_at timestamptz not null default now(),
  check (end_date is null or start_date is null or end_date >= start_date),
  unique (id, workspace_id),
  foreign key (brand_id, workspace_id) references public.brands (id, workspace_id) on delete cascade
);
create index campaigns_workspace_idx on public.campaigns (workspace_id, status);
create index campaigns_brand_idx on public.campaigns (brand_id);

create table public.designs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  brand_id uuid,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  format text not null,
  canvas_width integer not null check (canvas_width between 1 and 8000),
  canvas_height integer not null check (canvas_height between 1 and 8000),
  document jsonb not null,
  preview_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, workspace_id),
  foreign key (brand_id, workspace_id) references public.brands (id, workspace_id) on delete set null (brand_id)
);
create index designs_workspace_idx on public.designs (workspace_id, updated_at desc);
create index designs_brand_idx on public.designs (brand_id);
create trigger designs_updated before update on public.designs
  for each row execute function public.set_updated_at();

create table public.content_items (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  brand_id uuid not null,
  campaign_id uuid,
  design_id uuid,
  caption text,
  platform text not null check (platform in ('instagram', 'facebook')),
  status text not null default 'draft' check (status in ('draft', 'ready', 'scheduled', 'published')),
  scheduled_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (brand_id, workspace_id) references public.brands (id, workspace_id) on delete cascade,
  foreign key (campaign_id, workspace_id) references public.campaigns (id, workspace_id) on delete set null (campaign_id),
  foreign key (design_id, workspace_id) references public.designs (id, workspace_id) on delete set null (design_id)
);
create index content_items_workspace_idx on public.content_items (workspace_id, scheduled_at);
create index content_items_campaign_idx on public.content_items (campaign_id);

-- ─── AI + usage (written server-side only) ──────────────────────────────────
create table public.ai_generations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  brand_id uuid,
  generation_type text not null,
  prompt text,
  result jsonb,
  model text,
  status text not null default 'pending' check (status in ('pending', 'succeeded', 'failed')),
  created_at timestamptz not null default now(),
  foreign key (brand_id, workspace_id) references public.brands (id, workspace_id) on delete set null (brand_id)
);
create index ai_generations_workspace_idx on public.ai_generations (workspace_id, created_at desc);

create table public.usage_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  event_type text not null,
  quantity integer not null default 1 check (quantity > 0),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index usage_events_workspace_idx on public.usage_events (workspace_id, event_type, created_at desc);

-- ─── signup → profile ───────────────────────────────────────────────────────
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare lang text := coalesce(new.raw_user_meta_data ->> 'preferred_language', 'en');
begin
  insert into public.profiles (id, full_name, preferred_language)
  values (
    new.id,
    nullif(left(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), 120), ''),
    case when lang in ('en', 'es') then lang else 'en' end
  );
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ─── create_workspace(): the ONLY way a client creates a workspace ───────────
-- Atomically creates the workspace and makes the caller its owner, so a client can
-- never insert itself into someone else's workspace or pick its own plan.
create function public.create_workspace(p_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  clean text := btrim(coalesce(p_name, ''));
  base text;
  ws_id uuid;
begin
  if uid is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  if char_length(clean) not between 1 and 80 then
    raise exception 'workspace name must be 1-80 characters' using errcode = '22023';
  end if;
  if (select count(*) from public.workspace_members where user_id = uid and role = 'owner') >= 5 then
    raise exception 'workspace limit reached' using errcode = '54000';
  end if;

  base := regexp_replace(lower(clean), '[^a-z0-9]+', '-', 'g');
  base := btrim(base, '-');
  if base = '' then base := 'workspace'; end if;

  insert into public.workspaces (name, slug, created_by)
  values (clean, left(base, 40) || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 6), uid)
  returning id into ws_id;

  insert into public.workspace_members (workspace_id, user_id, role) values (ws_id, uid, 'owner');
  return ws_id;
end $$;

-- ─── privileges: deny by default, grant narrowly ────────────────────────────
revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;

grant select on public.profiles, public.workspaces, public.workspace_members,
  public.brands, public.brand_assets, public.campaigns, public.designs,
  public.content_items, public.ai_generations, public.usage_events to authenticated;

grant update (full_name, avatar_url, preferred_language) on public.profiles to authenticated;
grant update (name) on public.workspaces to authenticated; -- plan & slug are NOT client-editable
grant insert, update, delete on public.brands, public.brand_assets, public.campaigns,
  public.designs, public.content_items to authenticated;

grant execute on function public.has_workspace_role(uuid, public.workspace_role[]),
  public.is_workspace_member(uuid), public.shares_workspace_with(uuid),
  public.create_workspace(text) to authenticated;

-- ─── Row Level Security ─────────────────────────────────────────────────────
alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.brands enable row level security;
alter table public.brand_assets enable row level security;
alter table public.campaigns enable row level security;
alter table public.designs enable row level security;
alter table public.content_items enable row level security;
alter table public.ai_generations enable row level security;
alter table public.usage_events enable row level security;

create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.shares_workspace_with(id));
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy workspaces_select on public.workspaces for select to authenticated
  using (public.is_workspace_member(id));
create policy workspaces_update on public.workspaces for update to authenticated
  using (public.has_workspace_role(id, array['owner', 'admin']::public.workspace_role[]))
  with check (public.has_workspace_role(id, array['owner', 'admin']::public.workspace_role[]));

-- Membership is read-only for clients in Phase 2 (invites arrive with collaboration).
create policy members_select on public.workspace_members for select to authenticated
  using (public.is_workspace_member(workspace_id));

-- Tenant data: members read; owner/admin/editor write.
do $$
declare t text;
begin
  foreach t in array array['brands', 'brand_assets', 'campaigns', 'designs', 'content_items'] loop
    execute format($f$create policy %1$s_select on public.%1$s for select to authenticated
      using (public.is_workspace_member(workspace_id))$f$, t);
    execute format($f$create policy %1$s_insert on public.%1$s for insert to authenticated
      with check (public.has_workspace_role(workspace_id, array['owner','admin','editor']::public.workspace_role[]))$f$, t);
    execute format($f$create policy %1$s_update on public.%1$s for update to authenticated
      using (public.has_workspace_role(workspace_id, array['owner','admin','editor']::public.workspace_role[]))
      with check (public.has_workspace_role(workspace_id, array['owner','admin','editor']::public.workspace_role[]))$f$, t);
    execute format($f$create policy %1$s_delete on public.%1$s for delete to authenticated
      using (public.has_workspace_role(workspace_id, array['owner','admin','editor']::public.workspace_role[]))$f$, t);
  end loop;
end $$;

-- AI generations & usage: members can read; only the server (service role) writes.
create policy ai_generations_select on public.ai_generations for select to authenticated
  using (public.is_workspace_member(workspace_id));
create policy usage_events_select on public.usage_events for select to authenticated
  using (public.is_workspace_member(workspace_id));
