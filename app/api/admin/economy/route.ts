import {env} from 'cloudflare:workers';
import {isAdmin,privateHeaders,sameOrigin} from '../../../../lib/admin-auth';
import {catalogueSettings,itemSettings,newCoupon,couponLimit} from '../../../../lib/gifts';
import {catalogue} from '../../../../lib/cosmetics';
export const dynamic='force-dynamic';
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:privateHeaders});
export async function GET(req:Request){if(!await isAdmin(req,env.KIKALMO_ADMIN_SESSION_SECRET))return reply({error:'Connexion administration requise.'},401);try{const settings=await catalogueSettings(env.DB!);const coupons=await env.DB!.prepare('SELECT id,code,label,room,daily,skins,max_uses AS maxUses,used,enabled,created_at AS createdAt FROM gift_codes ORDER BY created_at DESC LIMIT 500').all();return reply({items:catalogue({catalogue:settings}),coupons:coupons.results.map(c=>({...c,skins:JSON.parse(c.skins as string)}))});}catch{return reply({error:'Réglages indisponibles.'},503);}}
export async function POST(req:Request){if(!sameOrigin(req)||!await isAdmin(req,env.KIKALMO_ADMIN_SESSION_SECRET))return reply({error:'Accès refusé.'},403);try{
 const b=await req.json() as Record<string,unknown>;
 if(b.action==='item'){const s=itemSettings(b);await env.DB!.prepare('INSERT INTO cosmetic_settings(item,price,currency,mode,message,updated_at) VALUES(?,?,?,?,?,?) ON CONFLICT(item) DO UPDATE SET price=excluded.price,currency=excluded.currency,mode=excluded.mode,message=excluded.message,updated_at=excluded.updated_at').bind(s.item,s.price,s.currency,s.mode,s.message,Date.now()).run();return reply({saved:true});}
 if(b.action==='create'){const c=newCoupon(b);const exists=await env.DB!.prepare('SELECT id FROM gift_codes WHERE code=?').bind(c.code).first();if(exists)return reply({error:'Ce code existe déjà.'},409);await env.DB!.prepare('INSERT INTO gift_codes(id,code,label,room,daily,skins,max_uses,created_at) VALUES(?,?,?,?,?,?,?,?)').bind(c.id,c.code,c.label,c.room,c.daily,JSON.stringify(c.skins),c.maxUses,Date.now()).run();return reply({saved:true,code:c.code});}
 if(b.action==='update'){if(typeof b.id!=='string'||typeof b.enabled!=='boolean')throw Error('Carte invalide.');const cap=couponLimit(b.maxUses);const changed=await env.DB!.prepare('UPDATE gift_codes SET enabled=?,max_uses=? WHERE id=? AND (? IS NULL OR used<=?)').bind(b.enabled?1:0,cap,b.id,cap,cap).run();if(!changed.meta.changes)return reply({error:'Carte inconnue ou limite inférieure au nombre déjà utilisé.'},409);return reply({saved:true});}
 return reply({error:'Action inconnue.'},400);
 }catch(e){return reply({error:e instanceof Error&&e.message&&!/D1|SQL|UNIQUE/i.test(e.message)?e.message:'Enregistrement impossible. Réessayez.'},400);}}
