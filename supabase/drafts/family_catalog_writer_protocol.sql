-- OPTIONAL ISOLATED EXPERIMENT. Apply in a disposable DB only after
-- family_catalog_revision_fence.sql. NOT a migration or a production fix.
-- This does not change existing writers, permissions, or trigger behavior.
-- It is safe to study only when EVERY writer begins a transaction and calls
-- this function BEFORE acquiring any catalog, review, snapshot, profile, link,
-- or other conflicting locks. That protocol is NOT enforced by this draft.
begin;
create function public.game9k_experimental_lock_family_catalog_writes() returns void
language plpgsql set search_path='' as $$
begin
 perform 1 from public.game9k_family_catalog_change_state where singleton for update;
 if not found then raise exception 'Catalog unavailable'; end if;
end $$;
revoke all on function public.game9k_experimental_lock_family_catalog_writes() from public,anon,authenticated,service_role;
commit;
