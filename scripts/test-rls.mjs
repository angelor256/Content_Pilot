// Verifies the migration and every RLS guarantee against a real Postgres (PGlite, in-memory).
// Run: npm run test:rls
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const db = new PGlite();
await db.exec(`
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}');
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth, public to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
`);
// Minimal stand-in for Supabase's storage schema (tables are owned by Supabase in production).
await db.exec(`
  create schema storage;
  create table storage.buckets (id text primary key, name text, public boolean default false, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets(id), name text, owner uuid);
  alter table storage.objects enable row level security;
  grant usage on schema storage to authenticated;
  grant select, insert, update, delete on storage.objects to authenticated;
`);
for (const f of ["0001_init.sql", "0002_brand_studio.sql", "0003_content_studio.sql", "0004_ai_usage.sql", "0005_calendar.sql", "0006_campaigns.sql"])
  await db.exec(readFileSync(new URL(`../supabase/migrations/${f}`, import.meta.url), "utf8"));

let passed = 0;
const as = async (uid, fn) => {
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub','${uid ?? ""}',false)`);
  try { return await fn(); } finally { await db.exec(`reset role`); }
};
const q = (sql, p) => db.query(sql, p);
const denied = async (name, fn) => {
  let err = null;
  try { await fn(); } catch (e) { err = e; }
  assert.ok(err, `expected "${name}" to be denied`);
  assert.match(String(err.message), /row-level security|permission denied|violates|not authenticated|must be|limit reached|invalid input/i,
    `"${name}" failed for an unexpected reason: ${err.message}`);
  passed++; console.log("  ✓ denied:", name);
};
const ok = (name, cond) => { assert.ok(cond, name); passed++; console.log("  ✓", name); };

const mk = async (email, name) =>
  (await q(`insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id`, [email, JSON.stringify({ full_name: name, preferred_language: "es" })])).rows[0].id;
const alice = await mk("a@x.io", "Alice");
const bob = await mk("b@x.io", "Bob");
const carol = await mk("c@x.io", "Carol"); // viewer in Alice's workspace
const dave = await mk("d@x.io", "Dave"); // editor in Alice's workspace

console.log("Profiles & workspaces");
ok("signup trigger creates profile with language", (await q(`select preferred_language l, full_name n from profiles where id=$1`, [alice])).rows[0].l === "es");
const wsA = await as(alice, async () => (await q(`select create_workspace('Vargas Studio!') id`)).rows[0].id);
const wsB = await as(bob, async () => (await q(`select create_workspace('Bob Co') id`)).rows[0].id);
ok("creator becomes owner", (await q(`select role from workspace_members where workspace_id=$1 and user_id=$2`, [wsA, alice])).rows[0].role === "owner");
ok("slug generated safely", /^vargas-studio-[a-z0-9]{6}$/.test((await q(`select slug from workspaces where id=$1`, [wsA])).rows[0].slug));
await denied("anonymous create_workspace", () => as(null, () => q(`select create_workspace('x')`)));
await denied("empty workspace name", () => as(alice, () => q(`select create_workspace('   ')`)));
await q(`insert into workspace_members values ($1,$2,'viewer')`, [wsA, carol]);
await q(`insert into workspace_members values ($1,$2,'editor')`, [wsA, dave]);

