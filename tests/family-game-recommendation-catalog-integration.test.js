'use strict';
// Fictional Supabase-shaped responses only. No live Auth, database or review.
const {test}=require('node:test'),assert=require('node:assert/strict');
const {collectFamilyRecommendationPagesDraft:collect}=require('../lib/family-game-recommendation-collector-draft');
const {prepareFamilyRecommendationCatalogDraft:prepare}=require('../lib/family-game-recommendation-catalog-draft');
const {createFamilyGameRecommendationViewDraft:createView}=require('../lib/family-game-recommendation-view-draft');
const uid='11111111-1111-4111-8111-111111111111',link='22222222-2222-4222-8222-222222222222',epoch='33333333-3333-4333-8333-333333333333',curation='44444444-4444-4444-8444-444444444444',rev='55555555-5555-4555-8555-555555555555',rev2='66666666-6666-4666-8666-666666666666',policyEpoch='77777777-7777-4777-8777-777777777777',sha='a'.repeat(40),risk={violence:'none',social:'none',purchases:'none',advertising:'none'};
const key=i=>i.toString(16).padStart(64,'0'),expected={userId:uid,linkId:link,epoch,revision:0,curationEpoch:curation,catalogSha:sha};
test('fictional paginated reader, metadata binding and context view compose without network',{timeout:5000},async()=>{
 let version=rev,calls=0,callbacks=[],stops=0;const row=i=>({game_id:key(i),curation_epoch:curation,review_revision:version,catalog_sha:sha}),sub=fn=>{callbacks.push(fn);return()=>stops++};const client={rpc(name,args){assert.equal(name,'game9k_family_curated_catalog');calls++;const all=Array.from({length:10},(_,i)=>row(i+1));return {abortSignal:async signal=>{assert.equal(signal.aborted,false);return {data:all.filter(x=>args.p_after_game_id===null||x.game_id>args.p_after_game_id).slice(0,8)}}}}};
 const reader={client,linkId:link,getContext:()=>({enabled:true,userId:uid,epoch,revision:0}),subscribeAccount:sub,subscribeLink:sub,subscribeCatalog:sub,expected:{curationEpoch:curation,catalogSha:sha},timeoutMs:1000};async function readPages(){const result=await collect(reader);assert.equal(result.status,'ok');return result.pages}
 const metadata=Array.from({length:10},(_,i)=>({gameId:key(i+1),reviewRevision:rev,catalogSha:sha,assessmentState:'reviewed',source:'editorial',genre:'puzzle',topics:['puzzle'],risks:{...risk}}));let pages=await readPages();assert.equal(calls,2);assert.equal(stops,3);let prepared=prepare({pages,metadata,expected});assert.equal(prepared.games.length,10);
 const view=createView({getContext:()=>({enabled:true,userId:uid,linkId:link,identityEpoch:epoch,policyEpoch,catalogEpoch:curation,catalogVersion:sha}),subscribeAccount:sub,subscribeLink:sub,subscribePolicy:sub,subscribeCatalog:sub});const policy={personalize:true,interests:['puzzle'],maxRisks:risk,excludeIds:[]};assert.equal(view.refresh({games:prepared.games,policy}),true);assert.equal(view.getSnapshot().items.length,8);callbacks[5]();assert.deepEqual(view.getSnapshot(),{status:'hidden'});assert.equal(stops,7);
 // Later review revisions cannot be paired with old assessments even if the
 // raw fields happen to look identical. No safety inference from stale data.
 version=rev2;pages=await readPages();prepared=prepare({pages,metadata,expected});assert.equal(prepared.status,'ok');assert.deepEqual(prepared.games,[]);assert.equal(calls,4);
});
