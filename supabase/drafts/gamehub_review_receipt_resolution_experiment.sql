-- DISPOSABLE DATABASE ONLY; NOT A MIGRATION. Apply after the base, fenced
-- review and receipt experiments. This WRITE is NOT a general recovery or
-- automatic retry protocol. Existing uncooperative writers can bypass it.
-- It can invalidate a different tab's shared intent. No client/service grants.
begin;
create function public.game9k_hub_test_receipt_fence_draft(
 p_expected_user uuid,p_operation_id uuid,p_game uuid,p_profile_revision uuid,p_intent uuid,p_expected_revision uuid,p_rating integer,p_content text,p_confirm_public boolean,p_confirm_fence boolean
) returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); digest bytea; saved uuid; current_intent uuid;
begin
 if uid is null or uid is distinct from p_expected_user or p_operation_id is null or p_game is null or p_profile_revision is null or p_intent is null or p_rating is null or p_rating not between 1 and 5 or p_content is null or char_length(p_content)>2000 or p_confirm_public is distinct from true or p_confirm_fence is distinct from true then raise exception 'Receipt unavailable';end if;
 -- Cooperative order: profile -> catalog -> slot -> receipt read. An ordinary
 -- SELECT does not wait for an uncommitted receipt held by an old writer.
 perform 1 from public.game9k_hub_profiles_draft where user_id=uid for share;if not found then raise exception 'Receipt unavailable';end if;
 perform 1 from public.game9k_hub_catalog_draft where id=p_game for share;if not found then raise exception 'Receipt unavailable';end if;
 select intent_version into current_intent from public.game9k_hub_review_slots_draft where user_id=uid and game_id=p_game for update;
 if current_intent is null then raise exception 'Receipt unavailable';end if;
 digest:=pg_catalog.sha256(pg_catalog.convert_to(pg_catalog.jsonb_build_array(p_game,p_profile_revision,p_intent,p_expected_revision,p_rating,p_content,p_confirm_public)::text,'UTF8'));
 select result_revision into saved from public.game9k_hub_review_receipts_draft where user_id=uid and operation_id=p_operation_id and fingerprint=digest;
 if saved is not null then return pg_catalog.jsonb_build_object('state','past_commit','revision',saved);end if;
 -- Do not rotate a newer intent from another preparation. Even after rotating,
 -- absence of a receipt does not prove failure, a settled outcome, current
 -- review state or that an uncooperative writer cannot still commit.
 if current_intent=p_intent then update public.game9k_hub_review_slots_draft set intent_version=gen_random_uuid() where user_id=uid and game_id=p_game;end if;
 return pg_catalog.jsonb_build_object('state','fence_processed_unknown');
end $$;
revoke all on function public.game9k_hub_test_receipt_fence_draft(uuid,uuid,uuid,uuid,uuid,uuid,integer,text,boolean,boolean) from public,anon,authenticated;
do $$begin if exists(select 1 from pg_catalog.pg_roles where rolname='service_role') then
 revoke all on function public.game9k_hub_test_receipt_fence_draft(uuid,uuid,uuid,uuid,uuid,uuid,integer,text,boolean,boolean) from service_role;
 end if;end$$;
commit;
