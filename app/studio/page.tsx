import {prisma} from '@/lib/prisma';
import {addTitle,saveEpisode} from './actions';
import '../dx.css';

export const dynamic='force-dynamic';
export const metadata={title:'Studio',robots:{index:false,follow:false}};

export default async function Studio({searchParams}:{searchParams:Promise<{msg?:string}>}){
  const {msg}=await searchParams;
  let titles:{slug:string;title:string}[]=[];
  try{
    titles=await prisma.donghua.findMany({select:{slug:true,title:true},orderBy:{title:'asc'}});
  }catch{}
  const lbl={display:'block',margin:'12px 0 4px',color:'#8a94b2',fontSize:13} as const;
  return <div className="dx"><div className="dx-info">
    <h1 className="dx-title">Studio</h1>
    {msg&&<p className="dx-meta" style={{color:'#fff',background:'#121a33',padding:12,borderRadius:10}}>{msg}</p>}

    <section className="dx-sec">
      <h2>Add / update episode</h2>
      <form action={saveEpisode}>
        <label style={lbl}>Password</label>
        <input className="dx-search" type="password" name="password" required/>
        <label style={lbl}>Title</label>
        <select className="dx-search" name="slug" required>
          <option value="">Choose title…</option>
          {titles.map(t=><option key={t.slug} value={t.slug}>{t.title}</option>)}
        </select>
        <label style={lbl}>Season number</label>
        <input className="dx-search" type="number" name="season" defaultValue={1} min={1}/>
        <label style={lbl}>Episode number (e.g. 220)</label>
        <input className="dx-search" type="number" name="number" min={1} required/>
        <label style={lbl}>Episode name (optional)</label>
        <input className="dx-search" name="etitle" placeholder="Episode 220"/>
        <label style={lbl}>Server 1 – Dailymotion link</label>
        <input className="dx-search" name="link1" placeholder="https://www.dailymotion.com/video/..." required/>
        <label style={lbl}>Server 2 – Rumble embed link (optional)</label>
        <input className="dx-search" name="link2" placeholder="https://rumble.com/embed/..."/>
        <label style={lbl}>Server 3 – any other link (optional)</label>
        <input className="dx-search" name="link3" placeholder="YouTube embed or .m3u8"/>
        <label style={{...lbl,display:'flex',gap:8,alignItems:'center'}}><input type="checkbox" name="premium"/> Premium episode</label>
        <button className="dx-btn" type="submit" style={{marginTop:14}}>Save episode</button>
      </form>
    </section>

    <section className="dx-sec">
      <h2>Add new title</h2>
      <form action={addTitle}>
        <label style={lbl}>Password</label>
        <input className="dx-search" type="password" name="password" required/>
        <label style={lbl}>Title (English letters)</label>
        <input className="dx-search" name="title" required/>
        <label style={lbl}>Poster image link (https)</label>
        <input className="dx-search" name="poster" required/>
        <label style={lbl}>Banner image link (optional)</label>
        <input className="dx-search" name="banner"/>
        <label style={lbl}>Genres (comma separated)</label>
        <input className="dx-search" name="genre" placeholder="Action, Fantasy"/>
        <label style={lbl}>Year</label>
        <input className="dx-search" type="number" name="year"/>
        <label style={lbl}>Status</label>
        <input className="dx-search" name="status" placeholder="Ongoing"/>
        <label style={lbl}>Short description</label>
        <textarea className="dx-search" name="synopsis" rows={4}/>
        <button className="dx-btn" type="submit" style={{marginTop:14}}>Add title</button>
      </form>
    </section>
  </div></div>;
}
