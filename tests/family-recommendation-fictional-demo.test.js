'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {preview,labels}=require('../lib/family-recommendation-fictional-demo');
test('fictional preview responds to opt-in and explicit exclusion without unknown assessments',()=>{
 const base=preview({personalize:false,topic:'puzzle',exclude:false});assert.equal(base.status,'ok');assert.ok(base.items.every(x=>x.reason.type==='catalog'));assert.ok(!base.items.some(x=>x.gameId==='unknown'));assert.ok(base.items.every(x=>labels[x.gameId]));
 const selected=preview({personalize:true,topic:'creative',exclude:false});assert.equal(selected.items[0].gameId,'mosaic');assert.deepEqual(selected.items[0].reason,{type:'interest',topic:'creative'});
 const withdrawn=preview({personalize:true,topic:'adventure',exclude:false,withdrawn:true});assert.ok(!withdrawn.items.some(x=>x.gameId==='island'));assert.ok(preview({personalize:true,topic:'adventure',exclude:false,withdrawn:false}).items.some(x=>x.gameId==='island'));
 assert.deepEqual(preview({personalize:true,topic:'puzzle',exclude:false,unknownAll:true}),{status:'ok',items:[]});assert.equal(preview({personalize:true,topic:'puzzle',exclude:false,unknownAll:'yes'}).status,'unavailable');
 assert.deepEqual(preview({personalize:true,topic:'puzzle',exclude:false,unknownAll:true,unavailable:true}),{status:'unavailable'});assert.deepEqual(preview({personalize:false,topic:'puzzle',exclude:false,unavailable:true}),{status:'unavailable'});
 const excluded=preview({personalize:true,topic:'adventure',exclude:true});assert.ok(!excluded.items.some(x=>x.gameId==='island'));assert.deepEqual(preview({personalize:true,topic:'bad',exclude:false}),{status:'unavailable'});
});
test('demo route is gated to development and explicit flag',()=>{const page=fs.readFileSync('app/family-recommendation-demo/page.js','utf8');assert.match(page,/NODE_ENV\s*!==\s*'development'/);assert.match(page,/VERCEL_ENV\s*===\s*'production'/);assert.match(page,/FAMILY_PROGRESS_DEMO\s*!==\s*'1'/)});
