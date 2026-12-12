'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {createFamilyGameRecommendationBrowserViewDraft:create}=require('../lib/family-game-recommendation-browser-view-draft');
const uid='11111111-1111-4111-8111-111111111111',link='22222222-2222-4222-8222-222222222222',i='33333333-3333-4333-8333-333333333333',p='44444444-4444-4444-8444-444444444444',c='55555555-5555-4555-8555-555555555555',risk={violence:'none',social:'none',purchases:'none',advertising:'none'};
const data=()=>({games:[{id:'example',genre:'puzzle',topics:['puzzle'],risks:{...risk},review:{state:'reviewed',source:'editorial',catalogVersion:'v1',revision:'r1'}}],policy:{personalize:true,interests:['puzzle'],maxRisks:{...risk},excludeIds:[]}});
function target(){const events=new Map();return {addEventListener(t,fn){if(!events.has(t))events.set(t,new Set());events.get(t).add(fn)},removeEventListener(t,fn){events.get(t)?.delete(fn)},emit(t){for(const fn of [...events.get(t)||[]])fn()},count(){return [...events.values()].reduce((a,s)=>a+s.size,0)}}}
function fixture(){const win=target(),doc={...target(),visibilityState:'visible'},nav={onLine:true};let stops=0;const callbacks=[],sub=fn=>{callbacks.push(fn);return ()=>stops++};return {win,doc,nav,emitSource:index=>callbacks[index](),get stops(){return stops},options:{window:win,document:doc,navigator:nav,getContext:()=>({enabled:true,userId:uid,linkId:link,identityEpoch:i,policyEpoch:p,catalogEpoch:c,catalogVersion:'v1'}),subscribeAccount:sub,subscribeLink:sub,subscribePolicy:sub,subscribeCatalog:sub}}}
test('each lifecycle transition permanently hides the view and removes all listeners',()=>{
 for(const [side,event] of [['doc','visibilitychange'],['doc','freeze'],['doc','resume'],['win','pagehide'],['win','pageshow'],['win','offline'],['win','online']]){const f=fixture(),v=create(f.options);assert.equal(v.refresh(data()),true);f[side].emit(event);assert.deepEqual(v.getSnapshot(),{status:'hidden'});assert.equal(v.refresh(data()),false);assert.equal(f.win.count()+f.doc.count(),0);assert.equal(f.stops,4);v.dispose()}
});
test('missed visibility and offline hints hide on read or refresh',()=>{
 for(const change of [f=>f.doc.visibilityState='hidden',f=>f.nav.onLine=false]){const f=fixture(),v=create(f.options);assert.equal(v.refresh(data()),true);change(f);assert.deepEqual(v.getSnapshot(),{status:'hidden'});assert.equal(f.stops,4)}
});
test('cannot create while hidden, offline, or without required browser APIs',()=>{
 for(const mutate of [f=>f.doc.visibilityState='hidden',f=>f.nav.onLine=false,f=>f.options.window=null,f=>delete f.doc.addEventListener]){const f=fixture();mutate(f);assert.throws(()=>create(f.options),/browser view unavailable/);assert.equal(f.stops,0)}
});
test('visibility change during ranking fails closed and removes listeners',()=>{
 const f=fixture(),v=create(f.options),item=data();Object.defineProperty(item.games[0],'review',{get(){f.doc.visibilityState='hidden';return {state:'reviewed',source:'editorial',catalogVersion:'v1',revision:'r1'}}});assert.equal(v.refresh(item),false);assert.deepEqual(v.getSnapshot(),{status:'hidden'});assert.equal(f.stops,4);assert.equal(f.win.count()+f.doc.count(),0);
});
test('partial registration failure and synchronous events clean up all resources',()=>{
 const f=fixture(),add=f.win.addEventListener;f.win.addEventListener=function(type,fn){if(type==='pageshow')throw Error('private');add.call(this,type,fn)};assert.throws(()=>create(f.options),/browser view unavailable/);assert.equal(f.win.count()+f.doc.count(),0);assert.equal(f.stops,4);
 const g=fixture(),subscribe=g.doc.addEventListener;g.doc.addEventListener=function(type,fn){subscribe.call(this,type,fn);fn()};assert.throws(()=>create(g.options),/browser view unavailable/);assert.equal(g.win.count()+g.doc.count(),0);assert.equal(g.stops,4);
});
test('account, link, policy or catalog invalidation removes browser listeners immediately',()=>{
 for(let n=0;n<4;n++){const f=fixture(),v=create(f.options);assert.equal(v.refresh(data()),true);f.emitSource(n);assert.deepEqual(v.getSnapshot(),{status:'hidden'});assert.equal(f.win.count()+f.doc.count(),0);assert.equal(f.stops,4)}
});
test('an observer-triggered pagehide cannot publish a stale ready result',()=>{
 const f=fixture(),v=create(f.options);let fired=false;v.subscribe(()=>{if(!fired){fired=true;f.win.emit('pagehide')}});assert.equal(v.refresh(data()),false);assert.deepEqual(v.getSnapshot(),{status:'hidden'});assert.equal(f.win.count()+f.doc.count(),0);assert.equal(f.stops,4);
});
