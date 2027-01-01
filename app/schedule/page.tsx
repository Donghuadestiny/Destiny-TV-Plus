import {prisma} from '@/lib/prisma';
import Link from 'next/link';
import DxBar from '@/components/DxBar';
import '../dx.css';

export const dynamic='force-dynamic';

const DAYS=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];

export default async function SchedulePage({searchParams}:{searchParams:Promise<{day?:string}>}){
  const sp=await searchParams;
  const today=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][new Date().getDay()];
  const day=DAYS.includes(sp.day||'')?String(sp.day):today;

  let rows:any[]=[];
  try{
    rows=await prisma.episode.findMany({
      where:{isScheduled:true,scheduleDay:day,season:{donghua:{isPublished:true}}},
      include:{season:{include:{donghua:true}}},
      orderBy:{createdAt:'desc'}
    });
  }catch{}

  return <div className="dx dx-home">
    <div className="dx-in">
      <div className="dx-h"><h2>Schedule</h2></div>
      <div className="dx-days">
        {DAYS.map(d=><Link key={d} href={`/schedule?day=${d}`} className={`dx-day ${d===day?'on':''}`}>{d.slice(0,3)}</Link>)}
      </div>

      {rows.length===0&&<p className="dx-meta">No releases on {day}.</p>}

      <div className="dx-grid">
        {rows.map((e:any)=>{
          const t=e.season.donghua;
          return <Link key={e.id} href={`/title/${t.slug}?ep=${e.id}`} className="dx-card">
            <div className="dx-poster">
              <img src={t.posterUrl||t.bannerUrl} alt={t.title} loading="lazy"/>
              <div className="dx-ep">EP{e.number}</div>
            </div>
            <div className="dx-name">{t.title}</div>
            <div className="dx-sub">{e.scheduleTime?`${day} · ${e.scheduleTime}`:day}</div>
          </Link>;
        })}
      </div>
    </div>
    <DxBar active="/schedule"/>
  </div>;
}
