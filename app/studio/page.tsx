import {prisma} from '@/lib/prisma';
import {addTitle,updateTitle,deleteTitle,saveEpisode,deleteServer,deleteEpisode} from './actions';

export const dynamic='force-dynamic';

const DAYS=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];

const css=`
.st{min-height:100vh;padding:84px 14px 80px;color:#e8e8ee;font-family:system-ui,sans-serif;background:#0c0c12}
.st h1{font-size:22px;margin:0 0 2px;font-weight:700;color:#fff;letter-spacing:.3px}
.st .sub{opacity:.55;font-size:13px;margin-bottom:18px}
.msg{padding:12px 14px;border-radius:10px;margin-bottom:16px;font-weight:600;font-size:14px;background:#1b1b26;border:1px solid #3a3a50}
.card{background:#15151f;border:1px solid #262636;border-radius:14px;padding:16px;margin-bottom:16px}
.card h2{margin:0 0 6px;font-size:16px;font-weight:600;color:#fff}
.lb{display:block;font-size:12px;color:#9a9ab0;margin:12px 0 5px}
.in{width:100%;box-sizing:border-box;padding:11px 12px;border-radius:8px;border:1px solid #2e2e42;background:#0c0c12;color:#fff;font-size:15px}
.in:focus{outline:none;border-color:#7c6cff}
textarea.in{min-height:70px}
.row{display:flex;gap:8px}.row>*{flex:1}
.chk{display:flex;align-items:center;gap:8px;margin-top:12px;font-size:14px}
.chk input{width:17px;height:17px}
.btn{width:100%;margin-top:16px;padding:13px;border:0;border-radius:8px;font-weight:600;font-size:15px;color:#fff;background:#6b5cff;cursor:pointer}
.btn:active{opacity:.8}
.btn.red{background:#c0392b}
.btn.sm{width:auto;margin:0;padding:7px 11px;font-size:12px}
details{margin-bottom:10px;border-radius:10px;background:#0f0f17;border:1px solid #262636;padding:10px 12px}
summary{cursor:pointer;font-weight:600;color:#fff;font-size:15px}
.ep{padding:10px;margin-top:8px;border-radius:8px;background:#15151f;border:1px solid #262636}
.tag{display:inline-block;font-size:11px;padding:2px 8px;border-radius:99px;margin-right:4px;background:#22223a;color:#b8b0ff}
.srv{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:6px;font-size:13px}
.thumb{width:54px;height:76px;object-fit:cover;border-radius:6px}
a.ed{color:#9d90ff;font-weight:600;font-size:13px}
.hint{font-size:11px;color:#7a7a90;margin-top:5px}
.sec{font-size:13px;font-weight:600;color:#9d90ff;margin:16px 0 0}
`;

type SP={[k:string]:string|undefined};