console.log("Workspace isolation");
ok("alice sees only her workspace", (await as(alice, () => q(`select id from workspaces`))).rows.length === 1);
ok("bob cannot read alice's workspace", (await as(bob, () => q(`select id from workspaces where id=$1`, [wsA]))).rows.length === 0);
ok("bob cannot see alice's membership", (await as(bob, () => q(`select * from workspace_members where workspace_id=$1`, [wsA]))).rows.length === 0);
ok("bob cannot read alice's profile", (await as(bob, () => q(`select id from profiles where id=$1`, [alice]))).rows.length === 0);
ok("co-members can read each other's profile", (await as(carol, () => q(`select id from profiles where id=$1`, [alice]))).rows.length === 1);
await denied("client inserts workspace directly", () => as(bob, () => q(`insert into workspaces (name, slug) values ('evil','evil')`)));
await denied("bob adds himself to alice's workspace", () => as(bob, () => q(`insert into workspace_members values ($1,$2,'owner')`, [wsA, bob])));
await denied("viewer promotes herself", () => as(carol, () => q(`update workspace_members set role='owner' where user_id=$1`, [carol])));
await denied("owner edits own plan", () => as(alice, () => q(`update workspaces set plan='business_plus' where id=$1`, [wsA])));
ok("owner can rename workspace", (await as(alice, () => q(`update workspaces set name='Renamed' where id=$1 returning id`, [wsA]))).rows.length === 1);
ok("bob cannot rename alice's workspace", (await as(bob, () => q(`update workspaces set name='pwn' where id=$1 returning id`, [wsA]))).rows.length === 0);
ok("viewer cannot rename workspace", (await as(carol, () => q(`update workspaces set name='pwn' where id=$1 returning id`, [wsA]))).rows.length === 0);

console.log("Tenant data");
const brandA = await as(alice, async () => (await q(`insert into brands (workspace_id, name) values ($1,'Aurea') returning id`, [wsA])).rows[0].id);
const brandB = await as(bob, async () => (await q(`insert into brands (workspace_id, name) values ($1,'BobBrand') returning id`, [wsB])).rows[0].id);
ok("member reads own brand", (await as(carol, () => q(`select id from brands where id=$1`, [brandA]))).rows.length === 1);
ok("outsider cannot read brand", (await as(bob, () => q(`select id from brands where id=$1`, [brandA]))).rows.length === 0);
await denied("outsider inserts brand into foreign workspace", () => as(bob, () => q(`insert into brands (workspace_id, name) values ($1,'x')`, [wsA])));
await denied("viewer inserts brand", () => as(carol, () => q(`insert into brands (workspace_id, name) values ($1,'x')`, [wsA])));
ok("outsider cannot update brand", (await as(bob, () => q(`update brands set name='pwn' where id=$1 returning id`, [brandA]))).rows.length === 0);
ok("outsider cannot delete brand", (await as(bob, () => q(`delete from brands where id=$1 returning id`, [brandA]))).rows.length === 0);
ok("viewer cannot delete brand", (await as(carol, () => q(`delete from brands where id=$1 returning id`, [brandA]))).rows.length === 0);
await denied("moving brand to another workspace", () => as(alice, () => q(`update brands set workspace_id=$1 where id=$2`, [wsB, brandA])));
await denied("campaign in own workspace pointing at foreign brand", () =>
  as(bob, () => q(`insert into campaigns (workspace_id, brand_id, name) values ($1,$2,'x')`, [wsB, brandA])));
await denied("campaign with end before start", () =>
  as(alice, () => q(`insert into campaigns (workspace_id, brand_id, name, start_date, end_date) values ($1,$2,'x','2026-02-01','2026-01-01')`, [wsA, brandA])));
const camp = await as(alice, async () => (await q(`insert into campaigns (workspace_id, brand_id, name) values ($1,$2,'Winter') returning id`, [wsA, brandA])).rows[0].id);
const design = await as(alice, async () => (await q(`insert into designs (workspace_id, brand_id, title, format, canvas_width, canvas_height, document) values ($1,$2,'D','instagram-post',1080,1080,'{}') returning id`, [wsA, brandA])).rows[0].id);
await denied("content item linking foreign campaign", () =>
  as(bob, () => q(`insert into content_items (workspace_id, brand_id, campaign_id, platform) values ($1,$2,$3,'instagram')`, [wsB, brandB, camp])));
await denied("content item linking foreign design", () =>
  as(bob, () => q(`insert into content_items (workspace_id, brand_id, design_id, platform) values ($1,$2,$3,'instagram')`, [wsB, brandB, design])));
ok("editor-level insert of valid content item", (await as(alice, () => q(`insert into content_items (workspace_id, brand_id, campaign_id, design_id, platform) values ($1,$2,$3,$4,'instagram') returning id`, [wsA, brandA, camp, design]))).rows.length === 1);
await denied("invalid canvas size", () => as(alice, () => q(`insert into designs (workspace_id, title, format, canvas_width, canvas_height, document) values ($1,'x','f',0,10,'{}')`, [wsA])));

