-- New submissions must use the submitting account's current Studio profile.
-- Review migration ordering and coordinate application deployment before use.
-- Historical submissions are intentionally unchanged. Draft/pending/approved/
-- rejected profiles may submit; suspended profiles may not. A linked profile
-- is not itself proof of approval or permission to publish a game.
create or replace function public.game9k_link_submission_profile() returns trigger
language plpgsql security definer set search_path='' as $$
declare p public.game9k_studio_profiles%rowtype;
begin
 select * into p from public.game9k_studio_profiles where user_id=new.studio_user_id for share;
 if not found or p.status='suspended' or new.studio_name is distinct from p.name then
  raise exception 'Studio profile unavailable';
 end if;
 new.studio_profile_id:=p.id;
 new.studio_name:=p.name;
 return new;
end $$;
revoke all on function public.game9k_link_submission_profile() from public,anon,authenticated;
