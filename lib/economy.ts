import {DAILY_RANK_ORDER,dailyDay} from './daily-ranking';
import type {Avatar} from './profile';
import type {CoinAward} from './game';
import {COSMETICS,BADGE_COSTUMES,CHRISTMAS_IDS,SEASONAL_IDS,availableItem,isBadgeCostume,type Wallet,type Currency} from './cosmetics';
// Rewards begin with this release; older daily competitions are not re-awarded.
export const REWARDS_FROM='2026-10-23';
export function dailyPrize(rank:number|null){return rank===1?5:rank===2?3:rank===3?2:1;}
export function settleDailyStatement(db:D1Database,day:string,now=Date.now()){
 // Rank against the entire closed day before filtering recipients. A real attempt is participation.
 return db.prepare(`INSERT OR IGNORE INTO economy_ledger(id,player,currency,delta,item,created_at)
 SELECT 'daily:'||day||':'||player,player,'daily',
 CASE WHEN solved_at IS NULL THEN 1 WHEN position=1 THEN 5 WHEN position=2 THEN 3 WHEN position=3 THEN 2 ELSE 1 END,NULL,?
 FROM (SELECT day,player,solved_at,ROW_NUMBER() OVER(PARTITION BY day ORDER BY solved_at IS NULL,${DAILY_RANK_ORDER}) AS position
 FROM daily_players WHERE day>=? AND day<? AND tries>0)`).bind(now,REWARDS_FROM,day);
}
const LEGACY_HALLOWEEN_REBATE_BEFORE=Date.parse('2026-10-24T11:22:00Z');
export function seasonalPriceAdjustment(db:D1Database,player:string){
 // Refund only the actual excess charged for owned Halloween pieces, exactly once per purchase.
 const seasonal=COSMETICS.filter(item=>(SEASONAL_IDS as readonly number[]).includes(item.id));
 // Freeze the previous rebate promise independently of later catalogue increases.
 const rebatePrices:Record<number,number>={39:18,40:24,41:8,42:5,43:3,44:2,45:3,46:1,47:2,48:6,49:2};
 const cases=seasonal.map(item=>`WHEN ${item.id} THEN ${rebatePrices[item.id]}`).join(' ');
 return db.prepare(`INSERT OR IGNORE INTO economy_ledger(id,player,currency,delta,item,created_at)
 SELECT 'price-adjustment:halloween-v1:'||id,player,currency,-delta-(CASE item ${cases} END),NULL,?
 FROM economy_ledger WHERE player=? AND item IN (${seasonal.map(item=>item.id).join(',')})
 AND (currency!='room' OR created_at<?)
 AND id='purchase:'||player||':'||item AND -delta>(CASE item ${cases} END)`)
 .bind(Date.now(),player,LEGACY_HALLOWEEN_REBATE_BEFORE);
}
const PROGRESSION_REBATE_BEFORE=Date.parse('2026-12-07T08:03:00Z');
// The old rebate applies only to purchases made before the badge-era shop prices.
export function progressionPriceAdjustment(db:D1Database,player:string){
 const prices:Record<number,number>={25:60,26:100,27:160,28:240,29:15,30:25,31:35,32:45,90:900,91:90,92:120};
 const cases=Object.entries(prices).map(([id,price])=>`WHEN ${id} THEN ${price}`).join(' ');
 return db.prepare(`INSERT OR IGNORE INTO economy_ledger(id,player,currency,delta,item,created_at)
 SELECT 'price-adjustment:progression-v2:'||id,player,currency,-delta-(CASE item ${cases} END),NULL,?
 FROM economy_ledger WHERE player=? AND created_at<? AND item IN (${Object.keys(prices).join(',')})
 AND id='purchase:'||player||':'||item AND -delta>(CASE item ${cases} END)`).bind(Date.now(),player,PROGRESSION_REBATE_BEFORE);
}
const costumeGrants=JSON.stringify(BADGE_COSTUMES.map(({id,badge,tier})=>({id,award:badge+':'+tier+(badge==='collection-noel'?':v2':'')})));
export function grantBadgeCostumes(db:D1Database,player:string) {
 return db.prepare(`INSERT OR IGNORE INTO economy_ledger(id,player,currency,delta,item,created_at)
  SELECT 'badge-costume:'||award.id||':'||json_extract(reward.value,'$.id'),
   award.player,award.currency,0,json_extract(reward.value,'$.id'),award.created_at
  FROM json_each(?) AS reward JOIN economy_ledger AS award
   ON award.id='badge:v1:'||?||':'||json_extract(reward.value,'$.award')
  WHERE award.player=? AND award.delta>0 AND award.item IS NULL
   AND json_extract(reward.value,'$.id') NOT IN
    (SELECT item FROM economy_ledger WHERE player=? AND item IS NOT NULL)`)
  .bind(costumeGrants,player,player,player);
}

