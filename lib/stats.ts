import {DAILY_RANK_ORDER} from './daily-ranking';
import {calendar} from './analytics';
export type Metric={day:string;room:string;metric:string;count:number;total:number;maximum:number};
export type DailyResult={day:string;name:string;tries:number;solvedAt:number|null};
export type DailySummary={day:string;participants:number;tried:number;solved:number;tries:number;errors:number;answer:string|null};
export type StatsMode='all'|'words'|'quiz';
export function statisticsMode(url:URL):StatsMode{const mode=url.searchParams.get('mode')||'all';if(!['all','words','quiz'].includes(mode))throw Error('Choisis un mode valide.');return mode as StatsMode;}
export type StatsData=Awaited<ReturnType<typeof readStats>>;
export const isDay=(s:string)=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T12:00:00Z'))&&new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s;
export function period(url:URL){const today=calendar(Date.now()).day;const from=url.searchParams.get('from')||'2000-01-01',to=url.searchParams.get('to')||today;if(!isDay(from)||!isDay(to)||from<'2000-01-01'||to>'2100-12-31'||from>to)throw Error('Choisis des dates valides, dans le bon ordre.');return {from,to};}
export function parisMidnight(day:string){
 const target=Date.parse(day+'T00:00:00Z');let at=target;
 for(let i=0;i<3;i++){const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(at);const n=(k:string)=>Number(parts.find(p=>p.type===k)!.value);at=target-(Date.UTC(n('year'),n('month')-1,n('day'),n('hour'),n('minute'),n('second'))-at);}
 return at;
}
export async function readDailyRanking(db:D1Database,day:string,requestedPage:number){
 const source='FROM daily_players WHERE day=? AND tries>0 AND solved_at IS NOT NULL';
 const count=await db.prepare('SELECT count(*) AS n '+source).bind(day).first<{n:number}>();
 const total=count?.n??0,pages=Math.max(1,Math.ceil(total/10)),page=Math.min(pages,requestedPage);
 const rows=await db.prepare(`SELECT day,name,tries,solved_at AS solvedAt ${source} ORDER BY ${DAILY_RANK_ORDER} LIMIT 10 OFFSET ?`).bind(day,(page-1)*10).all<DailyResult>();
 return {day,page,pages,total,rows:rows.results};
}
export async function readStats(db:D1Database,from:string,to:string,mode:StatsMode='all'){
 const scope=mode==='quiz'?" AND room LIKE 'quiz-%'":mode==='words'?" AND room NOT LIKE 'quiz-%' AND room <> 'technical'":'';
 const next=new Date(to+'T12:00:00Z');next.setUTCDate(next.getUTCDate()+1);
 const start=parisMidnight(from),end=parisMidnight(next.toISOString().slice(0,10));
 const statements=[
  db.prepare(`SELECT day,room,metric,count,total,maximum FROM analytics_daily WHERE day BETWEEN ? AND ?${scope} ORDER BY day`).bind(from,to),
  db.prepare(`SELECT count(DISTINCT player) AS players FROM analytics_player_days WHERE day BETWEEN ? AND ?${scope}`).bind(from,to),
  db.prepare(`SELECT day,count(DISTINCT player) AS players FROM analytics_player_days WHERE day BETWEEN ? AND ?${scope} GROUP BY day ORDER BY day`).bind(from,to),
  db.prepare(`SELECT room,count(DISTINCT player) AS players FROM analytics_player_days WHERE day BETWEEN ? AND ?${scope} GROUP BY room`).bind(from,to),
  db.prepare(`SELECT count(*) AS sessions,coalesce(sum(active_ms),0) AS activeMs FROM analytics_sessions WHERE started >= ? AND started < ?${scope}`).bind(start,end),
  db.prepare('SELECT day,count(DISTINCT visitor) AS visitors,sum(views) AS views FROM site_visitor_days WHERE day BETWEEN ? AND ? GROUP BY day ORDER BY day').bind(from,to),
  db.prepare('SELECT count(DISTINCT visitor) AS visitors,coalesce(sum(views),0) AS views FROM site_visitor_days WHERE day BETWEEN ? AND ?').bind(from,to),
  db.prepare('SELECT min(at) AS since FROM analytics_commits'),
  db.prepare('SELECT min(first_seen) AS since FROM site_visitor_days'),
  db.prepare('SELECT day,count(*) AS participants,sum(CASE WHEN tries>0 THEN 1 ELSE 0 END) AS tried,sum(CASE WHEN solved_at IS NOT NULL AND tries>0 THEN 1 ELSE 0 END) AS solved,coalesce(sum(tries),0) AS tries,coalesce(sum(CASE WHEN solved_at IS NOT NULL AND tries>0 THEN tries-1 ELSE tries END),0) AS errors FROM daily_players WHERE day BETWEEN ? AND ? GROUP BY day ORDER BY day DESC').bind(from,to),
  db.prepare(`SELECT day,name,tries,solved_at AS solvedAt FROM daily_players WHERE day BETWEEN ? AND ? AND tries>0 AND solved_at IS NOT NULL ORDER BY day DESC,${DAILY_RANK_ORDER} LIMIT 3`).bind(from,to),
  db.prepare('SELECT count(DISTINCT player) AS players FROM daily_players WHERE day BETWEEN ? AND ?').bind(from,to),
 ];
 statements.push(db.prepare('SELECT day,question FROM daily_challenges WHERE day BETWEEN ? AND ? ORDER BY day DESC').bind(from,to));
 const r=await db.batch(statements);const metrics=r[0].results as Metric[];const aggregate=(items:Metric[])=>{const out:Record<string,{count:number;total:number;max:number}>={};for(const m of items){if(m.room.startsWith('quiz-')&&['solve_before_hint','solve_after_hint'].includes(m.metric))continue;const a=out[m.metric]??={count:0,total:0,max:0};a.count+=m.count;a.total+=m.total;a.max=Math.max(a.max,m.maximum);}return out;};
 const totals=aggregate(metrics);const dailyPlayers=r[2].results as {day:string;players:number}[];const visits=(mode==='all'?r[5].results:[]) as {day:string;visitors:number;views:number}[];
 const dates=[...new Set([...metrics.map(m=>m.day),...dailyPlayers.map(r=>r.day),...visits.map(r=>r.day)])].sort();
 const series=dates.map(day=>({day,players:dailyPlayers.find(x=>x.day===day)?.players||0,visitors:visits.find(x=>x.day===day)?.visitors||0,views:visits.find(x=>x.day===day)?.views||0,metrics:aggregate(metrics.filter(x=>x.day===day))}));
 const playerRooms=r[3].results as {room:string;players:number}[];
 const rooms=[...new Set([...playerRooms.map(r=>r.room),...metrics.filter(m=>m.room!=='technical').map(m=>m.room)])].map(room=>({room,players:playerRooms.find(r=>r.room===room)?.players||0,metrics:aggregate(metrics.filter(x=>x.room===room))}));
 const dailyByDay=new Map<string,DailySummary>((mode==='quiz'?[]:r[9].results).map(row=>{const d=row as Omit<DailySummary,'answer'>;return [d.day,{...d,answer:null}];}));
 const today=calendar(Date.now()).day;
 if(mode!=='quiz')for(const row of r[12].results as {day:string;question:string}[]){
  const summary=dailyByDay.get(row.day)||{day:row.day,participants:0,tried:0,solved:0,tries:0,errors:0,answer:null};
  if(row.day<today)try{const question=JSON.parse(row.question);if(typeof question?.answer==='string'&&question.answer.trim())summary.answer=question.answer;}catch{/* Keep statistics available when an old archive is unreadable. */}
  dailyByDay.set(row.day,summary);
 }
 const daily=[...dailyByDay.values()].sort((a,b)=>b.day.localeCompare(a.day));
 return {from,to,mode,generatedAt:Date.now(),trackingSince:(r[7].results[0] as any)?.since as number|null,visitorsSince:(r[8].results[0] as any)?.since as number|null,players:Number((r[1].results[0] as any)?.players||0),sessions:r[4].results[0] as {sessions:number;activeMs:number},visitors:(mode==='all'?r[6].results[0]:{visitors:0,views:0}) as {visitors:number;views:number},totals,series,rooms,daily,leaders:(mode==='quiz'?[]:r[10].results) as DailyResult[],dailyPlayers:mode==='quiz'?0:Number((r[11].results[0] as any)?.players||0)};
}
