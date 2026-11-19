import {env} from 'cloudflare:workers';
import {resolvePlayer} from '../../../lib/account-identity';
import {privateHeaders,sameOrigin} from '../../../lib/admin-auth';
import {EMPTY_MODERATION} from '../../../lib/moderation-shared';
import {playerModeration,uuid} from '../../../lib/moderation';
export const dynamic='force-dynamic';
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:privateHeaders});
export async function GET(req:Request){try{const player=await resolvePlayer(env.DB!,req);return reply(player?await playerModeration(env.DB!,player):EMPTY_MODERATION);}catch{return reply({error:'Messages de modération indisponibles.'},503);}}
export async function POST(req:Request){if(!sameOrigin(req))return reply({error:'Origine refusée.'},403);try{
 const player=await resolvePlayer(env.DB!,req);if(!player)return reply({error:'Session requise.'},401);
 const b=await req.json() as {id?:string};if(!uuid(b?.id))return reply({error:'Avertissement invalide.'},400);
 const found=await env.DB!.prepare("SELECT id FROM moderation_actions WHERE id=? AND player=? AND kind='warning' AND revoked_at IS NULL").bind(b.id,player).first();if(!found)return reply({error:'Avertissement introuvable.'},404);
 await env.DB!.prepare('UPDATE moderation_actions SET acknowledged_at=COALESCE(acknowledged_at,?) WHERE id=? AND player=?').bind(Date.now(),b.id,player).run();return reply({saved:true});
 }catch{return reply({error:'Confirmation non enregistrée. Réessayez.'},503);}}