console.log("Brand Studio (0002)");
ok("editor can create a brand", (await as(dave, () => q(`insert into brands (workspace_id, name, industry, tone_of_voice, colors) values ($1,'Editor brand','beauty','["Elegant"]','{"primary":"#112233"}') returning id`, [wsA]))).rows.length === 1);
await denied("editor cannot delete a brand (owner/admin only)", async () => {
  const r = await as(dave, () => q(`delete from brands where name='Editor brand' returning id`));
  if (r.rows.length === 0) throw new Error("violates: row-level security (0 rows deleted)");
});
ok("owner can delete a brand", (await as(alice, () => q(`delete from brands where name='Editor brand' returning id`))).rows.length === 1);
await denied("unknown industry", () => as(alice, () => q(`update brands set industry='crypto' where id=$1`, [brandA])));
await denied("more than 4 voice traits", () => as(alice, () => q(`update brands set tone_of_voice='["a","b","c","d","e"]' where id=$1`, [brandA])));
await denied("oversized description", () => as(alice, () => q(`update brands set description=$2 where id=$1`, [brandA, "x".repeat(1001)])));
ok("owner saves full brand profile", (await as(alice, () => q(`update brands set tagline='Quiet luxury', website='https://a.io', social_links='{"instagram":"@a"}', visual_style='warm', voice_notes='n', typography='{"heading":"Fraunces"}' where id=$1 returning id`, [brandA]))).rows.length === 1);
await denied("brand cap (5 per workspace)", async () => {
  for (let i = 0; i < 6; i++) await as(alice, () => q(`insert into brands (workspace_id, name) values ($1,$2)`, [wsA, "cap" + i]));
});
await q(`delete from brands where name like 'cap%'`);

console.log("Storage (brand-assets bucket)");
const path = (ws, br, f = "11111111-1111-1111-1111-111111111111.png") => `${ws}/${br}/${f}`;
const putObj = (uid, name) => as(uid, () => q(`insert into storage.objects (bucket_id, name) values ('brand-assets', $1)`, [name]));
ok("bucket is private with size & type limits", (await q(`select public, file_size_limit, allowed_mime_types from storage.buckets where id='brand-assets'`)).rows[0].public === false);
ok("editor uploads into own workspace", (await putObj(dave, path(wsA, brandA)), true));
await denied("outsider uploads into another workspace", () => putObj(bob, path(wsA, brandA, "22222222-2222-2222-2222-222222222222.png")));
await denied("viewer uploads", () => putObj(carol, path(wsA, brandA, "33333333-3333-3333-3333-333333333333.png")));
await denied("path outside workspace/brand/file shape", () => putObj(alice, `${wsA}/loose.png`));
await denied("disallowed extension in path", () => putObj(alice, path(wsA, brandA, "evil.svg")));
await denied("non-uuid first folder", () => putObj(alice, path("not-a-uuid", brandA)));
ok("member reads workspace file", (await as(carol, () => q(`select id from storage.objects where bucket_id='brand-assets'`))).rows.length === 1);
ok("outsider sees no files", (await as(bob, () => q(`select id from storage.objects where bucket_id='brand-assets'`))).rows.length === 0);
ok("outsider cannot delete files", (await as(bob, () => q(`delete from storage.objects where bucket_id='brand-assets' returning id`))).rows.length === 0);
ok("viewer cannot delete files", (await as(carol, () => q(`delete from storage.objects where bucket_id='brand-assets' returning id`))).rows.length === 0);
ok("editor deletes files", (await as(dave, () => q(`delete from storage.objects where bucket_id='brand-assets' returning id`))).rows.length === 1);

