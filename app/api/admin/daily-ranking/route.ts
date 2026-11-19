import {env} from 'cloudflare:workers';
import {isAdmin,privateHeaders} from '../../../../lib/admin-auth';
import {isDay,readDailyRanking} from '../../../../lib/stats';
export const dynamic='force-dynamic';
const reply=(value:unknown,status=200)=>Response.json(value,{status,headers:privateHeaders});
export async function GET(req:Request){
 if(!await isAdmin(req,env.KIKALMO_ADMIN_SESSION_SECRET))return reply({error:'Connexion administration requise.'},401);
 const params=new URL(req.url).searchParams,day=params.get('day')||'',rawPage=params.get('page')??'1',page=Number(rawPage);
 if(!isDay(day)||!/^\d+$/.test(rawPage)||!Number.isSafeInteger(page)||page<1)return reply({error:'Choisis une journée et une page valides.'},400);
 try{return reply(await readDailyRanking(env.DB!,day,page));}
 catch{return reply({error:'Classement momentanément indisponible.'},503);}
}
