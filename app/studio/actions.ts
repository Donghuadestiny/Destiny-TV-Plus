'use server';
import {prisma} from '@/lib/prisma';
import {redirect} from 'next/navigation';
import {revalidatePath} from 'next/cache';

function fail(m:string):never{redirect('/studio?msg='+encodeURIComponent('❌ '+m));}
function done(m:string):never{revalidatePath('/');revalidatePath('/studio');redirect('/studio?msg='+encodeURIComponent('✅ '+m));}
function check(fd:FormData){
  const p=process.env.ADMIN_PASSWORD;
  if(!p||String(fd.get('password')||'')!==p)fail('Wrong password');
}

function clean(raw:string):{provider:string;url:string}|null{
  let s=raw.trim();
  const m=s.match(/src=["']([^"']+)["']/i);
  if(m)s=m[1];
  if(s.startsWith('//'))s='https:'+s;
  let u:URL;
  try{u=new URL(s);}catch{return null;}
  if(u.protocol!=='https:')return null;
  const h=u.hostname.toLowerCase();
  if(h==='dai.ly'){
    const id=u.pathname.slice(1);
    return id?{provider:'Dailymotion',url:`https://www.dailymotion.com/embed/video/${id}`}:null;
  }
  if(h.endsWith('dailymotion.com')){
    const v=u.pathname.match(/\/video\/([a-z0-9]+)/i);
    if(v&&!u.pathname.includes('/embed/'))return {provider:'Dailymotion',url:`https://www.dailymotion.com/embed/video/${v[1]}`};
    return {provider:'Dailymotion',url:u.toString()};
  }
  if(h.endsWith('rumble.com')){
    return u.pathname.includes('/embed/')?{provider:'Rumble',url:u.toString()}:null;
  }
  if(h.endsWith('youtube.com')||h.endsWith('youtube-nocookie.com')){
    if(u.pathname.startsWith('/embed/'))return {provider:'YouTube',url:u.toString()};
    const id=u.searchParams.get('v');
    return id?{provider:'YouTube',url:`https://www.youtube-nocookie.com/embed/${id}`}:null;
  }
  if(u.pathname.toLowerCase().endsWith('.m3u8'))return {provider:'HLS',url:u.toString()};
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
      isPublished:true
    }});
  }catch{
    fail('This title already exists');
  }
  done('Title added: '+title);
}

export async function saveEpisode(fd:FormData){
  check(fd);
  const slug=String(fd.get('slug')||'');
  const sNum=Number(fd.get('season')||1);
  const eNum=Number(fd.get('number'));
  if(!slug||!Number.isInteger(eNum)||eNum<1||!Number.isInteger(sNum)||sNum<1)fail('Choose a title and write a valid episode number');
  const links=['link1','link2','link3'].map(k=>String(fd.get(k)||'').trim()).filter(Boolean);
  if(!links.length)fail('Add at least one video link');
  const servers:{label:string;provider:string;embedUrl:string;isActive:boolean}[]=[];
  for(const l of links){
    const c=clean(l);
    if(!c)fail('Link not accepted: '+l.slice(0,70));
    servers.push({label:c.provider,provider:c.provider,embedUrl:c.url,isActive:true});
  }
  const d=await prisma.donghua.findUnique({where:{slug}});
  if(!d)fail('Title not found');
  const season=await prisma.season.upsert({
    where:{donghuaId_number:{donghuaId:d.id,number:sNum}},
    create:{donghuaId:d.id,number:sNum,title:`Season ${sNum}`},
    update:{}
  });
  const etitle=String(fd.get('etitle')||'').trim()||`Episode ${eNum}`;
  const isPremium=fd.get('premium')==='on';
  const ex=await prisma.episode.findUnique({where:{seasonId_number:{seasonId:season.id,number:eNum}}});
  if(ex){
    await prisma.episodeServer.deleteMany({where:{episodeId:ex.id}});
    await prisma.episode.update({where:{id:ex.id},data:{title:etitle,isPremium,servers:{create:servers}}});
  }else{
    await prisma.episode.create({data:{seasonId:season.id,number:eNum,title:etitle,description:'',isPremium,servers:{create:servers}}});
  }
  await prisma.donghua.update({where:{id:d.id},data:{updatedAt:new Date()}});
  done(`${d.title} · EP${eNum} saved with ${servers.length} server(s)`);
}
