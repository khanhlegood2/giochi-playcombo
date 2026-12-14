-- DISPOSABLE ONLY, NOT A MIGRATION. Alternative lock-order experiment applied
-- after gamehub_review_receipt_experiment.sql. Do not deploy or grant. The old
-- receipt-first function remains present and MUST NOT coexist in production.
-- Privacy, retention, deadlines, in-flight writers, moderation and all other
-- writers remain unsolved. This function is test-only, not a retry API.
begin;
create function public.game9k_hub_test_ordered_receipted_save_draft(
 p_expected_user uuid,p_operation_id uuid,p_game uuid,p_profile_revision uuid,p_intent uuid,p_expected_revision uuid,p_rating integer,p_content text,p_confirm_public boolean
) returns uuid language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); digest bytea; stored bytea; saved uuid; inserted integer;
begin
 if uid is null or uid is distinct from p_expected_user or p_operation_id is null or p_game is null or p_profile_revision is null or p_intent is null or p_rating is null or p_rating not between 1 and 5 or p_content is null or char_length(p_content)>2000 or p_confirm_public is distinct from true then raise exception 'Review unavailable';end if;
 -- Cooperative order: profile -> catalog -> slot -> receipt -> review.
 -- Duplicate receipts still require a present profile/catalog/slot. The nested
 -- save verifies current profile revision, active catalog and intent only for a
 -- new operation; an existing receipt is NOT evidence of current review state.
 perform 1 from public.game9k_hub_profiles_draft where user_id=uid for share;if not found then raise exception 'Review unavailable';end if;
 perform 1 from public.game9k_hub_catalog_draft where id=p_game for share;if not found then raise exception 'Review unavailable';end if;
 perform 1 from public.game9k_hub_review_slots_draft where user_id=uid and game_id=p_game for update;if not found then raise exception 'Review unavailable';end if;
 digest:=pg_catalog.sha256(pg_catalog.convert_to(pg_catalog.jsonb_build_array(p_game,p_profile_revision,p_intent,p_expected_revision,p_rating,p_content,p_confirm_public)::text,'UTF8'));
 insert into public.game9k_hub_review_receipts_draft(user_id,operation_id,fingerprint) values(uid,p_operation_id,digest) on conflict(user_id,operation_id) do nothing;
 get diagnostics inserted=row_count;
 if inserted=0 then
  select fingerprint,result_revision into stored,saved from public.game9k_hub_review_receipts_draft where user_id=uid and operation_id=p_operation_id;
  if stored is distinct from digest or saved is null then raise exception 'Review unavailable';end if;
  return saved;
 end if;
 saved:=public.game9k_hub_fenced_save_review_draft(uid,p_game,p_profile_revision,p_intent,p_expected_revision,p_rating,p_content,p_confirm_public);
 update public.game9k_hub_review_receipts_draft set result_revision=saved where user_id=uid and operation_id=p_operation_id;
 return saved;
end $$;
revoke all on function public.game9k_hub_test_ordered_receipted_save_draft(uuid,uuid,uuid,uuid,uuid,uuid,integer,text,boolean) from public,anon,authenticated;
do $$begin if exists(select 1 from pg_catalog.pg_roles where rolname='service_role') then
 revoke all on function public.game9k_hub_test_ordered_receipted_save_draft(uuid,uuid,uuid,uuid,uuid,uuid,integer,text,boolean) from service_role;
 end if;end$$;
commit;
