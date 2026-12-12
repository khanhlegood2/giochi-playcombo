'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {audit}=require('../scripts/audit-family-recommendation-properties-draft');
const {recommendFamilyGamesDraft:rank}=require('../lib/family-game-recommendation-draft');
test('fixed synthetic seeds are deterministic and baseline passes property checks',()=>{
 const result=audit();assert.deepEqual(result,audit());assert.equal(result.examples,50);assert.deepEqual(result.failures,[]);assert.throws(()=>audit(rank,1001));
});
test('violating opt-out, exclusion and permutation properties is detected',()=>{
 const unsafe=input=>({status:'ok',items:[{gameId:input.games[0].id,reason:{type:'interest',topic:input.games[0].topics[0]}}]});
 const checks=new Set(audit(unsafe,4).failures.map(x=>x.check));assert.ok(checks.has('ineligible'));assert.ok(checks.has('permutation'));assert.ok(checks.has('opt-out-reason'));
 const readsInterest=input=>{void input.policy.interests;return rank(input)};assert.ok(audit(readsInterest,2).failures.some(x=>x.check==='opt-out-unexpected-unavailable'));
});
test('duplicate items and excess output are detected independently',()=>{
 const bad=input=>{const result=rank(input);return {status:'ok',items:result.items.length?Array.from({length:10},()=>result.items[0]):[]}};
 const checks=new Set(audit(bad,10).failures.map(x=>x.check));assert.ok(checks.has('duplicate'));assert.ok(checks.has('limit'));
});
