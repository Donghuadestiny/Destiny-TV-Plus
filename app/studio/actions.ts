'use server';
import {prisma} from '@/lib/prisma';
import {redirect} from 'next/navigation';
import {revalidatePath} from 'next/cache';

function fail(m:string):never{redirect('/studio?msg='+encodeURIComponent('❌ '+m));}
function done(m:string):never{revalidatePath('/','layout');redirect('/studio?msg='+encodeURIComponent('✅ '+m));}
function check(fd:FormData){
  const p=process.env.ADMIN_PASSWORD;
  if(!p||String(fd.get('password')||'')!==p)fail('Wrong password');
}

const KINDS=[
  {key:'rumble',label:'Rumble'},
  {key:'bunny',label:'Bunny Stream'},
  {key:'r2',label:'Cloudflare R2'}
];

function clean(raw:string,kind:string):{provider:string;url:string}|null{
  let s=raw.trim();
  const m=s.match(/src=["']([^"']+)["']/i);
  if(m)s=m[1];
  if(s.startsWith('//'))s='https:'+s;
  let u:URL;
  try{u=new URL(s);}catch{return null;}
  if(u.protocol!=='https:')return null;
  const h=u.hostname.toLowerCase();
  const p=u.pathname.toLowerCase();
  if(kind==='rumble'){
    return h.endsWith('rumble.com')&&p.includes('/embed/')?{provider:'Rumble',url:u.toString()}:null;
  }
  if(kind==='bunny'){
    if(!h.endsWith('mediadelivery.net'))return null;
    if(p.includes('/play/'))u.pathname=u.pathname.replace('/play/','/embed/');
    return u.pathname.includes('/embed/')?{provider:'Bunny',url:u.toString()}:null;
  }
  if(kind==='r2'){
    if(p.endsWith('.m3u8'))return {provider:'HLS',url:u.toString()};
    if(p.endsWith('.mp4')||p.endsWith('.webm'))return {provider:'MP4',url:u.toString()};
    return null;
  }
  return null;
}

export async function addTitle(fd:FormData){
  check(fd);
  const title=String(fd.get('title')||'').trim();
  const poster=String(fd.get('poster')||'').trim();
  const banner=String(fd.get('banner')||'').trim()||poster;
  if(!title||!poster.startsWith('https://'))fail('Title and an https poster link are needed');
  const slug=title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  if(!slug)fail('Write the title in English letters');
  const genre=String(fd.get('genre')||'').split(',').map(x=>x.trim()).filter(Boolean);
  const year=Number(fd.get('year'))||null;
  try{
    await prisma.donghua.create({data:{
      title,slug,
      synopsis:String(fd.get('synopsis')||'').trim()||'Coming soon.',
      posterUrl:poster,bannerUrl:banner,genre,year,
      status:String(fd.get('status')||'').trim()||'Ongoing',
      isTrending:fd.get('trending')==='on',
      isPublished:true
    }});
  }catch{
    fail('This title already exists');
  }
  done('Title added: '+title);
}

export async function updateTitle(fd:FormData){
  check(fd);
  const slug=String(fd.get('slug')||'');
  const d=await prisma.donghua.findUnique({where:{slug}});
  if(!d)fail('Title not found');
  const poster=String(fd.get('poster')||'').trim();
  const banner=String(fd.get('banner')||'').trim();
  if(poster&&!poster.startsWith('https://'))fail('Poster link must start with https://');
  if(banner&&!banner.startsWith('https://'))fail('Banner link must start with https://');
  const genre=String(fd.get('genre')||'').split(',').map(x=>x.trim()).filter(Boolean);
  const newTitle=String(fd.get('title')||'').trim();
  await prisma.donghua.update({where:{id:d.id},data:{
    title:newTitle||d.title,
    posterUrl:poster||d.posterUrl,
    bannerUrl:banner||d.bannerUrl,
    synopsis:String(fd.get('synopsis')||'').trim()||d.synopsis,
    status:String(fd.get('status')||'').trim()||d.status,
    genre:genre.length?genre:d.genre,
    year:Number(fd.get('year'))||d.year,
    isTrending:fd.get('trending')==='on',
    isFeatured:fd.get('featured')==='on',
    isPublished:fd.get('published')==='on'
  }});
  done('Title updated: '+d.title);
}

