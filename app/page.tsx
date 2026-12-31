import {prisma} from '@/lib/prisma';
import DxHome from '@/components/DxHome';
import './dx.css';

export const dynamic='force-dynamic';

export default async function Page(){
  let rows:any[]=[];
  try{
    rows=await prisma.donghua.findMany({
      where:{isPublished:true},
      orderBy:{updatedAt:'desc'},
      include:{seasons:{include:{episodes:true}}}
    });
  }catch{}

  const time=(d:any)=>new Date(d).getTime();
  const sub=(r:any)=>(r.genre||[]).slice(0,2).join(' · ');
  const img=(r:any)=>r.posterUrl||r.bannerUrl;
  const epsOf=(r:any):any[]=>r.seasons.flatMap((s:any)=>s.episodes)
    .sort((a:any,b:any)=>time(b.createdAt)-time(a.createdAt));
  const lastNum=(r:any)=>{
    const n:number[]=r.seasons.flatMap((s:any)=>s.episodes).filter((e:any)=>!e.isScheduled).map((e:any)=>e.number);
    return n.length?Math.max(...n):0;
  };
  const titleCard=(r:any)=>{
    const n=lastNum(r);
    return {key:'t'+r.id,href:`/title/${r.slug}`,title:r.title,image:img(r),label:n?`EP${n}`:r.status,sub:sub(r)};
  };
  const epCard=(r:any,e:any)=>({
    key:'e'+e.id,href:`/title/${r.slug}?ep=${e.id}`,title:r.title,image:img(r),label:`EP${e.number}`,sub:sub(r)
  });

  const latest:any[]=[],ongoing:any[]=[],schedule:any[]=[];
  for(const r of rows){
    const eps=epsOf(r);
    const open=eps.filter((e:any)=>!e.isScheduled);
    const l=open.find((e:any)=>e.section==='latest');
    const o=open.find((e:any)=>e.section!=='latest');
    if(l)latest.push({t:time(l.createdAt),c:epCard(r,l)});
    else if(o)ongoing.push({t:time(o.createdAt),c:epCard(r,o)});
    for(const e of eps.filter((x:any)=>x.isScheduled)){
      schedule.push({...epCard(r,e),day:e.scheduleDay||''});
    }
  }
  const byTime=(a:any,b:any)=>b.t-a.t;

  const featured=rows.filter((r:any)=>r.isFeatured);
  const hero=(featured.length?featured:rows).slice(0,5).map((r:any)=>{
    const n=lastNum(r);
    return {slug:r.slug,title:r.title,image:r.bannerUrl||r.posterUrl,year:r.year??null,label:n?`EP${n}`:r.status,genre:r.genre||[]};
  });

  return <DxHome
    hero={hero}
    latest={latest.sort(byTime).slice(0,12).map(x=>x.c)}
    ongoing={ongoing.sort(byTime).slice(0,12).map(x=>x.c)}
    trending={rows.filter((r:any)=>r.isTrending).slice(0,12).map(titleCard)}
    fresh={[...rows].sort((a:any,b:any)=>time(b.createdAt)-time(a.createdAt)).slice(0,12).map(titleCard)}
    schedule={schedule}
  />;
}
