import type {NextAuthOptions} from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import {compare} from 'bcryptjs';
import {prisma} from '@/lib/prisma';
export const authOptions:NextAuthOptions={
  session:{strategy:'jwt'},
  pages:{signIn:'/login'},
  providers:[CredentialsProvider({name:'Email and password',credentials:{email:{label:'Email',type:'email'},password:{label:'Password',type:'password'}},async authorize(credentials){
    if(!credentials?.email||!credentials.password)return null;
    const user=await prisma.user.findUnique({where:{email:credentials.email.toLowerCase().trim()}});
    if(!user||!(await compare(credentials.password,user.passwordHash)))return null;
    if(user.plan==='PREMIUM'){
      const active=await prisma.subscription.findFirst({where:{userId:user.id,status:'ACTIVE',endsAt:{gt:new Date()}}});
      if(!active)await prisma.user.update({where:{id:user.id},data:{plan:'FREE'}});
    }
    return {id:user.id,name:user.name,email:user.email,role:user.role,plan:user.plan};
  }})],
  callbacks:{async jwt({token,user}){if(user){token.id=(user as any).id;token.role=(user as any).role;token.plan=(user as any).plan;}return token;},async session({session,token}){if(session.user){(session.user as any).id=token.id;(session.user as any).role=token.role;(session.user as any).plan=token.plan;}return session;}},
};
