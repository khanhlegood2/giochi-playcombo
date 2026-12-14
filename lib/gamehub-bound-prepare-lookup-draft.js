'use strict';
// Unwired READ experiment only; observed past preparation may be stale. Never
// auto-submit, retry, persist the intent, or assume an unknown result failed.
const {usableSignal,waitForAbortable}=require('./progress-abort-wait');
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const id=value=>typeof value==='string'&&UUID.test(value);
function text(value){
 if(typeof value!=='string'||value.includes('\0'))return false;
 let n=0;for(let i=0;i<value.length;i++,n++){
  const c=value.charCodeAt(i);if(c>=0xd800&&c<=0xdbff){if(i+1>=value.length||value.charCodeAt(i+1)<0xdc00||value.charCodeAt(i+1)>0xdfff)return false;i++}else if(c>=0xdc00&&c<=0xdfff)return false;
  if(n>=2000)return false;
 }return true;
}
function capture(context){try{const c=context.getContext();return c?.verified===true&&id(c.userId)&&Number.isSafeInteger(c.revision)&&c.revision>=0?{userId:c.userId,revision:c.revision}:null}catch{return null}}
const same=(a,b)=>!!a&&!!b&&a.userId===b.userId&&a.revision===b.revision;
async function lookupBoundPreparationDraft(deps,input){
 let client,context,signal;try{({client,context,signal}=deps||{})}catch{return {status:'unavailable'}}
 let operationId,gameId,profileRevision,expectedRevision,rating,content,confirmPublic;
 try{({operationId,gameId,profileRevision,expectedRevision,rating,content,confirmPublic}=input||{});
  if(!id(operationId)||!id(gameId)||!id(profileRevision)||!(expectedRevision===null||id(expectedRevision))||!Number.isInteger(rating)||rating<1||rating>5||!text(content)||confirmPublic!==true)return {status:'invalid'};
 }catch{return {status:'invalid'}}
 if(!client||typeof client.rpc!=='function'||!context||typeof context.getContext!=='function'||typeof context.subscribe!=='function'||!usableSignal(signal))return {status:'unavailable'};
 const initial=capture(context);if(!initial)return {status:'unavailable'};
 const controller=new AbortController();let off,outer;const current=()=>!controller.signal.aborted&&!signal.aborted&&same(initial,capture(context));
 try{
  outer=()=>controller.abort();signal.addEventListener('abort',outer,{once:true});off=context.subscribe(()=>controller.abort());if(typeof off!=='function')throw Error('Missing subscription');
  if(!current())return {status:'cancelled'};
  const response=await waitForAbortable(controller.signal,()=>{
   if(!current())throw Error('Context changed');
   const request=client.rpc('game9k_hub_test_bound_prepare_lookup_draft',{p_expected_user:initial.userId,p_operation_id:operationId,p_game:gameId,p_profile_revision:profileRevision,p_expected_revision:expectedRevision,p_rating:rating,p_content:content,p_confirm_public:true});
   if(!request||typeof request.abortSignal!=='function'||!current())throw Error('Unsupported client');return request.abortSignal(controller.signal);
  });
  if(!current())return {status:'cancelled'};if(response?.error)throw Error('Unavailable');const value=response?.data;
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid response');
  const keys=Object.keys(value).sort().join(',');let parsed;
  if(keys==='state'&&value.state==='unknown')parsed=Object.freeze({status:'unknown'});
  else if(keys==='intent,state'&&value.state==='past_preparation'&&id(value.intent))parsed=Object.freeze({status:'observed_past_preparation',intent:value.intent});
  else throw Error('Invalid response');
  return current()?parsed:{status:'cancelled'};
 }catch{return {status:current()?'unavailable':'cancelled'}}finally{if(outer)signal.removeEventListener('abort',outer);if(typeof off==='function')try{off()}catch{}}
}
module.exports={lookupBoundPreparationDraft};
