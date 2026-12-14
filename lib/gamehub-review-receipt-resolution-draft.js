'use strict';
// Unwired disposable-only WRITE experiment. It may invalidate a shared intent.
// No production grants, trusted auth, receipt journal, recovery or retry policy.
// A response is never proof of present review state or safe permission to retry.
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
async function fenceReviewReceiptDraft(deps,input){
 let client,context,signal;try{({client,context,signal}=deps||{})}catch{return {status:'unavailable'}}
 let operationId,gameId,profileRevision,intent,expectedRevision,rating,content,confirmPublic,confirmFence;
 try{({operationId,gameId,profileRevision,intent,expectedRevision,rating,content,confirmPublic,confirmFence}=input||{});
  if(!id(operationId)||!id(gameId)||!id(profileRevision)||!id(intent)||!(expectedRevision===null||id(expectedRevision))||!Number.isInteger(rating)||rating<1||rating>5||!text(content)||confirmPublic!==true||confirmFence!==true)return {status:'invalid'};
 }catch{return {status:'invalid'}}
 if(!client||typeof client.rpc!=='function'||!context||typeof context.getContext!=='function'||typeof context.subscribe!=='function'||!usableSignal(signal))return {status:'unavailable'};
 const initial=capture(context);if(!initial)return {status:'unavailable'};
 const controller=new AbortController();let off,outer,dispatched=false;const current=()=>!controller.signal.aborted&&!signal.aborted&&same(initial,capture(context));
 try{
  outer=()=>controller.abort();signal.addEventListener('abort',outer,{once:true});off=context.subscribe(()=>controller.abort());if(typeof off!=='function')throw Error('Missing subscription');
  if(!current())return {status:'cancelled'};
  const response=await waitForAbortable(controller.signal,()=>{
   if(!current())throw Error('Context changed');dispatched=true;
   const request=client.rpc('game9k_hub_test_receipt_fence_draft',{p_expected_user:initial.userId,p_operation_id:operationId,p_game:gameId,p_profile_revision:profileRevision,p_intent:intent,p_expected_revision:expectedRevision,p_rating:rating,p_content:content,p_confirm_public:true,p_confirm_fence:true});
   if(!request||typeof request.abortSignal!=='function'||!current())throw Error('Unsupported client');return request.abortSignal(controller.signal);
  });
  if(!current()||response?.error)return {status:'unknown'};const value=response?.data;
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid response');
  const keys=Object.keys(value).sort().join(',');let parsed;
  if(keys==='state'&&value.state==='fence_processed_unknown')parsed=Object.freeze({status:'fence_processed_unknown'});
  else if(keys==='revision,state'&&value.state==='past_commit'&&id(value.revision))parsed=Object.freeze({status:'observed_past_commit',revision:value.revision});
  else throw Error('Invalid response');
  return current()?parsed:{status:'unknown'};
 }catch{return {status:dispatched?'unknown':current()?'unavailable':'cancelled'}}finally{if(outer)signal.removeEventListener('abort',outer);if(typeof off==='function')try{off()}catch{}}
}
module.exports={fenceReviewReceiptDraft};
