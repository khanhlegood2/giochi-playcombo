'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {recommendFamilyGamesDraft:recommend}=require('../lib/family-game-recommendation-draft');
const risks={violence:'none',social:'none',purchases:'none',advertising:'none'},review={state:'reviewed',source:'editorial',catalogVersion:'v1',revision:'r1'};
const row=(id,genre='puzzle',topics=[genre])=>({id,genre,topics,risks:{...risks},review:{...review}});
const policy=(extra={})=>({personalize:true,interests:['puzzle'],maxRisks:{...risks},excludeIds:[],...extra});
const run=(games,options={})=>recommend({games,policy:policy(),catalogVersion:'v1',...options});
test('filters explicit exclusions, unreviewed, stale, incomplete, unknown and excessive risks before ranking',()=>{
 const items=[row('approved'),row('excluded'),{...row('pending'),review:{...review,state:'pending'}},{...row('withdrawn'),review:{...review,state:'withdrawn'}},{...row('stale'),review:{...review,catalogVersion:'v0'}},{...row('unknown'),risks:{...risks,violence:'unknown'}},{...row('missing'),risks:{...risks,violence:undefined}},{...row('excess'),risks:{...risks,social:'mild'}},{...row('extra'),risks:{...risks,other:'none'}},{...row('bad-topics'),topics:['puzzle','mystery']},{...row('unverified'),review:{...review,source:'user'}}];
 const result=run(items,{policy:policy({excludeIds:['excluded']})});assert.equal(result.status,'ok');assert.deepEqual(result.items,[{gameId:'approved',reason:{type:'interest',topic:'puzzle'}}]);
});
test('interest overlap ranks first; deterministic tie diversity and clear fallback reasons',()=>{
 const items=[row('a','puzzle',['puzzle']),row('b','puzzle',['puzzle']),row('c','creative',['puzzle']),row('d','arcade',['arcade']),row('e','strategy',['puzzle','creative'])],p=policy({interests:['creative','puzzle']});const expected=['e','a','c','b','d'];const result=run(items,{policy:p});assert.deepEqual(result.items.map(x=>x.gameId),expected);assert.deepEqual(result.items[0].reason,{type:'interest',topic:'puzzle'});assert.deepEqual(result.items[4].reason,{type:'catalog'});assert.deepEqual(run([...items].reverse(),{policy:p}),result);
});
test('opt-out does not access or use interests; returns deterministic non-personalized order',()=>{
 const p=policy({personalize:false});Object.defineProperty(p,'interests',{get(){throw Error('must not read')}});const result=run([row('c','creative'),row('b'),row('a')],{policy:p});assert.deepEqual(result.items.map(x=>x.gameId),['a','c','b']);assert.ok(result.items.every(x=>x.reason.type==='catalog'));
});
test('invalid policy, ambiguous IDs, malformed catalog and unbounded requests fail closed',()=>{
 for(const p of [null,policy({maxRisks:{}}),policy({maxRisks:{...risks,violence:'unknown'}}),policy({personalize:true,interests:['bogus']}),policy({interests:['puzzle','puzzle']}),policy({excludeIds:['x','x']}),policy({personalize:'yes'})])assert.deepEqual(run([row('a')],{policy:p}),{status:'unavailable'});
 for(const games of [null,Array(1001).fill(row('a')),[row('a'),row('a')],[row('a'),null],[row('../bad')]])assert.deepEqual(run(games),{status:'unavailable'});
 for(const options of [{catalogVersion:''},{limit:0},{limit:21},{limit:1.5}])assert.deepEqual(run([row('a')],options),{status:'unavailable'});
});
test('results are detached, deeply frozen and bounded; no input is modified',()=>{
 const games=[row('a'),row('b'),row('c')],copy=structuredClone(games),result=run(games,{limit:2});assert.deepEqual(games,copy);assert.equal(result.items.length,2);assert.ok(Object.isFrozen(result)&&Object.isFrozen(result.items)&&Object.isFrozen(result.items[0])&&Object.isFrozen(result.items[0].reason));games[0].id='changed';assert.equal(result.items[0].gameId,'a');
});
test('max risk policy applies independently to each field; missing metadata never becomes safe',()=>{
 const rows=[row('a'),{...row('b'),risks:{...risks,violence:'mild'}},{...row('c'),risks:{...risks,advertising:'mild'}},{...row('d'),risks:{...risks,social:'intense'}}];const result=run(rows,{policy:policy({maxRisks:{...risks,violence:'mild'}})});assert.deepEqual(result.items.map(x=>x.gameId),['a','b']);assert.deepEqual(run([{...row('e'),risks:null}]).items,[]);
});
test('empty inputs and no matches have a non-personalized, opt-in independent baseline',()=>{
 assert.deepEqual(run([]),{status:'ok',items:[]});assert.deepEqual(run([row('b','arcade'),row('a','creative')],{policy:policy({interests:[]})}).items.map(x=>x.reason),[{type:'catalog'},{type:'catalog'}]);
});
test('hostile getters fail closed without leaking details',()=>{
 const entry=row('a');Object.defineProperty(entry,'review',{get(){throw Error('secret')}});assert.deepEqual(run([entry]),{status:'unavailable'});const p=policy();Object.defineProperty(p,'personalize',{get(){throw Error('secret')}});assert.deepEqual(run([],{policy:p}),{status:'unavailable'});
});
test('changing getters cannot substitute a different ID or lower a captured risk',()=>{
 let reads=0;const changing=row('a');Object.defineProperty(changing,'id',{enumerable:true,get(){return ++reads===1?'a':'other'}});const out=run([changing]);assert.equal(reads,1);assert.equal(out.items[0].gameId,'a');
 let levelReads=0;const item=row('b');Object.defineProperty(item.risks,'violence',{enumerable:true,get(){levelReads++;return levelReads===1?'intense':'none'}});assert.deepEqual(run([item]).items,[]);assert.equal(levelReads,1);
});
test('required data cannot be inherited from an untrusted prototype',()=>{
 const item=row('a');item.review=Object.create(review);assert.deepEqual(run([item]).items,[]);const entry=Object.create(row('a'));assert.deepEqual(run([entry]),{status:'unavailable'});const p=Object.create(policy());assert.deepEqual(run([],{policy:p}),{status:'unavailable'});const incomplete=row('b');incomplete.risks=Object.create(risks);assert.deepEqual(run([incomplete]).items,[]);
});
test('permutation and stricter policy never introduce an ineligible item',()=>{
 const samples=[row('a','puzzle',['puzzle']),row('b','arcade',['arcade','puzzle']),{...row('c','creative'),risks:{...risks,advertising:'mild'}},{...row('d','strategy'),risks:{...risks,violence:'moderate'}},{...row('e'),review:{...review,state:'withdrawn'}}];
 const permissive=policy({maxRisks:{violence:'intense',social:'intense',purchases:'intense',advertising:'intense'}}),strict=policy(),all=run(samples,{policy:permissive}),safe=run(samples,{policy:strict});assert.ok(safe.items.every(x=>all.items.some(y=>y.gameId===x.gameId)));assert.deepEqual(safe.items.map(x=>x.gameId).sort(),['a','b']);
 for(let i=0;i<samples.length;i++){const rotated=[...samples.slice(i),...samples.slice(0,i)];assert.deepEqual(run(rotated,{policy:permissive}),all);assert.deepEqual(run(rotated,{policy:strict}),safe)}
});
test('invalid options and throwing option access return unavailable',()=>{
 assert.deepEqual(recommend(null),{status:'unavailable'});assert.deepEqual(recommend(),{status:'unavailable'});assert.deepEqual(recommend({get games(){throw Error('secret')}}),{status:'unavailable'});
});
test('maximum catalog and output bounds preserve stable IDs without duplicates',()=>{
 const games=Array.from({length:1000},(_,i)=>row(`g${String(i).padStart(4,'0')}`,i%2?'creative':'puzzle',['puzzle']));const first=run(games,{limit:20}),reordered=run([...games].reverse(),{limit:20});assert.equal(first.status,'ok');assert.equal(first.items.length,20);assert.deepEqual(first,reordered);assert.equal(new Set(first.items.map(x=>x.gameId)).size,20);assert.deepEqual(run([...games,row('overflow')]),{status:'unavailable'});
});
test('explicit exclusion and duplicate ID checking precede other metadata reads',()=>{
 const excluded=row('excluded');Object.defineProperty(excluded,'review',{get(){throw Error('must not read')}});assert.deepEqual(run([excluded],{policy:policy({excludeIds:['excluded']})}),{status:'ok',items:[]});assert.deepEqual(run([excluded,row('excluded')],{policy:policy({excludeIds:['excluded']})}),{status:'unavailable'});
});
test('iterators yielding past declared array bounds fail closed',()=>{
 const games=[row('initial')];let seen=0;games[Symbol.iterator]=function*(){for(let i=0;i<1001;i++){seen++;yield row('g'+i)}};assert.deepEqual(run(games),{status:'unavailable'});assert.equal(seen,0);
 const excludes=['a'];let exclusions=0;excludes[Symbol.iterator]=function*(){for(let i=0;i<1001;i++){exclusions++;yield 'e'+i}};assert.deepEqual(run([],{policy:policy({excludeIds:excludes})}),{status:'unavailable'});assert.equal(exclusions,0);
});
test('an exclusion cannot be concealed by a custom or changing array iterator',()=>{
 const hidden=['a'];hidden[Symbol.iterator]=function*(){};assert.deepEqual(run([row('a')],{policy:policy({excludeIds:hidden})}),{status:'unavailable'});
 const changing=['a'];let reads=0;Object.defineProperty(changing,Symbol.iterator,{get(){reads++;return reads===1?Array.prototype[Symbol.iterator]:function*(){}}});assert.deepEqual(run([row('a')],{policy:policy({excludeIds:changing})}),{status:'ok',items:[]});assert.equal(reads,1);
});
