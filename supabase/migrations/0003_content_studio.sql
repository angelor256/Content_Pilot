-- ContentPilot — Content Studio (Phase 4)
-- Run AFTER 0002_brand_studio.sql. Guard-rails for the `designs` table.

alter table public.designs
  add constraint designs_format_valid check (format in ('instagram-post', 'instagram-story', 'instagram-carousel', 'facebook-post', 'custom')),
  add constraint designs_document_shape check (jsonb_typeof(document) = 'object'),
  add constraint designs_document_size check (octet_length(document::text) <= 500000),
  add constraint designs_canvas_max check (canvas_width <= 4096 and canvas_height <= 4096),
  add constraint designs_preview_len check (char_length(preview_url) <= 300);

-- Hard cap until plan quotas arrive (Phase 8): 500 designs per workspace.
create function public.enforce_design_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.designs where workspace_id = new.workspace_id) >= 500 then
    raise exception 'design limit reached' using errcode = '54000';
  end if;
  return new;
end $$;
create trigger designs_limit before insert on public.designs
  for each row execute function public.enforce_design_limit();

revoke all on function public.enforce_design_limit() from public, anon, authenticated;
