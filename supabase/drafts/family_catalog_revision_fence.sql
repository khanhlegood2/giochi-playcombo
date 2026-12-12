-- OPTIONAL ISOLATED EXPERIMENT. Apply ONLY in disposable tests after
-- family_progress.sql and family_curation.sql. Not a migration or deployment.
-- This adds a separate API; it does not change the existing RPC or client.
-- DO NOT DEPLOY AS WRITTEN: a disposable PostgreSQL test demonstrates a
-- deadlock under opposing review/catalog lock order. See the design note.
-- A token is not authorization, a complete snapshot, or a remote revocation.
begin;
create table public.game9k_family_catalog_change_state (
 singleton boolean primary key default true check(singleton),
 change_epoch uuid not null default gen_random_uuid()
);
insert into public.game9k_family_catalog_change_state(singleton) values(true);
alter table public.game9k_family_catalog_change_state enable row level security;
revoke all on public.game9k_family_catalog_change_state from public, anon, authenticated;

-- Statement-level rotation is conservative, including no-op SQL statements.
-- The update shares the transaction and rolls back with it. Privileged owners
-- can bypass/disable triggers; this is not a defense against privileged actors.
create function public.game9k_rotate_family_catalog_change_epoch() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 update public.game9k_family_catalog_change_state set change_epoch=gen_random_uuid() where singleton;
 if not found then raise exception 'Catalog unavailable'; end if;
 return null;
end $$;
revoke all on function public.game9k_rotate_family_catalog_change_epoch() from public,anon,authenticated;
create trigger game9k_review_set_changed after insert or update or delete or truncate on public.game9k_family_game_reviews for each statement execute function public.game9k_rotate_family_catalog_change_epoch();
create trigger game9k_catalog_set_changed after insert or update or delete or truncate on public.game9k_progress_catalog for each statement execute function public.game9k_rotate_family_catalog_change_epoch();

-- Page 1 supplies all cursor parameters as NULL. Each later page supplies the
-- exact captured catalog and change epochs. A short first page may be used only
-- if nonempty; empty responses have no token and remain ambiguous/unavailable.
create function public.game9k_family_curated_catalog_fenced(
 p_link_id uuid,p_expected_user_id uuid,p_progress_epoch uuid,
 p_after_game_id text default null,p_expected_catalog_epoch uuid default null,p_expected_change_epoch uuid default null
) returns table(game_id text,curation_epoch uuid,review_revision uuid,catalog_sha text,change_epoch uuid)
language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or p_expected_user_id is distinct from auth.uid() or p_link_id is null or p_progress_epoch is null
    or (p_after_game_id is not null and p_after_game_id !~ '^[a-zA-Z0-9_-]{1,80}$')
    or (p_after_game_id is null) <> (p_expected_catalog_epoch is null)
    or (p_after_game_id is null) <> (p_expected_change_epoch is null) then raise exception 'Catalog unavailable'; end if;
 -- Verify the link before consulting a token, to avoid a cross-link token oracle.
 if not exists(select 1 from public.game9k_family_links l join public.game9k_progress_profiles p on p.user_id=l.parent_id where l.id=p_link_id and l.parent_id=auth.uid() and p.progress_epoch=p_progress_epoch) then return; end if;
 if p_after_game_id is not null and not exists(
  select 1 from public.game9k_progress_catalog_state s cross join public.game9k_family_catalog_change_state v
  where s.singleton and v.singleton and s.curation_epoch=p_expected_catalog_epoch and v.change_epoch=p_expected_change_epoch
 ) then raise exception 'Catalog unavailable'; end if;
 return query select c.game_id,s.curation_epoch,r.review_revision,s.commit_sha,v.change_epoch
 from public.game9k_progress_catalog_state s
 join public.game9k_progress_catalog c on c.active
 join public.game9k_family_game_reviews r on r.game_id=c.game_id and r.approved and r.catalog_sha=s.commit_sha and r.catalog_epoch=s.curation_epoch
 cross join public.game9k_family_catalog_change_state v
 where s.singleton and v.singleton and s.commit_sha ~ '^[0-9a-f]{40}$'
 and (p_after_game_id is null or c.game_id collate "C" > p_after_game_id collate "C")
 and exists(select 1 from public.game9k_family_links l join public.game9k_progress_profiles p on p.user_id=l.parent_id where l.id=p_link_id and l.parent_id=auth.uid() and p.progress_epoch=p_progress_epoch)
 order by c.game_id collate "C" limit 8;
end $$;
revoke all on function public.game9k_family_curated_catalog_fenced(uuid,uuid,uuid,text,uuid,uuid) from public,anon;
grant execute on function public.game9k_family_curated_catalog_fenced(uuid,uuid,uuid,text,uuid,uuid) to authenticated;
commit;
