import {ipWindowLimit,rateLimitResponse,readJsonObject} from '../../../lib/request-guards';
import {DAILY_RANK_ORDER,dailyElapsed,dailyScore} from '../../../lib/daily-ranking';
import {resolvePlayer,accountSession} from '../../../lib/account-identity';
import {DAILY_QUESTIONS,christmasQuestion} from '../../../lib/daily-bank';
import {ownedAppearance} from '../../../lib/economy';
import {playerHash} from '../../../lib/analytics';
import {env} from 'cloudflare:workers';
import {normalize,type Question} from '../../../lib/game';
import {cleanAvatar} from '../../../lib/profile';
import {dailyDate,dailyClues,dailyMasked,dailyGuess,type DailyState} from '../../../lib/daily';
export const dynamic='force-dynamic';
const dailyReadRateLimited = ipWindowLimit(120);
const dailyWriteRateLimited = ipWindowLimit(90);
const respond=(data:unknown,status=200,token?:string)=>Response.json(data,{status,headers:{'Cache-Control':'no-store',...(token?{'Set-Cookie':`sv_player=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=2592000`}:{})}});
type Row={profile_id?:string;id:string;name:string;avatar:string;state:string;revision:number;tries:number;started_at:number;solved_at:number|null;position:number};
async function load(day:string){
 let row=await env.DB!.prepare('SELECT question FROM daily_challenges WHERE day=?').bind(day).first<{question:string}>();
 if(!row){
  const history=await env.DB!.prepare('SELECT question FROM daily_challenges WHERE day<? ORDER BY day DESC LIMIT ?').bind(day,DAILY_QUESTIONS.length).all<{question:string}>();
  const previous=history.results.map(r=>normalize((JSON.parse(r.question) as Question).answer));
  const used=new Set(previous),unseen=DAILY_QUESTIONS.filter(q=>!used.has(normalize(q.answer)));
  const candidates=unseen.length?unseen:[...DAILY_QUESTIONS].sort((a,b)=>previous.lastIndexOf(normalize(b.answer))-previous.lastIndexOf(normalize(a.answer))).slice(0,1);
  const index=crypto.getRandomValues(new Uint32Array(1))[0]%candidates.length;
  await env.DB!.prepare('INSERT OR IGNORE INTO daily_challenges(day,question) VALUES (?,?)').bind(day,JSON.stringify(christmasQuestion(day)||candidates[index])).run();
  row=await env.DB!.prepare('SELECT question FROM daily_challenges WHERE day=?').bind(day).first<{question:string}>();
 }
 return JSON.parse(row!.question) as Question;
}
async function snapshot(day:string,q:Question,player?:string,page=1){
 const now=Date.now(),me=player?await env.DB!.prepare('SELECT * FROM daily_players WHERE id=?').bind(day+':'+player).first<Row>():null;
 const ranked=`WITH ranked AS (SELECT *,ROW_NUMBER() OVER(ORDER BY ${DAILY_RANK_ORDER}) AS position FROM daily_players WHERE day=? AND solved_at IS NOT NULL AND tries>0)`;
 const count=await env.DB!.prepare('SELECT COUNT(*) AS n FROM daily_players WHERE day=? AND solved_at IS NOT NULL AND tries>0').bind(day).first<{n:number}>();
 page=Math.min(page,Math.max(1,Math.ceil((count?.n||0)/10)));
 const selection="ranked.*,(SELECT slug FROM player_showcases s WHERE s.player=ranked.player) AS profile_id";
 const entries=await env.DB!.prepare(`${ranked} SELECT ${selection} FROM ranked ORDER BY position LIMIT 10 OFFSET ?`).bind(day,(page-1)*10).all<Row>();
 const top=await env.DB!.prepare(`${ranked} SELECT ${selection} FROM ranked ORDER BY position LIMIT 3`).bind(day).all<Row>();
 const rank=me?.solved_at?await env.DB!.prepare(`${ranked} SELECT position AS n FROM ranked WHERE id=?`).bind(day,me.id).first<{n:number}>():null;
 const publicPlayer=(p:Row)=>({rank:p.position,profileId:p.profile_id??undefined,name:p.name,avatar:cleanAvatar(JSON.parse(p.avatar)),tries:p.tries,solvedAt:p.solved_at,elapsedMs:dailyElapsed(p.started_at,p.solved_at,now),score:dailyScore(dailyElapsed(p.started_at,p.solved_at,now),p.tries)});
 const state:DailyState=me?JSON.parse(me.state):{guesses:[]},errors=state.guesses.filter(g=>g.result!=='correct').length;
 const details=q as Question&{category?:string;attribution?:string};
 return {day,page,total:count?.n||0,champion:top.results[0]?publicPlayer(top.results[0]):null,podium:top.results.map(publicPlayer),serverNow:now,startedAt:me?.started_at??null,solvedAt:me?.solved_at??null,elapsedMs:dailyElapsed(me?.started_at??null,me?.solved_at??null,now),score:me?.solved_at?dailyScore(dailyElapsed(me.started_at,me.solved_at,now),me.tries):null,theme:q.theme,category:details.category||'Expression ou proverbe',masked:me?dailyMasked(q,errors):undefined,hints:me?dailyClues(q,errors):[],tries:me?.tries||0,errors,solved:!!me?.solved_at,answer:me?.solved_at?q.answer:undefined,attribution:me?.solved_at?details.attribution:undefined,source:me?.solved_at&&q.wiki.startsWith('https://')?q.wiki:undefined,rank:rank?.n,guesses:state.guesses.map(({text,result})=>({text,result})),leaders:entries.results.map(publicPlayer)};
}
const cookie=(req:Request)=>resolvePlayer(env.DB!,req);
export async function GET(req:Request){if(dailyReadRateLimited(req))return rateLimitResponse();try{const day=dailyDate();return respond(await snapshot(day,await load(day),await cookie(req),Math.min(100000,Math.max(1,Math.floor(Number(new URL(req.url).searchParams.get('page'))||1)))));}catch{return respond({error:'Le mot du jour est momentanément indisponible.'},503);}}
export async function POST(req:Request){try{if(req.headers.get('origin')!==new URL(req.url).origin)return respond({error:'Origine refusée.'},403);
if(dailyWriteRateLimited(req))return rateLimitResponse();
const input=await readJsonObject(req,8192);
if('status' in input)return respond({error:input.status===413?'Requête trop volumineuse.':input.status===415?'Format JSON requis.':'Requête invalide.'},input.status);
const b=input.body;if(typeof b.name!=='string'||!b.name.trim()||b.name.trim().length>20)return respond({error:'Choisis un pseudo de 1 à 20 caractères.'},400);if(!['join','answer'].includes(b.action))return respond({error:'Action inconnue.'},400);const day=dailyDate();if(b.day!==day)return respond({error:'Un nouveau mot est disponible. Recharge le défi.'},409);if(b.action==='answer'&&(typeof b.answer!=='string'||!b.answer.trim()||b.answer.length>500||typeof b.requestId!=='string'||!/^[a-zA-Z0-9-]{16,80}$/.test(b.requestId)))return respond({error:'Proposition invalide.'},400);const stored=await accountSession(env.DB!,req);if(stored){const p=JSON.parse(stored.profile);b.name=p.name;b.avatar=p.avatar;}const old=await cookie(req),player=old||crypto.randomUUID(),id=day+':'+player;b.avatar=await ownedAppearance(env.DB!,player,cleanAvatar(b.avatar));const q=await load(day);if(b.action==='answer'&&!await env.DB!.prepare('SELECT id FROM daily_players WHERE id=?').bind(id).first())return respond({error:'Ouvre le défi pour démarrer le chrono avant de proposer une réponse.'},409);await env.DB!.prepare('INSERT OR IGNORE INTO daily_players(id,day,player,name,avatar,state,started_at,last_seen) VALUES (?,?,?,?,?,?,?,?)').bind(id,day,player,b.name.trim(),JSON.stringify(cleanAvatar(b.avatar)),JSON.stringify({guesses:[]}),Date.now(),Date.now()).run();for(let i=0;i<10;i++){const row=await env.DB!.prepare('SELECT * FROM daily_players WHERE id=?').bind(id).first<Row>();if(!row)throw Error('missing');let state:DailyState=JSON.parse(row.state),solvedAt=row.solved_at;if(b.action==='answer'&&!solvedAt){if(state.guesses.length>=1000)return respond({error:'La limite de 1 000 essais pour aujourd’hui est atteinte.'},429);state=dailyGuess(q,b.answer.trim(),state,b.requestId);if(state.guesses.some(g=>g.result==='correct'))solvedAt=Date.now();}const result=await env.DB!.prepare('UPDATE daily_players SET name=?,avatar=?,state=?,tries=?,solved_at=?,last_seen=?,revision=revision+1 WHERE id=? AND revision=?').bind(b.name.trim(),JSON.stringify(cleanAvatar(b.avatar)),JSON.stringify(state),state.guesses.length,solvedAt,Date.now(),id,row.revision).run();if(result.meta.changes){if(/(?:^|;\s*)kk_consent=v1-yes(?:;|$)/.test(req.headers.get('cookie')||''))try{await env.DB!.prepare("INSERT INTO personal_daily(player,id,day,tries,solved_at,at) VALUES(?,?,?,?,?,?) ON CONFLICT(player,id) DO UPDATE SET tries=max(tries,excluded.tries),solved_at=coalesce(solved_at,excluded.solved_at),at=max(at,excluded.at)").bind(await playerHash(player),day+':'+await playerHash(player),day,state.guesses.length,solvedAt,Date.now()).run();}catch{console.error('Personal daily statistics unavailable');}return respond(await snapshot(day,q,player),200,old?undefined:player);}}return respond({error:'Une autre proposition est en cours. Réessaie.'},503);}catch{return respond({error:'La proposition n’a pas pu être enregistrée. Réessaie.'},503);}}
