'use client';
import {useLanguage} from './language';
export const progressiveCopy={
 vi:{loading:'Đang tải nội dung…',error:'Chưa tải được nội dung bổ sung.',retry:'Thử tải lại'},
 en:{loading:'Loading content…',error:'Additional content could not be loaded.',retry:'Try loading again'},
 zh:{loading:'正在加载内容…',error:'无法加载补充内容。',retry:'重试加载'},
 es:{loading:'Cargando contenido…',error:'No se pudo cargar el contenido adicional.',retry:'Volver a cargar'},
 hi:{loading:'सामग्री लोड हो रही है…',error:'अतिरिक्त सामग्री लोड नहीं हो सकी।',retry:'फिर लोड करें'},
 ar:{loading:'جارٍ تحميل المحتوى…',error:'تعذر تحميل المحتوى الإضافي.',retry:'إعادة التحميل'},
 fr:{loading:'Chargement du contenu…',error:'Le contenu supplémentaire n’a pas pu être chargé.',retry:'Réessayer le chargement'},
 pt:{loading:'Carregando conteúdo…',error:'Não foi possível carregar o conteúdo adicional.',retry:'Tentar carregar novamente'},
 ru:{loading:'Загрузка содержимого…',error:'Не удалось загрузить дополнительные данные.',retry:'Повторить загрузку'},
 ja:{loading:'コンテンツを読み込み中…',error:'追加コンテンツを読み込めませんでした。',retry:'再読み込み'},
 ko:{loading:'콘텐츠를 불러오는 중…',error:'추가 콘텐츠를 불러오지 못했습니다.',retry:'다시 불러오기'},
 it:{loading:'Caricamento dei contenuti…',error:'Impossibile caricare i contenuti aggiuntivi.',retry:'Riprova il caricamento'}
};
const reloadLabels={vi:"Tải lại trang",en:"Reload page",zh:"重新加载页面",es:"Recargar página",hi:"पेज फिर लोड करें",ar:"إعادة تحميل الصفحة",fr:"Recharger la page",pt:"Recarregar página",ru:"Перезагрузить страницу",ja:"ページを再読み込み",ko:"페이지 새로고침",it:"Ricarica pagina"};
export default function ProgressiveStatus({failed=false,onRetry,onReload}){
 const {lang}=useLanguage(),t=progressiveCopy[lang]||progressiveCopy.en;
 return <div className="progressive-status"><p role="status" aria-live="polite">{failed?t.error:t.loading}</p>{failed&&onRetry&&<button type="button" onClick={onRetry}>{t.retry}</button>}{failed&&onReload&&<button type="button" onClick={onReload}>{reloadLabels[lang]||reloadLabels.en}</button>}</div>;
}
