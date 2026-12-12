'use strict';
// Unwired experimental composition. No auth, verified metadata, real UI or data.
// Arrays with custom iterators can conceal exclusions or catalog records.
const standardArray=x=>Array.isArray(x)&&x[Symbol.iterator]===Array.prototype[Symbol.iterator];
const {collectFamilyRecommendationPagesDraft}=require('./family-game-recommendation-collector-draft');
const {prepareFamilyRecommendationCatalogDraft}=require('./family-game-recommendation-catalog-draft');
const {createFamilyGameRecommendationViewDraft}=require('./family-game-recommendation-view-draft');
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,SHA=/^[0-9a-f]{40}$/;
const RISK=['violence','social','purchases','advertising'],HIDDEN=Object.freeze({status:'hidden'}),LOADING=Object.freeze({status:'loading'}),UNAVAILABLE=Object.freeze({status:'unavailable'});
const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x),own=(o,k)=>Object.hasOwn(o,k);
function context(get){try{const c=get();if(!obj(c)||c.enabled!==true)return null;const {userId,linkId,identityEpoch,policyEpoch,catalogEpoch,catalogVersion,progressRevision}=c;if(![userId,linkId,identityEpoch,policyEpoch,catalogEpoch].every(x=>typeof x==='string'&&UUID.test(x))||typeof catalogVersion!=='string'||!SHA.test(catalogVersion)||!Number.isSafeInteger(progressRevision)||progressRevision<0)return null;return {userId,linkId,identityEpoch,policyEpoch,catalogEpoch,catalogVersion,progressRevision}}catch{return null}}
const same=(a,b)=>!!a&&!!b&&Object.keys(a).every(k=>a[k]===b[k]);
function copyRisk(value){if(!obj(value)||Object.keys(value).sort().join(',')!==[...RISK].sort().join(',')||!RISK.every(k=>own(value,k)))return null;const result={};for(const key of RISK){const v=value[key];if(typeof v!=='string'||v.length>32)return null;result[key]=v}return Object.freeze(result)}
function copyStrings(value,max){if(!standardArray(value)||value.length>max)throw Error();const result=[];for(let i=0;i<value.length;i++){const item=value[i];if(result.length>=max||typeof item!=='string'||item.length>80)throw Error();result.push(item)}return Object.freeze(result)}
// Capture only bounded primitive fields before the first await. This is not an
// authority or provenance check; invalid metadata is rejected or remains unknown.
function captureInput(input){
 if(!obj(input)||!own(input,'metadata')||!own(input,'policy'))throw Error();const incomingMetadata=input.metadata,p=input.policy;
 if(!standardArray(incomingMetadata)||incomingMetadata.length>1000||!obj(p))throw Error();
 const metadata=[];for(let i=0;i<incomingMetadata.length;i++){const item=incomingMetadata[i];
  if(metadata.length>=1000)throw Error();
  if(!obj(item)||!['gameId','reviewRevision','catalogSha','assessmentState','source'].every(k=>own(item,k)))throw Error();
  const {gameId,reviewRevision,catalogSha,assessmentState,source}=item;if(![gameId,reviewRevision,catalogSha,assessmentState,source].every(x=>typeof x==='string'&&x.length<=80))throw Error();
  const rawGenre=own(item,'genre')?item.genre:null,genre=typeof rawGenre==='string'&&rawGenre.length<=80?rawGenre:null;
  const rawTopics=own(item,'topics')?item.topics:null,topics=Array.isArray(rawTopics)?copyStrings(rawTopics,6):null;
  const risks=own(item,'risks')?copyRisk(item.risks):null;
  metadata.push(Object.freeze({gameId,reviewRevision,catalogSha,assessmentState,source,genre,topics,risks}));
 }
 if(!own(p,'personalize')||!own(p,'maxRisks')||!own(p,'excludeIds'))throw Error();
 const personalize=p.personalize;if(typeof personalize!=='boolean')throw Error();
 const maxRisks=copyRisk(p.maxRisks),excludeIds=copyStrings(p.excludeIds,1000);if(!maxRisks)throw Error();
 // Opt-out must not access the interests property at all.
 const capturedPolicy={personalize,maxRisks,excludeIds};if(personalize){if(!own(p,'interests'))throw Error();capturedPolicy.interests=copyStrings(p.interests,6)}
 const limit=input.limit;if(limit!==undefined&&(!Number.isSafeInteger(limit)||limit<1||limit>20))throw Error();
 return {metadata:Object.freeze(metadata),policy:Object.freeze(capturedPolicy),limit};
}
/**
 * Host independently verifies account, link, consent, metadata and freshness.
 * Four subscriptions are hints, not proof of remote authorization or safety.
 * No metadata persistence or history. The host renders getSnapshot() only,
 * discards its copies and invalidates on lifecycle changes. Any hint is terminal.
 */
