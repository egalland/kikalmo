import {playerModeration,moderationError} from '../../../lib/moderation';
import {resolvePlayer,accountSession} from '../../../lib/account-identity';
import {ownedAppearance,coinPrizeStatement} from '../../../lib/economy';
import {cleanAvatar} from '../../../lib/profile';
import {env} from 'cloudflare:workers';
import {fresh,begin,advance,depart,submit,voteSkip,hasSkipMajority,communicate,view,roomCoinAwards,personalRecap,restoreMatchPlayer,type CoinAward,type State} from '../../../lib/game';
import {archiveMatchStatements} from '../../../lib/match-history';
import {collector,telemetryStatements,operational} from '../../../lib/analytics';
import {THEMES} from '../../../lib/themes';
export const dynamic='force-dynamic';
const json=(data:any,status=200,token?:string)=>Response.json(data,{status,headers:{'Cache-Control':'no-store',...(token?{'Set-Cookie':`sv_player=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=2592000`}:{})}});
const MAX_GAME_BODY = 8192;
const GAME_RATE_WINDOW_MS = 10_000;
const gameRequestCounts = new Map<string, number>();
let gameRequestWindow = -1;

// Local to the Worker isolate. Bound memory and allow normal lobby polling behind shared IPs.
function gameRateLimited(req: Request, now: number) {
  const ip = req.headers.get('cf-connecting-ip');
  if (!ip) return false;
  const window = Math.floor(now / GAME_RATE_WINDOW_MS);
  if (window !== gameRequestWindow) {
    gameRequestCounts.clear();
    gameRequestWindow = window;
  }
  const count = gameRequestCounts.get(ip) ?? 0;
  if (count >= 300 || (count === 0 && gameRequestCounts.size >= 10_000)) return true;
  gameRequestCounts.set(ip, count + 1);
  return false;
}

