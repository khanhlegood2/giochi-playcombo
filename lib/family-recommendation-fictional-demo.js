'use strict';
// Fixed fictional examples. No real game, account, network, storage or action.
const {recommendFamilyGamesDraft}=require('./family-game-recommendation-draft');
const risks={violence:'none',social:'none',purchases:'none',advertising:'none'};
const make=(id,genre,topics,extra={})=>({id,genre,topics,risks:{...risks},review:{state:'reviewed',source:'editorial',catalogVersion:'sample-v1',revision:'sample-r1'},...extra});
const games=[make('island','adventure',['adventure','puzzle']),make('mosaic','creative',['creative']),make('orbit','puzzle',['puzzle']),make('robot','strategy',['strategy']),make('unknown','arcade',['arcade'],{risks:{...risks,social:'unknown'}})];
const labels=Object.freeze({island:'Hòn đảo giấy',mosaic:'Xưởng sắc màu',orbit:'Quỹ đạo hình học',robot:'Người máy tí hon',unknown:'Trò chơi chưa rõ'});
const topicLabels=Object.freeze({puzzle:'Giải đố',creative:'Sáng tạo',strategy:'Chiến thuật',adventure:'Phiêu lưu'});
function preview({personalize,topic,exclude,withdrawn=false,unknownAll=false,unavailable=false}={}){
 if(typeof personalize!=='boolean'||!Object.hasOwn(topicLabels,topic)||typeof exclude!=='boolean'||typeof withdrawn!=='boolean'||typeof unknownAll!=='boolean'||typeof unavailable!=='boolean')return {status:'unavailable'};
 if(unavailable)return {status:'unavailable'};
 const policy={personalize,maxRisks:{...risks},excludeIds:exclude?['island']:[]};if(personalize)policy.interests=[topic];
 const current=games.map(game=>({...game,review:withdrawn&&game.id==='island'?{...game.review,state:'withdrawn'}:game.review,risks:unknownAll?{...game.risks,social:'unknown'}:game.risks}));
 return recommendFamilyGamesDraft({games:current,policy,catalogVersion:'sample-v1',limit:4});
}
module.exports={preview,labels,topicLabels};