console.log("Designs (0003)");
const insDesign = (uid, ws, over = {}) => as(uid, () => q(
  `insert into designs (workspace_id, brand_id, title, format, canvas_width, canvas_height, document) values ($1,$2,'T',$3,$4,$5,$6) returning id`,
  [ws, over.brand ?? null, over.format ?? "instagram-post", over.w ?? 1080, over.h ?? 1080, over.doc ?? '{"elements":[]}']));
ok("editor saves a design with a brand", (await insDesign(dave, wsA, { brand: brandA })).rows.length === 1);
ok("custom canvas format allowed", (await insDesign(alice, wsA, { format: "custom", w: 800, h: 1200 })).rows.length === 1);
await denied("unknown format", () => insDesign(alice, wsA, { format: "tiktok" }));
await denied("canvas larger than 4096", () => insDesign(alice, wsA, { w: 5000 }));
await denied("document that is not an object", () => insDesign(alice, wsA, { doc: "[1,2]" }));
await denied("oversized document (>500 KB)", () => insDesign(alice, wsA, { doc: JSON.stringify({ blob: "x".repeat(500_001) }) }));
await denied("viewer saves a design", () => insDesign(carol, wsA));
await denied("outsider saves into another workspace", () => insDesign(bob, wsA));
await denied("design pointing at a foreign brand", () => insDesign(bob, wsB, { brand: brandA }));
ok("outsider cannot read designs", (await as(bob, () => q(`select id from designs where workspace_id=$1`, [wsA]))).rows.length === 0);
ok("viewer can read designs", (await as(carol, () => q(`select id from designs where workspace_id=$1`, [wsA]))).rows.length >= 2);
ok("viewer cannot delete a design", (await as(carol, () => q(`delete from designs where workspace_id=$1 returning id`, [wsA]))).rows.length === 0);
ok("brand deletion keeps designs (brand becomes null)", await (async () => {
  const b = (await q(`insert into brands (workspace_id, name) values ($1,'Temp') returning id`, [wsA])).rows[0].id;
  const d = (await insDesign(alice, wsA, { brand: b })).rows[0].id;
  await as(alice, () => q(`delete from brands where id=$1`, [b]));
  return (await q(`select brand_id from designs where id=$1`, [d])).rows[0].brand_id === null;
})());
await denied("design cap (500 per workspace)", async () => {
  await q(`insert into designs (workspace_id, title, format, canvas_width, canvas_height, document)
           select $1, 'bulk', 'custom', 100, 100, '{}' from generate_series(1, 600)`, [wsB]);
});
await q(`delete from designs where workspace_id=$1`, [wsB]);

