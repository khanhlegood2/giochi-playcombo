'use strict';
// Local privilege/cutover demonstration with fictional PGlite roles only.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),{PGlite}=require('@electric-sql/pglite');
const admin='11111111-1111-4111-8111-111111111111',game='a'.repeat(64),sha='1'.repeat(40);
test('revoking table writes alone does not enforce the proposed catalog writer protocol',{timeout:90000},async()=>{
 const db=new PGlite();try{
  await db.exec(`create role anon;create role authenticated;create role service_role;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to authenticated,anon;grant execute on function auth.uid() to authenticated,anon;create table public.game9k_admins(user_id uuid primary key references auth.users(id) on delete cascade);alter table public.game9k_admins enable row level security;`);
  for(const name of ['family_progress.sql','family_curation.sql','family_curation_admin.sql','family_catalog_revision_fence.sql','family_catalog_writer_protocol.sql'])await db.exec(fs.readFileSync('supabase/drafts/'+name,'utf8'));
  await db.query('insert into auth.users values($1)',[admin]);await db.query('insert into public.game9k_admins values($1)',[admin]);await db.query('insert into public.game9k_progress_catalog(game_id) values($1)',[game]);await db.query('update public.game9k_progress_catalog_state set commit_sha=$1',[sha]);
  const epoch=async()=>(await db.query('select change_epoch from public.game9k_family_catalog_change_state')).rows[0].change_epoch;let previous=await epoch();
  await db.exec('set role authenticated');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[admin]);await assert.rejects(db.query('update public.game9k_family_game_reviews set approved=false'),/permission denied/);await assert.rejects(db.query('select public.game9k_experimental_lock_family_catalog_writes()'),/permission denied/);
  const review=(await db.query('select * from public.game9k_admin_prepare_family_review($1,$2)',[game,admin])).rows[0];const args=[game,admin,review.catalog_sha,review.catalog_epoch,review.review_revision,review.intent_version,true,'Fictional review'];await db.query('select public.game9k_admin_decide_family_review($1,$2,$3,$4,$5,$6,$7,$8)',args);
  await db.exec('reset role');let current=await epoch();assert.notEqual(current,previous);previous=current;assert.equal((await db.query('select approved from public.game9k_family_game_reviews where game_id=$1',[game])).rows[0].approved,true);
  // The existing SECURITY DEFINER sync still writes despite denied direct DML
  // and cannot call the experimental helper as service_role itself.
  await db.exec('set role service_role');await assert.rejects(db.query('update public.game9k_progress_catalog set active=false'),/permission denied/);await assert.rejects(db.query('select public.game9k_experimental_lock_family_catalog_writes()'),/permission denied/);assert.equal((await db.query('select public.game9k_sync_progress_catalog($1::jsonb,$2,clock_timestamp()) v',[JSON.stringify([game]),sha])).rows[0].v,true);
  await db.exec('reset role');current=await epoch();assert.notEqual(current,previous);
  // Merely revoking the old APIs would break both existing call paths, not
  // redirect them to a coordinated replacement.
  await db.exec('revoke execute on function public.game9k_sync_progress_catalog(jsonb,text,timestamptz) from service_role; revoke execute on function public.game9k_admin_decide_family_review(text,uuid,text,uuid,uuid,uuid,boolean,text) from authenticated; set role service_role');
  await assert.rejects(db.query('select public.game9k_sync_progress_catalog($1::jsonb,$2,clock_timestamp())',[JSON.stringify([game]),sha]),/permission denied/);await db.exec('set role authenticated');await assert.rejects(db.query('select public.game9k_admin_decide_family_review($1,$2,$3,$4,$5,$6,$7,$8)',args),/permission denied/);
  // Cascading deletion is another catalog/review mutation path in this fixture.
  await db.exec('reset role');previous=await epoch();await db.query('delete from public.game9k_progress_catalog where game_id=$1',[game]);assert.notEqual(await epoch(),previous);assert.equal((await db.query('select count(*)::int n from public.game9k_family_game_reviews')).rows[0].n,0);
 }finally{await db.close()}
});
