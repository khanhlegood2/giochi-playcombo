'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {collectFamilyRecommendationPagesDraft:collect}=require('../lib/family-game-recommendation-collector-draft');
const {prepareFamilyRecommendationCatalogDraft:prepare}=require('../lib/family-game-recommendation-catalog-draft');
const uid='11111111-1111-4111-8111-111111111111',link='22222222-2222-4222-8222-222222222222',epoch='33333333-3333-4333-8333-333333333333',curation='44444444-4444-4444-8444-444444444444',review='55555555-5555-4555-8555-555555555555',other='66666666-6666-4666-8666-666666666666',sha='a'.repeat(40),key=i=>i.toString(16).padStart(64,'0');
const row=i=>({game_id:key(i),curation_epoch:curation,review_revision:review,catalog_sha:sha});
const wait=()=>new Promise(r=>setImmediate(r)),watch=async promise=>Promise.race([promise,new Promise((_,reject)=>{const t=setTimeout(()=>reject(Error('watchdog')),1500);t.unref()})]);
function fixture(fetch){let ctx={enabled:true,userId:uid,epoch,revision:0},callbacks=[],calls=[],stops=0;const sub=fn=>{callbacks.push(fn);return()=>stops++};const client={rpc(name,args){calls.push(args);return {abortSignal:signal=>fetch(args,signal)}}};return {options:{client,linkId:link,getContext:()=>ctx,subscribeAccount:sub,subscribeLink:sub,subscribeCatalog:sub,expected:{curationEpoch:curation,catalogSha:sha},timeoutMs:1000},emit:i=>callbacks[i](),change:p=>ctx={...ctx,...p},get calls(){return calls},get stops(){return stops}}}
const fromRows=rows=>async args=>({data:rows.filter(x=>args.p_after_game_id===null||x.game_id>args.p_after_game_id).slice(0,8)});
test('collects the terminal page and validates its snapshot without any external traffic',async()=>{
 const rows=Array.from({length:10},(_,i)=>row(i+1)),f=fixture(fromRows(rows)),result=await collect(f.options);assert.equal(result.status,'ok');assert.equal(result.pages.length,2);assert.equal(result.pages[0].nextCursor.afterGameId,key(8));assert.equal(result.pages[1].nextCursor,null);assert.ok(Object.isFrozen(result)&&Object.isFrozen(result.pages));assert.equal(f.calls.length,2);assert.equal(f.stops,3);assert.equal(prepare({pages:result.pages,metadata:[],expected:{userId:uid,linkId:link,epoch,revision:0,curationEpoch:curation,catalogSha:sha}}).status,'ok');
});
test('rejects changed account, review epoch, SHA and malformed page without asking for another page',async()=>{
 for(const make of [()=>({data:Array.from({length:8},(_,i)=>({...row(i+1),catalog_sha:'b'.repeat(40)}))}),()=>({data:Array.from({length:8},(_,i)=>({...row(i+1),curation_epoch:other}))}),()=>({data:[row(2),row(1)]}),()=>({data:[]})]){const f=fixture(async()=>make()),result=await collect(f.options);assert.deepEqual(result,{status:'unavailable'});assert.equal(f.calls.length,1);assert.equal(f.stops,3)}
});
test('each hint cancels an ignored request and late results cannot start another page',async()=>{
 for(let i=0;i<3;i++){let done;const f=fixture(()=>new Promise(resolve=>done=resolve)),pending=collect(f.options);while(!done)await wait();f.emit(i);assert.deepEqual(await watch(pending),{status:'cancelled'});done({data:Array.from({length:8},(_,j)=>row(j+1))});await wait();assert.equal(f.calls.length,1);assert.equal(f.stops,3)}
});
test('timeout bounds an ignored page and suppresses its late continuation',async()=>{
 let done;const f=fixture(()=>new Promise(resolve=>done=resolve));f.options.timeoutMs=20;const pending=collect(f.options);while(!done)await wait();assert.deepEqual(await watch(pending),{status:'unavailable'});done({data:Array.from({length:8},(_,j)=>row(j+1))});await wait();assert.equal(f.calls.length,1);assert.equal(f.stops,3);
});
test('caller abort and same-account epoch changes prevent stale publication',async()=>{
 let done;const f=fixture(()=>new Promise(resolve=>done=resolve)),controller=new AbortController();f.options.signal=controller.signal;const pending=collect(f.options);while(!done)await wait();controller.abort();assert.deepEqual(await watch(pending),{status:'cancelled'});done({data:[row(1)]});await wait();assert.equal(f.calls.length,1);
 let done2;const g=fixture(()=>new Promise(resolve=>done2=resolve)),another=collect(g.options);while(!done2)await wait();g.change({epoch:other});done2({data:[row(1)]});assert.deepEqual(await watch(another),{status:'cancelled'});assert.equal(g.stops,3);
});
test('synchronous invalidation, invalid inputs and registration failure do not dispatch',async()=>{
 const f=fixture(fromRows([row(1)]));f.options.subscribeLink=fn=>{fn();return()=>{}};assert.deepEqual(await collect(f.options),{status:'cancelled'});assert.equal(f.calls.length,0);assert.equal(f.stops,1);
 const g=fixture(fromRows([row(1)]));g.options.subscribeLink=()=>{throw Error('secret')};assert.deepEqual(await collect(g.options),{status:'unavailable'});assert.equal(g.calls.length,0);assert.equal(g.stops,1);
 for(const timeoutMs of [0,NaN,Infinity,1.5,120001]){const x=fixture(fromRows([row(1)]));x.options.timeoutMs=timeoutMs;assert.deepEqual(await collect(x.options),{status:'unavailable'});assert.equal(x.calls.length,0)}
});
test('handles exactly 1000 rows with a required empty terminal page and rejects over-cap results',async()=>{
 const f=fixture(fromRows(Array.from({length:1000},(_,i)=>row(i+1))));f.options.timeoutMs=10000;const result=await collect(f.options);assert.equal(result.status,'ok');assert.equal(result.pages.length,126);assert.equal(f.calls.length,126);assert.equal(result.pages[125].items.length,0);
 const g=fixture(fromRows(Array.from({length:1001},(_,i)=>row(i+1))));g.options.timeoutMs=10000;assert.deepEqual(await collect(g.options),{status:'unavailable'});assert.equal(g.calls.length,126);
});
test('invalidation during subscription cleanup cannot return a stale successful snapshot',async()=>{
 const f=fixture(fromRows([row(1)])),original=f.options.subscribeCatalog;f.options.subscribeCatalog=fn=>{const stop=original(fn);return()=>{f.change({epoch:other});stop()}};assert.deepEqual(await collect(f.options),{status:'cancelled'});assert.equal(f.calls.length,1);assert.equal(f.stops,3);
 const g=fixture(fromRows([row(1)])),old=g.options.subscribeLink;g.options.subscribeLink=fn=>{const stop=old(fn);return()=>{fn();stop()}};assert.deepEqual(await collect(g.options),{status:'cancelled'});assert.equal(g.stops,3);
});
test('context change during builder creation stops before transport dispatch',async()=>{
 const f=fixture(fromRows([row(1)]));let sent=0;f.options.client={rpc(){f.change({epoch:other});return {abortSignal(){sent++;return Promise.resolve({data:[row(1)]})}}}};assert.deepEqual(await collect(f.options),{status:'cancelled'});assert.equal(sent,0);assert.equal(f.stops,3);
});
test('second-page timeout and mixed-version data never expose earlier pages',async()=>{
 for(const mode of ['timeout','sha']){let late,started;const ready=new Promise(r=>started=r),f=fixture((args)=>{if(args.p_after_game_id===null)return Promise.resolve({data:Array.from({length:8},(_,i)=>row(i+1))});started();return mode==='timeout'?new Promise(r=>late=r):Promise.resolve({data:[{...row(9),catalog_sha:'b'.repeat(40)}]})});f.options.timeoutMs=mode==='timeout'?20:1000;const pending=collect(f.options);await ready;assert.deepEqual(await watch(pending),{status:'unavailable'});if(late)late({data:[row(9)]});await wait();assert.equal(f.calls.length,2);assert.equal(f.stops,3)}
});
