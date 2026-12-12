'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {prepareFamilyRecommendationCatalogDraft:prepare}=require('../lib/family-game-recommendation-catalog-draft');
const {recommendFamilyGamesDraft:recommend}=require('../lib/family-game-recommendation-draft');
const uid='11111111-1111-4111-8111-111111111111',link='22222222-2222-4222-8222-222222222222',epoch='33333333-3333-4333-8333-333333333333',curation='44444444-4444-4444-8444-444444444444',rev='55555555-5555-4555-8555-555555555555',rev2='66666666-6666-4666-8666-666666666666',sha='a'.repeat(40),risk={violence:'none',social:'none',purchases:'none',advertising:'none'};
const key=i=>i.toString(16).padStart(64,'0');
const row=i=>({gameId:key(i),curationEpoch:curation,reviewRevision:rev,catalogSha:sha});
const metadata=i=>({gameId:key(i),reviewRevision:rev,catalogSha:sha,assessmentState:'reviewed',source:'editorial',genre:'puzzle',topics:['puzzle'],risks:{...risk}});
const expected={userId:uid,linkId:link,epoch,revision:0,curationEpoch:curation,catalogSha:sha};
function page(items,nextCursor=null){return {status:'ok',userId:uid,linkId:link,epoch,revision:0,catalogEpoch:curation,items,nextCursor}}
function fixture(n=10){const rows=Array.from({length:n},(_,i)=>row(i+1)),pages=[];for(let i=0;i<rows.length;i+=8){const items=rows.slice(i,i+8);pages.push(page(items,items.length===8?{afterGameId:items[7].gameId,curationEpoch:curation}:null))}if(n%8===0)pages.push(page([]));return {pages,metadata:rows.map((_,i)=>metadata(i+1)),expected:{...expected}}}
const policy={personalize:true,interests:['puzzle'],excludeIds:[],maxRisks:risk};
test('joins paginated curated IDs to metadata with exact review revision, then ranks',()=>{
 const f=fixture(),result=prepare(f);assert.equal(result.status,'ok');assert.equal(result.games.length,10);assert.ok(Object.isFrozen(result)&&Object.isFrozen(result.games)&&Object.isFrozen(result.games[0])&&Object.isFrozen(result.games[0].risks));const ranked=recommend({games:result.games,policy,catalogVersion:sha,limit:20});assert.equal(ranked.status,'ok');assert.equal(ranked.items.length,10);assert.equal(ranked.items[0].gameId,key(1));
 f.metadata[0].risks.violence='intense';assert.equal(result.games[0].risks.violence,'none');
});
test('missing, unreviewed and changed metadata cannot supply a recommendation',()=>{
 const f=fixture(4);f.metadata[0].reviewRevision=rev2;f.metadata[1].assessmentState='withdrawn';f.metadata[2].source='user';f.metadata.pop();const result=prepare(f);assert.equal(result.status,'ok');assert.deepEqual(result.games,[]);assert.deepEqual(recommend({games:result.games,policy,catalogVersion:sha}),{status:'ok',items:[]});
});
test('an existing review does not turn missing or unknown risk metadata into none',()=>{
 const f=fixture(3);delete f.metadata[0].risks.violence;f.metadata[1].risks.violence='unknown';f.metadata[2].risks.violence='mild';const result=prepare(f);assert.equal(result.status,'ok');assert.deepEqual(recommend({games:result.games,policy,catalogVersion:sha}).items,[]);
});
test('partial pages, stale context and invalid cursor chains fail closed',()=>{
 for(const mutate of [f=>f.pages.pop(),f=>f.pages[0].nextCursor.afterGameId=key(1),f=>f.pages[0].nextCursor.curationEpoch=rev2,f=>f.pages[1].catalogEpoch=rev2,f=>f.pages[1].userId=link,f=>f.pages[1].linkId=uid,f=>f.pages[1].epoch=rev2,f=>f.pages[1].revision=1,f=>f.pages[1].items[0].catalogSha='b'.repeat(40),f=>f.pages[1].items[0].curationEpoch=rev2,f=>f.pages[1].items[0].gameId=key(1),f=>f.pages.push(page([])),f=>f.pages[1].nextCursor={afterGameId:key(10),curationEpoch:curation}]){const f=fixture();mutate(f);assert.deepEqual(prepare(f),{status:'unavailable'})}
});
test('duplicate metadata, mismatched catalogs, invalid keys and ambiguous empty pages are rejected',()=>{
 for(const mutate of [f=>f.metadata.push({...f.metadata[0]}),f=>f.metadata[0].catalogSha='b'.repeat(40),f=>f.metadata[0].gameId='../x',f=>f.metadata[0].reviewRevision='bad',f=>f.expected.catalogSha='bad',f=>f.pages[0].items[0].reviewRevision='bad']){const f=fixture(2);mutate(f);assert.deepEqual(prepare(f),{status:'unavailable'})}
 assert.deepEqual(prepare({pages:[{...page([]),catalogEpoch:null}],metadata:[],expected}),{status:'unavailable'});assert.deepEqual(prepare(null),{status:'unavailable'});
});
test('full final pages require an empty terminal page and global 1000-item limit',()=>{
 const eight=fixture(8);assert.equal(prepare(eight).status,'ok');eight.pages.pop();assert.deepEqual(prepare(eight),{status:'unavailable'});const max=fixture(1000);assert.equal(max.pages.length,126);assert.equal(prepare(max).games.length,1000);assert.deepEqual(prepare(fixture(1001)),{status:'unavailable'});
});
test('uncurated metadata cannot add a game; inputs and output remain detached',()=>{
 const f=fixture(1),original=structuredClone(f);f.metadata.push(metadata(2));const result=prepare(f);assert.equal(result.games.length,1);assert.equal(result.games[0].id,key(1));f.metadata[0].topics.push('creative');assert.deepEqual(result.games[0].topics,['puzzle']);assert.deepEqual(original.pages,fixture(1).pages);
});
test('non-scalar metadata cannot be retained or silently treated as valid',()=>{
 const f=fixture(3),shared={value:'none'};f.metadata[0].topics=[shared];f.metadata[1].risks.social=shared;f.metadata[2].genre=shared;const result=prepare(f);assert.equal(result.status,'ok');assert.equal(result.games[0].topics,null);assert.equal(result.games[1].risks,null);assert.equal(result.games[2].genre,null);assert.deepEqual(recommend({games:result.games,policy,catalogVersion:sha}).items,[]);
});
test('inherited or changing page identities cannot bypass page validation',()=>{
 const f=fixture(1);f.pages[0]=Object.create(f.pages[0]);assert.deepEqual(prepare(f),{status:'unavailable'});const g=fixture(1);g.pages[0].items[0]=Object.create(g.pages[0].items[0]);assert.deepEqual(prepare(g),{status:'unavailable'});const h=fixture(1);let calls=0,real=h.pages[0].items;Object.defineProperty(h.pages[0],'items',{enumerable:true,get(){calls++;return calls===1?real:[]}});assert.equal(prepare(h).games.length,1);assert.equal(calls,1);
});
test('a well-shaped page chain cannot prove the server did not omit an item',()=>{
 const f=fixture(10);f.pages[1].items.shift();const result=prepare(f);assert.equal(result.status,'ok');assert.equal(result.games.length,9);assert.equal(result.games.some(x=>x.id===key(9)),false);
});
test('the row cap is enforced even if no metadata is supplied',()=>{
 const f=fixture(1001);f.metadata=[];assert.deepEqual(prepare(f),{status:'unavailable'});
});
test('inherited assessment attributes are not copied into the result',()=>{
 const f=fixture(1),entry=f.metadata[0],proto={genre:entry.genre,topics:entry.topics,risks:entry.risks};delete entry.genre;delete entry.topics;delete entry.risks;Object.setPrototypeOf(entry,proto);const result=prepare(f);assert.equal(result.status,'ok');assert.equal(result.games[0].genre,null);assert.equal(result.games[0].topics,null);assert.equal(result.games[0].risks,null);assert.deepEqual(recommend({games:result.games,policy,catalogVersion:sha}).items,[]);
});
test('array iterators exceeding declared limits cannot bypass bounded joins',()=>{
 const f=fixture(1);let entries=0;f.metadata[Symbol.iterator]=function*(){for(let i=1;i<=1001;i++){entries++;yield metadata(i)}};assert.deepEqual(prepare(f),{status:'unavailable'});assert.equal(entries,0);
 const g=fixture(1);let items=0;g.pages[0].items[Symbol.iterator]=function*(){for(let i=1;i<=9;i++){items++;yield row(i)}};assert.deepEqual(prepare(g),{status:'unavailable'});assert.equal(items,0);
 const h=fixture(1);let topics=0;h.metadata[0].topics[Symbol.iterator]=function*(){for(let i=0;i<7;i++){topics++;yield 'puzzle'}};assert.deepEqual(prepare(h),{status:'unavailable'});assert.equal(topics,0);
});