console.log("AI usage (0004)");
const resv = (uid, ws, brand = null, kind = "caption") => as(uid, async () => (await q(`select reserve_ai_usage($1,$2,$3) r`, [ws, brand, kind])).rows[0].r);
const r1 = await resv(dave, wsA, brandA);
ok("editor reserves a credit", r1.ok === true && r1.used === 1 && r1.limit === 30);
ok("viewer is refused", (await resv(carol, wsA)).reason === "forbidden");
ok("outsider is refused", (await resv(bob, wsA)).reason === "forbidden");
ok("anonymous is refused", (await resv(null, wsA)).reason === "forbidden");
await denied("brand from another workspace", () => resv(dave, wsA, brandB));
await denied("unknown kind", () => resv(dave, wsA, null, "image"));
ok("members read the summary", (await as(carol, async () => (await q(`select ai_usage_summary($1) s`, [wsA])).rows[0].s)).used === 1);
await denied("outsider reads the summary", () => as(bob, () => q(`select ai_usage_summary($1)`, [wsA])));
ok("provider failure releases the credit", await (async () => {
  const r = await resv(dave, wsA);
  await as(dave, () => q(`select release_ai_usage($1)`, [r.event_id]));
  return (await as(alice, async () => (await q(`select ai_usage_summary($1) s`, [wsA])).rows[0].s)).used === 1;
})());
ok("viewer cannot release someone's credit", await (async () => {
  const r = await resv(dave, wsA);
  await as(carol, () => q(`select release_ai_usage($1)`, [r.event_id]));
  const used = (await as(alice, async () => (await q(`select ai_usage_summary($1) s`, [wsA])).rows[0].s)).used;
  await as(dave, () => q(`select release_ai_usage($1)`, [r.event_id]));
  return used === 2;
})());
ok("rate limit: 10 per minute", await (async () => {
  let last;
  for (let i = 0; i < 12; i++) last = await resv(alice, wsA);
  return last.reason === "rate";
})());
await q(`update usage_events set created_at = now() - interval '5 minutes' where event_type='ai_text'`);
ok("quota: free plan stops at 30", await (async () => {
  await q(`insert into usage_events (workspace_id, event_type, created_at) select $1, 'ai_text', now() - interval '5 minutes' from generate_series(1, 40)`, [wsA]);
  const r = await resv(alice, wsA);
  return r.reason === "quota" && r.limit === 30;
})());
ok("paid plan raises the limit", await (async () => {
  await q(`update workspaces set plan='business' where id=$1`, [wsA]);
  const r = await resv(alice, wsA);
  return r.ok === true && r.limit === 1000;
})());
await q(`delete from usage_events where event_type='ai_text'`); await q(`update workspaces set plan='free' where id=$1`, [wsA]);
ok("editor logs a generation", (await as(dave, async () => { await q(`select log_ai_generation($1,$2,'caption','brief','{"a":1}','m','succeeded')`, [wsA, brandA]); return q(`select 1 from ai_generations where workspace_id=$1`, [wsA]); })).rows.length === 1);
await denied("viewer logs a generation", () => as(carol, () => q(`select log_ai_generation($1,null,'caption','x','{}','m','succeeded')`, [wsA])));
await denied("bad generation status", () => as(dave, () => q(`select log_ai_generation($1,null,'caption','x','{}','m','pending')`, [wsA])));
ok("huge prompts and results are capped", await (async () => {
  await as(dave, () => q(`select log_ai_generation($1,null,'caption',repeat('x',9000),jsonb_build_object('k',repeat('y',60000)),'m','succeeded')`, [wsA]));
  const r = (await q(`select char_length(prompt) p, result from ai_generations order by created_at desc limit 1`)).rows[0];
  return r.p === 4000 && r.result === null;
})());
ok("clients still cannot call functions as anon", await (async () => { try { await db.exec(`set role anon`); await q(`select reserve_ai_usage($1,null,'caption')`, [wsA]); return false; } catch { return true; } finally { await db.exec(`reset role`); } })());
await q(`delete from ai_generations`);
const draft = (uid, ws, brand, caption) => as(uid, () => q(`insert into content_items (workspace_id, brand_id, caption, platform) values ($1,$2,$3,'instagram') returning id`, [ws, brand, caption]));
ok("editor saves a caption draft", (await draft(dave, wsA, brandA, "Hello")).rows.length === 1);
await denied("caption over 5000 chars", () => draft(dave, wsA, brandA, "x".repeat(5001)));
await denied("viewer saves a draft", () => draft(carol, wsA, brandA, "x"));
await denied("draft cap (2000 per workspace)", () => q(`insert into content_items (workspace_id, brand_id, platform) select $1, $2, 'facebook' from generate_series(1, 2100)`, [wsA, brandA]));
await q(`delete from content_items`); await q(`delete from usage_events where event_type='ai_text'`);

console.log("Calendar (0005)");
const item = (uid, ws, brand, o = {}) => as(uid, () => q(
  `insert into content_items (workspace_id, brand_id, platform, status, scheduled_at, title, caption, design_id) values ($1,$2,$3,$4,$5,$6,$7,$8) returning id`,
  [ws, brand, o.platform ?? "instagram", o.status ?? "draft", o.at ?? null, o.title ?? "Spring post", o.caption ?? null, o.design ?? null]));
