'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import DxBar from './DxBar';

type Card={key:string;href:string;title:string;image:string;label:string;sub:string;day?:string};
type Hero={slug:string;title:string;image:string;year:number|null;label:string;genre:string[]};

const DAYS=[['Mon','Monday'],['Tue','Tuesday'],['Wed','Wednesday'],['Thu','Thursday'],['Fri','Friday'],['Sat','Saturday'],['Sun','Sunday']] as const;
const NAMES=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

function Item({c}:{c:Card}){
  return <Link href={c.href} className="dx-card">
    <div className="dx-poster"><img src={c.image} alt={c.title} loading="lazy"/><div className="dx-ep">{c.label}</div></div>
    <div className="dx-name">{c.title}</div>
    <div className="dx-sub">{c.sub}</div>
  </Link>;
}

function Row({title,items}:{title:string;items:Card[]}){
  if(!items.length)return null;
  return <section className="dx-sec">
    <div className="dx-h"><h2>{title}</h2></div>
    <div className="dx-row">{items.map(c=><Item key={c.key} c={c}/>)}</div>
  </section>;
}

export default function DxHome({hero,latest,ongoing,trending,fresh,schedule}:{hero:Hero[];latest:Card[];ongoing:Card[];trending:Card[];fresh:Card[];schedule:Card[]}){
  const [slide,setSlide]=useState(0);
  const [day,setDay]=useState('Saturday');
  useEffect(()=>{setDay(NAMES[new Date().getDay()]);},[]);
  useEffect(()=>{
    if(hero.length<2)return;
    const t=setInterval(()=>setSlide(s=>(s+1)%hero.length),5000);
    return()=>clearInterval(t);
  },[hero.length]);

  if(!hero.length)return <div className="dx dx-home"><p className="dx-in" style={{padding:40}}>No titles yet.</p><DxBar active="/"/></div>;

  const h=hero[slide%hero.length];
  const sched=schedule.filter(c=>c.day===day);

  return <div className="dx dx-home">
    <section className="dx-hero">
      <img src={h.image} alt=""/>
      <div className="dx-hb">
        <h1>{h.title}</h1>
        <div className="dx-tags">
          <span className="dx-tag o">TOP {(slide%hero.length)+1}</span>
          <span className="dx-tag g">Donghua</span>
          {h.year?<span className="dx-tag">{h.year}</span>:null}
          <span className="dx-tag">{h.label}</span>
        </div>
        <div className="dx-tags">{h.genre.slice(0,3).map(x=><span className="dx-tag" key={x}>{x}</span>)}</div>
        <Link className="dx-btn" href={`/title/${h.slug}`}>▶ Play Now</Link>
      </div>
      <div className="dx-dots">{hero.map((_,n)=><i key={n} className={n===slide?'on':''} onClick={()=>setSlide(n)}/>)}</div>
    </section>

    <div className="dx-in">
      <Row title="Latest Episodes" items={latest}/>
      <Row title="Ongoing" items={ongoing}/>
      <Row title="Trending" items={trending}/>
      <Row title="New Donghua" items={fresh}/>

      <section className="dx-sec">
        <div className="dx-h"><h2>Schedule</h2><Link href="/schedule">See all</Link></div>
        <div className="dx-days">{DAYS.map(([n,d])=><button key={n} className={`dx-day ${day===d?'on':''}`} onClick={()=>setDay(d)}>{n}</button>)}</div>
        {sched.length
          ?<div className="dx-row">{sched.map(c=><Item key={c.key} c={c}/>)}</div>
          :<p className="dx-meta">No releases on this day.</p>}
      </section>
    </div>

    <DxBar active="/"/>
  </div>;
}
