-- Prepared migration (NOT executed remotely): allow authenticated preview owners
-- to refresh the `document` column of their own active (non-revoked) hosted previews
-- in place while preserving slug, token, owner_id, website_id, and revoked_at controls.
--
-- Why this is needed:
-- Commit 10386c5555fd4a07468dca2ebbd579c6155038a4 introduced in-place preview refresh via:
--   UPDATE public.website_previews
--      SET document = $1
--    WHERE id = $2 AND owner_id = $3 AND website_id = $4 AND revoked_at IS NULL
-- Original table permissions were created for immutable snapshots (SELECT, INSERT, and
-- UPDATE (revoked_at) only). Without UPDATE (document) privilege and an RLS UPDATE policy
-- permitting document updates on active owner rows, Supabase returns 403 / 42501.
--
-- IMPORTANT — before applying in Supabase SQL Editor, also verify:
-- 1. Existing policies on public.website_previews (keep your existing SELECT, INSERT,
--    and UPDATE (revoked_at) policies intact; never grant write access to `anon`).
--    SELECT policyname, cmd, roles, qual, with_check
--      FROM pg_policies
--     WHERE schemaname = 'public' AND tablename = 'website_previews';
-- 2. Existing column grants on public.website_previews:
--    SELECT grantee, privilege_type, column_name
--      FROM information_schema.column_privileges
--     WHERE table_schema = 'public' AND table_name = 'website_previews';
-- 3. Any BEFORE UPDATE immutability trigger that might reject changes to `document`
--    (id, website_id, owner_id, slug, token, created_at should remain immutable):
--    SELECT tgname, pg_get_triggerdef(oid)
--      FROM pg_trigger
--     WHERE tgrelid = 'public.website_previews'::regclass AND NOT tgisinternal;

begin;

alter table public.website_previews enable row level security;

-- Least-privilege column grant: authenticated users may update `document` only
-- (in addition to any existing `revoked_at` column grant). Never grant to `anon`.
grant update (document) on table public.website_previews to authenticated;

drop policy if exists website_previews_update_own_active_document on public.website_previews;

create policy website_previews_update_own_active_document
  on public.website_previews
  for update
  to authenticated
  using (owner_id = auth.uid() and revoked_at is null)
  with check (owner_id = auth.uid() and revoked_at is null);

commit;