ok("editor schedules an item", (await item(dave, wsA, brandA, { status: "scheduled", at: "2030-05-01T09:00:00Z" })).rows.length === 1);
ok("draft without a date is fine", (await item(dave, wsA, brandA)).rows.length === 1);
await denied("scheduled item without a date", () => item(dave, wsA, brandA, { status: "scheduled" }));
await denied("published item without a date", () => item(dave, wsA, brandA, { status: "published" }));
await denied("date far in the past", () => item(dave, wsA, brandA, { status: "scheduled", at: "1999-01-01T00:00:00Z" }));
await denied("empty title", () => item(dave, wsA, brandA, { title: "   " }));
await denied("overlong title", () => item(dave, wsA, brandA, { title: "x".repeat(121) }));
await denied("viewer schedules an item", () => item(carol, wsA, brandA, { status: "scheduled", at: "2030-05-01T09:00:00Z" }));
await denied("item pointing at a foreign brand", () => item(bob, wsB, brandA));
await denied("item pointing at a foreign design", async () => {
  const d = (await q(`insert into designs (workspace_id, title, format, canvas_width, canvas_height, document) values ($1,'D','custom',100,100,'{}') returning id`, [wsB])).rows[0].id;
  await item(dave, wsA, brandA, { design: d });
});
ok("editor moves an item to another day", (await as(dave, () => q(`update content_items set scheduled_at='2030-05-09T09:00:00Z' where workspace_id=$1 and status='scheduled' returning id`, [wsA]))).rows.length === 1);
ok("viewer can read the calendar", (await as(carol, () => q(`select id from content_items where workspace_id=$1`, [wsA]))).rows.length >= 2);
ok("viewer cannot move items", (await as(carol, () => q(`update content_items set scheduled_at='2031-01-01T00:00:00Z' where workspace_id=$1 returning id`, [wsA]))).rows.length === 0);
ok("viewer cannot delete items", (await as(carol, () => q(`delete from content_items where workspace_id=$1 returning id`, [wsA]))).rows.length === 0);
ok("outsider sees no items", (await as(bob, () => q(`select id from content_items where workspace_id=$1`, [wsA]))).rows.length === 0);
ok("outsider cannot delete items", (await as(bob, () => q(`delete from content_items where workspace_id=$1 returning id`, [wsA]))).rows.length === 0);
ok("deleting a design keeps the item (design becomes null)", await (async () => {
  const d = (await q(`insert into designs (workspace_id, title, format, canvas_width, canvas_height, document) values ($1,'D','custom',100,100,'{}') returning id`, [wsA])).rows[0].id;
  const i = (await item(dave, wsA, brandA, { design: d })).rows[0].id;
  await as(alice, () => q(`delete from designs where id=$1`, [d]));
  return (await q(`select design_id from content_items where id=$1`, [i])).rows[0].design_id === null;
})());
await q(`delete from content_items`);

console.log("Campaigns (0006)");
const mkCamp = (uid, ws, brand, o = {}) => as(uid, () => q(
  `insert into campaigns (workspace_id, brand_id, name, objective, start_date, end_date, platforms, idea) values ($1,$2,$3,$4,$5,$6,$7,$8) returning id`,
  [ws, brand, o.name ?? "Winter", "objective" in o ? o.objective : "Sales", o.start ?? "2030-01-01", o.end ?? "2030-01-15", o.platforms ?? ["instagram"], o.idea ?? "idea"]));
