import { neon } from '@neondatabase/serverless';
export function db(){const url=process.env.DATABASE_URL;if(!url)throw new Error('DATABASE_URL não configurada');return neon(url);}
export function respond(res:any,status:number,data:any){res.status(status).json(data)}
