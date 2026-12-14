'use strict';
// Local preview validation only. Not an identity, age, spoofing or security
// check and not claimed to match the older SQL draft's Unicode behavior.
const VISIBLE=/[^\p{White_Space}\p{Default_Ignorable_Code_Point}\p{Mark}]/u;
const FORBIDDEN=/[\x00-\x1f\x7f-\x9f\u061c\u200e\u200f\u2028-\u202e\u2066-\u2069]/u;
function validText(value,max){
 if(typeof value!=='string')return false;
 let length=0;for(let i=0;i<value.length;i++,length++){
  const c=value.charCodeAt(i);
  if(c>=0xd800&&c<=0xdbff){const next=value.charCodeAt(++i);if(!(next>=0xdc00&&next<=0xdfff))return false}
  else if(c>=0xdc00&&c<=0xdfff)return false;
  if(length>=max)return false;
 }
 return !value.includes('\0');
}
function validatePreviewProfile(draft){
 if(!draft||typeof draft!=='object')return {field:'name'};
 const name=typeof draft.name==='string'?draft.name.trim():'';
 if(!validText(name,80)||!VISIBLE.test(name)||FORBIDDEN.test(name))return {field:'name'};
 const username=typeof draft.username==='string'?draft.username.trim():'';
 if(!/^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/.test(username)||username==='settings')return {field:'username'};
 if(!validText(draft.bio,500))return {field:'bio'};
 if(!['player','parent'].includes(draft.role))return {field:'role'};
 if(typeof draft.isPublic!=='boolean')return {field:'visibility'};
 return {value:{name,username,bio:draft.bio,role:draft.role,isPublic:draft.isPublic}};
}
module.exports={validatePreviewProfile};
