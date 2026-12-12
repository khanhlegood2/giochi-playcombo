'use strict';
// Unwired lifecycle experiment; browser events are lossy hints, not auth.
const {createFamilyGameRecommendationViewDraft}=require('./family-game-recommendation-view-draft');
const HIDDEN=Object.freeze({status:'hidden'});
function createFamilyGameRecommendationBrowserViewDraft(options={}){
 let win,doc,nav,view;try{
  if(!options||typeof options!=='object')throw Error();
  ({window:win,document:doc,navigator:nav}=options);
  if(!win||typeof win.addEventListener!=='function'||typeof win.removeEventListener!=='function'||!doc||typeof doc.addEventListener!=='function'||typeof doc.removeEventListener!=='function'||!nav||nav.onLine!==true||doc.visibilityState!=='visible')throw Error();
  view=createFamilyGameRecommendationViewDraft(options);
 }catch{throw Error('Recommendation browser view unavailable')}
 let disposed=false,stopView=null;const registrations=[];
 function dispose(){if(disposed)return;disposed=true;for(const [target,type,fn] of registrations.splice(0).reverse())try{target.removeEventListener(type,fn)}catch{}if(stopView){try{stopView()}catch{}stopView=null}view.dispose()}
 function eligible(){try{return !disposed&&nav.onLine===true&&doc.visibilityState==='visible'}catch{return false}}
 function listen(target,type){const cb=()=>dispose();registrations.push([target,type,cb]);target.addEventListener(type,cb);if(disposed)throw Error()}
 try{
  stopView=view.subscribe(()=>{if(view.isClosed())dispose()});
  for(const type of ['visibilitychange','freeze','resume'])listen(doc,type);
  for(const type of ['pagehide','pageshow','offline','online'])listen(win,type);
  if(!eligible())throw Error();
 }catch{dispose();throw Error('Recommendation browser view unavailable')}
 function getSnapshot(){if(!eligible()){dispose();return HIDDEN}return view.getSnapshot()}
 function refresh(input){if(!eligible()){dispose();return false}const ok=view.refresh(input);if(!eligible()){dispose();return false}return ok&&view.getSnapshot().status==='ready'}
 function subscribe(listener){if(!eligible()){dispose();throw Error('Recommendation browser view unavailable')}return view.subscribe(listener)}
 return Object.freeze({getSnapshot,refresh,subscribe,invalidate:dispose,dispose});
}
module.exports={createFamilyGameRecommendationBrowserViewDraft};