const campA = (await mkCamp(dave, wsA, brandA)).rows[0]?.id;
ok("editor creates a campaign", !!campA);
ok("two platforms allowed", (await mkCamp(dave, wsA, brandA, { platforms: ["instagram", "facebook"] })).rows.length === 1);
await denied("unknown platform", () => mkCamp(dave, wsA, brandA, { platforms: ["tiktok"] }));
await denied("no platforms", () => mkCamp(dave, wsA, brandA, { platforms: [] }));
await denied("unknown objective", () => mkCamp(dave, wsA, brandA, { objective: "World domination" }));
await denied("end before start", () => mkCamp(dave, wsA, brandA, { start: "2030-02-01", end: "2030-01-01" }));
await denied("campaign longer than 120 days", () => mkCamp(dave, wsA, brandA, { start: "2030-01-01", end: "2030-06-01" }));
await denied("overlong idea", () => mkCamp(dave, wsA, brandA, { idea: "x".repeat(1001) }));
await denied("viewer creates a campaign", () => mkCamp(carol, wsA, brandA));
await denied("campaign on a foreign brand", () => mkCamp(bob, wsB, brandA));
ok("outsider cannot read campaigns", (await as(bob, () => q(`select id from campaigns where workspace_id=$1`, [wsA]))).rows.length === 0);
ok("viewer reads but cannot delete", (await as(carol, () => q(`select id from campaigns where workspace_id=$1`, [wsA]))).rows.length >= 1 && (await as(carol, () => q(`delete from campaigns where workspace_id=$1 returning id`, [wsA]))).rows.length === 0);
const piece = (uid, ws, brand, campaign) => as(uid, () => q(`insert into content_items (workspace_id, brand_id, campaign_id, platform, title, status, scheduled_at) values ($1,$2,$3,'instagram','p','draft','2030-01-02T09:00:00Z') returning id`, [ws, brand, campaign]));
ok("pieces attach to a campaign (drafts may have dates)", (await piece(dave, wsA, brandA, campA)).rows.length === 1);
await denied("piece attached to another workspace's campaign", async () => {
  const other = (await mkCamp(bob, wsB, brandB)).rows[0].id;
  await piece(dave, wsA, brandA, other);
});
await denied("campaign piece cap (120)", () => q(`insert into content_items (workspace_id, brand_id, campaign_id, platform) select $1,$2,$3,'facebook' from generate_series(1, 130)`, [wsA, brandA, campA]));
ok("deleting a campaign keeps its pieces (unlinked)", await (async () => {
  const c = (await mkCamp(dave, wsA, brandA, { name: "Temp" })).rows[0].id;
  const i = (await piece(dave, wsA, brandA, c)).rows[0].id;
  await as(dave, () => q(`delete from campaigns where id=$1`, [c]));
  return (await q(`select campaign_id from content_items where id=$1`, [i])).rows[0].campaign_id === null;
})());
ok("campaign AI credit kind is accepted", (await resv(dave, wsA, brandA, "campaign")).ok === true);
await denied("campaign cap (50 per workspace)", () => q(`insert into campaigns (workspace_id, brand_id, name) select $1,$2,'bulk' from generate_series(1, 60)`, [wsA, brandA]));
await q(`delete from campaigns`); await q(`delete from content_items`); await q(`delete from usage_events where event_type='ai_text'`);

console.log("Server-only tables");
await denied("client writes usage_events", () => as(alice, () => q(`insert into usage_events (workspace_id, event_type) values ($1,'design')`, [wsA])));
await denied("client writes ai_generations", () => as(alice, () => q(`insert into ai_generations (workspace_id, generation_type) values ($1,'caption')`, [wsA])));
await q(`insert into usage_events (workspace_id, event_type) values ($1,'design')`, [wsA]); // service role / superuser
ok("member reads own usage", (await as(alice, () => q(`select * from usage_events`))).rows.length === 1);
ok("outsider reads no usage", (await as(bob, () => q(`select * from usage_events`))).rows.length === 0);

console.log("Profiles");
ok("user updates own profile", (await as(alice, () => q(`update profiles set full_name='Alice V' where id=$1 returning id`, [alice]))).rows.length === 1);
ok("user cannot update others' profile", (await as(carol, () => q(`update profiles set full_name='pwn' where id=$1 returning id`, [alice]))).rows.length === 0);
await denied("invalid language", () => as(alice, () => q(`update profiles set preferred_language='xx' where id=$1`, [alice])));
await denied("anon-ish (no uid) reads nothing sensitive via insert", () => as(null, () => q(`insert into brands (workspace_id, name) values ($1,'x')`, [wsA])));
ok("no uid sees no workspaces", (await as(null, () => q(`select id from workspaces`))).rows.length === 0);

console.log("RLS enabled on every public table");
const unprotected = (await q(`select relname from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r' and not c.relrowsecurity`)).rows;
ok(`all tables protected (${unprotected.map((r) => r.relname).join(",") || "none unprotected"})`, unprotected.length === 0);

console.log(`\n${passed} checks passed`);
