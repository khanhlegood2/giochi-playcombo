'use client';
import {useMemo,useState} from 'react';
import {preview,labels,topicLabels} from '../../lib/family-recommendation-fictional-demo';
import SessionSimulation from './session-simulation';
import './recommendation-demo.css';

// A visual experiment only: never sends, saves, or launches a recommendation.
export default function RecommendationDemo(){
 const [personalize,setPersonalize]=useState(false),[topic,setTopic]=useState('puzzle'),[exclude,setExclude]=useState(false),[withdrawn,setWithdrawn]=useState(false),[unknownAll,setUnknownAll]=useState(false),[unavailable,setUnavailable]=useState(false);
 const result=useMemo(()=>preview({personalize,topic,exclude,withdrawn,unknownAll,unavailable}),[personalize,topic,exclude,withdrawn,unknownAll,unavailable]);
 return <main className="rec-demo" lang="vi">
  <header className="rec-top"><a href="/" className="rec-brand">GAME9K <span> / LAB</span></a><span className="rec-private">BẢN THỬ NGHIỆM NỘI BỘ</span></header>
  <div className="rec-warning" role="note"><strong>Chỉ là ví dụ hư cấu.</strong> Không có tài khoản, trò chơi thật hay dữ liệu gia đình. Kết quả không phải đánh giá an toàn.</div>
  <section className="rec-intro"><div><p className="rec-eyebrow"><span aria-hidden="true">✦</span> KHÁM PHÁ CÙNG NHAU</p><h1>Một chút tò mò,<br/><em>thật nhiều ý tưởng.</em></h1><p>Thử xem sở thích mẫu thay đổi thứ tự gợi ý như thế nào. Mọi lựa chọn chỉ tồn tại trong trang này.</p></div><div className="rec-orbit" aria-hidden="true"><span>✦</span><b>?</b><i>✳</i></div></section>
  <div className="rec-layout"><aside className="rec-panel rec-settings"><div className="rec-panel-heading"><div><p className="rec-eyebrow">01 / THIẾT LẬP MẪU</p><h2>Điều chỉnh gợi ý</h2></div><span aria-hidden="true">⚙</span></div><p>Không cần đăng nhập. Thử bật sở thích hoặc loại trừ một trò chơi hư cấu.</p>
   <label className="rec-toggle"><span><strong>Dùng sở thích mẫu</strong><small>{personalize?'Đang áp dụng chủ đề đã chọn':'Tắt cá nhân hóa'}</small></span><input type="checkbox" checked={personalize} onChange={e=>setPersonalize(e.target.checked)} /></label>
   <label className="rec-select">Chủ đề yêu thích<select value={topic} disabled={!personalize} onChange={e=>setTopic(e.target.value)}>{Object.entries(topicLabels).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
   <label className="rec-check"><input type="checkbox" checked={exclude} onChange={e=>setExclude(e.target.checked)} /><span>Không gợi ý <strong>Hòn đảo giấy</strong></span></label>
   <label className="rec-check rec-withdraw"><input type="checkbox" checked={withdrawn} onChange={e=>setWithdrawn(e.target.checked)} /><span>Mô phỏng thu hồi đánh giá <strong>Hòn đảo giấy</strong></span></label>
   <label className="rec-check rec-withdraw"><input type="checkbox" checked={unknownAll} onChange={e=>setUnknownAll(e.target.checked)} /><span>Mô phỏng thiếu thông tin cho tất cả trò chơi</span></label>
   <label className="rec-check rec-withdraw"><input type="checkbox" checked={unavailable} onChange={e=>setUnavailable(e.target.checked)} /><span>Mô phỏng nguồn dữ liệu không khả dụng</span></label>
   <button type="button" className="rec-reset" onClick={()=>{setPersonalize(false);setTopic('puzzle');setExclude(false);setWithdrawn(false);setUnknownAll(false);setUnavailable(false)}}>Đặt lại lựa chọn</button>
   <div className="rec-explain"><strong>✧ &nbsp;Cách hoạt động</strong><p>Ví dụ này ưu tiên chủ đề trùng khớp, rồi sắp xếp có tính đa dạng. Metadata không rõ được bỏ qua, không tự hiểu là an toàn.</p></div>
  </aside><section className="rec-results" aria-labelledby="rec-heading"><div className="rec-results-head"><div><p className="rec-eyebrow">02 / KẾT QUẢ MẪU</p><h2 id="rec-heading">Dành cho sự tò mò</h2><p>Những cái tên dưới đây đều được tạo cho bản thử nghiệm.</p></div><span className="rec-count">{result.status==='ok'?result.items.length:'—'} Ý TƯỞNG</span></div>
   <p className="rec-sr-only" role="status">{result.status!=='ok'?'Không thể tạo kết quả mẫu.':result.items.length===0?'Không có kết quả mẫu phù hợp.':`Đã cập nhật ${result.items.length} kết quả mẫu${personalize?` theo chủ đề ${topicLabels[topic].toLowerCase()}`:' không cá nhân hóa'}.`}</p>
   <div>{result.status!=='ok'?<p className="rec-empty">Nguồn dữ liệu mẫu không khả dụng. Không có kết quả cũ được hiển thị.</p>:result.items.length===0?<p className="rec-empty">Không có kết quả mẫu phù hợp.</p>:<ol className="rec-cards">{result.items.map((item,index)=><li className={`rec-card rec-color-${index%4}`} key={item.gameId}><div className="rec-art" aria-hidden="true"><span>{['✳','◈','✿','◉'][index%4]}</span><small>0{index+1} / SAMPLE</small></div><div className="rec-card-body"><span className="rec-tag">TRÒ CHƠI HƯ CẤU</span><h3>{labels[item.gameId]}</h3><p>{item.reason.type==='interest'?`Vì trùng chủ đề ${topicLabels[item.reason.topic].toLowerCase()} mẫu.`:'Một lựa chọn từ danh sách mẫu.'}</p></div></li>)}</ol>}</div>
   <p className="rec-footnote">Không có nút chơi hoặc gửi gợi ý. Không có dữ liệu nào được lưu hoặc chia sẻ bởi bản thử nghiệm này.</p>
  </section></div>
  <SessionSimulation />
 </main>;
}
