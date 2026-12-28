'use client';
import {useEffect,useRef,useState} from 'react';

type S={id:string;label:string;provider:string;url:string};

export default function DxPlayer({servers,locked,poster}:{servers:S[];locked:boolean;poster:string}){
  const [i,setI]=useState(0);
  const cur=servers[i];
  const ref=useRef<HTMLVideoElement>(null);

  useEffect(()=>{
    if(!cur||cur.provider!=='HLS'||!ref.current)return;
    let hls:any;
    const v=ref.current;
    (async()=>{
      if(v.canPlayType('application/vnd.apple.mpegurl')){v.src=cur.url;return;}
      const mod:any=await import('hls.js');
      const Hls=mod.default;
      if(Hls.isSupported()){hls=new Hls();hls.loadSource(cur.url);hls.attachMedia(v);}
    })();
    return()=>{if(hls)hls.destroy();};
  },[cur]);

  return <>
    <div className="dx-player">
      {locked
        ?<div className="dx-lock"><b>🔒 Premium episode</b><span>Watch this episode with Premium.</span><a className="dx-btn" href="/subscribe">Go Premium</a></div>
        :!cur
        ?<div className="dx-lock"><b>No server added yet</b><span>This episode has no video server.</span></div>
        :cur.provider==='HLS'
        ?<video ref={ref} controls playsInline poster={poster}/>
        :<iframe key={cur.id} src={cur.url} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen/>}
    </div>
    {!locked&&servers.length>0&&<div className="dx-servers">{servers.map((s,n)=><button key={s.id} className={`dx-chip ${n===i?'on':''}`} onClick={()=>setI(n)}>Server {n+1} · {s.provider==='HLS'?'Direct':s.provider}</button>)}</div>}
  </>;
}
