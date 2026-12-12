'use strict';
// Unwired local experiment. The host must authenticate, verify data provenance,
// enforce consent and invalidate on lifecycle and remote changes independently.
const {recommendFamilyGamesDraft}=require('./family-game-recommendation-draft');
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const VERSION=/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/;
const HIDDEN=Object.freeze({status:'hidden'}),UNAVAILABLE=Object.freeze({status:'unavailable'});
function context(get){
 try{
  const c=get();if(!c||c.enabled!==true)return null;
  const {userId,linkId,identityEpoch,policyEpoch,catalogEpoch,catalogVersion}=c;
  if(![userId,linkId,identityEpoch,policyEpoch,catalogEpoch].every(x=>typeof x==='string'&&UUID.test(x))||typeof catalogVersion!=='string'||!VERSION.test(catalogVersion))return null;
  return {userId,linkId,identityEpoch,policyEpoch,catalogEpoch,catalogVersion};
 }catch{return null}
}
const same=(a,b)=>!!a&&!!b&&Object.keys(a).every(k=>a[k]===b[k]);
/**
 * The host provides epoch-aware, independently verified context plus four
 * synchronous invalidation subscriptions. Any invalidation permanently closes
 * the view; it must be recreated after re-verification. Events are lossy hints,
 * not proof of freshness or remote authorization. Host must clear retained copies
 * and invalidate on hidden/offline/pagehide. No UI, persistence or network.
 */
function createFamilyGameRecommendationViewDraft(options={}){
 let getContext,subscriptions;try{
  if(!options||typeof options!=='object')throw Error();
  ({getContext}=options);subscriptions=[options.subscribeAccount,options.subscribeLink,options.subscribePolicy,options.subscribeCatalog];
  if(typeof getContext!=='function'||subscriptions.some(x=>typeof x!=='function'))throw Error();
 }catch{throw Error('Recommendation view unavailable')}
 const initial=context(getContext);if(!initial)throw Error('Recommendation view unavailable');
 let closed=false,busy=false,snapshot=HIDDEN;const stops=[],listeners=new Set();
 const valid=()=>!closed&&same(initial,context(getContext));
 function notify(){for(const listener of [...listeners])try{listener()}catch{}}
 function close(){if(closed)return;closed=true;snapshot=HIDDEN;for(const stop of stops.splice(0).reverse())try{stop()}catch{}notify();listeners.clear()}
 try{
  for(const subscribe of subscriptions){
   if(!valid())throw Error();const stop=subscribe(close);if(typeof stop!=='function')throw Error();
   if(!valid()){try{stop()}catch{}throw Error()}stops.push(stop);
  }
 }catch{close();throw Error('Recommendation view unavailable')}
 function getSnapshot(){if(!valid())close();return closed?HIDDEN:snapshot}
 function onChange(listener){if(closed||typeof listener!=='function')throw Error('Recommendation view unavailable');listeners.add(listener);return ()=>listeners.delete(listener)}
 function refresh(input){
  if(!valid()){close();return false}if(busy)return false;busy=true;
  try{
   // Do not show old results during recomputation, including inside callbacks.
   snapshot=HIDDEN;notify();if(!valid()){close();return false}
   let result;try{result=recommendFamilyGamesDraft({games:input?.games,policy:input?.policy,limit:input?.limit,catalogVersion:initial.catalogVersion})}catch{result=UNAVAILABLE}
   if(!valid()){close();return false}
   snapshot=result.status==='ok'?Object.freeze({status:'ready',items:result.items}):UNAVAILABLE;notify();
   if(!valid()){close();return false}return snapshot.status==='ready';
  }finally{busy=false}
 }
 return Object.freeze({refresh,getSnapshot,subscribe:onChange,isClosed:()=>closed,invalidate:close,dispose:close});
}
module.exports={createFamilyGameRecommendationViewDraft};
