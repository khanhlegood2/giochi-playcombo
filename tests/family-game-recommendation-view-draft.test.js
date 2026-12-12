'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {createFamilyGameRecommendationViewDraft:create}=require('../lib/family-game-recommendation-view-draft');
const uid='11111111-1111-4111-8111-111111111111',link='22222222-2222-4222-8222-222222222222',identity='33333333-3333-4333-8333-333333333333',policyEpoch='44444444-4444-4444-8444-444444444444',catalogEpoch='55555555-5555-4555-8555-555555555555';
const risks={violence:'none',social:'none',purchases:'none',advertising:'none'};
const game={id:'example',genre:'puzzle',topics:['puzzle'],risks,review:{state:'reviewed',source:'editorial',catalogVersion:'v1',revision:'r1'}};
const input=()=>({games:[structuredClone(game)],policy:{personalize:true,interests:['puzzle'],maxRisks:{...risks},excludeIds:[]}});
function fixture(){let ctx={enabled:true,userId:uid,linkId:link,identityEpoch:identity,policyEpoch,catalogEpoch,catalogVersion:'v1'},stops=0;const calls=[];const sub=fn=>{calls.push(fn);return ()=>stops++};return {options:{getContext:()=>ctx,subscribeAccount:sub,subscribeLink:sub,subscribePolicy:sub,subscribeCatalog:sub},emit:i=>calls[i](),change:patch=>ctx={...ctx,...patch},get stops(){return stops}}}
test('snapshot is hidden until refresh, then exposes only immutable ID and reason',()=>{
 const f=fixture(),view=create(f.options);assert.deepEqual(view.getSnapshot(),{status:'hidden'});assert.equal(view.refresh(input()),true);const value=view.getSnapshot();assert.deepEqual(value,{status:'ready',items:[{gameId:'example',reason:{type:'interest',topic:'puzzle'}}]});assert.ok(Object.isFrozen(value)&&Object.isFrozen(value.items)&&Object.isFrozen(value.items[0].reason));view.dispose();assert.deepEqual(view.getSnapshot(),{status:'hidden'});assert.equal(f.stops,4);
});
test('all four hints close permanently and unsubscribe; invalidation is idempotent',()=>{
 for(let n=0;n<4;n++){const f=fixture(),v=create(f.options);let updates=0;v.subscribe(()=>updates++);v.refresh(input());f.emit(n);assert.deepEqual(v.getSnapshot(),{status:'hidden'});assert.equal(v.refresh(input()),false);v.dispose();f.emit(n);assert.equal(f.stops,4);assert.equal(updates,3);assert.throws(()=>v.subscribe(()=>{}),/unavailable/)}
});
test('missed hints do not leave results visible after context or epoch changes',()=>{
 for(const patch of [{enabled:false},{userId:link},{linkId:uid},{identityEpoch:link},{policyEpoch:link},{catalogEpoch:link},{catalogVersion:'v2'}]){const f=fixture(),v=create(f.options);v.refresh(input());f.change(patch);assert.deepEqual(v.getSnapshot(),{status:'hidden'});assert.equal(f.stops,4);assert.equal(v.refresh(input()),false)}
});
test('invalidation during compute or a reentrant observer cannot publish stale output',()=>{
 const f=fixture(),v=create(f.options);let fired=false,nested;v.subscribe(()=>{if(!fired){fired=true;nested=v.refresh(input())}});assert.equal(v.refresh(input()),true);assert.equal(nested,false);assert.equal(v.getSnapshot().status,'ready');
 const payload=input();Object.defineProperty(payload.games[0],'review',{get(){f.emit(2);return game.review}});assert.equal(v.refresh(payload),false);assert.deepEqual(v.getSnapshot(),{status:'hidden'});assert.equal(f.stops,4);
});
test('observers see old data hidden during refresh and never receive stale data on error',()=>{
 const f=fixture(),v=create(f.options),states=[];v.refresh(input());v.subscribe(()=>states.push(v.getSnapshot().status));assert.equal(v.refresh({games:[],policy:null}),false);assert.deepEqual(states,['hidden','unavailable']);assert.deepEqual(v.getSnapshot(),{status:'unavailable'});v.dispose();
});
test('synchronous registration invalidation and invalid subscriptions clean up acquired resources',()=>{
 const f=fixture();f.options.subscribePolicy=fn=>{fn();return ()=>{}};assert.throws(()=>create(f.options),/unavailable/);assert.equal(f.stops,2);
 const g=fixture();g.options.subscribeCatalog=()=>null;assert.throws(()=>create(g.options),/unavailable/);assert.equal(g.stops,3);
});
test('bad context or input is rejected without exposing error details',()=>{
 const f=fixture();f.change({identityEpoch:'not-an-epoch'});assert.throws(()=>create(f.options),/Recommendation view unavailable/);const g=fixture(),v=create(g.options);assert.equal(v.refresh({get games(){throw Error('secret')}}),false);assert.deepEqual(v.getSnapshot(),{status:'unavailable'});v.dispose();
});
test('policy or context changes when notifying hide even a freshly calculated result',()=>{
 const f=fixture(),v=create(f.options);v.subscribe(()=>{if(v.getSnapshot().status==='ready')f.change({policyEpoch:link})});assert.equal(v.refresh(input()),false);assert.deepEqual(v.getSnapshot(),{status:'hidden'});assert.equal(f.stops,4);
});
