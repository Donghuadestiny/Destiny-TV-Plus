'use client';
import {useEffect,useMemo,useState} from 'react';
import Link from 'next/link';

type Item={slug:string;title:string;poster:string;banner:string;genre:string[];year:number|null;status:string;label:string;day:number};
const DAYS=[['Mon',1],['Tue',2],['Wed',3],['Thu',4],['Fri',5],['Sat',6],['Sun',0]] as const;

function Card({i}:{i:Item}){
  return <Link href={`/title/${i.slug}`} className="dx-card">
    <div className="dx-poster"><img src={i.poster||i.banner} alt={i.title} loading="lazy"/><div className="dx-ep">{i.label}</div></div>
    <div className="dx-name">{i.title}</div>
    <div className="dx-sub">{i.genre.slice(0,2).join(' · ')}</div>
  </Link>;
}

export default function DxHome({items}:{items:Item[]}){
  const [slide,setSlide]=useState(0);
  const [day,setDay]=useState(1);
  const [q,setQ]=useState('');
  const [g,setG]=useState('All');
  const feat=items.slice(0,5);
  useEffect(()=>{setDay(new Date().getDay());},[]);
  useEffect(()=>{
    if(feat.length<2)return;
    const t=setInterval(()=>setSlide(s=>(s+1)%feat.length),5000);
    return()=>clearInterval(t);
  },[feat.length]);
  const genres=useMemo(()=>['All',...Array.from(new Set(items.flatMap(i=>i.genre))).slice(0,10)],[items]);
  const list=useMemo(()=>items.filter(i=>(g==='All'||i.genre.includes(g))&&i.title.toLowerCase().includes(q.toLowerCase())),[items,g,q]);
  if(!items.length)return <div className="dx dx-home"><p className="dx-in" style={{padding:40}}>No titles yet.</p></div>;
  const hero=feat[slide%feat.length];
  const sched=items.filter(i=>i.day===day);

  return <div className="dx dx-home">
    <section className="dx-hero">
      <img src={hero.banner||hero.poster} alt=""/>
      <div className="dx-hb">
        <h1>{hero.title}</h1>
        <div className="dx-tags">
          <span className="dx-tag o">TOP {(slide%feat.length)+1}</span>
          <span className="dx-tag g">Donghua</span>
          {hero.year?<span className="dx-tag">{hero.year}</span>:null}
          <span className="dx-tag">{hero.label}</span>
        </div>
        <div className="dx-tags">{hero.genre.slice(0,3).map(x=><span className="dx-tag" key={x}>{x}</span>)}</div>
        <Link className="dx-btn" href={`/title/${hero.slug}`}>▶ Play Now</Link>
      </div>
      <div className="dx-dots">{feat.map((_,n)=><i key={n} className={n===slide?'on':''} onClick={()=>setSlide(n)}/>)}</div>
    </section>

    <div className="dx-in">
      <section className="dx-sec" id="schedule">
        <div className="dx-h"><h2>Schedule</h2></div>
        <div className="dx-days">{DAYS.map(([n,d])=><button key={n} className={`dx-day ${day===d?'on':''}`} onClick={()=>setDay(d)}>{n}</button>)}</div>
        {sched.length?<div className="dx-row">{sched.map(i=><Card key={i.slug} i={i}/>)}</div>:<p className="dx-meta">No releases on this day.</p>}
      </section>

      <section className="dx-sec">
        <div className="dx-h"><h2>Recommended</h2></div>
        <div className="dx-grid">{items.slice(0,6).map(i=><Card key={i.slug} i={i}/>)}</div>
      </section>

      <section className="dx-sec" id="browse">
        <div className="dx-h"><h2>Explore Donghua</h2><span>{list.length} titles</span></div>
        <input className="dx-search" placeholder="Search keywords..." value={q} onChange={e=>setQ(e.target.value)}/>
        <div className="dx-chips">{genres.map(x=><button key={x} className={`dx-chip ${g===x?'on':''}`} onClick={()=>setG(x)}>{x}</button>)}</div>
        <div className="dx-grid">{list.map(i=><Card key={i.slug} i={i}/>)}</div>
        {list.length===0&&<p className="dx-meta">No titles found.</p>}
      </section>
    </div>

    <nav className="dx-bar">
      <a className="on" href="#"><b>🏠</b><span>Home</span></a>
      <a href="#schedule"><b>📅</b><span>Schedule</span></a>
      <a href="#browse"><b>🎬</b><span>Donghua</span></a>
    </nav>
  </div>;
}
