import {prisma} from '@/lib/prisma';
import {titles as demoTitles} from '@/lib/demo-data';
import DxHome from '@/components/DxHome';
import './dx.css';

export const dynamic='force-dynamic';
const slugify=(s:string)=>s.toLowerCase().replaceAll(' ','-');

export default async function Page(){
  let rows:any[]=[];
  try{
    rows=await prisma.donghua.findMany({where:{isPublished:true},orderBy:{updatedAt:'desc'},include:{seasons:{include:{episodes:{select:{number:true}}}}}});
  }catch{}
  const items:any[]=rows.length
    ?rows.map((r:any)=>{
        const nums:number[]=r.seasons.flatMap((s:any)=>s.episodes.map((e:any)=>e.number));
        const last=nums.length?Math.max(...nums):0;
        return {slug:r.slug,title:r.title,poster:r.posterUrl,banner:r.bannerUrl,genre:r.genre,year:r.year??null,status:r.status,label:last?`EP${last}`:r.status,day:new Date(r.updatedAt).getDay()};
      })
    :(demoTitles as any[]).map((t:any,n:number)=>({slug:slugify(t.title),title:t.title,poster:t.poster,banner:t.banner,genre:String(t.genre).split(' · '),year:t.year??null,status:String(t.episodes),label:String(t.episodes),day:n%7}));
  return <DxHome items={items}/>;
}
