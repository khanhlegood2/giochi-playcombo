-- DISPOSABLE DATABASE ONLY. NOT A MIGRATION. Apply after base + review fence.
-- No production client/service grants, retention, quotas, moderation or retry
-- policy. Receipts prove a past commit only, NOT current publication or state.
-- Never mix with unfenced writers, and do not deploy this experiment.
begin;
create table public.game9k_hub_review_receipts_draft (
 user_id uuid not null references public.game9k_hub_profiles_draft(user_id) on delete cascade,
 operation_id uuid not null,
 fingerprint bytea not null check(octet_length(fingerprint)=32),
 result_revision uuid,
 primary key(user_id,operation_id)
);
alter table public.game9k_hub_review_receipts_draft enable row level security;
revoke all on public.game9k_hub_review_receipts_draft from public,anon,authenticated;
-- Exact repeated request only; a duplicate operation ID with different input
-- fails. The fingerprint is deterministic and is NOT anonymous or secret.
-- A failure rolls back the reservation; no receipt indicates failure vs an
-- in-flight transaction. Account/profile deletion cascades receipt history.
create function public.game9k_hub_test_receipted_save_draft(
 p_expected_user uuid,p_operation_id uuid,p_game uuid,p_profile_revision uuid,p_intent uuid,p_expected_revision uuid,p_rating integer,p_content text,p_confirm_public boolean
) returns uuid language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); digest bytea; stored bytea; saved uuid; inserted integer;
begin
 if uid is null or uid is distinct from p_expected_user or p_operation_id is null or p_game is null or p_profile_revision is null or p_intent is null or p_rating is null or p_rating not between 1 and 5 or p_content is null or char_length(p_content)>2000 or p_confirm_public is distinct from true then raise exception 'Review unavailable';end if;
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
revoke all on function public.game9k_hub_test_receipted_save_draft(uuid,uuid,uuid,uuid,uuid,uuid,integer,text,boolean) from public,anon,authenticated;
do $$begin if exists(select 1 from pg_catalog.pg_roles where rolname='service_role') then
 revoke all on public.game9k_hub_review_receipts_draft from service_role;
 revoke all on function public.game9k_hub_test_receipted_save_draft(uuid,uuid,uuid,uuid,uuid,uuid,integer,text,boolean) from service_role;
 end if;end$$;
commit;
