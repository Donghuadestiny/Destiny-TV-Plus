import 'next-auth';
declare module 'next-auth' { interface Session { user: { id:string; role:'USER'|'ADMIN'; plan:'FREE'|'PREMIUM'; name?:string|null; email?:string|null } } }
declare module 'next-auth/jwt' { interface JWT { id?:string; role?:'USER'|'ADMIN'; plan?:'FREE'|'PREMIUM' } }