export async function deleteTitle(fd:FormData){
  check(fd);
  const slug=String(fd.get('slug')||'');
  const d=await prisma.donghua.findUnique({where:{slug}});
  if(!d)fail('Title not found');
  await prisma.donghua.delete({where:{id:d.id}});
  done('Title deleted: '+d.title);
}

export async function saveEpisode(fd:FormData){
  check(fd);
  const slug=String(fd.get('slug')||'');
  const sNum=Number(fd.get('season')||1);
  const eNum=Number(fd.get('number'));
  if(!slug||!Number.isInteger(eNum)||eNum<1||!Number.isInteger(sNum)||sNum<1)fail('Choose a title and write a valid episode number');

  const incoming:{label:string;provider:string;embedUrl:string}[]=[];
  for(const k of KINDS){
    const raw=String(fd.get('link_'+k.key)||'').trim();
    if(!raw)continue;
    const c=clean(raw,k.key);
    if(!c)fail(k.label+' link not accepted: '+raw.slice(0,60));
    incoming.push({label:k.label,provider:c.provider,embedUrl:c.url});
  }

  const d=await prisma.donghua.findUnique({where:{slug}});
  if(!d)fail('Title not found');
  const season=await prisma.season.upsert({
    where:{donghuaId_number:{donghuaId:d.id,number:sNum}},
    create:{donghuaId:d.id,number:sNum,title:`Season ${sNum}`},
    update:{}
  });

  const ex=await prisma.episode.findUnique({where:{seasonId_number:{seasonId:season.id,number:eNum}}});
  if(!ex&&!incoming.length)fail('Add at least one video link');

  const etitle=String(fd.get('etitle')||'').trim();
  const isPremium=fd.get('premium')==='on';
  const section=String(fd.get('section')||'ongoing')==='latest'?'latest':'ongoing';
  const isScheduled=fd.get('scheduled')==='on';
  const scheduleDay=isScheduled?(String(fd.get('day')||'').trim()||null):null;
  const scheduleTime=isScheduled?(String(fd.get('time')||'').trim()||null):null;

  let epId:string;
  if(ex){
    await prisma.episode.update({where:{id:ex.id},data:{
      title:etitle||ex.title,isPremium,section,isScheduled,scheduleDay,scheduleTime
    }});
    epId=ex.id;
  }else{
    const c=await prisma.episode.create({data:{
      seasonId:season.id,number:eNum,title:etitle||`Episode ${eNum}`,description:'',
      isPremium,section,isScheduled,scheduleDay,scheduleTime
    }});
    epId=c.id;
  }

  for(const s of incoming){
    await prisma.episodeServer.deleteMany({where:{episodeId:epId,label:s.label}});
    await prisma.episodeServer.create({data:{episodeId:epId,label:s.label,provider:s.provider,embedUrl:s.embedUrl,isActive:true,isMain:false}});
  }

  const all=await prisma.episodeServer.findMany({where:{episodeId:epId}});
  if(all.length){
    const wantedLabel=KINDS.find(k=>k.key===String(fd.get('main')||''))?.label;
    const pick=all.find(x=>x.label===wantedLabel)||all.find(x=>x.isMain)||all[0];
    await prisma.episodeServer.updateMany({where:{episodeId:epId},data:{isMain:false}});
    await prisma.episodeServer.update({where:{id:pick.id},data:{isMain:true}});
  }

  if(!isScheduled)await prisma.donghua.update({where:{id:d.id},data:{updatedAt:new Date()}});
  done(`${d.title} · EP${eNum} saved (${all.length} server)`);
}

export async function deleteServer(fd:FormData){
  check(fd);
  const id=String(fd.get('id')||'');
  if(!id)fail('Server not found');
  const s=await prisma.episodeServer.findUnique({where:{id}});
  if(!s)fail('Server not found');
  await prisma.episodeServer.delete({where:{id}});
  const left=await prisma.episodeServer.findMany({where:{episodeId:s.episodeId}});
  if(left.length&&!left.some(x=>x.isMain)){
    await prisma.episodeServer.update({where:{id:left[0].id},data:{isMain:true}});
  }
  done('Server removed');
}

export async function deleteEpisode(fd:FormData){
  check(fd);
  const id=String(fd.get('id')||'');
  if(!id)fail('Episode not found');
  await prisma.episode.delete({where:{id}});
  done('Episode deleted');
}
