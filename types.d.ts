import 'next-auth';
import { DefaultSession } from 'next-auth';
declare module 'next-auth' {
  interface Session {
    user: { id: string; role: 'USER' | 'ADMIN'; plan: 'FREE' | 'PREMIUM' } & DefaultSession['user'];
  }
}
declare module 'next-auth/jwt' {
  interface JWT { id?: string; role?: 'USER' | 'ADMIN'; plan?: 'FREE' | 'PREMIUM' }
}
