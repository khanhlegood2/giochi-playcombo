'use strict';
// Unwired experiment. Lifecycle events are lossy local hints, never authorization.
const {createFamilyGameRecommendationSessionDraft}=require('./family-game-recommendation-session-draft');
const HIDDEN=Object.freeze({status:'hidden'});
function createFamilyGameRecommendationBrowserSessionDraft(options={}){
 let win,doc,nav,session;
 try{
  if(!options||typeof options!=='object')throw Error();
  ({window:win,document:doc,navigator:nav}=options);
  if(!win||typeof win.addEventListener!=='function'||typeof win.removeEventListener!=='function'||!doc||typeof doc.addEventListener!=='function'||typeof doc.removeEventListener!=='function'||!nav||nav.onLine!==true||doc.visibilityState!=='visible')throw Error();
  session=createFamilyGameRecommendationSessionDraft(options);
 }catch{throw Error('Recommendation browser session unavailable')}
 let disposed=false,stopSession=null;const registrations=[];
 function dispose(){if(disposed)return;disposed=true;for(const [target,type,fn] of registrations.splice(0).reverse())try{target.removeEventListener(type,fn)}catch{}if(stopSession){try{stopSession()}catch{}stopSession=null}session.dispose()}
 function eligible(){try{return !disposed&&nav.onLine===true&&doc.visibilityState==='visible'}catch{return false}}
 function listen(target,type){const fn=()=>dispose();registrations.push([target,type,fn]);target.addEventListener(type,fn);if(disposed)throw Error()}
 try{
  // Hidden notifications are terminal; the initial hidden state is not a notification.
  stopSession=session.subscribe(()=>{if(!eligible()||session.getSnapshot().status==='hidden')dispose()});
  for(const type of ['visibilitychange','freeze','resume'])listen(doc,type);
  for(const type of ['pagehide','pageshow','offline','online'])listen(win,type);
  if(!eligible())throw Error();
 }catch{dispose();throw Error('Recommendation browser session unavailable')}
 function getSnapshot(){if(!eligible()){dispose();return HIDDEN}return session.getSnapshot()}
 async function refresh(input){if(!eligible()){dispose();return false}const ok=await session.refresh(input);if(!eligible()){dispose();return false}return ok&&getSnapshot().status==='ready'}
 function subscribe(fn){if(!eligible()){dispose();throw Error('Recommendation browser session unavailable')}return session.subscribe(fn)}
 return Object.freeze({getSnapshot,refresh,subscribe,invalidate:dispose,dispose});
}
module.exports={createFamilyGameRecommendationBrowserSessionDraft};
