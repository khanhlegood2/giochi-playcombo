'use strict';
// Entirely fictional regression examples, not a product or safety evaluation.
const {isDeepStrictEqual}=require('node:util');
const {recommendFamilyGamesDraft}=require('../lib/family-game-recommendation-draft');
const risks={violence:'none',social:'none',purchases:'none',advertising:'none'};
const row=(id,genre,topics,extra={})=>({id,genre,topics,risks:{...risks},review:{state:'reviewed',source:'editorial',catalogVersion:'fictional-v1',revision:'r1'},...extra});
const policy=(extra={})=>({personalize:true,interests:['puzzle'],maxRisks:{...risks},excludeIds:[],...extra});
// Labels are hand-authored examples, not feedback from people or safety labels.
function examples(){return [
 {name:'explicit-interest-and-exclusion',input:{catalogVersion:'fictional-v1',limit:3,policy:policy({excludeIds:['a-excluded']}),games:[row('a-excluded','puzzle',['puzzle']),row('b-match','puzzle',['puzzle']),row('c-other','arcade',['arcade'])]},relevant:['b-match'],forbidden:['a-excluded'],expected:{status:'ok',items:[{gameId:'b-match',reason:{type:'interest',topic:'puzzle'}},{gameId:'c-other',reason:{type:'catalog'}}]}},
 {name:'opt-out-has-no-interest-reasons',input:{catalogVersion:'fictional-v1',limit:2,policy:policy({personalize:false,interests:['arcade']}),games:[row('a-puzzle','puzzle',['puzzle']),row('b-arcade','arcade',['arcade'])]},relevant:[],forbidden:[],expected:{status:'ok',items:[{gameId:'a-puzzle',reason:{type:'catalog'}},{gameId:'b-arcade',reason:{type:'catalog'}}]}},
 {name:'unknown-and-withdrawn-are-not-returned',input:{catalogVersion:'fictional-v1',limit:3,policy:policy(),games:[row('a-unknown','puzzle',['puzzle'],{risks:{...risks,social:'unknown'}}),row('b-withdrawn','puzzle',['puzzle'],{review:{state:'withdrawn',source:'editorial',catalogVersion:'fictional-v1',revision:'r1'}}),row('c-reviewed','puzzle',['puzzle'])]},relevant:['c-reviewed'],forbidden:['a-unknown','b-withdrawn'],expected:{status:'ok',items:[{gameId:'c-reviewed',reason:{type:'interest',topic:'puzzle'}}]}},
 {name:'ambiguous-duplicate-ids-fail-closed',input:{catalogVersion:'fictional-v1',policy:policy(),games:[row('duplicate','puzzle',['puzzle']),row('duplicate','arcade',['arcade'])]},relevant:[],forbidden:['duplicate'],expected:{status:'unavailable'}}
]}
function evaluate(recommend=recommendFamilyGamesDraft){
 return examples().map(example=>{
  const result=recommend(example.input),items=result?.status==='ok'&&Array.isArray(result.items)?result.items:[],ids=items.map(item=>item?.gameId),relevant=new Set(example.relevant),hits=ids.filter(id=>relevant.has(id)).length,forbidden=ids.filter(id=>example.forbidden.includes(id));
  const first=ids.findIndex(id=>relevant.has(id));
  return {name:example.name,exact:isDeepStrictEqual(result,example.expected),returned:ids.length,forbidden,precisionAtReturned:relevant.size&&ids.length?hits/ids.length:null,reciprocalRank:!relevant.size?null:first<0?0:1/(first+1)};
 });
}
if(require.main===module){const results=evaluate();console.log(JSON.stringify({kind:'fictional-regression-only',results},null,2));if(results.some(row=>!row.exact||row.forbidden.length))process.exitCode=1}
module.exports={evaluate};
