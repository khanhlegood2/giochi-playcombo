-- DISPOSABLE DATABASE ONLY. NOT A MIGRATION OR PRODUCTION API.
-- Apply after gamehub_profiles_reviews.sql. No grants, UI or adapter wiring.
-- A statement-snapshot projection is NOT delivery-time privacy enforcement.
-- Stale transactions/caches can retain role/username after a profile is private.
begin;
create function public.game9k_hub_test_review_roles_draft(p_game uuid)
returns jsonb language sql stable security definer set search_path='' as $$
 select pg_catalog.jsonb_build_object(
  'reviews',coalesce(pg_catalog.jsonb_agg(
   pg_catalog.jsonb_build_object('name',x.display_name,
    'username',case when x.is_public then x.username else null end,
    'rating',x.rating,'content',x.content,'date',x.review_day)
   ||case when x.is_public then pg_catalog.jsonb_build_object('declared_role',x.declared_role) else '{}'::jsonb end
   order by x.created_at desc,x.user_id) filter(where x.position<=20),'[]'::jsonb),
  'has_more',coalesce(pg_catalog.bool_or(x.position>20),false))
 from (
  select p.display_name,p.username,p.is_public,p.declared_role,r.rating,r.content,r.created_at,r.user_id,
   (r.created_at at time zone 'UTC')::date::text review_day,
   pg_catalog.row_number() over(order by r.created_at desc,r.user_id) position
  from public.game9k_hub_reviews_draft r
  join public.game9k_hub_profiles_draft p on p.user_id=r.user_id
  join public.game9k_hub_catalog_draft g on g.id=r.game_id and g.active
  where r.game_id=p_game order by r.created_at desc,r.user_id limit 21
 ) x
$$;
revoke all on function public.game9k_hub_test_review_roles_draft(uuid) from public,anon,authenticated;
do $$begin if exists(select 1 from pg_catalog.pg_roles where rolname='service_role') then
 revoke all on function public.game9k_hub_test_review_roles_draft(uuid) from service_role;
 end if;end$$;
commit;
