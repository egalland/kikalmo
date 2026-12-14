import {adminReports,type StoredReport} from './reporting';
import type {ModerationAction,ModerationKind,ModerationState} from './moderation-shared';
export const MODERATION_RETENTION=90*86400000;
export const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(v);
export type ModerationRow={id:string;report_id:string;player:string;kind:ModerationKind;reason:string;created_at:number;expires_at:number|null;revoked_at:number|null;acknowledged_at:number|null;revoke_reason:string};
export function publicAction(r:ModerationRow):ModerationAction{return{id:r.id,kind:r.kind,reason:r.reason,createdAt:r.created_at,expiresAt:r.expires_at,revokedAt:r.revoked_at,acknowledgedAt:r.acknowledged_at,revokeReason:r.revoke_reason};}
/** Prefixes are display identifiers, never authority supplied by the browser. Reject collisions. */
export async function reportTargets(db:D1Database,rows:Pick<StoredReport,'id'|'kind'|'context'|'target_player'>[],known:string[]=[]){
 const targets=new Map<string,string>(),keys=new Map<string,string>();
 for(const row of rows){
  if(row.kind!=='message'&&row.kind!=='player')continue;
  if(uuid(row.target_player)){targets.set(row.id,row.target_player);continue;}
  // Player reports always freeze a server-resolved target. Only old chat reports predate this.
  if(row.kind!=='message')continue;
  try{const c=JSON.parse(row.context),k=c.version===2?c.subject?.player:c.player;if(typeof k==='string'&&/^[a-f0-9]{8}$/.test(k))keys.set(row.id,k);}catch{}
 }
 if(!keys.size)return targets;
 const wanted=[...new Set(keys.values())],found=await db.prepare(`WITH wanted AS (SELECT value FROM json_each(?)) SELECT player FROM friend_profiles WHERE substr(player,1,8) IN wanted UNION SELECT player FROM player_accounts WHERE substr(player,1,8) IN wanted UNION SELECT reporter AS player FROM player_reports WHERE substr(reporter,1,8) IN wanted`).bind(JSON.stringify(wanted)).all<{player:string}>();
 const identities=[...new Set([...known,...found.results.map(r=>r.player)].filter(uuid))];
 for(const [id,k] of keys){const matches=identities.filter(p=>p.slice(0,8)===k);if(matches.length===1)targets.set(id,matches[0]);}
 return targets;
}
export async function moderationReports(db:D1Database,rows:StoredReport[]){
 const targets=await reportTargets(db,rows),players=[...new Set(targets.values())];
 const actions=players.length?(await db.prepare('SELECT * FROM moderation_actions WHERE player IN (SELECT value FROM json_each(?)) AND created_at>=? ORDER BY created_at DESC LIMIT 1000').bind(JSON.stringify(players),Date.now()-MODERATION_RETENTION).all<ModerationRow>()).results:[];
 return adminReports(rows).map(r=>({...r,moderation:{available:targets.has(r.id),actions:actions.filter(a=>a.player===targets.get(r.id)).slice(0,30).map(publicAction)}}));
}
export async function playerModeration(db:D1Database,player:string,now=Date.now()):Promise<ModerationState>{
 const rows=await db.prepare("SELECT * FROM moderation_actions WHERE player=? AND created_at>=? AND revoked_at IS NULL AND ((kind='warning' AND acknowledged_at IS NULL) OR expires_at>?) ORDER BY created_at DESC LIMIT 100").bind(player,now-MODERATION_RETENTION,now).all<ModerationRow>();
 const until=(kind:ModerationKind)=>Math.max(0,...rows.results.filter(r=>r.kind===kind).map(r=>r.expires_at||0))||null;
 return{actions:rows.results.map(publicAction),mutedUntil:until('mute'),suspendedUntil:until('suspend')};
}
export function moderationError(state:ModerationState,scope:'room'|'chat'){
 const kind=state.suspendedUntil?'suspend':scope==='chat'&&state.mutedUntil?'mute':null;if(!kind)return null;
 const until=kind==='suspend'?state.suspendedUntil!:state.mutedUntil!,action=state.actions.find(a=>a.kind===kind&&a.expiresAt===until);
 return `${kind==='suspend'?'Accès aux salons suspendu':'Chat et réactions coupés'} jusqu’au ${new Date(until).toLocaleString('fr-FR',{timeZone:'Europe/Paris'})}. Motif : ${action?.reason||'Décision de modération.'}`;
}
