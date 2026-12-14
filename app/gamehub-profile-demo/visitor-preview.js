'use client';
// Local projection to demonstrate the requested product rule. This is not
// authorization, a real public endpoint, a persistence layer or privacy proof.
import {useEffect,useRef,useState} from 'react';
import copy from '../../lib/gamehub-visitor-preview-copy';
import roleCopy from '../../lib/gamehub-review-role-copy';
import ReviewTextPreview from './review-text-preview';
import filterCopy from '../../lib/gamehub-review-filter-copy';
export default function VisitorPreview({profile,items,labels,lang}){
 const [query,setQuery]=useState(''),[stars,setStars]=useState('all'),filterSearch=useRef(null),f=filterCopy[lang]||filterCopy.en;
 const t=copy[lang]||copy.en,roles=roleCopy[lang]||roleCopy.en,heading=useRef(null),reviews=items.filter(item=>item.rating>0);
 const filtered=reviews.filter(item=>(stars==='all'||String(item.rating)===stars)&&item.game.titolo.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
 useEffect(()=>{heading.current?.focus()},[]);
 return <section className="hub-visitor-preview" aria-labelledby="hub-visitor-title">
  <h1 id="hub-visitor-title" tabIndex={-1} ref={heading}>{t.title}</h1><p className="hub-hint">{t.intro}</p>
  {profile.isPublic?<><section className="hub-visitor-profile" aria-labelledby="hub-visitor-profile-title"><h2 id="hub-visitor-profile-title">{t.publicTitle}</h2><h3><bdi dir="auto">{profile.name}</bdi></h3><p><bdi dir="ltr">@{profile.username}</bdi></p><p>{labels[profile.role]}</p>{profile.bio&&<p className="hub-bio">{profile.bio}</p>}<p className="hub-hint">{labels.declared}</p></section>
  <section className="hub-visitor-games" aria-labelledby="hub-visitor-games-title"><h2 id="hub-visitor-games-title">{t.gamesTitle}</h2>{items.length?<ul>{items.map(item=><li key={item.url}><bdi dir="auto">{item.game.titolo}</bdi> · {labels[item.status]}</li>)}</ul>:<p>{t.emptyGames}</p>}</section></>:<section className="hub-visitor-private" aria-labelledby="hub-visitor-private-title"><h2 id="hub-visitor-private-title">{t.privateTitle}</h2><p>{t.privateHelp}</p></section>}
  <section className="hub-visitor-reviews" aria-labelledby="hub-visitor-reviews-title"><h2 id="hub-visitor-reviews-title">{t.reviewsTitle}</h2>{profile.isPublic&&reviews.length>0&&<p id="hub-visitor-review-role-help" className="hub-hint hub-review-role-help">{roles.help}</p>}{reviews.length>0&&<><div className="hub-visitor-review-controls"><label>{f.search}<input ref={filterSearch} value={query} onChange={event=>setQuery(event.target.value)}/></label><label>{f.rating}<select value={stars} onChange={event=>setStars(event.target.value)}><option value="all">{f.all}</option>{[1,2,3,4,5].map(n=><option key={n} value={String(n)}>{'★'.repeat(n)} ({n}/5)</option>)}</select></label><button type="button" disabled={!query&&stars==='all'} onClick={()=>{setQuery('');setStars('all');filterSearch.current?.focus()}}>{f.reset}</button></div><p role="status" className="hub-hint hub-review-filter-count">{f.results.replace('{shown}',String(filtered.length)).replace('{total}',String(reviews.length))}</p></>}{filtered.length?<div className="hub-reviews">{filtered.map(item=><article key={item.url}><h3><bdi dir="auto">{item.game.titolo}</bdi></h3><p>{t.author}: <bdi dir="auto">{profile.name}</bdi></p>{profile.isPublic&&<p className="hub-review-role" aria-describedby="hub-visitor-review-role-help">{roles[profile.role]}</p>}<p className="hub-stars" role="img" aria-label={`${item.rating} / 5`}>{'★'.repeat(item.rating)}{'☆'.repeat(5-item.rating)}</p>{item.opinion&&<ReviewTextPreview key={item.opinion} text={item.opinion} lang={lang} title={item.game.titolo}/>}</article>)}</div>:<p className="hub-review-filter-empty">{reviews.length?f.none:t.emptyReviews}</p>}</section>
 </section>;
}
