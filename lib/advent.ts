export const ADVENT_YEAR=2026;
export const ADVENT_DUPLICATE_COINS=50;
export type AdventReward={room:number;daily:number;skin?:number};
const specials:Record<number,AdventReward>={6:{room:35,daily:5,skin:230},12:{room:35,daily:5,skin:231},18:{room:35,daily:5,skin:232},21:{room:20,daily:0,skin:233},24:{room:110,daily:15,skin:234}};
export const ADVENT_REWARDS:AdventReward[]=Array.from({length:24},(_,i)=>specials[i+1]||((i+1)%4===0?{room:0,daily:5}:{room:(i+1)%2?20:30,daily:0}));
export function adventDate(now=Date.now()){return new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);}
export function adventPhase(now=Date.now()){const day=adventDate(now);return day<`${ADVENT_YEAR}-12-01`?'preview':day>`${ADVENT_YEAR}-12-31`?'ended':'active';}
export function adventUnlocked(day:number,now=Date.now()){return Number.isInteger(day)&&day>=1&&day<=24&&adventPhase(now)==='active'&&adventDate(now)>=`${ADVENT_YEAR}-12-${String(day).padStart(2,'0')}`;}
const claimID=(account:string,day:number)=>`advent:${ADVENT_YEAR}:${day}:${account}:claim`;
export async function adventClaims(db:D1Database,account:string){const rows=await db.prepare('SELECT id FROM economy_ledger WHERE player=? AND id LIKE ?').bind(account,`advent:${ADVENT_YEAR}:%:claim`).all<{id:string}>();return rows.results.map(r=>Number(r.id.split(':')[2])).filter(d=>d>=1&&d<=24);}
/** One D1 transaction: deterministic reward IDs and a final claim marker prevent retries/double taps. */
export async function claimAdvent(db:D1Database,account:string,day:number,now=Date.now()){
 if(!adventUnlocked(day,now))return {ok:false,error:'Cette case n’est pas encore ouverte ou le calendrier est terminé.'};
 const reward=ADVENT_REWARDS[day-1],marker=claimID(account,day),prefix=marker.slice(0,-5),statements=[];
 for(const [currency,amount] of [['room',reward.room],['daily',reward.daily]] as const)if(amount)statements.push(db.prepare("INSERT OR IGNORE INTO economy_ledger(id,player,currency,delta,item,created_at) SELECT ?,?,?,?,NULL,? WHERE NOT EXISTS(SELECT 1 FROM economy_ledger WHERE id=?)").bind(prefix+currency,account,currency,amount,now,marker));
 if(reward.skin)statements.push(db.prepare("INSERT OR IGNORE INTO economy_ledger(id,player,currency,delta,item,created_at) SELECT ?,?,'room',CASE WHEN EXISTS(SELECT 1 FROM economy_ledger WHERE player=? AND item=?) THEN ? ELSE 0 END,CASE WHEN EXISTS(SELECT 1 FROM economy_ledger WHERE player=? AND item=?) THEN NULL ELSE ? END,? WHERE NOT EXISTS(SELECT 1 FROM economy_ledger WHERE id=?)").bind(prefix+'skin',account,account,reward.skin,ADVENT_DUPLICATE_COINS,account,reward.skin,reward.skin,now,marker));
 statements.push(db.prepare("INSERT OR IGNORE INTO economy_ledger(id,player,currency,delta,item,created_at) VALUES(?,?,'room',0,NULL,?)").bind(marker,account,now));
 const result=await db.batch(statements);return {ok:true,already:!result.at(-1)!.meta.changes};
}
