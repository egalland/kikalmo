import {env} from 'cloudflare:workers';
import {isAdmin,privateHeaders,sameOrigin} from '../../../../lib/admin-auth';
import type {StoredReport} from '../../../../lib/reporting';
import {moderationReports} from '../../../../lib/moderation';
export const dynamic='force-dynamic';
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:privateHeaders});
export async function GET(req:Request){if(!await isAdmin(req,env.KIKALMO_ADMIN_SESSION_SECRET))return reply({error:'Connexion requise.'},401);try{
 const rows=await env.DB!.prepare(`SELECT r.id,r.kind,r.room,r.item_key,r.reason,r.detail,r.context,r.created_at,r.status,r.target_player,substr(r.reporter,1,8) AS reporter_key,p.name AS reporter_name FROM player_reports r LEFT JOIN friend_profiles p ON p.player=r.reporter WHERE r.created_at>=? ORDER BY r.created_at DESC LIMIT 200`).bind(Date.now()-90*86400000).all<StoredReport>();return reply({reports:await moderationReports(env.DB!,rows.results)});
 }catch{return reply({error:'Signalements indisponibles.'},503);}}
export async function POST(req:Request){if(!sameOrigin(req)||!await isAdmin(req,env.KIKALMO_ADMIN_SESSION_SECRET))return reply({error:'Accès refusé.'},403);try{const b=await req.json() as {id?:string;status?:string};if(typeof b.id!=='string'||!/^[a-f0-9]{64}$/.test(b.id)||!['open','reviewed'].includes(b.status||''))return reply({error:'Choix invalide.'},400);const result=await env.DB!.prepare('UPDATE player_reports SET status=? WHERE id=?').bind(b.status,b.id).run();return result.meta.changes?reply({saved:true}):reply({error:'Signalement introuvable.'},404);}catch{return reply({error:'Mise à jour impossible.'},503);}}
