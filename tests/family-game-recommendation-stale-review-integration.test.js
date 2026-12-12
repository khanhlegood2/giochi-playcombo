'use strict';
// Demonstrates a known limitation, not a successful security check. The database,
// tokens, reviews and SDK transport below are fictional and entirely local.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {PGlite}=require('@electric-sql/pglite'),{createClient}=require('@supabase/supabase-js');
const {createFamilyGameRecommendationSessionDraft:create}=require('../lib/family-game-recommendation-session-draft');
const parent='11111111-1111-4111-8111-111111111111',player='22222222-2222-4222-8222-222222222222',link='44444444-4444-4444-8444-444444444444',policyEpoch='77777777-7777-4777-8777-777777777777',sha='a'.repeat(40),risk={violence:'none',social:'none',purchases:'none',advertising:'none'},key=i=>i.toString(16).padStart(64,'0');
test('withdrawal between SQL draft pages can remain visible without an invalidation hint, while draft mutation rejects the old review',{timeout:90000},async()=>{
 const db=new PGlite();let view;
 try{
  await db.exec(`create role anon;create role authenticated;create role service_role;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to authenticated,anon;grant execute on function auth.uid() to authenticated,anon;`);
  await db.exec(fs.readFileSync('supabase/drafts/family_progress.sql','utf8'));await db.exec(fs.readFileSync('supabase/drafts/family_curation.sql','utf8'));
  await db.query('insert into auth.users values($1),($2)',[parent,player]);await db.query("insert into public.game9k_progress_profiles(user_id,nickname) values($1,'Parent'),($2,'Player')",[parent,player]);await db.query('insert into public.game9k_family_links(id,parent_id,player_id) values($1,$2,$3)',[link,parent,player]);
  for(let i=1;i<=9;i++)await db.query('insert into public.game9k_progress_catalog(game_id) values($1)',[key(i)]);
  await db.query('update public.game9k_progress_catalog_state set commit_sha=$1',[sha]);await db.query('insert into public.game9k_family_game_reviews(game_id,catalog_sha,catalog_epoch,approved) select c.game_id,s.commit_sha,s.curation_epoch,true from public.game9k_progress_catalog c cross join public.game9k_progress_catalog_state s');
  const before=(await db.query('select s.curation_epoch,r.review_revision from public.game9k_progress_catalog_state s join public.game9k_family_game_reviews r on r.game_id=$1',[key(1)])).rows[0],progress=(await db.query('select progress_epoch from public.game9k_progress_profiles where user_id=$1',[parent])).rows[0].progress_epoch,suggestion=(await db.query('select suggestion_version from public.game9k_family_links where id=$1',[link])).rows[0].suggestion_version;
  const asParent=async()=>{await db.exec('set role authenticated');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[parent])};let calls=0;
  const client=createClient('https://project.invalid','fake-key',{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},accessToken:async()=>'fake-token',global:{fetch:async(url,opts)=>{
   assert.equal(new URL(url).pathname,'/rest/v1/rpc/game9k_family_curated_catalog');const p=JSON.parse(opts.body);await asParent();const rows=(await db.query('select * from public.game9k_family_curated_catalog($1,$2,$3,$4,$5)',[p.p_link_id,p.p_expected_user_id,p.p_progress_epoch,p.p_after_game_id,p.p_expected_catalog_epoch])).rows;calls++;
   if(calls===1){assert.equal(rows.length,8);await db.exec('reset role');await db.query('update public.game9k_family_game_reviews set approved=false where game_id=$1',[key(1)]);const after=(await db.query('select s.curation_epoch,r.review_revision,r.approved from public.game9k_progress_catalog_state s join public.game9k_family_game_reviews r on r.game_id=$1',[key(1)])).rows[0];assert.equal(after.curation_epoch,before.curation_epoch);assert.notEqual(after.review_revision,before.review_revision);assert.equal(after.approved,false)}
   return Response.json(rows);
  }}});
  const sub=()=>()=>{};view=create({client,getContext:()=>({enabled:true,userId:parent,linkId:link,identityEpoch:progress,policyEpoch,catalogEpoch:before.curation_epoch,catalogVersion:sha,progressRevision:0}),subscribeAccount:sub,subscribeLink:sub,subscribePolicy:sub,subscribeCatalog:sub,timeoutMs:10000});
  const metadata=[{gameId:key(1),reviewRevision:before.review_revision,catalogSha:sha,assessmentState:'reviewed',source:'editorial',genre:'puzzle',topics:['puzzle'],risks:risk}];
  assert.equal(await view.refresh({metadata,policy:{personalize:true,interests:['puzzle'],maxRisks:risk,excludeIds:[]}}),true);assert.equal(calls,2);
  // This demonstrates the unsafe stale local result, not an expected safety property.
  assert.deepEqual(view.getSnapshot().items.map(x=>x.gameId),[key(1)]);
  await asParent();await assert.rejects(db.query("select public.game9k_recommend_game($1,$2,'direct',auth.uid(),$3,$4,$5,$6)",[link,key(1),progress,suggestion,before.curation_epoch,before.review_revision]),/Suggestion unavailable/);
 }finally{view?.dispose();await db.close()}
});