export default async function Studio({searchParams}:{searchParams:Promise<SP>}){
  const sp=await searchParams;
  const msg=sp.msg;
  const titles=await prisma.donghua.findMany({
    orderBy:{updatedAt:'desc'},
    include:{seasons:{orderBy:{number:'asc'},include:{episodes:{orderBy:{number:'desc'},include:{servers:true}}}}}
  });

  const selSlug=sp.slug||'';
  const selSeason=Number(sp.season)||1;
  const selNumber=sp.number?Number(sp.number):undefined;
  let pre:any=null;
  if(selSlug&&selNumber){
    const t:any=titles.find(x=>x.slug===selSlug);
    const s:any=t?.seasons.find((x:any)=>x.number===selSeason);
    pre=s?.episodes.find((x:any)=>x.number===selNumber)||null;
  }
  const preMain=pre?.servers.find((x:any)=>x.isMain)?.label;
  const mainKey=preMain==='Bunny Stream'?'bunny':preMain==='Cloudflare R2'?'r2':preMain==='Rumble'?'rumble':'';
  const pw=<input className="in" type="password" name="password" placeholder="Admin password" required/>;

  return(
    <div className="st">
      <style>{css}</style>
      <h1>Studio</h1>
      <div className="sub">Rumble · Bunny Stream · Cloudflare R2</div>
      {msg&&<div className="msg">{msg}</div>}

      <div className="card" id="epform">
        <h2>Add / Edit Episode</h2>
        <form action={saveEpisode} key={selSlug+selSeason+(selNumber||'')}>
          <label className="lb">Donghua</label>
          <select className="in" name="slug" defaultValue={selSlug} required>
            <option value="">Select title</option>
            {titles.map(t=><option key={t.id} value={t.slug}>{t.title}</option>)}
          </select>
          <div className="row">
            <div><label className="lb">Season</label>
              <input className="in" name="season" type="number" min={1} defaultValue={selSeason}/></div>
            <div><label className="lb">Episode number</label>
              <input className="in" name="number" type="number" min={1} defaultValue={selNumber} required/></div>
          </div>
          <label className="lb">Episode title (empty = Episode N)</label>
          <input className="in" name="etitle" defaultValue={pre?.title||''}/>

          <div className="sec">Servers</div>
          <label className="lb">Rumble embed link</label>
          <input className="in" name="link_rumble" placeholder="https://rumble.com/embed/..."/>
          <label className="lb">Bunny Stream link</label>
          <input className="in" name="link_bunny" placeholder="https://iframe.mediadelivery.net/embed/..."/>
          <label className="lb">Cloudflare R2 link (.mp4 or .m3u8)</label>
          <input className="in" name="link_r2" placeholder="https://.../video.mp4"/>
          <div className="hint">Fill only the link you want to add or change. Empty fields keep the old link. One server is enough.</div>

          <label className="lb">Main server (plays first)</label>
          <select className="in" name="main" defaultValue={mainKey}>
            <option value="">Auto</option>
            <option value="rumble">Rumble</option>
            <option value="bunny">Bunny Stream</option>
            <option value="r2">Cloudflare R2</option>
          </select>

          <div className="sec">Placement</div>
          <label className="lb">Show on Home under</label>
          <select className="in" name="section" defaultValue={pre?.section||'ongoing'}>
            <option value="latest">Latest Episodes (top)</option>
            <option value="ongoing">Ongoing</option>
          </select>

          <label className="chk"><input type="checkbox" name="scheduled" defaultChecked={!!pre?.isScheduled}/> Scheduled (preview)</label>
          <label className="lb">Release day</label>
          <select className="in" name="day" defaultValue={pre?.scheduleDay||'Saturday'}>
            {DAYS.map(d=><option key={d} value={d}>{d}</option>)}
          </select>
          <label className="lb">Release time (example: 8:00 PM)</label>
          <input className="in" name="time" defaultValue={pre?.scheduleTime||''} placeholder="8:00 PM"/>
          <div className="hint">When the real episode is ready: untick Scheduled, add the real link, press Save.</div>

          <label className="chk"><input type="checkbox" name="premium" defaultChecked={!!pre?.isPremium}/> Premium episode</label>
          {pw}
          <button className="btn" type="submit">Save Episode</button>
        </form>
      </div>

      <div className="card">
        <h2>Add New Donghua</h2>
        <form action={addTitle}>
          <label className="lb">Title (English)</label>
          <input className="in" name="title" required/>
          <label className="lb">Poster image link (https)</label>
          <input className="in" name="poster" required/>
          <label className="lb">Banner image link (empty = poster)</label>
          <input className="in" name="banner"/>
          <label className="lb">Genre (comma separated)</label>
          <input className="in" name="genre" placeholder="Action, Fantasy"/>
          <div className="row">
            <div><label className="lb">Year</label><input className="in" name="year" type="number"/></div>
            <div><label className="lb">Status</label><input className="in" name="status" defaultValue="Ongoing"/></div>
          </div>
          <label className="lb">Synopsis</label>
          <textarea className="in" name="synopsis"/>
          <label className="chk"><input type="checkbox" name="trending"/> Show in Trending</label>
          {pw}
          <button className="btn" type="submit">Add Title</button>
        </form>
      </div>

      <div className="card">
        <h2>Manage Donghua</h2>
        <div className="hint" style={{marginBottom:12}}>Open a title to edit its poster, banner, details and episodes.</div>
        {titles.length===0&&<div className="hint">No titles yet.</div>}
        {titles.map(t=>(
          <details key={t.id}>
            <summary>{t.title}</summary>

            <div style={{display:'flex',gap:10,marginTop:10,alignItems:'center'}}>
              <img className="thumb" src={t.posterUrl} alt=""/>
              <div style={{fontSize:12,color:'#9a9ab0'}}>Change poster and banner links below.</div>
            </div>

            <form action={updateTitle}>
              <input type="hidden" name="slug" value={t.slug}/>
              <label className="lb">Title</label>
              <input className="in" name="title" defaultValue={t.title}/>
              <label className="lb">Poster link</label>
              <input className="in" name="poster" defaultValue={t.posterUrl}/>
              <label className="lb">Banner link</label>
              <input className="in" name="banner" defaultValue={t.bannerUrl}/>
              <label className="lb">Genre</label>
              <input className="in" name="genre" defaultValue={t.genre.join(', ')}/>
              <div className="row">
                <div><label className="lb">Year</label><input className="in" name="year" type="number" defaultValue={t.year||''}/></div>
                <div><label className="lb">Status</label><input className="in" name="status" defaultValue={t.status}/></div>
              </div>
              <label className="lb">Synopsis</label>
              <textarea className="in" name="synopsis" defaultValue={t.synopsis}/>
              <label className="chk"><input type="checkbox" name="trending" defaultChecked={t.isTrending}/> Trending</label>
              <label className="chk"><input type="checkbox" name="featured" defaultChecked={t.isFeatured}/> Featured (hero banner)</label>
              <label className="chk"><input type="checkbox" name="published" defaultChecked={t.isPublished}/> Published (visible on site)</label>
              {pw}
              <button className="btn" type="submit">Update Title</button>
            </form>

            <div className="sec">Episodes</div>
            {t.seasons.every(s=>s.episodes.length===0)&&<div className="hint">No episodes yet.</div>}
            {t.seasons.map(s=>s.episodes.map(e=>(
              <div className="ep" key={e.id}>
                <div><b>S{s.number} · EP{e.number}</b> {e.title}</div>
                <div style={{marginTop:5}}>
                  <span className="tag">{e.section==='latest'?'Latest':'Ongoing'}</span>
                  {e.isScheduled&&<span className="tag">Scheduled · {e.scheduleDay}{e.scheduleTime?` · ${e.scheduleTime}`:''}</span>}
                  {e.isPremium&&<span className="tag">VIP</span>}
                </div>
                {e.servers.map(sv=>(
                  <div className="srv" key={sv.id}>
                    <span>{sv.isMain?'★ ':''}{sv.label}</span>
                    <form action={deleteServer} style={{display:'flex',gap:4}}>
                      <input type="hidden" name="id" value={sv.id}/>
                      <input className="in" style={{width:90,padding:6}} type="password" name="password" placeholder="Password" required/>
                      <button className="btn red sm" type="submit">Remove</button>
                    </form>
                  </div>
                ))}
                <div style={{marginTop:10,display:'flex',gap:10,alignItems:'center'}}>
                  <a className="ed" href={`/studio?slug=${t.slug}&season=${s.number}&number=${e.number}#epform`}>Edit</a>
                  <form action={deleteEpisode} style={{display:'flex',gap:4,marginLeft:'auto'}}>
                    <input type="hidden" name="id" value={e.id}/>
                    <input className="in" style={{width:90,padding:6}} type="password" name="password" placeholder="Password" required/>
                    <button className="btn red sm" type="submit">Delete</button>
                  </form>
                </div>
              </div>
            )))}

            <form action={deleteTitle} style={{marginTop:18}}>
              <input type="hidden" name="slug" value={t.slug}/>
              {pw}
              <button className="btn red" type="submit">Delete this Donghua</button>
            </form>
          </details>
        ))}
      </div>
    </div>
  );
}
