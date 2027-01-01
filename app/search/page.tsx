import {prisma} from '@/lib/prisma';
import Link from 'next/link';
import DxBar from '@/components/DxBar';
import '../dx.css';

export const dynamic='force-dynamic';

export default async function SearchPage({searchParams}:{searchParams:Promise<{q?:string;genre?:string;year?:string}>}){
  const sp=await searchParams;
  const q=(sp.q||'').trim();
  const genre=(sp.genre||'').trim();
  const year=(sp.year||'').trim();

  let all:any[]=[];
  try{
    all=await prisma.donghua.findMany({where:{isPublished:true},orderBy:{updatedAt:'desc'}});
  }catch{}

  const genres=Array.from(new Set(all.flatMap((r:any)=>r.genre||[]))).sort();
  const years=Array.from(new Set(all.map((r:any)=>r.year).filter(Boolean))).sort((a:any,b:any)=>b-a);

  const hasFilter=!!(q||genre||year);
  const results=all.filter((r:any)=>{
    const words=q.toLowerCase().split(/\s+/).filter(Boolean);
    const hay=(r.title+' '+(r.genre||[]).join(' ')+' '+(r.year||'')).toLowerCase();
    if(words.some((w:string)=>!hay.includes(w)))return false;
    if(genre&&!(r.genre||[]).includes(genre))return false;
    if(year&&String(r.year)!==year)return false;
    return true;
  });

  const list=hasFilter?results:all;

  return <div className="dx dx-home">
    <div className="dx-in">
      <div className="dx-h"><h2>Search</h2></div>
      <form action="/search" method="get">
        <input className="dx-search" name="q" defaultValue={q} placeholder="Name, year or keyword..."/>
        <div style={{display:'flex',gap:8,marginBottom:12}}>
          <select className="dx-search" style={{marginBottom:0}} name="genre" defaultValue={genre}>
            <option value="">All genres</option>
            {genres.map((g:any)=><option key={g} value={g}>{g}</option>)}
          </select>
          <select className="dx-search" style={{marginBottom:0}} name="year" defaultValue={year}>
            <option value="">All years</option>
            {years.map((y:any)=><option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <button className="dx-btn" type="submit" style={{width:'100%',marginBottom:16}}>Search</button>
      </form>

      <div className="dx-h"><h2 style={{fontSize:16}}>{hasFilter?'Results':'All Donghua'}</h2><span>{list.length} titles</span></div>
      {list.length===0&&<p className="dx-meta">No titles found.</p>}
      <div className="dx-grid">
        {list.map((r:any)=>(
          <Link key={r.id} href={`/title/${r.slug}`} className="dx-card">
            <div className="dx-poster"><img src={r.posterUrl||r.bannerUrl} alt={r.title} loading="lazy"/></div>
            <div className="dx-name">{r.title}</div>
            <div className="dx-sub">{[r.year,(r.genre||[]).slice(0,2).join(' · ')].filter(Boolean).join(' · ')}</div>
          </Link>
        ))}
      </div>
    </div>
    <DxBar active="/search"/>
  </div>;
}
