-- DISPOSABLE DATABASE ONLY; NOT A MIGRATION. Apply after base, review fence,
-- receipt, and ordered-receipt experiments. No production grants, trusted
-- client, account verification, quota, retention, recovery or cutover plan.
-- Old/unfenced writers can bypass the binding. Do not deploy or enable.
begin;
create table public.game9k_hub_review_bound_ops_draft (
 user_id uuid not null references public.game9k_hub_profiles_draft(user_id) on delete cascade,
 operation_id uuid not null,
 game_id uuid not null references public.game9k_hub_catalog_draft(id) on delete restrict,
 intent uuid not null,
 fingerprint bytea not null check(octet_length(fingerprint)=32),
 primary key(user_id,operation_id)
);
alter table public.game9k_hub_review_bound_ops_draft enable row level security;
revoke all on public.game9k_hub_review_bound_ops_draft from public,anon,authenticated;
-- Preparing is itself a write: it invalidates previous game intents. It binds
-- exact proposed input to a server-generated intent. Reusing an operation ID
-- fails; the transaction rollback also undoes the attempted slot rotation.
create function public.game9k_hub_test_bound_prepare_draft(
 p_expected_user uuid,p_operation_id uuid,p_game uuid,p_profile_revision uuid,p_expected_revision uuid,p_rating integer,p_content text,p_confirm_public boolean,p_confirm_prepare boolean
) returns uuid language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); token uuid; digest bytea;
begin
 if uid is null or uid is distinct from p_expected_user or p_operation_id is null or p_game is null or p_profile_revision is null or p_rating is null or p_rating not between 1 and 5 or p_content is null or char_length(p_content)>2000 or p_confirm_public is distinct from true or p_confirm_prepare is distinct from true then raise exception 'Review unavailable';end if;
 perform 1 from public.game9k_hub_profiles_draft where user_id=uid and revision=p_profile_revision for share;if not found then raise exception 'Review unavailable';end if;
 perform 1 from public.game9k_hub_catalog_draft where id=p_game and active for share;if not found then raise exception 'Review unavailable';end if;
 token:=public.game9k_hub_prepare_review_draft(uid,p_game);
 digest:=pg_catalog.sha256(pg_catalog.convert_to(pg_catalog.jsonb_build_array(p_game,p_profile_revision,token,p_expected_revision,p_rating,p_content,p_confirm_public)::text,'UTF8'));
 insert into public.game9k_hub_review_bound_ops_draft(user_id,operation_id,game_id,intent,fingerprint) values(uid,p_operation_id,p_game,token,digest);
 return token;
exception when unique_violation then raise exception 'Review unavailable';
end $$;
-- Cooperative order profile -> catalog -> slot -> binding -> receipt -> review.
-- This does not remove any old functions or protect against privileged writers.
create function public.game9k_hub_test_bound_save_draft(
 p_expected_user uuid,p_operation_id uuid,p_game uuid,p_profile_revision uuid,p_intent uuid,p_expected_revision uuid,p_rating integer,p_content text,p_confirm_public boolean
) returns uuid language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); digest bytea; bound bytea;
begin
 if uid is null or uid is distinct from p_expected_user or p_operation_id is null or p_game is null or p_profile_revision is null or p_intent is null or p_rating is null or p_rating not between 1 and 5 or p_content is null or char_length(p_content)>2000 or p_confirm_public is distinct from true then raise exception 'Review unavailable';end if;
 perform 1 from public.game9k_hub_profiles_draft where user_id=uid for share;if not found then raise exception 'Review unavailable';end if;
 perform 1 from public.game9k_hub_catalog_draft where id=p_game for share;if not found then raise exception 'Review unavailable';end if;
 perform 1 from public.game9k_hub_review_slots_draft where user_id=uid and game_id=p_game for update;if not found then raise exception 'Review unavailable';end if;
 select fingerprint into bound from public.game9k_hub_review_bound_ops_draft where user_id=uid and operation_id=p_operation_id and game_id=p_game and intent=p_intent for share;
 digest:=pg_catalog.sha256(pg_catalog.convert_to(pg_catalog.jsonb_build_array(p_game,p_profile_revision,p_intent,p_expected_revision,p_rating,p_content,p_confirm_public)::text,'UTF8'));
 if bound is null or bound<>digest then raise exception 'Review unavailable';end if;
 return public.game9k_hub_test_ordered_receipted_save_draft(uid,p_operation_id,p_game,p_profile_revision,p_intent,p_expected_revision,p_rating,p_content,p_confirm_public);
end $$;
-- A confirmed resolution identifies an operation, not an arbitrary intent or
-- content from the caller. It still cannot prove failure if no receipt exists.
create function public.game9k_hub_test_bound_fence_draft(
 p_expected_user uuid,p_operation_id uuid,p_game uuid,p_confirm_fence boolean
) returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); bound_intent uuid; current_intent uuid; digest bytea; saved uuid;
begin
 if uid is null or uid is distinct from p_expected_user or p_operation_id is null or p_game is null or p_confirm_fence is distinct from true then raise exception 'Receipt unavailable';end if;
 -- This initial read is not a lock or proof of completeness; recheck after the
 -- slot lock. No operation is performed if the supplied game does not match.
 perform 1 from public.game9k_hub_review_bound_ops_draft where user_id=uid and operation_id=p_operation_id and game_id=p_game;if not found then raise exception 'Receipt unavailable';end if;
 perform 1 from public.game9k_hub_profiles_draft where user_id=uid for share;if not found then raise exception 'Receipt unavailable';end if;
 perform 1 from public.game9k_hub_catalog_draft where id=p_game for share;if not found then raise exception 'Receipt unavailable';end if;
 select intent_version into current_intent from public.game9k_hub_review_slots_draft where user_id=uid and game_id=p_game for update;if current_intent is null then raise exception 'Receipt unavailable';end if;
 select intent,fingerprint into bound_intent,digest from public.game9k_hub_review_bound_ops_draft where user_id=uid and operation_id=p_operation_id and game_id=p_game for share;if bound_intent is null then raise exception 'Receipt unavailable';end if;
 select result_revision into saved from public.game9k_hub_review_receipts_draft where user_id=uid and operation_id=p_operation_id and fingerprint=digest;
 if saved is not null then return pg_catalog.jsonb_build_object('state','past_commit','revision',saved);end if;
 if current_intent=bound_intent then update public.game9k_hub_review_slots_draft set intent_version=gen_random_uuid() where user_id=uid and game_id=p_game;end if;
 return pg_catalog.jsonb_build_object('state','fence_processed_unknown');
end $$;
revoke all on function public.game9k_hub_test_bound_prepare_draft(uuid,uuid,uuid,uuid,uuid,integer,text,boolean,boolean),public.game9k_hub_test_bound_save_draft(uuid,uuid,uuid,uuid,uuid,uuid,integer,text,boolean),public.game9k_hub_test_bound_fence_draft(uuid,uuid,uuid,boolean) from public,anon,authenticated;
do $$begin if exists(select 1 from pg_catalog.pg_roles where rolname='service_role') then
 revoke all on public.game9k_hub_review_bound_ops_draft from service_role;
 revoke all on function public.game9k_hub_test_bound_prepare_draft(uuid,uuid,uuid,uuid,uuid,integer,text,boolean,boolean),public.game9k_hub_test_bound_save_draft(uuid,uuid,uuid,uuid,uuid,uuid,integer,text,boolean),public.game9k_hub_test_bound_fence_draft(uuid,uuid,uuid,boolean) from service_role;
 end if;end$$;
commit;
