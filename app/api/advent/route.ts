import {env} from 'cloudflare:workers';
import {accountSession} from '../../../lib/account-identity';
import {sameOrigin,privateHeaders} from '../../../lib/admin-auth';
import {ADVENT_YEAR,ADVENT_REWARDS,adventPhase,adventUnlocked,adventClaims,claimAdvent} from '../../../lib/advent';
import {wallet} from '../../../lib/economy';
import {COSMETICS} from '../../../lib/cosmetics';
export const dynamic='force-dynamic';
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:privateHeaders});
async function savedReward(player:string,day:number){
 const prefix=`advent:${ADVENT_YEAR}:${day}:${player}:`;
 const rows=await env.DB!.prepare('SELECT currency,delta,item FROM economy_ledger WHERE player=? AND id IN (?,?,?)')
  .bind(player,prefix+'room',prefix+'daily',prefix+'skin').all<{currency:string;delta:number;item:number|null}>();
 const items=rows.results.filter(r=>r.item!==null).map(r=>({id:r.item!,name:COSMETICS.find(c=>c.id===r.item)?.name||'Cosmétique de Noël'}));
 const amount=(currency:string)=>rows.results.filter(r=>r.currency===currency).reduce((sum,r)=>sum+r.delta,0);
 return {room:amount('room'),daily:amount('daily'),items,duplicateSkin:!!ADVENT_REWARDS[day-1].skin&&!items.length};
}
export async function GET(req:Request){
 try{
  const session=await accountSession(env.DB!,req),now=Date.now(),claimed=session?await adventClaims(env.DB!,session.player):[];
  const requested=new URL(req.url).searchParams.get('day');
  if(requested!==null){
   if(!session)return reply({error:'Connecte ton compte pour revoir tes cadeaux.'},401);
   const day=Number(requested);
   if(!/^\d{1,2}$/.test(requested)||day<1||day>24)return reply({error:'Case invalide.'},400);
   if(!claimed.includes(day))return reply({error:'Cette case ne figure pas dans tes cadeaux.'},404);
   return reply({day,already:true,reward:await savedReward(session.player,day)});
  }
  return reply({year:ADVENT_YEAR,phase:adventPhase(now),serverNow:now,connected:!!session,days:ADVENT_REWARDS.map((_,i)=>({day:i+1,claimed:claimed.includes(i+1),unlocked:adventUnlocked(i+1,now)}))});
 }catch{return reply({error:'Le calendrier est momentanément indisponible.'},503);}
}
export async function POST(req:Request){if(!sameOrigin(req))return reply({error:'Origine refusée.'},403);try{
 const session=await accountSession(env.DB!,req);if(!session)return reply({error:'Connecte ton compte Kikalmo pour conserver tes cadeaux.'},401);
 let day:unknown;try{day=(await req.json() as {day?:unknown}).day;}catch{return reply({error:'Case invalide.'},400);}
 if(typeof day!=='number'||!Number.isInteger(day)||day<1||day>24)return reply({error:'Case invalide.'},400);
 const result=await claimAdvent(env.DB!,session.player,day);if(!result.ok)return reply(result,409);
 return reply({...result,day,reward:await savedReward(session.player,day),wallet:await wallet(env.DB!,session.player)});
 }catch{return reply({error:'Le cadeau n’a pas pu être récupéré. Réessaie : il ne sera attribué qu’une fois.'},503);}}
