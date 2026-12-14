import {PrismaClient} from '@prisma/client';import {hash} from 'bcryptjs';
const prisma=new PrismaClient();
async function main(){const samples=[
{title:'Renegade Immortal',slug:'renegade-immortal',synopsis:'A young cultivator walks a ruthless path toward immortality.',posterUrl:'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=800',bannerUrl:'https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=1800',genre:['Action','Fantasy'],year:2023,isFeatured:true,isPublished:true},
{title:'Battle Through The Heavens',slug:'battle-through-the-heavens',synopsis:'A fallen genius begins a journey to reclaim his strength.',posterUrl:'https://images.unsplash.com/photo-1577083552431-6e5fd01aa342?w=800',bannerUrl:'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=1800',genre:['Adventure','Martial Arts'],year:2017,isFeatured:true,isPublished:true}
];for(const item of samples)await prisma.donghua.upsert({where:{slug:item.slug},update:{},create:item});
 const email=process.env.ADMIN_EMAIL?.toLowerCase().trim(),password=process.env.ADMIN_PASSWORD;if(email&&password){const passwordHash=await hash(password,12);await prisma.user.upsert({where:{email},update:{role:'ADMIN',passwordHash},create:{name:'Destiny TV Admin',email,passwordHash,role:'ADMIN'}});console.log(`Admin account bootstrapped for ${email}`);}else console.log('ADMIN_EMAIL/ADMIN_PASSWORD not both set; skipped admin bootstrap.');
}
main().finally(()=>prisma.$disconnect());
