'use strict';
// Negative experiments only. These demonstrate gaps in an old disposable
// cutover draft, not a migration or a production authorization audit.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),{PGlite}=require('@electric-sql/pglite');
const user='11111111-1111-4111-8111-111111111111',game='22222222-2222-4222-8222-222222222222',op='33333333-3333-4333-8333-333333333333';
const sql=name=>fs.readFileSync('supabase/drafts/'+name,'utf8');
async function setup(){const db=new PGlite();try{await db.exec("create role anon;create role authenticated;create role service_role;create role review_legacy;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to authenticated;grant execute on function auth.uid() to authenticated;");for(const f of ['gamehub_profiles_reviews.sql','gamehub_review_fence.sql','gamehub_review_receipt_experiment.sql','gamehub_review_receipt_order_experiment.sql','gamehub_review_bound_operation_experiment.sql'])await db.exec(sql(f));await db.query('insert into auth.users values($1)',[user]);await db.query('insert into public.game9k_hub_catalog_draft(id,source_key) values($1,$2)',[game,'a'.repeat(64)]);await db.query("insert into public.game9k_hub_profiles_draft(user_id,username,display_name,declared_role) values($1,'sample-user','Sample','player')",[user]);return db}catch(e){await db.close();throw e}}
const ordered='public.game9k_hub_test_ordered_receipted_save_draft(uuid,uuid,uuid,uuid,uuid,uuid,integer,text,boolean)',prepared='public.game9k_hub_test_bound_prepare_draft(uuid,uuid,uuid,uuid,uuid,integer,text,boolean,boolean)';
test('old cutover succeeds despite inherited legacy RPC allowing bound-intent bypass',{timeout:30000},async()=>{const db=await setup();try{
 const profile=(await db.query('select revision from public.game9k_hub_profiles_draft where user_id=$1',[user])).rows[0].revision;
 await db.exec(`grant review_legacy to authenticated;grant execute on function ${ordered} to review_legacy;grant execute on function ${prepared} to authenticated;`);
 await db.exec(sql('gamehub_review_fenced_cutover_experiment.sql'));
 assert.equal((await db.query("select to_regprocedure('public.game9k_hub_save_review_draft(uuid,uuid,uuid,uuid,integer,text,boolean)') v")).rows[0].v,null);
 assert.equal((await db.query('select has_function_privilege($1,$2,$3) v',['authenticated',ordered,'execute'])).rows[0].v,true);
 await db.exec('set role authenticated');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[user]);const token=(await db.query("select public.game9k_hub_test_bound_prepare_draft($1,$2,$3,$4,null,5,'Original',true,true) v",[user,op,game,profile])).rows[0].v;
 await db.query("select public.game9k_hub_test_ordered_receipted_save_draft($1,$2,$3,$4,$5,null,5,'Different',true)",[user,op,game,profile,token]);await db.exec('reset role');assert.equal((await db.query('select content from public.game9k_hub_reviews_draft')).rows[0].content,'Different');
 }finally{await db.close()}});
test('table-only cutover check misses inherited column privileges',{timeout:30000},async()=>{const db=await setup();try{
 await db.exec('grant review_legacy to authenticated;grant update(content) on public.game9k_hub_reviews_draft to review_legacy;');
 await db.exec(sql('gamehub_review_fenced_cutover_experiment.sql'));
 assert.equal((await db.query("select has_table_privilege('authenticated','public.game9k_hub_reviews_draft','UPDATE') v")).rows[0].v,false);
 assert.equal((await db.query("select has_column_privilege('authenticated','public.game9k_hub_reviews_draft','content','UPDATE') v")).rows[0].v,true);
 // This proves an overlooked ACL, not by itself an exploitable write: RLS,
 // column SELECT/WHERE access, role assumptions and policy configuration matter.
 }finally{await db.close()}});
test('table and function ACL checks miss an executable security-definer wrapper',{timeout:30000},async()=>{const db=await setup();try{
 const profile=(await db.query('select revision from public.game9k_hub_profiles_draft where user_id=$1',[user])).rows[0].revision;
 await db.exec(`create function public.test_legacy_wrapper(p_user uuid,p_op uuid,p_game uuid,p_profile uuid,p_intent uuid) returns uuid language sql security definer set search_path='' as $$select public.game9k_hub_test_ordered_receipted_save_draft(p_user,p_op,p_game,p_profile,p_intent,null,5,'Wrapper bypass',true)$$;revoke all on function public.test_legacy_wrapper(uuid,uuid,uuid,uuid,uuid) from public;grant execute on function public.test_legacy_wrapper(uuid,uuid,uuid,uuid,uuid) to authenticated;grant execute on function ${prepared} to authenticated;`);
 await db.exec(sql('gamehub_review_fenced_cutover_experiment.sql'));
 assert.equal((await db.query('select has_function_privilege($1,$2,$3) v',['authenticated',ordered,'execute'])).rows[0].v,false);
 await db.exec('set role authenticated');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[user]);const token=(await db.query("select public.game9k_hub_test_bound_prepare_draft($1,$2,$3,$4,null,5,'Original',true,true) v",[user,op,game,profile])).rows[0].v;
 await db.query('select public.test_legacy_wrapper($1,$2,$3,$4,$5)',[user,op,game,profile,token]);await db.exec('reset role');assert.equal((await db.query('select content from public.game9k_hub_reviews_draft')).rows[0].content,'Wrapper bypass');
 }finally{await db.close()}});
test('read-only inventory exposes inherited column ACL and arbitrary wrapper metadata',{timeout:30000},async()=>{const db=await setup();try{
 await db.exec(`grant review_legacy to authenticated;grant update(content) on public.game9k_hub_reviews_draft to review_legacy;create function public.test_arbitrary_wrapper() returns integer language sql security definer set search_path='' as $$select 1$$;revoke all on function public.test_arbitrary_wrapper() from public;grant execute on function public.test_arbitrary_wrapper() to authenticated;`);
 const results=await db.exec(fs.readFileSync('supabase/preflight/gamehub_review_acl_inventory_disposable.sql','utf8'));const rows=results.flatMap(r=>r.rows||[]),column=rows.find(r=>r.rolname==='authenticated'&&r.relname==='game9k_hub_reviews_draft'&&r.attname==='content'&&r.privilege==='UPDATE'),wrapper=rows.find(r=>r.rolname==='authenticated'&&String(r.signature).includes('test_arbitrary_wrapper'));
 assert.equal(column.table_allowed,false);assert.equal(column.column_allowed,true);assert.equal(wrapper.security_definer,true);assert.equal(wrapper.execute_allowed,true);assert.equal(rows.some(r=>r.rolname==='authenticated'&&r.member_of==='review_legacy'&&r.is_member),true);
 }finally{await db.close()}});
