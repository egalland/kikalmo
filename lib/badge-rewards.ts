import {daily365CostumeGrant} from './economy';
import {BADGES,badgeReward,type BadgeId,type BadgeProgress} from './player-badges';

const badgeById=new Map(BADGES.map(badge=>[badge.id,badge]));
const prefixFor=(player:string)=>'badge:v1:'+player+':';

export type BadgeAwardHistory=Map<BadgeId,Map<number,number>>;

export async function badgeAwardHistory(db:D1Database,player:string):Promise<BadgeAwardHistory>{
 const prefix=prefixFor(player);
 const {results}=await db.prepare(`SELECT substr(id,?) AS award,created_at AS awardedAt FROM economy_ledger
  WHERE player=? AND id>=? AND id<? AND delta>0 AND item IS NULL`)
  .bind(prefix.length+1,player,prefix,prefix.slice(0,-1)+';').all<{award:string;awardedAt:number}>();
 const history:BadgeAwardHistory=new Map();
 for(const {award,awardedAt} of results){
  const [id,step]=award.split(':');
  const badge=badgeById.get(id as BadgeId),tier=Number(step);
  if(!badge||!Number.isInteger(tier)||tier<1||tier>badge.levels.length||!Number.isFinite(awardedAt))continue;
  const dates=history.get(badge.id)??new Map<number,number>();
  dates.set(tier,awardedAt);
  history.set(badge.id,dates);
 }
 return history;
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
  daily365CostumeGrant(db,player),
  db.prepare(`INSERT INTO badge_reward_checks(player,checked_at) VALUES(?,?)
   ON CONFLICT(player) DO UPDATE SET checked_at=max(checked_at,excluded.checked_at)`).bind(player,now),
 ]);
}
