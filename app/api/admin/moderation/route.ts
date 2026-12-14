import {env} from 'cloudflare:workers';
import {isAdmin,privateHeaders,sameOrigin} from '../../../../lib/admin-auth';
import {MODERATION_DURATIONS,type ModerationKind} from '../../../../lib/moderation-shared';
import {MODERATION_RETENTION,publicAction,reportTargets,uuid,type ModerationRow} from '../../../../lib/moderation';
import type {StoredReport} from '../../../../lib/reporting';
export const dynamic='force-dynamic';
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:privateHeaders});
export async function POST(req:Request){
 if(!sameOrigin(req)||!await isAdmin(req,env.KIKALMO_ADMIN_SESSION_SECRET))return reply({error:'Accès refusé.'},403);
 try{
  const raw=await req.text();if(raw.length>3000)return reply({error:'Demande trop longue.'},413);
  let b;try{b=JSON.parse(raw);}catch{return reply({error:'Demande invalide.'},400);}if(!b||typeof b!=='object'||Array.isArray(b))return reply({error:'Demande invalide.'},400);
  const db=env.DB!,now=Date.now();
  if(typeof b.reason!=='string'||b.reason.trim().length<3||b.reason.trim().length>500)return reply({error:'Indiquez un motif de 3 à 500 caractères.'},400);
  const reason=b.reason.trim();
  if(b.action==='revoke'){
   if(!uuid(b.id))return reply({error:'Mesure invalide.'},400);
   const found=await db.prepare('SELECT * FROM moderation_actions WHERE id=? AND created_at>=?').bind(b.id,now-MODERATION_RETENTION).first<ModerationRow>();if(!found)return reply({error:'Mesure introuvable.'},404);
   await db.prepare('UPDATE moderation_actions SET revoked_at=?,revoke_reason=? WHERE id=? AND revoked_at IS NULL').bind(now,reason,b.id).run();return reply({saved:true});
  }
  if(b.action!=='apply'||!uuid(b.requestId)||typeof b.reportId!=='string'||!/^[a-f0-9]{64}$/.test(b.reportId)||!['warning','mute','suspend'].includes(b.kind))return reply({error:'Mesure invalide.'},400);
  const kind=b.kind as ModerationKind,minutes=kind==='warning'?0:b.minutes;
  if(kind!=='warning'&&!MODERATION_DURATIONS.some(d=>d.minutes===minutes))return reply({error:'Choisissez une durée de 15 minutes à 7 jours.'},400);
  const report=await db.prepare('SELECT * FROM player_reports WHERE id=? AND created_at>=?').bind(b.reportId,now-MODERATION_RETENTION).first<StoredReport>();if(!report)return reply({error:'Signalement introuvable.'},404);
  if(report.kind!=='message'&&report.kind!=='player')return reply({error:'Une question signalée ne justifie aucune mesure contre un joueur.'},400);
  const player=(await reportTargets(db,[report])).get(report.id);if(!player)return reply({error:'Identité du joueur introuvable ou ambiguë. Aucune mesure appliquée.'},409);
  const previous=await db.prepare('SELECT * FROM moderation_actions WHERE id=?').bind(b.requestId).first<ModerationRow>();
  const matches=(a:ModerationRow)=>a.report_id===report.id&&a.player===player&&a.kind===kind&&a.reason===reason&&(a.expires_at===null?0:(a.expires_at-a.created_at)/60000)===minutes;
  if(previous)return matches(previous)?reply({saved:true,measure:publicAction(previous)}):reply({error:'Cette demande correspond déjà à une autre décision.'},409);
  await db.batch([
   db.prepare('INSERT OR IGNORE INTO moderation_actions(id,report_id,player,kind,reason,created_at,expires_at) VALUES(?,?,?,?,?,?,?)').bind(b.requestId,report.id,player,kind,reason,now,kind==='warning'?null:now+minutes*60000),
   db.prepare("UPDATE player_reports SET status='reviewed' WHERE id=?").bind(report.id),
   db.prepare('DELETE FROM moderation_actions WHERE created_at<?').bind(now-MODERATION_RETENTION),
  ]);
  const saved=await db.prepare('SELECT * FROM moderation_actions WHERE id=?').bind(b.requestId).first<ModerationRow>();return saved&&matches(saved)?reply({saved:true,measure:publicAction(saved)}):reply({error:'Cette demande correspond déjà à une autre décision.'},409);
 }catch{return reply({error:'Décision non enregistrée. Réessayez.'},503);}
}
