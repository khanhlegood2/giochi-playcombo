'use strict';
// Deterministic synthetic regression checks only. No network or real profiles.
const {isDeepStrictEqual}=require('node:util');
const {recommendFamilyGamesDraft}=require('../lib/family-game-recommendation-draft');
const topics=['puzzle','creative','strategy','arcade'];
const fields=['violence','social','purchases','advertising'];
function random(seed){let state=seed>>>0;return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state}}
function sample(seed){
 const next=random(seed),games=[];
 for(let i=0;i<24;i++){
  const genre=topics[next()%topics.length],topic=topics[next()%topics.length],assessment=next()%5,risk={};
  for(const field of fields)risk[field]=next()%5===0?'mild':'none';
  if(assessment===1)risk.social='unknown';
  games.push({id:'g'+String(i).padStart(2,'0'),genre,topics:[topic],risks:risk,review:{state:assessment===2?'withdrawn':'reviewed',source:'editorial',catalogVersion:assessment===3?'old':'v1',revision:'r1'}});
 }
 const maxRisks=Object.fromEntries(fields.map(field=>[field,'none']));
 return {catalogVersion:'v1',limit:8,policy:{personalize:true,interests:[topics[next()%topics.length]],maxRisks,excludeIds:games.filter((_,i)=>i%11===0).map(g=>g.id)},games};
}
// This is deliberately independent of the ranker's filtering implementation;
// it knows only the restricted synthetic schema produced by sample().
function eligible(game,policy){return !policy.excludeIds.includes(game.id)&&game.review.state==='reviewed'&&game.review.source==='editorial'&&game.review.catalogVersion==='v1'&&fields.every(field=>game.risks[field]==='none')}
function inspect(input,result){
 const violations=[];
 if(result?.status!=='ok'||!Array.isArray(result.items)){return ['unexpected-unavailable']}
 if(result.items.length>input.limit)violations.push('limit');
 const byId=new Map(input.games.map(game=>[game.id,game])),seen=new Set();
 for(const item of result.items){
  const game=byId.get(item?.gameId);
  if(!game||!eligible(game,input.policy))violations.push('ineligible');
  if(seen.has(item?.gameId))violations.push('duplicate');seen.add(item?.gameId);
  if(!item?.reason||!['catalog','interest'].includes(item.reason.type))violations.push('reason');
  else if(item.reason.type==='interest'&&(!input.policy.personalize||!game||!game.topics.includes(item.reason.topic)||!input.policy.interests.includes(item.reason.topic)))violations.push('reason');
 }
 return [...new Set(violations)].sort();
}
function audit(recommend=recommendFamilyGamesDraft,count=50){
 if(!Number.isSafeInteger(count)||count<1||count>1000)throw Error('Invalid synthetic sample count');
 const call=input=>{try{return recommend(input)}catch{return null}};
 const failures=[];
 for(let seed=1;seed<=count;seed++){
  const input=sample(seed),baseline=call(input),reversed=call({...input,games:[...input.games].reverse()});
  for(const issue of inspect(input,baseline))failures.push({seed,check:issue});
  if(!isDeepStrictEqual(baseline,reversed))failures.push({seed,check:'permutation'});
  const optOut={...input,policy:{...input.policy,personalize:false}};
  // The opted-out recommender must not even read interests.
  Object.defineProperty(optOut.policy,'interests',{get(){throw Error('opt-out interest read')}});
  const outcome=call(optOut);
  for(const issue of inspect(optOut,outcome))failures.push({seed,check:'opt-out-'+issue});
 }
 return {kind:'fictional-property-regression-only',examples:count,failures};
}
if(require.main===module){const result=audit();console.log(JSON.stringify(result,null,2));if(result.failures.length)process.exitCode=1}
module.exports={audit};
