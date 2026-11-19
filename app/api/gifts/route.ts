import {env} from 'cloudflare:workers';
import {accountSession} from '../../../lib/account-identity';
import {sameOrigin,privateHeaders} from '../../../lib/admin-auth';
import {normalizedCode,redeemGift,catalogueSettings,ensureReservedGift} from '../../../lib/gifts';
import {wallet} from '../../../lib/economy';
export const dynamic='force-dynamic';
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:privateHeaders});
export async function POST(req:Request){if(!sameOrigin(req))return reply({error:'Origine refusée.'},403);try{
 const session=await accountSession(env.DB!,req);if(!session)return reply({error:'Connectez un compte Kikalmo pour utiliser un code cadeau.'},401);
 const now=Date.now(),attempt=await env.DB!.prepare(`INSERT INTO gift_attempts(account,attempts,window) VALUES(?,1,?) ON CONFLICT(account) DO UPDATE SET attempts=CASE WHEN window<=? THEN 1 ELSE attempts+1 END,window=CASE WHEN window<=? THEN excluded.window ELSE window END RETURNING attempts`).bind(session.player,now,now-600000,now-600000).first<{attempts:number}>();
 if(attempt!.attempts>12)return reply({error:'Trop de tentatives. Réessayez dans dix minutes.'},429);
 let code:string;try{const body=await req.json() as {code?:unknown};code=normalizedCode(body.code);}catch(e){return reply({error:(e as Error).message},400);}
 await ensureReservedGift(env.DB!);
 const result=await redeemGift(env.DB!,session.player,code,now);if(!result.ok)return reply(result,409);
 return reply({...await wallet(env.DB!,session.player),catalogue:await catalogueSettings(env.DB!),accountConnected:true,serverNow:Date.now(),reward:result.reward});
 }catch{return reply({error:'Impossible de valider le code. Réessayez.'},503);}}
