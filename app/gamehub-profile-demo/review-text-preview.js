'use client';
// Local display only. No fetch, storage, HTML rendering or privacy boundary.
import {useId,useState} from 'react';
import {reviewExcerpt} from '../../lib/gamehub-review-excerpt';
import copy from '../../lib/gamehub-review-expand-copy';
export default function ReviewTextPreview({text,lang,title}){
 const id=useId(),t=copy[lang]||copy.en,{excerpt,truncated}=reviewExcerpt(text);
 const [opened,setOpened]=useState(null),expanded=truncated&&opened===text;
 return <div className="hub-review-text"><p id={id} className="hub-bio" dir="auto">{expanded?text:excerpt}{truncated&&!expanded?'…':''}</p>{truncated&&<button type="button" aria-label={`${expanded?t.less:t.more}: ${title}`} aria-expanded={expanded} aria-controls={id} onClick={()=>setOpened(expanded?null:text)}>{expanded?t.less:t.more}</button>}</div>;
}
