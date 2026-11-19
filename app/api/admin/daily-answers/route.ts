import {env} from 'cloudflare:workers';
import {isAdmin,privateHeaders} from '../../../../lib/admin-auth';
import {period} from '../../../../lib/stats';
import {dailyDate} from '../../../../lib/daily';
export const dynamic='force-dynamic';
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:privateHeaders});
export async function GET(req:Request){
 if(!await isAdmin(req,env.KIKALMO_ADMIN_SESSION_SECRET))return reply({error:'Connexion administration requise.'},401);
 const url=new URL(req.url),day=url.searchParams.get('day')||'',rawPage=url.searchParams.get('page')||'1';
 try{period(new URL('https://local/?from='+encodeURIComponent(day)+'&to='+encodeURIComponent(day)));if(!day||day>=dailyDate()||!/^\d+$/.test(rawPage)||!Number.isSafeInteger(Number(rawPage))||Number(rawPage)<1)throw Error();}catch{return reply({error:'Choisis une journée passée et une page valide.'},400);}
 try{
  const source="FROM daily_players p, json_each(CASE WHEN json_valid(p.state) THEN p.state ELSE '{}' END,'$.guesses') g WHERE p.day=? AND json_type(g.value,'$.text')='text'";
  const total=await env.DB!.prepare('SELECT count(*) AS total '+source).bind(day).first<{total:number}>();
  const pages=Math.max(1,Math.ceil((total?.total||0)/50)),page=Math.min(Number(rawPage),pages);
  const rows=await env.DB!.prepare("SELECT p.name,CAST(g.key AS INTEGER)+1 AS attempt,json_extract(g.value,'$.text') AS text,json_extract(g.value,'$.result') AS result,json_extract(g.value,'$.at') AS at "+source+" ORDER BY p.name COLLATE NOCASE,p.id,CAST(g.key AS INTEGER) LIMIT 50 OFFSET ?").bind(day,(page-1)*50).all();
  return reply({day,page,pages,total:total?.total||0,answers:rows.results});
 }catch{return reply({error:'Les réponses sont momentanément indisponibles.'},503);}
}
