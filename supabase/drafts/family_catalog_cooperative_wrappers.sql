-- OPTIONAL DISPOSABLE TEST ONLY: not a migration or a public replacement API.
-- Apply after family_catalog_writer_protocol.sql in a private test DB. These
-- privileged test wrappers model two cooperative writers, not an enforced
-- cutover; old functions and other writers remain able to bypass the protocol.
begin;
create function public.game9k_test_cooperative_catalog_sync(p_keys jsonb,p_sha text,p_started timestamptz)
returns boolean language plpgsql set search_path='' as $$
begin
 perform public.game9k_experimental_lock_family_catalog_writes();
 return public.game9k_sync_progress_catalog(p_keys,p_sha,p_started);
end $$;
revoke all on function public.game9k_test_cooperative_catalog_sync(jsonb,text,timestamptz) from public,anon,authenticated,service_role;

create function public.game9k_test_cooperative_admin_review(p_game text,p_user uuid,p_sha text,p_epoch uuid,p_revision uuid,p_intent uuid,p_approved boolean,p_note text)
returns uuid language plpgsql set search_path='' as $$
begin
 perform public.game9k_experimental_lock_family_catalog_writes();
 return public.game9k_admin_decide_family_review(p_game,p_user,p_sha,p_epoch,p_revision,p_intent,p_approved,p_note);
end $$;
revoke all on function public.game9k_test_cooperative_admin_review(text,uuid,text,uuid,uuid,uuid,boolean,text) from public,anon,authenticated,service_role;
commit;
