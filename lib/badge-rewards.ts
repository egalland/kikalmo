import {BADGES,badgeReward,type BadgeProgress} from './player-badges';

const badgeById=new Map(BADGES.map(badge=>[badge.id,badge]));
const prefixFor=(player:string)=>'badge:v1:'+player+':';

export async function creditedBadgeTiers(db:D1Database,player:string){
 const prefix=prefixFor(player);
 const {results}=await db.prepare(`SELECT substr(id,?) AS award FROM economy_ledger
  WHERE player=? AND id>=? AND id<? AND delta>0 AND item IS NULL`)
  .bind(prefix.length+1,player,prefix,prefix.slice(0,-1)+';').all<{award:string}>();
 const tiers=new Map<string,number>();
 for(const {award} of results){
  const [id,tier]=award.split(':');
  tiers.set(id,Math.max(tiers.get(id)??0,Number(tier)||0));
 }
 return tiers;
}

export function keepEarnedTiers(progress:BadgeProgress[], credited:Map<string,number>){
 return progress.map(entry=>{
  const badge=badgeById.get(entry.id)!;
  // Alpha and Bêta track the earliest participation, including older evidence recovered later.
  if(badge.id==='alpha'||badge.id==='beta') return entry;
  const tier=Math.min(badge.levels.length,Math.max(entry.tier,credited.get(entry.id)??0));
  return tier>entry.tier?{...entry,tier,value:Math.max(entry.value,badge.levels[tier-1])}:entry;
 });
}

export async function creditBadgeRewards(db:D1Database,player:string,progress:BadgeProgress[],now:number) {
 const prefix=prefixFor(player);
 const awards=progress.flatMap(({id,tier})=>{
  const badge=badgeById.get(id)!;
  return badge.levels.slice(0,tier).map((_,step)=>({
   id:prefix+id+':'+(step+1),...badgeReward(badge,step+1),
  }));
 });
 // The ledger is both the wallet credit and the notification source. The primary key prevents
 // duplicate payouts when two devices discover the same palier or replay a request.
 await db.batch([
  db.prepare(`INSERT OR IGNORE INTO economy_ledger(id,player,currency,delta,item,created_at)
   SELECT json_extract(value,'$.id'),?,json_extract(value,'$.currency'),json_extract(value,'$.amount'),NULL,?
   FROM json_each(?)`).bind(player,now,JSON.stringify(awards)),
  db.prepare(`INSERT INTO badge_reward_checks(player,checked_at) VALUES(?,?)
   ON CONFLICT(player) DO UPDATE SET checked_at=max(checked_at,excluded.checked_at)`).bind(player,now),
 ]);
}