async function restoreBadgeCostumes(db:D1Database,player:string){
 const result=await grantBadgeCostumes(db,player).run();
 // Backfilling a previously credited player can change Grand vestiaire.
 if(result.meta.changes)await db.prepare('DELETE FROM badge_reward_checks WHERE player=?').bind(player).run();
}

export async function wallet(db:D1Database,player:string,refreshBadges?:()=>Promise<void>):Promise<Wallet>{
 await seasonalPriceAdjustment(db,player).run();
 await progressionPriceAdjustment(db,player).run();
 await restoreBadgeCostumes(db,player);
 await refreshBadges?.();
 const rows=await db.prepare('SELECT currency,coalesce(sum(delta),0) AS balance FROM economy_ledger WHERE player=? GROUP BY currency').bind(player).all<{currency:string;balance:number}>();
 const owned=await db.prepare('SELECT DISTINCT item FROM economy_ledger WHERE player=? AND item IS NOT NULL ORDER BY item').bind(player).all<{item:number}>();
 return {room:rows.results.find(r=>r.currency==='room')?.balance||0,daily:rows.results.find(r=>r.currency==='daily')?.balance||0,owned:owned.results.map(r=>r.item)};
}
export function roomPrizeStatement(db:D1Database,player:string,room:string,game:string,round:number,revision:number,nonce:string){
 return coinPrizeStatement(db,{kind:'round',player,game,index:round,amount:1},room,revision,nonce);
}
export function coinPrizeStatement(db:D1Database,award:CoinAward,room:string,revision:number,nonce:string){
 // Rewards commit atomically with the room CAS. The IDs survive retries and reconnects.
 const id=award.kind==='round'?`round:${room}:${award.game}:${award.index}`:award.kind==='solo'?`solo:${room}:${award.game}:${award.player}:${award.index}`:`match:${room}:${award.game}:${award.player}`;
 return db.prepare(`INSERT OR IGNORE INTO economy_ledger(id,player,currency,delta,item,created_at)
 SELECT ?,?,'room',?,NULL,? FROM rooms WHERE id=? AND revision=? AND json_extract(state,'$.telemetryCommit')=?`)
 .bind(id,award.player,award.amount,Date.now(),room,revision,nonce);
}
export async function allowedCosmetic(db:D1Database,player:string,id:unknown){
 if(typeof id!=='number'||!COSMETICS.some(c=>c.id===id))return undefined;
 const receipt=db.prepare('SELECT id FROM economy_ledger WHERE player=? AND item=? LIMIT 1').bind(player,id);
 if(await receipt.first())return id;
 if(isBadgeCostume(id)){
  await restoreBadgeCostumes(db,player);
  if(await receipt.first())return id;
 }
 return undefined;
}
const christmasCostumeIds=COSMETICS.filter(item=>item.kind==='costume'&&CHRISTMAS_IDS.includes(item.id)).map(item=>item.id);
const catalogueItemIds=JSON.stringify(COSMETICS.map(item=>item.id));

export async function wardrobeBadgeCounts(db:D1Database,player:string){
 const totals=await db.prepare(`SELECT count(DISTINCT item) AS owned,
   group_concat(DISTINCT CASE WHEN item IN (SELECT json_extract(value,'$.id') FROM json_each(?))
     THEN item END) AS badgeCostumes,
   count(DISTINCT CASE WHEN id>='purchase:' AND id<'purchase;'
     AND item IN (SELECT value FROM json_each(?)) THEN item END) AS christmasPurchases
   FROM economy_ledger WHERE player=? AND item IN (SELECT value FROM json_each(?))`)
  .bind(costumeGrants,JSON.stringify(christmasCostumeIds),player,catalogueItemIds)
  .first<{owned:number;christmasPurchases:number;badgeCostumes:string|null}>();
 return {owned:totals?.owned??0,christmasPurchases:totals?.christmasPurchases??0,
  badgeCostumes:totals?.badgeCostumes?.split(',').map(Number)??[]};
}

export function purchaseStatement(db:D1Database,player:string,item:{id:number;price:number;currency:Currency}){
 const now=Date.now(),available=availableItem(item.id,now);
 // One atomic statement, authoritative price, unique purchase ID, no negative wallet on concurrent buys.
 return db.prepare(`INSERT OR IGNORE INTO economy_ledger(id,player,currency,delta,item,created_at)
 SELECT ?,?,?,?, ?,? WHERE coalesce((SELECT sum(delta) FROM economy_ledger WHERE player=? AND currency=?),0)>=? AND ?=1 AND NOT EXISTS(SELECT 1 FROM economy_ledger WHERE player=? AND item=?)`)
 .bind('purchase:'+player+':'+item.id,player,item.currency,-item.price,item.id,now,player,item.currency,item.price,available?1:0,player,item.id);
}

