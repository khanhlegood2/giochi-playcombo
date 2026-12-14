-- DISPOSABLE DATABASE ONLY; NOT A MIGRATION. Apply after base, review fence
-- and receipt experiment. No production grants, rate limit, retention or UI.
-- A matching receipt records a past commit; it is not the current review state.
-- Unknown never means failed, settled, safe to retry, or definitively absent.
begin;
create function public.game9k_hub_test_receipt_lookup_draft(
 p_expected_user uuid,p_operation_id uuid,p_game uuid,p_profile_revision uuid,p_intent uuid,p_expected_revision uuid,p_rating integer,p_content text,p_confirm_public boolean
) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare uid uuid:=auth.uid(); digest bytea; saved uuid;
begin
 if uid is null or uid is distinct from p_expected_user or p_operation_id is null or p_game is null or p_profile_revision is null or p_intent is null or p_rating is null or p_rating not between 1 and 5 or p_content is null or char_length(p_content)>2000 or p_confirm_public is distinct from true then raise exception 'Receipt unavailable';end if;
 digest:=pg_catalog.sha256(pg_catalog.convert_to(pg_catalog.jsonb_build_array(p_game,p_profile_revision,p_intent,p_expected_revision,p_rating,p_content,p_confirm_public)::text,'UTF8'));
 select result_revision into saved from public.game9k_hub_review_receipts_draft where user_id=uid and operation_id=p_operation_id and fingerprint=digest;
 if saved is null then return pg_catalog.jsonb_build_object('state','unknown');end if;
 return pg_catalog.jsonb_build_object('state','past_commit','revision',saved);
end $$;
revoke all on function public.game9k_hub_test_receipt_lookup_draft(uuid,uuid,uuid,uuid,uuid,uuid,integer,text,boolean) from public,anon,authenticated;
do $$begin if exists(select 1 from pg_catalog.pg_roles where rolname='service_role') then
 revoke all on function public.game9k_hub_test_receipt_lookup_draft(uuid,uuid,uuid,uuid,uuid,uuid,integer,text,boolean) from service_role;
 end if;end$$;
commit;
