import {grantBadgeCostumes} from './economy';
import {BADGE_COSTUMES} from './cosmetics';
import {BADGES,badgeProgress,badgeReward,badgeTierAt,isMixedRoom,type BadgeId,type BadgeProgress} from './player-badges';

const badgeById=new Map(BADGES.map(badge=>[badge.id,badge]));
const prefixFor=(player:string)=>'badge:v1:'+player+':';

export type BadgeAwardHistory=Map<BadgeId,Map<number,number>>;

export function progressWithCostumes(values:Partial<Record<BadgeId,number>>,credited:ReadonlyMap<string,number>,ownedBadgeCostumes:number[],thematic?:ReadonlyMap<string,number>){
 const owned=new Set(ownedBadgeCostumes);
 const initial=owned.size;
 // A new costume can earn Grand vestiaire, whose first badge may unlock another knight.
 for(;;){
  const missingCostumes=owned.size-initial;
  const badges=badgeProgress({...values,'grand-vestiaire':(values['grand-vestiaire']??0)+missingCostumes},credited,thematic);
  const tiers=new Map(badges.map(({id,tier})=>[id,tier]));
  const newCostumes=BADGE_COSTUMES.filter(costume=>!owned.has(costume.id)&&(tiers.get(costume.badge)??0)>=costume.tier);
  if(!newCostumes.length)return {badges,missingCostumes};
  for(const costume of newCostumes)owned.add(costume.id);
 }
}

export type BadgeReceipt={award:string;awardedAt:number};
export async function badgeReceipts(db:D1Database,player:string):Promise<BadgeReceipt[]>{
 const prefix=prefixFor(player);
 const {results}=await db.prepare(`SELECT substr(id,?) AS award,created_at AS awardedAt FROM economy_ledger
  WHERE player=? AND id>=? AND id<? AND delta>0 AND item IS NULL`)
  .bind(prefix.length+1,player,prefix,prefix.slice(0,-1)+';').all<BadgeReceipt>();
 return results;
}

// A v1 receipt paid for the old target. Keep its original date only if the new
// target was already met. A subsequent unlock has its own receipt and read status.
export function badgeAwardHistory(receipts:BadgeReceipt[],beforeChange:ReadonlyMap<string,number>):BadgeAwardHistory{
 const history:BadgeAwardHistory=new Map();
 for(const {award,awardedAt} of receipts){
  const [id,step,revision]=award.split(':');
  const badge=badgeById.get(id as BadgeId),tier=Number(step);
  if(!badge||!Number.isInteger(tier)||tier<1||tier>badgeTierAt(badge,badge.levels.length)||!Number.isFinite(awardedAt))continue;
  if(id==='collection-noel'&&tier>1&&revision!=='v2')continue;
  if(isMixedRoom(id)&&revision!=='v2'&&(beforeChange.get(id)??0)<badge.levels[tier-1])continue;
  const dates=history.get(badge.id)??new Map<number,number>();
  if(revision==='v2'||!dates.has(tier))dates.set(tier,awardedAt);
  history.set(badge.id,dates);
 }
 return history;
}

function missingTiers({id,tier}:BadgeProgress,history:BadgeAwardHistory){
 if(!tier)return [];
 const badge=badgeById.get(id)!;
 return badge.levels.flatMap((_,index)=>{
  const level=badgeTierAt(badge,index+1);
  return level<=tier&&!history.get(id)?.has(level)?[level]:[];
 });
}

export function hasUnpaidBadge(progress:BadgeProgress[],history:BadgeAwardHistory){
 return progress.some(entry=>missingTiers(entry,history).length>0);
}

export async function creditBadgeRewards(db:D1Database,player:string,progress:BadgeProgress[],now:number,history:BadgeAwardHistory) {
 const prefix=prefixFor(player);
 const awards=progress.flatMap(entry=>{
  const {id}=entry;
  const badge=badgeById.get(id)!;
  const suffix=isMixedRoom(id)?':v2':'';
  return missingTiers(entry,history).map(level=>({
   id:prefix+id+':'+level+(id==='collection-noel'&&level>1?':v2':suffix),...badgeReward(badge,level),
  }));
 });
 // The ledger is both the wallet credit and the notification source. The primary key prevents
 // duplicate payouts when two devices discover the same palier or replay a request.
 const [inserted]=await db.batch([
  db.prepare(`INSERT OR IGNORE INTO economy_ledger(id,player,currency,delta,item,created_at)
   SELECT json_extract(value,'$.id'),?,json_extract(value,'$.currency'),json_extract(value,'$.amount'),NULL,?
   FROM json_each(?) RETURNING id`).bind(player,now,JSON.stringify(awards)),
  grantBadgeCostumes(db,player),
  db.prepare(`INSERT INTO badge_reward_checks(player,checked_at) VALUES(?,?)
   ON CONFLICT(player) DO UPDATE SET checked_at=max(checked_at,excluded.checked_at)`).bind(player,now),
 ]);
 // Only the request that won the ledger insert should announce the unlock.
 return (inserted?.results??[]).flatMap(row=>{
  const award=String((row as {id:string}).id).slice(prefix.length);
  const [key,level]=award.split(':');
  const badge=badgeById.get(key as BadgeId),tier=Number(level);
  if(!badge)return [];
  return [{id:'badge:'+award,title:badge.title,tier,levels:badgeTierAt(badge,badge.levels.length),...badgeReward(badge,tier)}];
 });
}
