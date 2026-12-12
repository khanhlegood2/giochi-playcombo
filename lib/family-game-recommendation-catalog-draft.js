'use strict';
// Offline joining experiment. It verifies consistency, not authenticity,
// authorization, completeness, safety, or remote freshness. Never use alone.
// Arrays with custom iterators can conceal exclusions or catalog records.
const standardArray=x=>Array.isArray(x)&&x[Symbol.iterator]===Array.prototype[Symbol.iterator];
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const SHA=/^[0-9a-f]{40}$/,KEY=/^[0-9a-f]{64}$/;
const FIELDS=['violence','social','purchases','advertising'];
const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x),own=(o,k)=>Object.hasOwn(o,k);
const unavailable=()=>Object.freeze({status:'unavailable'});
/**
 * `pages` imitate the results of readCuratedFamilyCatalog, but are supplied by
 * the caller. Metadata must separately be authenticated/reviewed by the host
 * for the same catalog and review revision. A terminal page and matching
 * cursors don't prove an honest server returned all rows or a consistent DB
 * snapshot. No fetching, persistence or trust decision happens here.
 */
function prepareFamilyRecommendationCatalogDraft(options={}){
 try{
  if(!obj(options))return unavailable();const {pages,metadata,expected}=options;
  if(!obj(expected)||!['userId','linkId','epoch','revision','curationEpoch','catalogSha'].every(k=>own(expected,k)))return unavailable();
  const {userId,linkId,epoch,revision,curationEpoch,catalogSha}=expected;
  if(![userId,linkId,epoch,curationEpoch].every(x=>typeof x==='string'&&UUID.test(x))||!Number.isSafeInteger(revision)||revision<0||typeof catalogSha!=='string'||!SHA.test(catalogSha))return unavailable();
  if(!standardArray(pages)||pages.length<1||pages.length>126||!standardArray(metadata)||metadata.length>1000)return unavailable();
  const rows=[];let previous=null;
  for(let index=0;index<pages.length;index++){
   if(index>=126)return unavailable();const page=pages[index];if(!obj(page)||!['status','userId','linkId','epoch','revision','catalogEpoch','items','nextCursor'].every(k=>own(page,k)))return unavailable();
   const {status,userId:pageUser,linkId:pageLink,epoch:pageEpoch,revision:pageRevision,catalogEpoch,items,nextCursor}=page;
   if(status!=='ok'||pageUser!==userId||pageLink!==linkId||pageEpoch!==epoch||pageRevision!==revision||catalogEpoch!==curationEpoch||!standardArray(items)||items.length>8)return unavailable();
   let itemCount=0;for(let i=0;i<items.length;i++){const item=items[i];
    if(++itemCount>8||!obj(item)||!['gameId','curationEpoch','reviewRevision','catalogSha'].every(k=>own(item,k)))return unavailable();const {gameId,curationEpoch:itemEpoch,reviewRevision,catalogSha:itemSha}=item;
    if(typeof gameId!=='string'||!KEY.test(gameId)||(previous!==null&&gameId<=previous)||itemEpoch!==curationEpoch||typeof reviewRevision!=='string'||!UUID.test(reviewRevision)||itemSha!==catalogSha)return unavailable();
    previous=gameId;rows.push({gameId,reviewRevision});if(rows.length>1000)return unavailable();
   }
   const last=index===pages.length-1;
   if(last){if(items.length===8||nextCursor!==null)return unavailable()}
   else{
    const cursor=nextCursor;if(items.length!==8||!obj(cursor)||Object.keys(cursor).sort().join(',')!=='afterGameId,curationEpoch'||cursor.afterGameId!==previous||cursor.curationEpoch!==curationEpoch)return unavailable();
   }
  }
  // The reader cannot establish an epoch for an empty first page. Do not
  // manufacture a verified empty catalog from an unbound response.
  if(rows.length===0)return unavailable();
  const indexed=new Map();
  for(let i=0;i<metadata.length;i++){const entry=metadata[i];
   if(indexed.size>=1000||!obj(entry)||!['gameId','reviewRevision','catalogSha','assessmentState','source'].every(k=>own(entry,k)))return unavailable();const {gameId,reviewRevision,catalogSha:sha,assessmentState,source,genre,topics,risks}=entry;
   if(typeof gameId!=='string'||!KEY.test(gameId)||indexed.has(gameId)||typeof reviewRevision!=='string'||!UUID.test(reviewRevision)||sha!==catalogSha)return unavailable();
   // Capture primitive metadata without retaining caller objects.
   let capturedTopics=null,capturedRisks=null;
   if(Array.isArray(topics)&&!standardArray(topics))return unavailable();
   if(own(entry,'topics')&&standardArray(topics)&&topics.length<=6){const copy=[];for(let i=0;i<topics.length;i++){if(copy.length>=6)return unavailable();copy.push(topics[i])}if(copy.every(x=>typeof x==='string'))capturedTopics=Object.freeze(copy)}
   if(own(entry,'risks')&&obj(risks)&&Object.keys(risks).sort().join(',')===[...FIELDS].sort().join(',')&&FIELDS.every(k=>own(risks,k))){const copy={};for(const field of FIELDS)copy[field]=risks[field];if(FIELDS.every(field=>typeof copy[field]==='string'))capturedRisks=Object.freeze(copy)}
   indexed.set(gameId,{reviewRevision,assessmentState,source,genre:own(entry,'genre')&&typeof genre==='string'?genre:null,topics:capturedTopics,risks:capturedRisks});
  }
  const games=[];
  for(const row of rows){
   const meta=indexed.get(row.gameId);if(!meta||meta.reviewRevision!==row.reviewRevision||meta.assessmentState!=='reviewed'||meta.source!=='editorial')continue;
   const review=Object.freeze({state:'reviewed',source:'editorial',catalogVersion:catalogSha,revision:row.reviewRevision});
   games.push(Object.freeze({id:row.gameId,genre:meta.genre,topics:meta.topics,risks:meta.risks,review}));
  }
  return Object.freeze({status:'ok',games:Object.freeze(games)});
 }catch{return unavailable()}
}
module.exports={prepareFamilyRecommendationCatalogDraft};
