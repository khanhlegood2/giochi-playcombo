'use strict';
// Counterexample only: fictional tables in a disposable PostgreSQL cluster.
// This does not implement or recommend a sequence-based fence.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process'),{Client}=require('pg');
const bin=process.env.FAMILY_TEST_PG_BIN;
test('nontransactional sequence is not a committed review snapshot version',{skip:!bin,timeout:120000},async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'catalog-sequence-pg-')),data=path.join(root,'data'),socket=path.join(root,'socket');fs.mkdirSync(socket);const run=(exe,args)=>execFileSync(path.join(bin,exe),args,{stdio:'pipe'});let started=false;const clients=[];
 try{
  run('initdb',['-D',data,'-A','trust','-U','postgres','--no-locale','--encoding=UTF8']);run('pg_ctl',['-D',data,'-l',path.join(root,'log'),'-o',`-F -c listen_addresses='' -c unix_socket_directories=${socket}`,'-w','start']);started=true;
  const connect=async()=>{const c=new Client({host:socket,user:'postgres',database:'postgres',port:5432});await c.connect();clients.push(c);return c};const admin=await connect(),writer=await connect(),reader=await connect();
  await admin.query('create sequence sample_epoch; create table sample_review(id integer primary key, approved boolean not null); insert into sample_review values (1,true),(2,true)');await admin.query("select nextval('sample_epoch')");
  // Allocate version 2, but do not commit the row update. Sequence state is
  // immediately visible while the review change remains invisible to readers.
  await writer.query('begin');const allocated=(await writer.query("select nextval('sample_epoch') v")).rows[0].v;await writer.query('update sample_review set approved=false where id=1');
  const first=(await reader.query('select id,approved,(select last_value from sample_epoch) epoch from sample_review where id>0 order by id limit 1')).rows[0];assert.equal(first.id,1);assert.equal(first.approved,true);assert.equal(first.epoch,allocated);
  await writer.query('commit');const second=(await reader.query('select id,approved,(select last_value from sample_epoch) epoch from sample_review where id>$1 order by id limit 1',[first.id])).rows[0];assert.equal(second.id,2);assert.equal(second.epoch,first.epoch);
  // A matching token would falsely accept the chain although its first item
  // was withdrawn between pages; the current committed row is already false.
  assert.equal((await reader.query('select approved from sample_review where id=1')).rows[0].approved,false);
  // Conversely a rolled-back write advances the sequence without any committed
  // content change, so the same scheme can invalidate a chain unnecessarily.
  const before=(await reader.query('select last_value v from sample_epoch')).rows[0].v;await writer.query('begin');await writer.query("select nextval('sample_epoch')");await writer.query('update sample_review set approved=false where id=2');await writer.query('rollback');const after=(await reader.query('select last_value v from sample_epoch')).rows[0].v;assert.notEqual(after,before);assert.equal((await reader.query('select approved from sample_review where id=2')).rows[0].approved,true);
 }finally{for(const c of clients)await c.end().catch(()=>{});if(started)run('pg_ctl',['-D',data,'-m','immediate','-w','stop']);fs.rmSync(root,{recursive:true,force:true})}
});
