'use strict';
// UNWIRED parser for one disposable SQL experiment. No RPC, auth, cache, UI,
// logging or retry. A valid shape does NOT establish freshness/privacy/identity.
const USERNAME=/^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/;
const NAME_BAD=/[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u2028-\u202e\u2066-\u2069]/u;
function fail(){throw Error('Invalid review role projection')}
function scalar(value,max){
 if(typeof value!=='string'||value.includes('\0'))return false;let n=0;
 for(let i=0;i<value.length;i++,n++){
  const c=value.charCodeAt(i);if(c>=0xd800&&c<=0xdbff){const low=value.charCodeAt(++i);if(!(low>=0xdc00&&low<=0xdfff))return false}else if(c>=0xdc00&&c<=0xdfff)return false;
  if(n>=max)return false;
 }return true;
}
// Read own data descriptors once; do not invoke accessors or spread unknown
// fields into returned objects. This is defensive input handling, not a sandbox.
function record(value,allowed){
 if(!value||typeof value!=='object'||Array.isArray(value))fail();
 const proto=Object.getPrototypeOf(value);if(proto!==null&&proto!==Object.prototype)fail();
 const keys=Reflect.ownKeys(value);if(keys.some(k=>typeof k!=='string')||!allowed.includes(keys.sort().join(',')))fail();
 const result=Object.create(null);for(const key of keys){const d=Object.getOwnPropertyDescriptor(value,key);if(!d||!Object.hasOwn(d,'value')||!d.enumerable)fail();result[key]=d.value}return result;
}
function day(value){if(typeof value!=='string'||!/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(value))return false;const d=new Date(value+'T00:00:00Z');return Number.isFinite(d.valueOf())&&d.toISOString().slice(0,10)===value}
function parseReviewRoleProjectionDraft(value){
 try{
  const root=record(value,['has_more,reviews']);if(typeof root.has_more!=='boolean'||!Array.isArray(root.reviews))fail();
  const input=root.reviews,length=Object.getOwnPropertyDescriptor(input,'length')?.value;
  if(!Number.isInteger(length)||length>20||(root.has_more&&length!==20))fail();
  const keys=Reflect.ownKeys(input);if(keys.length!==length+1||keys.some(k=>k!=='length'&&!(typeof k==='string'&&/^(0|[1-9]\d*)$/.test(k)&&Number(k)<length)))fail();
  const reviews=[];
  for(let i=0;i<length;i++){
   const d=Object.getOwnPropertyDescriptor(input,String(i));if(!d||!Object.hasOwn(d,'value')||!d.enumerable)fail();
   const r=record(d.value,['content,date,name,rating,username','content,date,declared_role,name,rating,username']);
   if(!scalar(r.name,80)||!r.name.trim()||r.name!==r.name.trim()||NAME_BAD.test(r.name)||!Number.isInteger(r.rating)||r.rating<1||r.rating>5||!scalar(r.content,2000)||!day(r.date))fail();
   const out={name:r.name,username:r.username,rating:r.rating,content:r.content,date:r.date};
   if(r.username===null){if(Object.hasOwn(r,'declared_role'))fail()}
   else{if(typeof r.username!=='string'||!USERNAME.test(r.username)||r.username==='settings'||!['parent','player'].includes(r.declared_role))fail();out.declaredRole=r.declared_role}
   reviews.push(Object.freeze(out));
  }
  return Object.freeze({reviews:Object.freeze(reviews),hasMore:root.has_more});
 }catch{fail()}
}
module.exports={parseReviewRoleProjectionDraft};
