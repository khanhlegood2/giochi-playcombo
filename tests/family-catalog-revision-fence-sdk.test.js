'use strict';
// Real SDK request builder, fictional HTTP bridge and disposable local SQL.
// This is a test harness, not a production reader or real Supabase integration.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),{PGlite}=require('@electric-sql/pglite'),{createClient}=require('@supabase/supabase-js');
const parent='11111111-1111-4111-8111-111111111111',player='22222222-2222-4222-8222-222222222222',link='44444444-4444-4444-8444-444444444444',sha='a'.repeat(40),key=i=>i.toString(16).padStart(64,'0');
test('fenced SDK-shaped page chain discards partial results after a local withdrawal',{timeout:90000},async()=>{
 const db=new PGlite();try{
  await db.exec(`create role anon;create role authenticated;create role service_role;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to authenticated,anon;grant execute on function auth.uid() to authenticated,anon;`);
  for(const f of ['family_progress.sql','family_curation.sql','family_catalog_revision_fence.sql'])await db.exec(fs.readFileSync('supabase/drafts/'+f,'utf8'));
  await db.query('insert into auth.users values($1),($2)',[parent,player]);await db.query("insert into public.game9k_progress_profiles(user_id,nickname) values($1,'Parent'),($2,'Player')",[parent,player]);await db.query('insert into public.game9k_family_links(id,parent_id,player_id) values($1,$2,$3)',[link,parent,player]);for(let i=1;i<=9;i++)await db.query('insert into public.game9k_progress_catalog(game_id) values($1)',[key(i)]);await db.query('update public.game9k_progress_catalog_state set commit_sha=$1',[sha]);await db.query('insert into public.game9k_family_game_reviews(game_id,catalog_sha,catalog_epoch,approved) select c.game_id,s.commit_sha,s.curation_epoch,true from public.game9k_progress_catalog c cross join public.game9k_progress_catalog_state s');
  const progress=(await db.query('select progress_epoch from public.game9k_progress_profiles where user_id=$1',[parent])).rows[0].progress_epoch;let changeAfterFirst=false,requests=[],snapshots=[],snapshot={status:'hidden'};
  const setStatus=value=>{snapshot=value;snapshots.push(value)};
  const client=createClient('https://project.invalid','fictional-key',{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},accessToken:async()=>'fictional-token',global:{fetch:async(url,opts)=>{
   assert.equal(new URL(url).pathname,'/rest/v1/rpc/game9k_family_curated_catalog_fenced');assert.equal(new Headers(opts.headers).get('authorization'),'Bearer fictional-token');const p=JSON.parse(opts.body);requests.push(p);await db.exec('set role authenticated');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[parent]);let rows;
   try{rows=(await db.query('select * from public.game9k_family_curated_catalog_fenced($1,$2,$3,$4,$5,$6)',[p.p_link_id,p.p_expected_user_id,p.p_progress_epoch,p.p_after_game_id,p.p_expected_catalog_epoch,p.p_expected_change_epoch])).rows}catch{await db.exec('reset role');return Response.json({message:'fictional private error'},{status:400})}
   await db.exec('reset role');if(changeAfterFirst&&p.p_after_game_id===null){await db.query('update public.game9k_family_game_reviews set approved=false where game_id=$1',[key(1)]);assert.deepEqual(snapshot,{status:'loading'})}return Response.json(rows);
  }}});
  // Deliberately test-only two-page harness, no retries and no partial publish.
  async function collect(){
   setStatus({status:'loading'});const items=[];let cursor=null,catalog=null,change=null;
   for(let page=0;page<2;page++){
    const response=await client.rpc('game9k_family_curated_catalog_fenced',{p_link_id:link,p_expected_user_id:parent,p_progress_epoch:progress,p_after_game_id:cursor,p_expected_catalog_epoch:catalog,p_expected_change_epoch:change}).abortSignal(new AbortController().signal);
    if(response.error||!Array.isArray(response.data)){setStatus({status:'unavailable'});return false}
    const rows=response.data;if(rows.length>8||(page===0&&!rows.length)){setStatus({status:'unavailable'});return false}
    if(page===0){catalog=rows[0].curation_epoch;change=rows[0].change_epoch}
    let previous=cursor;for(const row of rows){if(!row||typeof row.game_id!=='string'||!/^[0-9a-f]{64}$/.test(row.game_id)||(previous!==null&&row.game_id<=previous)||row.curation_epoch!==catalog||row.change_epoch!==change||row.catalog_sha!==sha){setStatus({status:'unavailable'});return false}previous=row.game_id}
    items.push(...rows.map(row=>row.game_id));if(rows.length<8){setStatus({status:'ready',items});return true}cursor=rows.at(-1).game_id;
   }
   setStatus({status:'unavailable'});return false;
  }
  assert.equal(await collect(),true);assert.equal(snapshot.status,'ready');assert.equal(snapshot.items.length,9);assert.equal(requests.length,2);assert.equal(requests[1].p_after_game_id,key(8));assert.ok(requests[1].p_expected_catalog_epoch);assert.ok(requests[1].p_expected_change_epoch);
  requests=[];snapshots=[];changeAfterFirst=true;assert.equal(await collect(),false);assert.equal(requests.length,2);assert.deepEqual(snapshots,[{status:'loading'},{status:'unavailable'}]);assert.deepEqual(snapshot,{status:'unavailable'});
 }finally{await db.close()}
});
