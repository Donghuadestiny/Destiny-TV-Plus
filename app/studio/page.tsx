import {prisma} from '@/lib/prisma';
import {addTitle,updateTitle,deleteTitle,saveEpisode,deleteServer,deleteEpisode} from './actions';

export const dynamic='force-dynamic';

const DAYS=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];

const css=`
.st{min-height:100vh;padding:18px 14px 80px;color:#f5ecd7;font-family:system-ui,sans-serif;
background:radial-gradient(circle at 20% 0%,#2a1850 0%,#0d0a1a 55%,#050309 100%)}
.st h1{font-size:28px;margin:0 0 4px;background:linear-gradient(90deg,#ffe29a,#e0a93b,#fff1c1);
-webkit-background-clip:text;background-clip:text;color:transparent;letter-spacing:1px}
.st .sub{opacity:.7;font-size:13px;margin-bottom:16px}
.msg{padding:12px 14px;border-radius:12px;margin-bottom:16px;font-weight:600;
background:rgba(255,255,255,.08);border:1px solid rgba(255,215,130,.4)}
.card{background:linear-gradient(145deg,rgba(255,255,255,.10),rgba(255,255,255,.03));
border:1px solid rgba(255,215,130,.25);border-radius:20px;padding:16px;margin-bottom:18px;
box-shadow:0 18px 40px rgba(0,0,0,.55),0 2px 0 rgba(255,255,255,.12) inset,0 -6px 14px rgba(0,0,0,.4) inset;
backdrop-filter:blur(8px);transform:perspective(900px) rotateX(1.5deg)}
.card h2{margin:0 0 12px;font-size:18px;color:#ffd77a}
.lb{display:block;font-size:12px;opacity:.75;margin:10px 0 4px}
.in{width:100%;box-sizing:border-box;padding:12px;border-radius:12px;border:1px solid rgba(255,215,130,.3);
background:rgba(0,0,0,.45);color:#fff;font-size:15px;box-shadow:0 4px 10px rgba(0,0,0,.5) inset}
textarea.in{min-height:70px}
.row{display:flex;gap:8px}.row>*{flex:1}
.chk{display:flex;align-items:center;gap:8px;margin-top:10px;font-size:14px}
.chk input{width:18px;height:18px}
.btn{width:100%;margin-top:14px;padding:14px;border:0;border-radius:14px;font-weight:800;font-size:15px;
color:#2a1800;background:linear-gradient(180deg,#ffe9a8,#e0a93b 60%,#b9801c);cursor:pointer;
box-shadow:0 8px 0 #7a5410,0 14px 22px rgba(0,0,0,.5)}
.btn:active{transform:translateY(5px);box-shadow:0 3px 0 #7a5410,0 6px 12px rgba(0,0,0,.5)}
.btn.red{color:#fff;background:linear-gradient(180deg,#ff8a8a,#d63a3a 60%,#9c1f1f);box-shadow:0 6px 0 #5e1010,0 10px 18px rgba(0,0,0,.5)}
.btn.sm{width:auto;margin:0;padding:8px 12px;font-size:12px;border-radius:10px;box-shadow:0 4px 0 #7a5410}
.btn.red.sm{box-shadow:0 4px 0 #5e1010}
details{margin-bottom:12px;border-radius:16px;background:rgba(0,0,0,.35);border:1px solid rgba(255,215,130,.2);padding:10px 12px}
summary{cursor:pointer;font-weight:700;color:#ffe29a;font-size:16px}
.ep{padding:10px;margin-top:8px;border-radius:12px;background:rgba(255,255,255,.06);
box-shadow:0 6px 12px rgba(0,0,0,.4)}
.tag{display:inline-block;font-size:11px;padding:2px 8px;border-radius:99px;margin-right:4px;
background:rgba(255,215,130,.18);border:1px solid rgba(255,215,130,.35)}
.srv{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:6px;font-size:13px}
.thumb{width:54px;height:76px;object-fit:cover;border-radius:8px;box-shadow:0 6px 12px rgba(0,0,0,.6)}
a.ed{color:#ffd77a;font-weight:700;font-size:13px}
.hint{font-size:11px;opacity:.6;margin-top:4px}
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
      <h1>👑 DESTINY STUDIO</h1>
      <div className="sub">Rumble • Bunny Stream • Cloudflare R2</div>
      {msg&&<div className="msg">{msg}</div>}

      <div className="card" id="epform">
        <h2>🎬 Episode जोड़ो / एडिट करो</h2>
        <form action={saveEpisode} key={selSlug+selSeason+(selNumber||'')}>
          <label className="lb">Donghua चुनो</label>
          <select className="in" name="slug" defaultValue={selSlug} required>
            <option value="">-- चुनो --</option>
            {titles.map(t=><option key={t.id} value={t.slug}>{t.title}</option>)}
          </select>
          <div className="row">
            <div><label className="lb">Season</label>
              <input className="in" name="season" type="number" min={1} defaultValue={selSeason}/></div>
            <div><label className="lb">Episode नंबर</label>
              <input className="in" name="number" type="number" min={1} defaultValue={selNumber} required/></div>
          </div>
          <label className="lb">Episode नाम (खाली = Episode N)</label>
          <input className="in" name="etitle" defaultValue={pre?.title||''}/>

          <label className="lb">🔴 Rumble embed लिंक</label>
          <input className="in" name="link_rumble" placeholder="https://rumble.com/embed/..."/>
          <label className="lb">🐰 Bunny Stream लिंक</label>
          <input className="in" name="link_bunny" placeholder="https://iframe.mediadelivery.net/embed/..."/>
          <label className="lb">☁️ Cloudflare R2 लिंक (.mp4 या .m3u8)</label>
          <input className="in" name="link_r2" placeholder="https://.../video.mp4"/>
          <div className="hint">जिसे बदलना है सिर्फ़ वही लिंक डालो। खाली छोड़ा तो पुराना लिंक वैसा ही रहेगा। सिर्फ़ एक लिंक भी चलेगा।</div>

          <label className="lb">⭐ Main server (पहले यही चलेगा)</label>
          <select className="in" name="main" defaultValue={mainKey}>
            <option value="">Auto</option>
            <option value="rumble">Rumble</option>
            <option value="bunny">Bunny Stream</option>
            <option value="r2">Cloudflare R2</option>
          </select>

          <label className="lb">Home में कहाँ दिखे</label>
          <select className="in" name="section" defaultValue={pre?.section||'ongoing'}>
            <option value="latest">Latest Episodes (सबसे ऊपर)</option>
            <option value="ongoing">Ongoing</option>
          </select>

          <label className="chk"><input type="checkbox" name="scheduled" defaultChecked={!!pre?.isScheduled}/> Schedule में डालो (Preview)</label>
          <select className="in" name="day" defaultValue={pre?.scheduleDay||'Saturday'}>
            {DAYS.map(d=><option key={d} value={d}>{d}</option>)}
          </select>
          <div className="hint">Schedule वाला episode असली आने पर: टिक हटाओ, असली लिंक डालो, Save दबाओ।</div>

          <label className="chk"><input type="checkbox" name="premium" defaultChecked={!!pre?.isPremium}/> Premium episode</label>
          {pw}
          <button className="btn" type="submit">💾 Save Episode</button>
        </form>
      </div>

      <div className="card">
        <h2>➕ नया Donghua (कार्ड)</h2>
        <form action={addTitle}>
          <label className="lb">Title (English में)</label>
          <input className="in" name="title" required/>
          <label className="lb">Poster image लिंक (https)</label>
          <input className="in" name="poster" required/>
          <label className="lb">Banner image लिंक (खाली = poster)</label>
          <input className="in" name="banner"/>
          <label className="lb">Genre (comma से अलग)</label>
          <input className="in" name="genre" placeholder="Action, Fantasy"/>
          <div className="row">
            <div><label className="lb">Year</label><input className="in" name="year" type="number"/></div>
            <div><label className="lb">Status</label><input className="in" name="status" defaultValue="Ongoing"/></div>
          </div>
          <label className="lb">Synopsis</label>
          <textarea className="in" name="synopsis"/>
          <label className="chk"><input type="checkbox" name="trending"/> Trending में दिखाओ</label>
          {pw}
          <button className="btn" type="submit">✨ Add Title</button>
        </form>
      </div>

      <div className="card">
        <h2>🛠 सारे Donghua मैनेज करो</h2>
        {titles.length===0&&<div className="hint">अभी कोई title नहीं है।</div>}
        {titles.map(t=>(
          <details key={t.id}>
            <summary>{t.title}</summary>

            <div style={{display:'flex',gap:10,marginTop:10}}>
              <img className="thumb" src={t.posterUrl} alt=""/>
              <div style={{fontSize:12,opacity:.8}}>Poster और Banner नीचे से बदलो।</div>
            </div>

            <form action={updateTitle}>
              <input type="hidden" name="slug" value={t.slug}/>
              <label className="lb">Title नाम</label>
              <input className="in" name="title" defaultValue={t.title}/>
              <label className="lb">Poster लिंक (बदलना हो तो)</label>
              <input className="in" name="poster" defaultValue={t.posterUrl}/>
              <label className="lb">Banner लिंक (बदलना हो तो)</label>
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
              <label className="chk"><input type="checkbox" name="featured" defaultChecked={t.isFeatured}/> Featured (Hero banner)</label>
              <label className="chk"><input type="checkbox" name="published" defaultChecked={t.isPublished}/> Published (साइट पर दिखे)</label>
              {pw}
              <button className="btn" type="submit">💾 Title Update</button>
            </form>

            <h3 style={{color:'#ffd77a',marginTop:18}}>Episodes</h3>
            {t.seasons.every(s=>s.episodes.length===0)&&<div className="hint">अभी कोई episode नहीं।</div>}
            {t.seasons.map(s=>s.episodes.map(e=>(
              <div className="ep" key={e.id}>
                <div>
                  <b>S{s.number} · EP{e.number}</b> {e.title}
                </div>
                <div style={{marginTop:4}}>
                  <span className="tag">{e.section==='latest'?'Latest':'Ongoing'}</span>
                  {e.isScheduled&&<span className="tag">📅 {e.scheduleDay}</span>}
                  {e.isPremium&&<span className="tag">VIP</span>}
                </div>
                {e.servers.map(sv=>(
                  <div className="srv" key={sv.id}>
                    <span>{sv.isMain?'⭐ ':''}{sv.label}</span>
                    <form action={deleteServer} style={{display:'flex',gap:4}}>
                      <input type="hidden" name="id" value={sv.id}/>
                      <input className="in" style={{width:90,padding:6}} type="password" name="password" placeholder="Pass" required/>
                      <button className="btn red sm" type="submit">✖</button>
                    </form>
                  </div>
                ))}
                <div style={{marginTop:10,display:'flex',gap:10,alignItems:'center'}}>
                  <a className="ed" href={`/studio?slug=${t.slug}&season=${s.number}&number=${e.number}#epform`}>✏️ Edit</a>
                  <form action={deleteEpisode} style={{display:'flex',gap:4,marginLeft:'auto'}}>
                    <input type="hidden" name="id" value={e.id}/>
                    <input className="in" style={{width:90,padding:6}} type="password" name="password" placeholder="Pass" required/>
                    <button className="btn red sm" type="submit">🗑 Episode</button>
                  </form>
                </div>
              </div>
            )))}

            <form action={deleteTitle} style={{marginTop:16}}>
              <input type="hidden" name="slug" value={t.slug}/>
              {pw}
              <button className="btn red" type="submit">🗑 यह पूरा Donghua हटाओ</button>
            </form>
          </details>
        ))}
      </div>
    </div>
  );
}
