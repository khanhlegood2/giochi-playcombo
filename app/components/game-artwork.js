'use client';
import {useEffect,useRef,useState} from 'react';

// Decorative: the adjacent title names the game, including on image failure.
// No automatic retries, provider substitution or additional network request.
function Artwork({src,className='',loading='lazy',size=154}){
 const [failed,setFailed]=useState(!src);
 const image=useRef(null);
 useEffect(()=>{
  // SSR images may finish (or fail) before React installs onError handlers.
  if(image.current?.complete&&image.current.naturalWidth===0)setFailed(true);
 },[]);
 return <span className={`game-artwork ${className}`} data-unavailable={failed||undefined} aria-hidden="true">
  {failed&&<svg className="game-artwork-placeholder" viewBox="0 0 48 48" fill="none" focusable="false"><rect x="9" y="15" width="30" height="22" rx="7"/><path d="M15 26h10m-5-5v10m10-7h.1m4 5h.1M19 10h10"/></svg>}
  {/* eslint-disable-next-line @next/next/no-img-element */}
  {src&&<img ref={image} src={src} alt="" width={size} height={size} loading={loading} decoding="async" onError={()=>setFailed(true)}/>}
 </span>;
}
export default function GameArtwork(props){return <Artwork key={props.src||''} {...props}/>}
