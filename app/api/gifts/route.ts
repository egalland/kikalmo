import {env} from 'cloudflare:workers';
import {accountSession} from '../../../lib/account-identity';
import {sameOrigin,privateHeaders} from '../../../lib/admin-auth';
import {normalizedCode,giftContents,redeemGift,catalogueSettings,ensureReservedGift} from '../../../lib/gifts';
import {isGiftReference} from '../../../lib/gift-links';
import {wallet} from '../../../lib/economy';
export const dynamic='force-dynamic';
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:privateHeaders});
export async function POST(req:Request){if(!sameOrigin(req))return reply({error:'Origine refusée.'},403);try{
 const raw=await req.json().catch(()=>null) as {code?:unknown;preview?:boolean;card?:unknown}|null;
 const session=await accountSession(env.DB!,req);
 if(raw?.preview===true&&!session){
  const card=isGiftReference(raw.card)?await giftContents(env.DB!,{id:raw.card}):null;
  return card?reply({card,accountConnected:false}):reply({error:'Connectez votre compte pour consulter cette carte cadeau.'},401);
 }
 if(!session)return reply({error:'Connectez un compte Kikalmo pour utiliser un code cadeau.'},401);
 const now=Date.now(),attempt=await env.DB!.prepare(`INSERT INTO gift_attempts(account,attempts,window) VALUES(?,1,?) ON CONFLICT(account) DO UPDATE SET attempts=CASE WHEN window<=? THEN 1 ELSE attempts+1 END,window=CASE WHEN window<=? THEN excluded.window ELSE window END RETURNING attempts`).bind(raw?.preview===true?'preview:'+session.player:session.player,now,now-600000,now-600000).first<{attempts:number}>();
 if(attempt!.attempts>12)return reply({error:'Trop de tentatives. Réessayez dans dix minutes.'},429);
 let code:string;try{code=normalizedCode(raw?.code);}catch(e){return reply({error:(e as Error).message},400);}
 await ensureReservedGift(env.DB!);
 if(raw?.preview===true){
  const card=await giftContents(env.DB!,{code,account:session.player,...(isGiftReference(raw.card)?{id:raw.card}:{})});
  return card?reply({card,accountConnected:true}):reply({error:'Ce cadeau est indisponible ou a déjà été utilisé sur votre compte.',accountConnected:true},409);
 }
 const result=await redeemGift(env.DB!,session.player,code,now);if(!result.ok)return reply(result,409);
 return reply({...await wallet(env.DB!,session.player),catalogue:await catalogueSettings(env.DB!),accountConnected:true,serverNow:Date.now(),reward:result.reward});
 }catch{return reply({error:'Impossible de valider le code. Réessayez.'},503);}}
