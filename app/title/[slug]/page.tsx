import Link from 'next/link';
import {getServerSession} from 'next-auth';
import {authOptions} from '@/lib/auth';
import {prisma} from '@/lib/prisma';
import {titles as demoTitles} from '@/lib/demo-data';
import DxPlayer from '@/components/DxPlayer';
import '../../dx.css';

export const dynamic='force-dynamic';
const slugify=(s:string)=>s.toLowerCase().replaceAll(' ','-');
const ORDER=['Dailymotion','Rumble'];

export default async function TitlePage({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<{ep?:string;sort?:string}>}){
  const {slug}=await params;
  const sp=await searchParams;
  let item:any=null;
  try{
    item=await prisma.donghua.findUnique({where:{slug},include:{seasons:{orderBy:{number:'asc'},include:{episodes:{orderBy:{number:'asc'},include:{servers:true}}}}}});
  }catch{}
  if(item&&!item.isPublished)item=null;
  const demo:any=item?null:(demoTitles as any[]).find((t:any)=>slugify(t.title)===slug);
  if(!item&&!demo)return <div className="dx"><div className="dx-info"><h1 className="dx-title">Title not found</h1><Link href="/">← Back home</Link></div></div>;

  const title:string=item?item.title:demo.title;
  const banner:string=item?item.bannerUrl:demo.banner;
  const genre:string[]=item?item.genre:String(demo.genre).split(' · ');
  const year=item?item.year:demo.year;
  const status:string=item?item.status:String(demo.episodes);
  const synopsis:string=item?item.synopsis:(demo.synopsis||'Episodes coming soon.');

  let premium=false;
  try{
    const s:any=await getServerSession(authOptions);
    premium=s?.user?.role==='ADMIN'||s?.user?.plan==='PREMIUM';
  }catch{}

  let related:any[]=[];
  try{
    related=await prisma.donghua.findMany({where:{isPublished:true,NOT:{slug}},take:8,orderBy:{updatedAt:'desc'}});
  }catch{}

  const seasons:any[]=item?item.seasons:[];
  const all:any[]=seasons.flatMap((s:any)=>s.episodes.map((e:any)=>({...e,seasonNumber:s.number})));
  const latest:any=all.length?all.reduce((a:any,b:any)=>(b.seasonNumber>a.seasonNumber||(b.seasonNumber===a.seasonNumber&&b.number>a.number))?b:a):null;
  const current:any=all.find((e:any)=>e.id===sp.ep)||latest;
  const locked=!!current&&current.isPremium&&!premium;
  const servers=current&&!locked
    ?[...current.servers].filter((s:any)=>s.isActive)
        .sort((a:any,b:any)=>{const x=ORDER.indexOf(a.provider),y=ORDER.indexOf(b.provider);return (x<0?9:x)-(y<0?9:y);})
        .slice(0,3).map((s:any)=>({id:s.id,label:s.label,provider:s.provider,url:s.embedUrl}))
    :[];
  const asc=sp.sort==='asc';

  return <div className="dx">
    {current
      ?<DxPlayer key={current.id} locked={locked} servers={servers} poster={banner}/>
      :<div className="dx-player"><img src={banner} alt=""/><div className="dx-lock"><b>Episodes coming soon</b></div></div>}

    <div className="dx-info">
      <h1 className="dx-title">{title}</h1>
      <div className="dx-tags">
        <span className="dx-tag g">Donghua</span>
        {year?<span className="dx-tag">{year}</span>:null}
        <span className="dx-tag">{status}</span>
        {genre.map((g:string)=><span key={g} className="dx-tag">{g}</span>)}
      </div>
      {current&&<p className="dx-meta">Now playing: S{current.seasonNumber} · EP{current.number} — {current.title}{locked?' 🔒':''}</p>}
      <details className="dx-det"><summary>Details</summary><p className="dx-syn">{synopsis}</p></details>
    </div>

    {seasons.map((s:any)=>{
      const eps:any[]=[...s.episodes];
      if(!asc)eps.reverse();
      return <section className="dx-info" key={s.id}>
        <div className="dx-h">
          <h2>{s.title}</h2>
          <Link scroll={false} href={`/title/${slug}?${current?`ep=${current.id}&`:''}sort=${asc?'desc':'asc'}`}>⇅ Sort</Link>
        </div>
        <div className="dx-eps">
          {eps.map((e:any)=><Link key={e.id} scroll={false} className={`dx-epb ${current&&current.id===e.id?'on':''}`} href={`/title/${slug}?ep=${e.id}${asc?'&sort=asc':''}`}>EP{e.number}{e.isPremium&&<small>VIP</small>}</Link>)}
        </div>
      </section>;
    })}

    {related.length>0&&<section className="dx-info">
      <div className="dx-h"><h2>More like this</h2></div>
      <div className="dx-row">{related.map((r:any)=><Link key={r.id} href={`/title/${r.slug}`} className="dx-card"><div className="dx-poster"><img src={r.posterUrl} alt={r.title}/></div><div className="dx-name">{r.title}</div></Link>)}</div>
    </section>}
  </div>;
}
