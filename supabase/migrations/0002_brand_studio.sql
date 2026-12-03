-- ContentPilot — Brand Studio (Phase 3)
-- Run AFTER 0001_init.sql. Adds brand fields, limits, and the private Storage bucket.

-- ─── brand fields & validation ──────────────────────────────────────────────
alter table public.brands
  add column tagline text check (char_length(tagline) <= 120),
  add column website text check (char_length(website) <= 200),
  add column social_links jsonb not null default '{}'::jsonb,
  add column products_services text check (char_length(products_services) <= 1000),
  add column visual_style text check (visual_style in ('minimal', 'warm', 'bold', 'playful', 'luxury', 'natural')),
  add column voice_notes text check (char_length(voice_notes) <= 500);

alter table public.brands
  add constraint brands_description_len check (char_length(description) <= 1000),
  add constraint brands_audience_len check (char_length(target_audience) <= 500),
  add constraint brands_industry_valid check (industry is null or industry in
    ('beauty','restaurant','fitness','retail','real_estate','professional','education','hospitality','ecommerce','other')),
  add constraint brands_voice_shape check (jsonb_typeof(tone_of_voice) = 'array' and jsonb_array_length(tone_of_voice) <= 4),
  add constraint brands_colors_shape check (jsonb_typeof(colors) = 'object'),
  add constraint brands_typography_shape check (jsonb_typeof(typography) = 'object'),
  add constraint brands_social_shape check (jsonb_typeof(social_links) = 'object'),
  add constraint brands_logo_len check (char_length(logo_url) <= 300);

alter table public.brand_assets
  add constraint brand_assets_path_len check (char_length(file_url) <= 300);

-- Hard caps until plan-based quotas arrive (Phase 8): 5 brands per workspace, 100 assets per brand.
create function public.enforce_brand_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.brands where workspace_id = new.workspace_id) >= 5 then
    raise exception 'brand limit reached' using errcode = '54000';
  end if;
  return new;
end $$;
create trigger brands_limit before insert on public.brands
  for each row execute function public.enforce_brand_limit();

create function public.enforce_asset_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.brand_assets where brand_id = new.brand_id) >= 100 then
    raise exception 'asset limit reached' using errcode = '54000';
  end if;
  return new;
end $$;
create trigger brand_assets_limit before insert on public.brand_assets
  for each row execute function public.enforce_asset_limit();

revoke all on function public.enforce_brand_limit(), public.enforce_asset_limit() from public, anon, authenticated;

-- Deleting a brand is destructive: owners/admins only (editors can still create & edit).
drop policy brands_delete on public.brands;
create policy brands_delete on public.brands for delete to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin']::public.workspace_role[]));

-- ─── Storage: private bucket, paths are <workspace_id>/<brand_id>/<file> ────
create function public.path_workspace_id(object_name text) returns uuid
language sql immutable set search_path = '' as $$
  select case
    when object_name ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/'
    then split_part(object_name, '/', 1)::uuid
  end;
$$;
grant execute on function public.path_workspace_id(text) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('brand-assets', 'brand-assets', false, 5242880, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy brand_assets_storage_read on storage.objects for select to authenticated
  using (bucket_id = 'brand-assets' and public.is_workspace_member(public.path_workspace_id(name)));

create policy brand_assets_storage_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'brand-assets'
    and name ~* '^[0-9a-f-]{36}/[0-9a-f-]{36}/[a-z0-9-]+\.(png|jpg|webp)$'
    and public.has_workspace_role(public.path_workspace_id(name), array['owner', 'admin', 'editor']::public.workspace_role[])
  );

create policy brand_assets_storage_delete on storage.objects for delete to authenticated
  using (
    bucket_id = 'brand-assets'
    and public.has_workspace_role(public.path_workspace_id(name), array['owner', 'admin', 'editor']::public.workspace_role[])
  );
