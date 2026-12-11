import {resolvePlayer} from '../../../lib/account-identity';
import {env} from 'cloudflare:workers';
import {QUESTIONS,mask,roundHint,view,type State} from '../../../lib/game';
import {sameOrigin,privateHeaders} from '../../../lib/admin-auth';
import {reportMessage,type ReportSnapshot} from '../../../lib/reporting';
import {reportTargets} from '../../../lib/moderation';
import {savedMatch} from '../../../lib/match-history';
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
 const db=env.DB!,now=Date.now();
 let itemKey:string,context:ReportSnapshot,participants:string[]=[];
 if(b.history===true&&kind!=='question')return reply({error:'Manche invalide.'},400);
 if(kind==='question'&&(typeof b.game!=='string'||!b.game||b.game.length>100||!Number.isInteger(b.round)||b.round<1||b.round>10))return reply({error:'Manche invalide.'},400);
 const row=b.history===true?null:await db.prepare('SELECT state FROM rooms WHERE id=?').bind(b.room).first<{state:string}>();
 const s:State|undefined=row?JSON.parse(row.state):undefined;
 const reporter=s?.players.find(p=>p.id===player&&now-p.seen<12000);
 // A draft may outlive the podium and the next match's deck.
 if(kind==='question'&&(b.history===true||s?.game!==b.game||!reporter)){
  const match=await savedMatch(db,player,b.room,b.game);
  const round=match?.recap.rounds.find(round=>round.round===b.round);
  if(!match||!round)return reply({error:'Cette manche est introuvable dans votre historique.'},404);
  const profile=await db.prepare('SELECT name FROM friend_profiles WHERE player=?').bind(player).first<{name:string}>();
  itemKey=Number.isInteger(round.questionIndex)?String(round.questionIndex):match.game+'/'+round.round;
  context={
   version:2,capturedAt:now,
   reporter:{name:profile?.name||'',key:player.slice(0,8),source:profile?.name?'profile':'unknown'},
   game:{id:match.game,round:round.round,phase:'history',endedAt:match.endedAt},
   question:{answer:round.solution,masked:round.prompt,theme:match.room},
   messages:[]
  };
 }else{
  if(!s||!reporter)return reply({error:'Ce salon n’est plus actif pour vous.'},403);
  const visible=view(s,player,now);
  context={version:2,capturedAt:now,reporter:{name:reporter.name,key:player.slice(0,8),source:'snapshot'},game:{id:s.game,round:s.round,phase:s.phase},messages:[]};
  if(kind==='question'){
   if(b.round>s.round||!['guess','reveal','podium'].includes(s.phase))return reply({error:'Cette manche n’a pas encore commencé.'},409);
   if(b.round<s.round&&!s.matchRounds?.[player]?.[b.round])return reply({error:'Cette manche ne figure pas dans votre partie.'},403);
   const index=s.deck[b.round-1],q=QUESTIONS[index];if(!q)return reply({error:'Question introuvable.'},404);
   itemKey=String(index);
   context.game.round=b.round;
   if(b.round<s.round)context.game.phase='completed';
   context.question={answer:q.answer,theme:q.theme,hint:q.quiz?.explain||roundHint(q),masked:q.quiz?.prompt||mask(q.answer)};
   context.messages=visible.messages
    .filter(m=>m.game===s.game&&m.round===b.round&&m.kind!=='emote')
    .slice(-13).map(m=>reportMessage(m,player.slice(0,8)));
  }else{
   const original=visible.messages.find(m=>m.id===b.message);
   if(!original||original.kind!=='chat'||original.player==='me')return reply({error:'Ce message de discussion n’est plus disponible.'},404);
   const messages=visible.messages.filter(m=>m.kind!=='emote').map(m=>reportMessage(m,player.slice(0,8)));
   const index=messages.findIndex(m=>m.id===original.id);
   itemKey=original.id;context.subject=messages[index];context.messages=messages.slice(Math.max(0,index-8),index+5);
   participants=s.players.map(p=>p.id);
  }
 }
 const id=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(player+'|'+kind+'|'+b.room+'|'+itemKey));
 const key=Array.from(new Uint8Array(id),v=>v.toString(16).padStart(2,'0')).join('');
 await db.prepare('DELETE FROM player_reports WHERE created_at<?').bind(now-90*86400000).run();
 const targetPlayer=kind==='message'?(await reportTargets(db,[{id:key,kind,context:JSON.stringify(context)}],participants)).get(key)||null:null;
 const result=await db.prepare(`INSERT OR IGNORE INTO player_reports(id,reporter,kind,room,item_key,reason,detail,context,created_at,status,target_player) SELECT ?,?,?,?,?,?,?,?,?,'open',? WHERE (SELECT count(*) FROM player_reports WHERE reporter=? AND created_at>?)<10`).bind(key,player,kind,b.room,itemKey,b.reason,b.detail.trim(),JSON.stringify(context),now,targetPlayer,player,now-3600000).run();
 if(result.meta.changes||await db.prepare('SELECT id FROM player_reports WHERE id=?').bind(key).first())return reply({sent:true});
 return reply({error:'Limite de dix signalements par heure atteinte.'},429);
 }catch{return reply({error:'Signalement non enregistré. Réessayez.'},503);}}
