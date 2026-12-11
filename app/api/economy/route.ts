import {resolvePlayer,accountSession} from '../../../lib/account-identity';
import {env} from 'cloudflare:workers';
import {COSMETICS,availableItem,isDaily365Costume,isBadgeCostume} from '../../../lib/cosmetics';
import {wallet,settleDailyStatement,purchaseStatement,seasonalPriceAdjustment} from '../../../lib/economy';
import {refreshBadgeRewards,showcaseError} from '../../../lib/player-showcase';
import {catalogueSettings} from '../../../lib/gifts';
import {dailyDate} from '../../../lib/daily';
export const dynamic='force-dynamic';
const cookie=(req:Request)=>resolvePlayer(env.DB!,req);
function response(data:unknown,status=200,token?:string){return Response.json(data,{status,headers:{'Cache-Control':'no-store',...(token?{'Set-Cookie':`sv_player=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=2592000`}:{})}});}
function deliverDailyRewards() {
 if (!env.KIKALMO_PUSH_PUBLIC_KEY) return;
 return import('../../../lib/web-push').then(({queueRewardPush}) => queueRewardPush(env)).catch(() => {});
}

export async function GET(req:Request){try{
 const old=await cookie(req),player=old||crypto.randomUUID();
 await settleDailyStatement(env.DB!,dailyDate()).run();
 const refresh=old?()=>refreshBadgeRewards(env.DB!,player).catch(error=>showcaseError('récompenses du vestiaire',error)):undefined;
 await deliverDailyRewards();
 return response({...await wallet(env.DB!,player,refresh),catalogue:await catalogueSettings(env.DB!),accountConnected:!!await accountSession(env.DB!,req),serverNow:Date.now()},200,old?undefined:player);
}catch{return response({error:'La boutique est momentanément indisponible.'},503);}}
export async function POST(req:Request){try{if(req.headers.get('origin')!==new URL(req.url).origin)return response({error:'Origine refusée.'},403);const player=await cookie(req);if(!player)return response({error:'Ouvre la boutique avant de faire un achat.'},401);const body=await req.json() as {item?:number};const base=COSMETICS.find(c=>c.id===body.item);if(!base)return response({error:'Cosmétique inconnu.'},400);if(isBadgeCostume(base.id))return response({error:isDaily365Costume(base.id)?'Résous 365 mots du jour différents pour obtenir ce costume.':'Atteins le palier de son écusson pour débloquer cette tenue.'},403);const settings=await catalogueSettings(env.DB!);const item={...base,...settings[base.id]};const snapshot=async()=>({...await wallet(env.DB!,player),catalogue:settings,accountConnected:!!await accountSession(env.DB!,req)});if(settings[base.id]?.mode==='coupon')return response({error:settings[base.id].message||'Cet article s’obtient uniquement par code cadeau.'},403);await settleDailyStatement(env.DB!,dailyDate()).run();await seasonalPriceAdjustment(env.DB!,player).run();if(!availableItem(item.id)){const current=await snapshot();if(current.owned.includes(item.id))return response({...current,serverNow:Date.now()});return response({error:'Cet article saisonnier n’est pas en vente actuellement. Vos achats restent dans Mon personnage.',...current,serverNow:Date.now()},410);}const result=await purchaseStatement(env.DB!,player,item).run();const current=await snapshot();if(!result.meta.changes&&!current.owned.includes(item.id))return response({error:'Solde insuffisant pour cet article.',...current},409);return response({...current,serverNow:Date.now()});}catch{return response({error:'L’achat n’a pas pu être enregistré. Réessaie.'},503);}}
