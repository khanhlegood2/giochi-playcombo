'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {createFamilyGameRecommendationSessionDraft:create}=require('../lib/family-game-recommendation-session-draft');
const uid='11111111-1111-4111-8111-111111111111',link='22222222-2222-4222-8222-222222222222',epoch='33333333-3333-4333-8333-333333333333',curation='44444444-4444-4444-8444-444444444444',rev='55555555-5555-4555-8555-555555555555',other='66666666-6666-4666-8666-666666666666',policyEpoch='77777777-7777-4777-8777-777777777777',sha='a'.repeat(40),risk={violence:'none',social:'none',purchases:'none',advertising:'none'},key=i=>i.toString(16).padStart(64,'0');
const row=i=>({game_id:key(i),curation_epoch:curation,review_revision:rev,catalog_sha:sha});
const meta=i=>({gameId:key(i),reviewRevision:rev,catalogSha:sha,assessmentState:'reviewed',source:'editorial',genre:'puzzle',topics:['puzzle'],risks:{...risk}});
const input=()=>({metadata:[meta(1)],policy:{personalize:true,interests:['puzzle'],maxRisks:{...risk},excludeIds:[]}});
const wait=()=>new Promise(r=>setImmediate(r));
function fixture(fetch){let ctx={enabled:true,userId:uid,linkId:link,identityEpoch:epoch,policyEpoch,catalogEpoch:curation,catalogVersion:sha,progressRevision:0},callbacks=[],calls=0,stops=0;const sub=fn=>{callbacks.push(fn);return()=>stops++};return {options:{client:{rpc(){calls++;return {abortSignal:signal=>fetch(signal)}}},getContext:()=>ctx,subscribeAccount:sub,subscribeLink:sub,subscribePolicy:sub,subscribeCatalog:sub,timeoutMs:1000},emit:i=>callbacks[i](),change:p=>ctx={...ctx,...p},get calls(){return calls},get stops(){return stops}}}
test('collects, binds and ranks fictional pages while retaining a single continuous guard',async()=>{
 const f=fixture(async()=>({data:[row(1)]})),view=create(f.options),states=[];view.subscribe(()=>states.push(view.getSnapshot().status));assert.deepEqual(view.getSnapshot(),{status:'hidden'});assert.equal(await view.refresh(input()),true);assert.deepEqual(view.getSnapshot(),{status:'ready',items:[{gameId:key(1),reason:{type:'interest',topic:'puzzle'}}]});assert.deepEqual(states,['loading','ready']);assert.equal(f.calls,1);assert.equal(f.stops,0);f.emit(2);assert.deepEqual(view.getSnapshot(),{status:'hidden'});assert.equal(f.stops,4);assert.equal(await view.refresh(input()),false);
});
test('caller mutation during an in-flight page cannot change metadata or interest capture',async()=>{
 let finish;const f=fixture(()=>new Promise(r=>finish=r)),view=create(f.options),value=input(),pending=view.refresh(value);while(!finish)await wait();value.metadata[0].risks.violence='intense';value.metadata[0].topics=['arcade'];value.policy.interests=['arcade'];finish({data:[row(1)]});assert.equal(await pending,true);assert.deepEqual(view.getSnapshot().items[0].reason,{type:'interest',topic:'puzzle'});view.dispose();
});
test('each invalidation hides pending and ready results; late responses never restore them',async()=>{
 for(let i=0;i<4;i++){let finish;const f=fixture(()=>new Promise(r=>finish=r)),view=create(f.options),pending=view.refresh(input());while(!finish)await wait();assert.deepEqual(view.getSnapshot(),{status:'loading'});f.emit(i);assert.deepEqual(view.getSnapshot(),{status:'hidden'});assert.equal(await pending,false);finish({data:[row(1)]});await wait();assert.deepEqual(view.getSnapshot(),{status:'hidden'});assert.equal(f.calls,1);assert.equal(f.stops,4)}
});
test('lost notifications still close on changed epochs, revisions or link',async()=>{
 for(const patch of [{identityEpoch:other},{policyEpoch:other},{catalogEpoch:other},{catalogVersion:'b'.repeat(40)},{progressRevision:1},{linkId:uid},{enabled:false}]){const f=fixture(async()=>({data:[row(1)]})),view=create(f.options);assert.equal(await view.refresh(input()),true);f.change(patch);assert.deepEqual(view.getSnapshot(),{status:'hidden'});assert.equal(f.stops,4)}
});
test('no partial page is shown while loading and failed refresh hides previous result',async()=>{
 let resolve,call=0;const f=fixture(()=>{call++;return call===1?Promise.resolve({data:[row(1)]}):new Promise(r=>resolve=r)}),view=create(f.options),states=[];assert.equal(await view.refresh(input()),true);view.subscribe(()=>states.push(view.getSnapshot().status));const pending=view.refresh(input());assert.deepEqual(view.getSnapshot(),{status:'loading'});assert.equal(await view.refresh(input()),false);while(!resolve)await wait();resolve({error:{message:'private'}});assert.equal(await pending,false);assert.deepEqual(view.getSnapshot(),{status:'unavailable'});assert.deepEqual(states,['loading','unavailable']);view.dispose();
});
test('unknown assessments remain excluded and opt-out never reads interests',async()=>{
 const f=fixture(async()=>({data:[row(1)]})),view=create(f.options),value=input();value.metadata[0].risks.social='unknown';Object.defineProperty(value.policy,'interests',{get(){throw Error('must not access')}});value.policy.personalize=false;assert.equal(await view.refresh(value),true);assert.deepEqual(view.getSnapshot(),{status:'ready',items:[]});view.dispose();
});
test('input getter invalidation before dispatch and observer invalidation fail closed',async()=>{
 const f=fixture(async()=>({data:[row(1)]})),view=create(f.options),value=input();Object.defineProperty(value,'metadata',{get(){f.emit(3);return [meta(1)]}});assert.equal(await view.refresh(value),false);assert.equal(f.calls,0);assert.deepEqual(view.getSnapshot(),{status:'hidden'});
 const g=fixture(async()=>({data:[row(1)]})),v=create(g.options);v.subscribe(()=>{if(v.getSnapshot().status==='ready')g.change({policyEpoch:other})});assert.equal(await v.refresh(input()),false);assert.deepEqual(v.getSnapshot(),{status:'hidden'});assert.equal(g.stops,4);
});
test('failed registration, malformed inputs and timeout fail closed with no details',async()=>{
 const f=fixture(async()=>({data:[row(1)]}));f.options.subscribePolicy=fn=>{fn();return ()=>{}};assert.throws(()=>create(f.options),/unavailable/);assert.equal(f.stops,2);assert.equal(f.calls,0);
 const g=fixture(async()=>({data:[row(1)]})),v=create(g.options);assert.equal(await v.refresh({metadata:[meta(1)],policy:null}),false);assert.equal(g.calls,0);assert.deepEqual(v.getSnapshot(),{status:'unavailable'});v.dispose();
 const h=fixture(()=>new Promise(()=>{}));h.options.timeoutMs=20;const hview=create(h.options);assert.equal(await hview.refresh(input()),false);assert.deepEqual(hview.getSnapshot(),{status:'unavailable'});hview.dispose();
});
test('self-growing input is capped before dispatch',async()=>{
 const f=fixture(async()=>({data:[row(1)]})),view=create(f.options),value=input(),array=value.metadata;const grow=()=>{const entry=meta(1);Object.defineProperty(entry,'source',{get(){array.push(grow());return 'editorial'}});return entry};array[0]=grow();assert.equal(await view.refresh(value),false);assert.equal(f.calls,0);assert.deepEqual(view.getSnapshot(),{status:'unavailable'});view.dispose();
});
test('a new result cannot be published after a policy switch that reverts to the same visible account',async()=>{
 let resolve;const f=fixture(()=>new Promise(r=>resolve=r)),view=create(f.options),pending=view.refresh(input());while(!resolve)await wait();f.change({policyEpoch:other});f.emit(2);f.change({policyEpoch});resolve({data:[row(1)]});assert.equal(await pending,false);assert.deepEqual(view.getSnapshot(),{status:'hidden'});assert.equal(f.stops,4);
});
test('custom iterator cannot hide a user exclusion before catalog dispatch',async()=>{
 const f=fixture(async()=>({data:[row(1)]})),view=create(f.options),value=input();value.policy.excludeIds=[key(1)];value.policy.excludeIds[Symbol.iterator]=function*(){};assert.equal(await view.refresh(value),false);assert.equal(f.calls,0);assert.deepEqual(view.getSnapshot(),{status:'unavailable'});view.dispose();
});
test('changing iterator getter cannot hide an exclusion after validation',async()=>{
 const f=fixture(async()=>({data:[row(1)]})),view=create(f.options),value=input();value.policy.excludeIds=[key(1)];let reads=0;Object.defineProperty(value.policy.excludeIds,Symbol.iterator,{get(){reads++;return reads===1?Array.prototype[Symbol.iterator]:function*(){}}});assert.equal(await view.refresh(value),true);assert.deepEqual(view.getSnapshot(),{status:'ready',items:[]});assert.equal(reads,1);view.dispose();
});
