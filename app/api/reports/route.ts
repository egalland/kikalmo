import {resolvePlayer} from '../../../lib/account-identity';
import {env} from 'cloudflare:workers';
import {QUESTIONS,view,type State} from '../../../lib/game';
import {sameOrigin,privateHeaders} from '../../../lib/admin-auth';
import {reportMessage,type ReportSnapshot} from '../../../lib/reporting';
import {reportTargets} from '../../../lib/moderation';
export const dynamic='force-dynamic';
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:privateHeaders});
export async function POST(req:Request){try{
 if(!sameOrigin(req))return reply({error:'Origine refusée.'},403);
 const player=await resolvePlayer(env.DB!,req);
 if(!player)return reply({error:'Rejoignez un salon pour signaler un problème.'},401);
 const raw=await req.text();if(raw.length>3000)return reply({error:'Signalement trop long.'},413);
 let b;try{b=JSON.parse(raw);}catch{return reply({error:'Signalement invalide.'},400);}
 if(!b||typeof b!=='object'||Array.isArray(b))return reply({error:'Signalement invalide.'},400);
 const kind=b.kind;
 const reasons=kind==='question'?['error','category','variant','difficulty','hint']:kind==='message'?['harassment','abuse','spam']:[];
 if(!reasons.includes(b.reason)||typeof b.room!=='string'||typeof b.detail!=='string'||b.detail.length>500)return reply({error:'Signalement invalide.'},400);
 const db=env.DB!,row=await db.prepare('SELECT state FROM rooms WHERE id=?').bind(b.room).first<{state:string}>(),s:State|undefined=row?JSON.parse(row.state):undefined;
 const now=Date.now(),reporter=s?.players.find(p=>p.id===player&&now-p.seen<12000);
 if(!s||!reporter)return reply({error:'Ce salon n’est plus actif pour vous.'},403);
 const visible=view(s,player,now),messages=visible.messages.filter(m=>m.kind!=='emote').map(m=>reportMessage(m,player.slice(0,8)));
 let itemKey:string;
 const context:ReportSnapshot={version:2,capturedAt:now,reporter:{name:reporter.name,key:player.slice(0,8),source:'snapshot'},game:{id:s.game,round:s.round,phase:s.phase},messages:[]};
 if(kind==='question'){
  if(b.game!==s.game||b.round!==s.round||!['reveal','podium'].includes(s.phase))return reply({error:'Signalez la question lors de la révélation de sa réponse.'},409);
  const index=s.deck[s.round-1],q=QUESTIONS[index];if(!q)return reply({error:'Question introuvable.'},404);
  itemKey=String(index);context.question={answer:q.answer,theme:q.theme,hint:visible.question?.hint,masked:visible.question?.masked};context.messages=messages.slice(-13);
 }else{
  const original=visible.messages.find(m=>m.id===b.message);
  if(!original||original.kind!=='chat'||original.player==='me')return reply({error:'Ce message de discussion n’est plus disponible.'},404);
  const index=messages.findIndex(m=>m.id===original.id);
  itemKey=original.id;context.subject=messages[index];context.messages=messages.slice(Math.max(0,index-8),index+5);
 }
 const id=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(player+'|'+kind+'|'+b.room+'|'+itemKey));
 const key=Array.from(new Uint8Array(id),v=>v.toString(16).padStart(2,'0')).join('');
 await db.prepare('DELETE FROM player_reports WHERE created_at<?').bind(now-90*86400000).run();
 const existing=await db.prepare('SELECT id FROM player_reports WHERE id=?').bind(key).first();if(existing)return reply({sent:true});
 const targetPlayer=kind==='message'?(await reportTargets(db,[{id:key,kind,context:JSON.stringify(context)}],s.players.map(p=>p.id))).get(key)||null:null;
 const result=await db.prepare(`INSERT OR IGNORE INTO player_reports(id,reporter,kind,room,item_key,reason,detail,context,created_at,status,target_player) SELECT ?,?,?,?,?,?,?,?,?,'open',? WHERE (SELECT count(*) FROM player_reports WHERE reporter=? AND created_at>?)<10`).bind(key,player,kind,b.room,itemKey,b.reason,b.detail.trim(),JSON.stringify(context),now,targetPlayer,player,now-3600000).run();
 return result.meta.changes?reply({sent:true}):reply({error:'Limite de dix signalements par heure atteinte.'},429);
 }catch{return reply({error:'Signalement non enregistré. Réessayez.'},503);}}
