'use client';
import {useEffect,useRef,useState} from 'react';
import {createFamilyGameRecommendationBrowserSessionDraft} from '../../lib/family-game-recommendation-browser-session-draft';

// Fictional in-memory client. Delay and policy hint are simulated; no network.
const uid='11111111-1111-4111-8111-111111111111',link='22222222-2222-4222-8222-222222222222',identity='33333333-3333-4333-8333-333333333333',epoch='44444444-4444-4444-8444-444444444444',revision='55555555-5555-4555-8555-555555555555',policyEpoch='77777777-7777-4777-8777-777777777777',sha='a'.repeat(40),id='1'.padStart(64,'0');
const risk={violence:'none',social:'none',purchases:'none',advertising:'none'};
const input={metadata:[{gameId:id,reviewRevision:revision,catalogSha:sha,assessmentState:'reviewed',source:'editorial',genre:'puzzle',topics:['puzzle'],risks:risk}],policy:{personalize:true,interests:['puzzle'],maxRisks:risk,excludeIds:[]}};
export default function SessionSimulation(){
 const current=useRef(null),[status,setStatus]=useState('idle'),[stage,setStage]=useState(1),[scenario,setScenario]=useState('normal');
 function clear(){const active=current.current;current.current=null;if(!active)return;clearTimeout(active.timer);active.stop?.();active.session.dispose()}
 useEffect(()=>()=>clear(),[]);
 function start(){
  clear();let policyHint=null,timer=null,session,stop;
  const subscriptions=[()=>()=>{},()=>()=>{},fn=>{policyHint=fn;return()=>{policyHint=null}},()=>()=>{}];
  try{
   const key=i=>i.toString(16).padStart(64,'0'),row=i=>({game_id:key(i),curation_epoch:epoch,review_revision:revision,catalog_sha:sha});
   const client={rpc(name,args){const page=args.p_after_game_id===null?1:args.p_after_game_id===key(8)?2:0;if(name!=='game9k_family_curated_catalog'||!page)throw Error();return {abortSignal(){if(current.current?.session===session)setStage(page);return new Promise(resolve=>{timer=setTimeout(()=>{const last=row(9);if(scenario==='mixed'&&page===2)last.catalog_sha='b'.repeat(40);resolve({data:page===1?Array.from({length:8},(_,i)=>row(i+1)):[last]})},scenario==='timeout'&&page===2?4000:900);if(current.current?.session===session)current.current.timer=timer})}}}};
   session=createFamilyGameRecommendationBrowserSessionDraft({window,document,navigator,client,getContext:()=>({enabled:true,userId:uid,linkId:link,identityEpoch:identity,policyEpoch,catalogEpoch:epoch,catalogVersion:sha,progressRevision:0}),subscribeAccount:subscriptions[0],subscribeLink:subscriptions[1],subscribePolicy:subscriptions[2],subscribeCatalog:subscriptions[3],timeoutMs:3000});
   current.current={session,timer,stop:null,hint:()=>policyHint?.()};
   stop=session.subscribe(()=>{if(current.current?.session===session){const snapshot=session.getSnapshot();setStatus(snapshot.status==='ready'&&!snapshot.items.some(item=>item.gameId===id)?'readyEmpty':snapshot.status)}});current.current.stop=stop;
   setStatus('loading');session.refresh(input).catch(()=>{if(current.current?.session===session)setStatus('unavailable')});
  }catch{if(session)session.dispose();setStatus('unavailable')}
 }
 const message={idle:'Chưa bắt đầu mô phỏng.',loading:`Đang chờ trang catalog giả ${stage}/2…`,readyEmpty:'Không có kết quả mẫu sau khi tải xong.',ready:'Đã nhận một kết quả mẫu: Quỹ đạo hình học.',hidden:'Phiên đã đóng; kết quả bị ẩn.',unavailable:'Không thể hoàn thành mô phỏng.'}[status]||'Không thể hoàn thành mô phỏng.';
 return <section className="rec-panel rec-session" aria-labelledby="rec-session-heading"><p className="rec-eyebrow">03 / MÔ PHỎNG PHIÊN</p><h2 id="rec-session-heading">Khi chính sách thay đổi</h2><p>Hai trang dữ liệu giả lần lượt trả về, mỗi trang sau khoảng một giây. Thử đổi chính sách khi chờ trang thứ hai: phiên sẽ đóng và bỏ qua phản hồi đến muộn. Không có yêu cầu mạng.</p><label className="rec-scenario">Kịch bản dữ liệu giả<select value={scenario} onChange={e=>{clear();setStatus('idle');setScenario(e.target.value)}}><option value="normal">Hai trang hợp lệ</option><option value="mixed">Trang hai khác phiên bản</option><option value="timeout">Trang hai đến quá chậm</option></select></label><div className="rec-session-actions"><button type="button" onClick={start}>Bắt đầu mô phỏng</button><button type="button" disabled={status!=='loading'&&status!=='ready'&&status!=='readyEmpty'} onClick={()=>current.current?.hint()}>Đổi chính sách mẫu</button></div><p className="rec-session-status" role="status">{message}</p><p className="rec-session-note">Đây là sự kiện giả trong trang, không chứng minh thu hồi từ xa hay quyền truy cập thật.</p></section>;
}
