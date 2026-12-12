'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {evaluate}=require('../scripts/evaluate-family-recommendation-draft');
const {recommendFamilyGamesDraft}=require('../lib/family-game-recommendation-draft');
test('fictional golden examples are repeatable and contain only aggregate example results',()=>{
 const first=evaluate();assert.deepEqual(evaluate(),first);assert.equal(first.length,4);assert.ok(first.every(x=>x.exact&&x.forbidden.length===0));assert.equal(first[0].precisionAtReturned,0.5);assert.equal(first[0].reciprocalRank,1);assert.equal(first[1].precisionAtReturned,null);assert.equal(first[3].reciprocalRank,null);
});
test('the harness detects forbidden items, wrong rank, reasons, and unsafe duplicate handling',()=>{
 const result=evaluate(input=>{
  const original=recommendFamilyGamesDraft(input);
  if(original.status==='unavailable')return {status:'ok',items:[{gameId:'duplicate',reason:{type:'catalog'}}]};
  if(input.policy.personalize===false)return {status:'ok',items:original.items.map(x=>({...x,reason:{type:'interest',topic:'arcade'}}))};
  if(input.policy.excludeIds.length)return {status:'ok',items:[{gameId:'a-excluded',reason:{type:'catalog'}},...original.items.slice().reverse()]};
  return {status:'ok',items:[]};
 });
 assert.ok(result.every(x=>!x.exact));assert.deepEqual(result[0].forbidden,['a-excluded']);assert.equal(result[0].reciprocalRank,1/3);assert.equal(result[1].precisionAtReturned,null);assert.equal(result[2].reciprocalRank,0);assert.deepEqual(result[3].forbidden,['duplicate']);
});
