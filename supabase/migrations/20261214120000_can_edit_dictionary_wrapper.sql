-- can_edit_dictionary(): stop exposing a SECURITY DEFINER function through the API (2026-12-14).
--
-- Supabase's advisor flags public.can_edit_dictionary() because it runs with its
-- owner's rights (security definer) and signed-in users can call it through
-- /rest/v1/rpc. That is by design: it has to read dictionary_editors, which no
-- user may read (row level security with no policies), and it only ever tells
-- the caller one yes/no about themselves. This keeps exactly that behaviour but
-- moves the privileged part out of the exposed `public` schema:
--
--   * myrecipes_private.can_edit_dictionary()  security definer, not reachable
--     through the API because the schema is not exposed.
--   * public.can_edit_dictionary()             security invoker wrapper. The app
--     (supabase.rpc('can_edit_dictionary')) and guard_dictionary_edit() keep
--     calling it by the same name with the same result.
--
-- The schema is named for the app because this Supabase project may be shared
-- with other apps. Safe to run twice.
--
-- To undo: recreate public.can_edit_dictionary() as security definer with the
-- body below (see 20261118120000_dictionary_editors_and_targeted_recompute.sql)
-- and drop the myrecipes_private function and schema.

create schema if not exists myrecipes_private;
revoke all on schema myrecipes_private from public, anon;
grant usage on schema myrecipes_private to authenticated, service_role;

create or replace function myrecipes_private.can_edit_dictionary() returns boolean
language sql stable
security definer
set search_path = ''
as $$
  select auth.uid() is null
      or not exists (select 1 from public.dictionary_editors)
      or exists (select 1 from public.dictionary_editors where user_id = auth.uid());
$$;
revoke execute on function myrecipes_private.can_edit_dictionary() from public, anon;
grant execute on function myrecipes_private.can_edit_dictionary() to authenticated, service_role;

create or replace function public.can_edit_dictionary() returns boolean
language sql stable
security invoker
set search_path = ''
as $$
  select myrecipes_private.can_edit_dictionary();
$$;
revoke execute on function public.can_edit_dictionary() from public, anon;
grant execute on function public.can_edit_dictionary() to authenticated, service_role;
