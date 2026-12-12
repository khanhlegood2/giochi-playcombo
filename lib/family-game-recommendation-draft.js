'use strict';
// Offline design experiment only. No UI, authentication, catalog verification,
// network, telemetry, persistence, safety certification or age inference.
// Arrays with custom iterators can conceal exclusions or catalog records.
const standardArray=x=>Array.isArray(x)&&x[Symbol.iterator]===Array.prototype[Symbol.iterator];
const TOPICS=Object.freeze(['puzzle','creative','strategy','adventure','learning','arcade']);
const RISKS=Object.freeze(['violence','social','purchases','advertising']);
const LEVELS=Object.freeze(['none','mild','moderate','intense']);
const ID=/^[a-z0-9][a-z0-9_-]{0,79}$/;
const VERSION=/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/;
const unavailable=()=>Object.freeze({status:'unavailable'});
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const id=x=>typeof x==='string'&&ID.test(x);
const version=x=>typeof x==='string'&&VERSION.test(x);
const own=(o,k)=>Object.hasOwn(o,k);
function uniqueTopics(value){
 if(!standardArray(value)||value.length>TOPICS.length)return null;
 const seen=new Set();for(let i=0;i<value.length;i++){const t=value[i];if(seen.size>=TOPICS.length||!TOPICS.includes(t)||seen.has(t))return null;seen.add(t)}return seen;
}
function limits(value){
 if(!object(value)||Object.keys(value).sort().join(',')!==[...RISKS].sort().join(','))return null;
 const result={};for(const risk of RISKS){if(!own(value,risk))return null;const level=value[risk];if(!LEVELS.includes(level))return null;result[risk]=LEVELS.indexOf(level)}return result;
}
/**
 * Deterministic, in-memory, opt-in interest matching over a caller-supplied
 * snapshot. Caller must independently authorize the viewer, verify source,
 * policy, review status and freshness, and invalidate on later changes. The
 * fixed example risk taxonomy is incomplete and is NOT a safety rating.
 * Explanations describe only an explicit topic match, never suitability.
 */
function recommendFamilyGamesDraft(options={}){
 try{
  if(!object(options))return unavailable();
  const {games,policy,catalogVersion,limit=8}=options;
  if(!standardArray(games)||games.length>1000||!object(policy)||!version(catalogVersion)||!Number.isSafeInteger(limit)||limit<1||limit>20)return unavailable();
  if(!['personalize','maxRisks','excludeIds'].every(k=>own(policy,k)))return unavailable();
  const personalize=policy.personalize;if(typeof personalize!=='boolean'||(personalize&&!own(policy,'interests')))return unavailable();
  const max=limits(policy.maxRisks);if(!max)return unavailable();
  const excludeIds=policy.excludeIds;if(!standardArray(excludeIds)||excludeIds.length>1000)return unavailable();
  const excluded=new Set();for(let i=0;i<excludeIds.length;i++){const value=excludeIds[i];if(excluded.size>=1000||!id(value)||excluded.has(value))return unavailable();excluded.add(value)}
  // An opted-out flow must not even read an interests getter or use its value.
  const interests=personalize?uniqueTopics(policy.interests):new Set();if(!interests)return unavailable();
  const ids=new Set(),eligible=[];
  for(let i=0;i<games.length;i++){const row=games[i];
   if(ids.size>=1000||!object(row)||!own(row,'id'))return unavailable();const gameId=row.id;if(!id(gameId)||ids.has(gameId))return unavailable();ids.add(gameId);
   if(excluded.has(gameId))continue;
   if(!['review','genre','topics','risks'].every(k=>own(row,k)))continue;
   const review=row.review;if(!object(review)||!['state','source','catalogVersion','revision'].every(k=>own(review,k))||review.state!=='reviewed'||review.source!=='editorial'||review.catalogVersion!==catalogVersion||!version(review.revision))continue;
   const genre=row.genre;if(!TOPICS.includes(genre))continue;
   const tags=uniqueTopics(row.topics),values=limits(row.risks);if(!tags||!values)continue;
   if(RISKS.some(r=>values[r]>max[r]))continue;
   // Deterministic topic order prevents caller ordering from changing reasons.
   const matches=TOPICS.filter(t=>interests.has(t)&&tags.has(t));
   eligible.push({id:gameId,genre,matches});
  }
  // Highest overlap first. Within each score, prefer a different genre than
  // the preceding selection, then stable ID ordering. No interaction history.
  eligible.sort((a,b)=>b.matches.length-a.matches.length||(a.id<b.id?-1:a.id>b.id?1:0));
  const results=[];let last=null;
  while(eligible.length&&results.length<limit){
   const best=eligible[0].matches.length;let index=eligible.findIndex(x=>x.matches.length===best&&x.genre!==last);if(index<0)index=0;
   const item=eligible.splice(index,1)[0];last=item.genre;
   const reason=item.matches.length?Object.freeze({type:'interest',topic:item.matches[0]}):Object.freeze({type:'catalog'});
   results.push(Object.freeze({gameId:item.id,reason}));
  }
  return Object.freeze({status:'ok',items:Object.freeze(results)});
 }catch{return unavailable()}
}
module.exports={recommendFamilyGamesDraft};