async function readGameRequest(req: Request): Promise<{status: 400|413|415} | {body: Record<string, any>}> {
  if (req.headers.get('content-type')?.split(';', 1)[0].trim().toLowerCase() !== 'application/json') return {status:415};
  if (Number(req.headers.get('content-length')) > MAX_GAME_BODY) return {status:413};
  if (!req.body) return {status:400};

  const reader = req.body.getReader();
  const decoder = new TextDecoder('utf-8', {fatal:true});
  let length = 0;
  let raw = '';
  try {
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > MAX_GAME_BODY) {
        void reader.cancel().catch(() => {});
        return {status:413};
      }
      raw += decoder.decode(value, {stream:true});
    }
    const body: unknown = JSON.parse(raw + decoder.decode());
    return body && typeof body === 'object' && !Array.isArray(body)
      ? {body:body as Record<string, any>}
      : {status:400};
  } catch {
    void reader.cancel().catch(() => {});
    return {status:400};
  } finally {
    reader.releaseLock();
  }
}
export async function GET(){try{const rows=await env.DB!.prepare('SELECT id,state FROM rooms').all<{id:string;state:string}>();return json({rooms:THEMES.map(t=>{const s=rows.results.find(r=>r.id===t.id);const state=advance(s?JSON.parse(s.state):fresh(),Date.now());const present=state.players.filter((p:any)=>Date.now()-p.seen<12000);const count=present.length;const players=present.map(p=>({id:p.id.slice(0,8),name:p.name,avatar:p.avatar}));return {...t,count,players,resumable:!!state.vacancy,round:count?state.round:0};})});}catch{return json({error:'Les salons sont momentanément indisponibles.'},503);}}
export async function POST(req:Request){const requestStarted=Date.now();try{if(req.headers.get('origin')!==new URL(req.url).origin)return json({error:'Origine refusée'},403);
if(gameRateLimited(req,requestStarted))return Response.json({error:'Trop de requêtes. Réessaie dans un instant.'},{status:429,headers:{'Cache-Control':'no-store','Retry-After':'10'}});
const input=await readGameRequest(req);
if('status' in input)return json({error:input.status===413?'Requête trop volumineuse.':input.status===415?'Format JSON requis.':'Requête invalide.'},input.status);
const b=input.body;if(!THEMES.some(t=>t.id===b.room))return json({error:'Salon inconnu.'},400);let token=await resolvePlayer(env.DB!,req);const allowed=/(?:^|;\s*)kk_consent=v1-yes(?:;|$)/.test(req.headers.get('cookie')||'');const newToken=!token;if(!token)token=crypto.randomUUID();if(!['join','sync','answer','leave','profile','chat','emote','skip'].includes(b.action))return json({error:'Action inconnue'},400);if(['join','profile'].includes(b.action)&&(typeof b.name!=='string'||!b.name.trim()||b.name.trim().length>20))return json({error:'Choisis un pseudo de 1 à 20 caractères.'},400);
const moderation=await playerModeration(env.DB!,token),restriction=moderationError(moderation,['chat','emote'].includes(b.action)?'chat':'room');if(b.action!=='leave'&&restriction)return json({error:restriction,moderation,suspended:!!moderation.suspendedUntil},403);
if(['join','profile'].includes(b.action)){const stored=await accountSession(env.DB!,req);if(stored){const p=JSON.parse(stored.profile);b.name=p.name;b.avatar=p.avatar;}b.avatar=await ownedAppearance(env.DB!,token!,cleanAvatar(b.avatar));}
const blockRows=await env.DB!.prepare('SELECT target FROM friend_blocks WHERE owner=?').bind(token).all<{target:string}>();const blocked=new Set(blockRows.results.map(b=>b.target.slice(0,8)));
await env.DB!.prepare('INSERT OR IGNORE INTO rooms(id,state,revision) VALUES (?,?,0)').bind(b.room,JSON.stringify(fresh())).run();
for(let attempt=0;attempt<10;attempt++){const row=await env.DB!.prepare('SELECT state,revision FROM rooms WHERE id=?').bind(b.room).first<{state:string;revision:number}>();if(!row)throw Error('room');const now=Date.now();let s=JSON.parse(row.state) as State;const c=collector(b.room,now);const original=s.players.find(x=>x.id===token);const oldSeen=original?.seen||0;if(original&&now-original.seen<12000)await c.attach(original,s,false,allowed);
const prizes:CoinAward[]=[];
const history:D1PreparedStatement[]=[];
const nonce=crypto.randomUUID();
const step=(fn:()=>void)=>{
 const before=structuredClone(s);
 fn();
 c.transition(before,s);
 prizes.push(...roomCoinAwards(before,s));
 if(before.phase==='reveal' && s.phase==='podium'){
  history.push(...archiveMatchStatements(env.DB!, b.room, s, now, row.revision+1, nonce, personalRecap));
 }
};
step(()=>{s=advance(s,now);});let p=s.players.find(x=>x.id===token);let result='';if(b.action==='join'){if(!p){if(s.players.length>=30)return json({error:'Salon complet (30 joueurs).'},409);const saved=s.vacancy?.players.find(x=>x.id===token);p=saved?{...saved,tracking:undefined,name:b.name.trim(),avatar:cleanAvatar(b.avatar??saved.avatar),seen:now}:{id:token!,name:b.name.trim(),avatar:cleanAvatar(b.avatar),score:0,seen:now,solved:false,gain:0,tries:0};restoreMatchPlayer(s,p);s.players.push(p);await c.attach(p,s,b.invited===true,allowed);if(saved?.tracking&&p.tracking)p.tracking.streak=saved.tracking.streak;if(!saved&&s.game&&s.phase!=='podium'&&s.phase!=='empty'){c.emit('match_participation',s,p);if(s.phase==='guess')c.emit('round_participation',s,p);}}else{p.seen=now;p.name=b.name.trim();p.avatar=cleanAvatar(b.avatar??p.avatar);}step(()=>{if(s.phase==='empty')begin(s,b.room,now);else s=advance(s,now);});}else if(b.action==='leave'){step(()=>{s=advance(depart(s,token!,now),now);});}else if(!p){return json({error:'Tu as quitté le salon après une période d’inactivité. Rejoins-le à nouveau.',expired:true},409);}else{p.seen=now;if(b.action==='profile'){p.name=b.name.trim();p.avatar=cleanAvatar(b.avatar);}if(s.phase==='podium'&&now>=s.deadline)step(()=>{begin(s,b.room,now);});if(['chat','emote'].includes(b.action)){if(b.game!==s.game||b.round!==s.round)return json({error:'La manche a changé. Réessaie.'},409);result=communicate(s,token!,String(b.message||'').slice(0,200),now,b.action==='emote');}if(b.action==='skip'){if(b.game!==s.game||b.round!==s.round||s.phase!=='podium')return json({error:'Cette attente est déjà terminée.'},409);step(()=>{result=voteSkip(s,token!,now);});}if(b.action==='answer'){if(b.game!==s.game||b.round!==s.round)return json({error:'Cette manche est déjà terminée.'},409);step(()=>{const previous=s.messages?.at(-1)?.id;result=submit(s,token!,String(b.answer||'').slice(0,b.room.startsWith('quiz-')?2000:200),now);const message=s.messages?.at(-1);if(moderation.mutedUntil&&message?.id!==previous&&message?.kind==='guess')message.moderationHidden=true;});}c.action(b.action,result,s,p,b.message);step(()=>{s=advance(s,now);});}step(()=>{if(hasSkipMajority(s,now))begin(s,b.room,now);});const present=s.players.find(x=>x.id===token);if(present)c.pulse(present,s);s.telemetryCommit=nonce;const writes=[env.DB!.prepare('UPDATE rooms SET state=?,revision=revision+1 WHERE id=? AND revision=?').bind(JSON.stringify(s),b.room,row.revision),...telemetryStatements(env.DB!,c,s,row.revision+1,nonce,token!,oldSeen),...history,...prizes.map(prize=>coinPrizeStatement(env.DB!,prize,b.room,row.revision+1,nonce))];
if(present&&(b.action==='join'||b.action==='profile')){
 writes.push(env.DB!.prepare(`INSERT INTO player_showcases(player,slug,visibility,history,name,avatar)
  SELECT ?,lower(hex(randomblob(16))),'public',0,?,?
  WHERE EXISTS (SELECT 1 FROM rooms WHERE id=? AND revision=? AND json_extract(state,'$.telemetryCommit')=?)
  ON CONFLICT(player) DO UPDATE SET name=excluded.name,avatar=excluded.avatar
  WHERE name<>excluded.name OR avatar<>excluded.avatar`)
  .bind(present.id,present.name,JSON.stringify(present.avatar),b.room,row.revision+1,nonce));
}
const [updated]=await env.DB!.batch(writes);if(updated.meta.changes){if(c.events.length)await operational(env.DB!,'response_ms',Date.now()-requestStarted,b.action);return json({...view(s,token!,now,blocked),moderation,result,roomCoinsEarned:prizes.filter(prize=>prize.player===token).reduce((total,prize)=>total+prize.amount,0),revision:row.revision+1},200,newToken?token:undefined);}}
await operational(env.DB!,'cas_exhausted');return json({error:'Le salon est occupé, réessaie.'},503);
}catch{await operational(env.DB!,'api_error');return json({error:'Connexion interrompue. Réessaie dans un instant.'},503);}}
