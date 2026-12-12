'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),{PGlite}=require('@electric-sql/pglite');
const owner='11111111-1111-4111-8111-111111111111',other='22222222-2222-4222-8222-222222222222';
test('new submissions require an owned, non-suspended profile and matching name without changing legacy rows',async()=>{
 const db=new PGlite();try{
 await db.exec("create role anon;create role authenticated;create role service_role;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to authenticated,anon;grant execute on function auth.uid() to authenticated,anon;");
 const migration='20261217000000_require_owned_studio_profile.sql';for(const f of fs.readdirSync('supabase/migrations').sort().filter(f=>f<migration))await db.exec(fs.readFileSync('supabase/migrations/'+f,'utf8'));
 await db.query('insert into auth.users values($1),($2)',[owner,other]);
 const insert=(uid,name)=>db.query(`insert into public.game9k_submissions(studio_user_id,studio_name,titolo,url,img,"desc",categoria) values($1,$2,'Game','https://example.invalid/game','https://example.invalid/image','Description','puzzle') returning id`,[uid,name]);
 await db.exec('set role authenticated');const as=id=>db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);await as(owner);const legacy=(await insert(owner,'Old name')).rows[0].id;
 await db.exec('reset role');await db.exec(fs.readFileSync('supabase/migrations/'+migration,'utf8'));await db.exec('set role authenticated');await as(owner);
 await assert.rejects(insert(owner,'Old name'),/Studio profile unavailable/);
 const id=(await db.query("select public.game9k_save_studio_profile($1,null,'Studio','','') id",[owner])).rows[0].id;
 await assert.rejects(insert(owner,'Wrong name'),/Studio profile unavailable/);
 for(const status of ['draft','pending','approved','rejected']){
  await db.exec('reset role');await db.query("update public.game9k_studio_profiles set status=$1, submitted_at=case when $1='draft' then null else now() end, reviewed_at=case when $1 in ('approved','rejected','suspended') then now() else null end, reviewed_by=case when $1 in ('approved','rejected','suspended') then user_id else null end, reason=case when $1 in ('rejected','suspended') then 'test' else null end where id=$2",[status,id]);await db.exec('set role authenticated');await as(owner);
  const row=(await insert(owner,'Studio')).rows[0];const actual=(await db.query('select studio_profile_id,studio_name from public.game9k_submissions where id=$1',[row.id])).rows[0];assert.equal(actual.studio_profile_id,id);assert.equal(actual.studio_name,'Studio');
 }
 await as(other);await assert.rejects(insert(owner,'Studio'));await assert.rejects(insert(other,'Studio'),/Studio profile unavailable/);
 await db.exec('reset role');await db.query("update public.game9k_studio_profiles set status='suspended',reason='test',submitted_at=now(),reviewed_at=now(),reviewed_by=user_id where id=$1",[id]);await db.exec('set role authenticated');await as(owner);await assert.rejects(insert(owner,'Studio'),/Studio profile unavailable/);
 const old=(await db.query('select studio_profile_id,studio_name from public.game9k_submissions where id=$1',[legacy])).rows[0];assert.equal(old.studio_profile_id,null);assert.equal(old.studio_name,'Old name');
 }finally{await db.close()}
});
