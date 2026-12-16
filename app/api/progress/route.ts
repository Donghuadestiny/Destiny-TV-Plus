import {NextResponse} from 'next/server';
import {z} from 'zod';
import {getServerSession} from 'next-auth';
import {authOptions} from '@/lib/auth';
import {prisma} from '@/lib/prisma';

export async function POST(req:Request){
  const s:any=await getServerSession(authOptions);
  if(!s?.user?.id)return NextResponse.json({error:'Sign in required'},{status:401});
  try{
    const d=z.object({episodeId:z.string(),seconds:z.number().int().min(0)}).parse(await req.json());
    const p=await prisma.watchProgress.upsert({where:{userId_episodeId:{userId:s.user.id,episodeId:d.episodeId}},create:{...d,userId:s.user.id},update:{seconds:d.seconds}});
    return NextResponse.json(p);
  }catch{
    return NextResponse.json({error:'Invalid progress data'},{status:400});
  }
}