export async function ownedAppearance(db:D1Database,player:string,avatar:Avatar):Promise<Avatar>{
 const next={...avatar};const slots=['headwear','adornment','costume','premiumHair','premiumEyes','premiumFace','fabric','facewear'] as const;
 if(!slots.some(slot=>next[slot]))return next;
 const rows=await db.prepare('SELECT DISTINCT item FROM economy_ledger WHERE player=? AND item IS NOT NULL ORDER BY item').bind(player).all<{item:number}>();
 const owned=new Set(rows.results.map(r=>r.item));
 // A player can restore a saved outfit before opening their wallet after a release.
 if(next.costume&&isBadgeCostume(next.costume)&&!owned.has(next.costume)&&await allowedCosmetic(db,player,next.costume))owned.add(next.costume);
 for(const slot of slots)if(next[slot]&&!owned.has(next[slot]!))delete next[slot];return next;
}

const rotations=[
 ['cinema','music','Cinéma ou Musique'],
 ['animals','food','Animaux ou Cuisine'],
 ['world','videogames','Voyage ou Jeux vidéo'],
 ['series','objects','Séries ou Objets'],
] as const;
type WeeklyRow={week:string;words:number;quiz:number;focus:number};
export function weeklyMissions(now:number,row?:WeeklyRow|null){
 const monday=new Date(dailyDay(now)+'T00:00:00Z');
 monday.setUTCDate(monday.getUTCDate()-(monday.getUTCDay()+6)%7);
 const week=monday.toISOString().slice(0,10);
 const [a,b,label]=rotations[Math.floor(+monday/604800000)%rotations.length];
 const quests=[
  {id:'words',title:'Kikalmo',goal:10,amount:8,currency:'room',rooms:[]},
  {id:'quiz',title:'QUIZKALMO',goal:10,amount:8,currency:'room',rooms:[]},
  {id:'focus',title:label,goal:12,amount:3,currency:'daily',rooms:[a,b,'quiz-'+a,'quiz-'+b]},
 ] as const;
 return {week,quests:quests.map(q=>({...q,value:row?.week===week?Math.min(q.goal,row[q.id]):0}))};
}
export async function readMissions(db:D1Database,player:string|undefined,now:number){
 const row=player?await db.prepare('SELECT * FROM weekly_progress WHERE player=?').bind(player).first<WeeklyRow>():null;
 return weeklyMissions(now,row);
}
export function missionStatements(db:D1Database,player:string,room:string,now:number,revision:number,nonce:string){
 const {week,quests}=weeklyMissions(now),quiz=room.startsWith('quiz-');
 const focus=quests.some(q=>q.rooms.some(r=>r===room));
 const guard="EXISTS(SELECT 1 FROM rooms WHERE id=? AND revision=? AND json_extract(state,'$.telemetryCommit')=?)";
 // The same compare-and-swap as the answer. A delayed request cannot reset a newer week.
 const update=db.prepare(`INSERT INTO weekly_progress(player,week,words,quiz,focus)
 SELECT ?,?,?,?,? WHERE ${guard}
 ON CONFLICT(player) DO UPDATE SET
 words=excluded.words+CASE WHEN week=excluded.week THEN words ELSE 0 END,
 quiz=excluded.quiz+CASE WHEN week=excluded.week THEN quiz ELSE 0 END,
 focus=excluded.focus+CASE WHEN week=excluded.week THEN focus ELSE 0 END,
 week=excluded.week WHERE week<=excluded.week RETURNING week,words,quiz,focus`)
 .bind(player,week,+!quiz,+quiz,+focus,room,revision,nonce);
 const credit=db.prepare(`INSERT OR IGNORE INTO economy_ledger(id,player,currency,delta,item,created_at)
 SELECT 'mission:'||p.player||':'||p.week||':'||(q.value->>'id'),p.player,q.value->>'currency',q.value->>'amount',NULL,?
 FROM weekly_progress p,json_each(?) q WHERE p.player=? AND p.week=? AND ${guard}
 AND CASE q.value->>'id' WHEN 'words' THEN words WHEN 'quiz' THEN quiz ELSE focus END >= (q.value->>'goal')
 RETURNING id`).bind(now,JSON.stringify(quests),player,week,room,revision,nonce);
 return [update,credit];
}
