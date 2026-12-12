'use strict';
// Unwired experiment: user-scoped reader, no authentication or provenance.
const {readCuratedFamilyCatalog}=require('./family-curated-catalog-reader');
const {prepareFamilyRecommendationCatalogDraft}=require('./family-game-recommendation-catalog-draft');
const {waitForAbortable}=require('./progress-abort-wait');
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,SHA=/^[0-9a-f]{40}$/;
const output=status=>Object.freeze({status});
function capture(get){try{const x=get();if(!x||x.enabled!==true)return null;const {userId,epoch,revision}=x;if(!UUID.test(userId)||!UUID.test(epoch)||!Number.isSafeInteger(revision)||revision<0)return null;return {userId,epoch,revision}}catch{return null}}
const same=(a,b)=>!!a&&!!b&&a.userId===b.userId&&a.epoch===b.epoch&&a.revision===b.revision;
/**
 * Host authenticates and verifies link, source, expected epoch/SHA and metadata.
 * A complete-looking chain is not proof of completeness, safety, atomicity or
 * freshness. All subscriptions are hints; clear returned copies on invalidation.
 * Timers can be throttled/suspended; local cancellation is not remote rollback.
 */
async function collectFamilyRecommendationPagesDraft(options={}){
 let client,linkId,getContext,sources,signal,timeoutMs,expected;
 try{
  if(!options||typeof options!=='object')return output('unavailable');
  ({client,linkId,getContext,signal,timeoutMs=10000,expected}=options);
  sources=[options.subscribeAccount,options.subscribeLink,options.subscribeCatalog];
  if(!client||typeof client.rpc!=='function'||typeof linkId!=='string'||!UUID.test(linkId)||typeof getContext!=='function'||sources.some(s=>typeof s!=='function')||!Number.isSafeInteger(timeoutMs)||timeoutMs<1||timeoutMs>120000||!expected||typeof expected!=='object')return output('unavailable');
  if(signal!==undefined&&(!signal||typeof signal.aborted!=='boolean'||typeof signal.addEventListener!=='function'||typeof signal.removeEventListener!=='function'))return output('unavailable');
  if(signal?.aborted)return output('cancelled');
  const {curationEpoch,catalogSha}=expected;if(typeof curationEpoch!=='string'||!UUID.test(curationEpoch)||typeof catalogSha!=='string'||!SHA.test(catalogSha))return output('unavailable');expected={curationEpoch,catalogSha};
 }catch{return output('unavailable')}
 const initial=capture(getContext);if(!initial)return output('unavailable');
 const controller=new AbortController(),stops=[];let cause=null,timer=null,externalStop=null,collected=null;const started=Date.now();
 function abort(reason){if(!controller.signal.aborted){cause=reason;controller.abort()}}
 function current(){
  if(controller.signal.aborted)return false;
  const now=Date.now();if(now<started||now-started>=timeoutMs){abort('timeout');return false}
  if(!same(initial,capture(getContext))){abort('cancelled');return false}
  return true;
 }
 const localSub=fn=>{if(controller.signal.aborted){fn();return ()=>{}}controller.signal.addEventListener('abort',fn,{once:true});return ()=>controller.signal.removeEventListener('abort',fn)};
 // Recheck after constructing the builder and immediately before dispatch.
 const guardedClient={rpc(name,args){if(!current())throw Error();const request=client.rpc(name,args);if(!request)throw Error();const send=request.abortSignal;if(typeof send!=='function'||!current())throw Error();return {abortSignal(localSignal){if(!current())throw Error();return Reflect.apply(send,request,[localSignal])}}}};
 try{
  timer=setTimeout(()=>abort('timeout'),timeoutMs);
  if(signal){const cancel=()=>abort('cancelled');signal.addEventListener('abort',cancel,{once:true});externalStop=()=>signal.removeEventListener('abort',cancel);if(signal.aborted)cancel()}
  for(const subscribe of sources){
   if(!current())break;const stop=subscribe(()=>abort('cancelled'));if(typeof stop!=='function')throw Error();
   if(!current()){try{stop()}catch{}break}stops.push(stop);
  }
  if(stops.length!==sources.length||!current())return output(cause==='timeout'?'unavailable':'cancelled');
  const pages=[];let cursor=null,count=0;
  while(current()){
   if(pages.length>=126)throw Error();
   const page=await waitForAbortable(controller.signal,()=>{
    if(!current())throw Error();
    return readCuratedFamilyCatalog({client:guardedClient,linkId,cursor,getContext,subscribe:localSub,subscribeLink:localSub,subscribeCatalog:localSub});
   });
   if(!current())break;
   if(page?.status!=='ok'||page.userId!==initial.userId||page.linkId!==linkId||page.epoch!==initial.epoch||page.revision!==initial.revision||page.catalogEpoch!==expected.curationEpoch||!Array.isArray(page.items)||page.items.some(x=>x.catalogSha!==expected.catalogSha||x.curationEpoch!==expected.curationEpoch))throw Error();
   count+=page.items.length;if(count>1000)throw Error();pages.push(page);cursor=page.nextCursor;
   if(cursor===null){
    const verified=prepareFamilyRecommendationCatalogDraft({pages,metadata:[],expected:{...initial,linkId,...expected}});
    if(verified.status!=='ok')throw Error();
    if(!current())break;
    collected=Object.freeze(pages);break;
   }
  }
  if(collected===null)return output(cause==='timeout'?'unavailable':'cancelled');
 }catch{
  if(!controller.signal.aborted&&!same(initial,capture(getContext)))abort('cancelled');
  return output(cause==='cancelled'?'cancelled':'unavailable');
 }finally{
  clearTimeout(timer);if(externalStop)try{externalStop()}catch{};for(const stop of stops.reverse())try{stop()}catch{}
 }
 // Subscription cleanup can itself synchronously invalidate the context.
 if(!current())return output(cause==='timeout'?'unavailable':'cancelled');
 return Object.freeze({status:'ok',pages:collected});
}
module.exports={collectFamilyRecommendationPagesDraft};