function createFamilyGameRecommendationSessionDraft(options={}){
 let client,getContext,sources,timeoutMs;try{if(!obj(options))throw Error();({client,getContext,timeoutMs=10000}=options);sources=[options.subscribeAccount,options.subscribeLink,options.subscribePolicy,options.subscribeCatalog];if(!client||typeof client.rpc!=='function'||typeof getContext!=='function'||sources.some(x=>typeof x!=='function')||!Number.isSafeInteger(timeoutMs)||timeoutMs<1||timeoutMs>120000)throw Error()}catch{throw Error('Recommendation session unavailable')}
 const initial=context(getContext);if(!initial)throw Error('Recommendation session unavailable');
 let closed=false,busy=false,snapshot=HIDDEN,view=null;const stops=[],listeners=new Set(),controller=new AbortController();
 const valid=()=>!closed&&same(initial,context(getContext));
 function notify(){for(const fn of [...listeners])try{fn()}catch{}}
 function close(){if(closed)return;closed=true;snapshot=HIDDEN;controller.abort();view?.dispose();for(const stop of stops.splice(0).reverse())try{stop()}catch{}notify();listeners.clear()}
 const localSub=fn=>{if(controller.signal.aborted){fn();return ()=>{}}controller.signal.addEventListener('abort',fn,{once:true});return ()=>controller.signal.removeEventListener('abort',fn)};
 try{
  view=createFamilyGameRecommendationViewDraft({getContext:()=>valid()?{enabled:true,...initial}:null,subscribeAccount:localSub,subscribeLink:localSub,subscribePolicy:localSub,subscribeCatalog:localSub});
  for(const subscribe of sources){if(!valid())throw Error();const stop=subscribe(close);if(typeof stop!=='function')throw Error();if(!valid()){try{stop()}catch{}throw Error()}stops.push(stop)}
 }catch{close();throw Error('Recommendation session unavailable')}
 function getSnapshot(){if(!valid())close();return closed?HIDDEN:snapshot}
 function subscribe(fn){if(closed||typeof fn!=='function')throw Error('Recommendation session unavailable');listeners.add(fn);return ()=>listeners.delete(fn)}
 async function refresh(input){
  if(!valid()){close();return false}if(busy)return false;busy=true;
  try{
   snapshot=LOADING;notify();if(!valid()){close();return false}
   let captured;try{captured=captureInput(input)}catch{if(valid()){snapshot=UNAVAILABLE;notify()}else close();return false}
   if(!valid()){close();return false}
   const collected=await collectFamilyRecommendationPagesDraft({client,linkId:initial.linkId,getContext:()=>valid()?{enabled:true,userId:initial.userId,epoch:initial.identityEpoch,revision:initial.progressRevision}:null,subscribeAccount:localSub,subscribeLink:localSub,subscribeCatalog:localSub,signal:controller.signal,timeoutMs,expected:{curationEpoch:initial.catalogEpoch,catalogSha:initial.catalogVersion}});
   if(!valid()){close();return false}
   if(collected.status!=='ok'){snapshot=UNAVAILABLE;notify();return false}
   const assembled=prepareFamilyRecommendationCatalogDraft({pages:collected.pages,metadata:captured.metadata,expected:{userId:initial.userId,linkId:initial.linkId,epoch:initial.identityEpoch,revision:initial.progressRevision,curationEpoch:initial.catalogEpoch,catalogSha:initial.catalogVersion}});
   if(!valid()){close();return false}
   if(assembled.status!=='ok'||!view.refresh({games:assembled.games,policy:captured.policy,limit:captured.limit})){if(!valid())close();else{snapshot=UNAVAILABLE;notify()}return false}
   if(!valid()){close();return false}const result=view.getSnapshot();snapshot=result.status==='ready'?result:UNAVAILABLE;notify();if(!valid()){close();return false}return snapshot.status==='ready';
  }catch{if(!valid())close();else{snapshot=UNAVAILABLE;notify()}return false}finally{busy=false}
 }
 return Object.freeze({refresh,getSnapshot,subscribe,invalidate:close,dispose:close});
}
module.exports={createFamilyGameRecommendationSessionDraft};
