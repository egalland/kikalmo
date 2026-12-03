import {adventClaims} from './advent';
import {playerHash} from './analytics';
import {ownedAppearance} from './economy';
import {creditBadgeRewards,creditedBadgeTiers,keepEarnedTiers} from './badge-rewards';
import {dailyDay, DAILY_RANK_ORDER} from './daily-ranking';
import {cleanAvatar,parseProfile,type Avatar} from './profile';
import {ALPHA_END,BETA_END,BADGES_LAUNCHED_AT,ROOM_BADGES,badgeProgress,participatedInBeta,longestDailyStreak,qualifyingDailyWeeks,roomStats,type BadgeId,type BadgeProgress,type MatchOutcome,type ProfileVisibility,type RoomStats} from './player-badges';
import {THEMES} from './themes';

type Identity = {name:string;avatar:Avatar};
export type ShowcaseSettings = {visibility:ProfileVisibility;history:boolean;pins:BadgeId[]};
export type PublicMatch = {room:string;endedAt:number;rank:number|null;score:number;solved:number;rounds:number};
export type Showcase = Identity & {
 own:boolean; slug:string|null; settings:ShowcaseSettings; badges:BadgeProgress[]; incomplete?:boolean;
 words:RoomStats & {bestRoom:string|null}; quiz:RoomStats;
 daily:{solved:number;streak:number;podiums:number;wins:number;bestMs:number|null};
 matches:PublicMatch[]|null; roomsSolved?:string[];
};
type ShowcaseRow = {player:string;slug:string;visibility:ProfileVisibility;history:number;pins:string;name:string;avatar:string;firstPlayed:number|null};
export type Target = {player:string; profile:ShowcaseRow|null};

const fields='player,slug,visibility,history,pins,name,avatar,first_played AS firstPlayed';
const lookup=(db:D1Database, player:string)=>db.prepare('SELECT '+fields+' FROM player_showcases WHERE player=?').bind(player).first<ShowcaseRow>();
const archiveStart=Date.parse('2026-11-19T06:05:48Z');
const historyWindow=90*86400000;
const roomInfo=new Map(THEMES.map(theme=>[theme.id,theme]));
const initial:ShowcaseSettings={visibility:'public',history:false,pins:[]};
const invalid=()=>new Error('Invalid public profile');

export function showcaseError(section:string,error:unknown){
 const messages=[error,error instanceof Error?error.cause:null]
  .map(reason=>reason instanceof Error?reason.message:'').join(' ');
 // The provider may include SQL or data in an error. Log only the failure category.
 const reason=messages.match(/no such (?:table|column)|malformed JSON|SQLITE_[A-Z_]+|too (?:large|many)|timed? out|overloaded|reset|authorization/i)?.[0]??'unclassified';
 console.error('Kikalmo · profil · '+section+' · '+reason);
}

export async function resolveShowcase(db:D1Database, query:URLSearchParams, viewer:string|undefined):Promise<Target|null>{
 const slug=query.get('id'), code=query.get('ami'), room=query.get('salon'), seat=query.get('joueur');
 if (!slug&&!code&&!room&&!seat) return viewer?{player:viewer,profile:await lookup(db,viewer)}:null;
 if (slug && /^[0-9a-f]{32}$/.test(slug)) {
  const profile=await db.prepare('SELECT '+fields+' FROM player_showcases WHERE slug=?').bind(slug).first<ShowcaseRow>();
  return profile?{player:profile.player,profile}:null;
 }
 if (code && /^[0-9A-F]{16}$/.test(code)) {
  const found=await db.prepare('SELECT player FROM friend_profiles WHERE code=?').bind(code).first<{player:string}>();
  return found?{player:found.player,profile:await lookup(db,found.player)}:null;
 }
 if (!room || !roomInfo.has(room) || !seat || !/^[0-9a-f]{8}$/.test(seat)) return null;
 const match=await db.prepare(`SELECT json_extract(value,'$.id') AS player
  FROM rooms,json_each(rooms.state,'$.players') WHERE rooms.id=?
  AND substr(json_extract(value,'$.id'),1,8)=? AND json_extract(value,'$.seen')>=? LIMIT 2`)
  .bind(room,seat,Date.now()-12000).all<{player:string}>();
 if (match.results.length!==1) return null;
 const {player}=match.results[0];
 return {player,profile:await lookup(db,player)};
}

export async function canSeeShowcase(db:D1Database,target:Target,viewer:string|undefined){
 if (target.player===viewer) return true;
 const access=target.profile?.visibility;
 if (!access || access==='private') return false;
 if (!viewer) return access==='public';
 const other=target.player;
 const [blocked,friends]=await db.batch([
  db.prepare('SELECT 1 FROM friend_blocks WHERE (owner=? AND target=?) OR (owner=? AND target=?)').bind(viewer,other,other,viewer),
  db.prepare("SELECT 1 FROM friend_links WHERE status='accepted' AND ((requester=? AND recipient=?) OR (requester=? AND recipient=?))").bind(viewer,other,other,viewer),
 ]);
 return !blocked.results.length&&(access==='public'||friends.results.length>0);
}

async function currentIdentity(db:D1Database,target:Target):Promise<Identity|null>{
 const account=await db.prepare('SELECT profile FROM player_accounts WHERE player=?').bind(target.player).first<{profile:string}>();
 const profile=account&&parseProfile(account.profile);
 if (profile) return {name:profile.name,avatar:profile.avatar};
 const saved=target.profile??await db.prepare(`SELECT name,avatar FROM friend_profiles WHERE player=?
  UNION ALL SELECT name,avatar FROM (SELECT name,avatar FROM daily_players WHERE player=? ORDER BY day DESC LIMIT 1) LIMIT 1`).bind(target.player,target.player).first<{name:string;avatar:string}>();
 if (!saved) return null;
 let avatar:unknown;
 try {avatar=JSON.parse(saved.avatar);} catch {avatar=null;}
 return {name:saved.name,avatar:cleanAvatar(avatar)};
}

type DayResult={day:string;startedAt:number;solvedAt:number|null};
type LegacyEvent={room:string;matches:number;wins:number;solved:number;rounds:number;streak:number};
type Settled={day:string;reward:number};
type ParticipationSummary<T>={first:T|null; duringBeta:number|null};
const recapOutcomes=`coalesce((SELECT group_concat(outcome, ',') FROM (
 SELECT json_extract(value,'$.round') || ':' || coalesce(json_extract(value,'$.solved'),0) AS outcome
 FROM json_each(CASE WHEN json_valid(match_history.recap) THEN match_history.recap ELSE '{}' END,'$.rounds')
 WHERE type='object' ORDER BY json_extract(value,'$.round')
 )), '')`;
const blank=():RoomStats=>({games:0,wins:0,correct:0,rounds:0,streak:0});
function sumRooms(stats:Map<string,RoomStats>, quiz:boolean){
 const total=blank();
 for (const [room,row] of stats) {
  if (room.startsWith('quiz-')!==quiz) continue;
  total.games+=row.games;
  total.wins+=row.wins;
  total.correct+=row.correct;
  total.rounds+=row.rounds;
  total.streak=Math.max(total.streak,row.streak);
 }
 return total;
}

function dailyParticipationTime(day:string|null|undefined) {
 const time=day?Date.parse(day+'T12:00:00Z'):NaN;
 return Number.isFinite(time)?time:Infinity;
}

async function results(db:D1Database,target:Target,now:number) {
 const player=target.player, hash=await playerHash(player), today=dailyDay(now);
 const queries=[

  db.prepare(`SELECT room,game,ended_at AS endedAt,rank,score,outcomes,0 AS current FROM badge_matches WHERE player=?
   UNION ALL SELECT room,game,ended_at AS endedAt,rank,score,${recapOutcomes} AS outcomes,1 AS current FROM match_history
   WHERE player=? ORDER BY endedAt,game`).bind(player,player),
  db.prepare(`SELECT day,started_at AS startedAt,solved_at AS solvedAt FROM badge_days WHERE player=?
   UNION ALL SELECT day,started_at,solved_at FROM daily_players WHERE player=? AND (tries>0 OR started_at>0)`).bind(player,player),
  db.prepare(`SELECT substr(id,7,10) AS day,delta AS reward FROM economy_ledger
   WHERE player=? AND currency='daily' AND id>='daily:' AND id<'daily;'
   AND delta IN (1,2,3,5) AND item IS NULL
   AND id='daily:'||substr(id,7,10)||':'||player ORDER BY id`).bind(player),
  db.prepare(`SELECT room,sum(kind='match_score') AS matches,sum(kind='victory') AS wins,
   sum(kind='guess_correct') AS solved,sum(kind='round_participation') AS rounds,
   max(CASE WHEN kind='streak' THEN value ELSE 0 END) AS streak FROM personal_events
   WHERE player=? AND source='live' AND at<? GROUP BY room`).bind(hash,archiveStart),
  db.prepare(`SELECT min(at) AS first,max(at>=? AND at<?) AS duringBeta FROM personal_events
   WHERE player=? AND source='live' AND kind IN ('round_participation','guess_correct','guess_incorrect','match_score')`)
   .bind(ALPHA_END,BETA_END,hash),
  db.prepare(`WITH days AS (SELECT day AS closed_day FROM daily_players WHERE player=? AND solved_at IS NOT NULL AND day<?),
   ranked AS (SELECT all_players.player,all_players.day,ROW_NUMBER() OVER (PARTITION BY all_players.day ORDER BY ${DAILY_RANK_ORDER}) AS place
    FROM days JOIN daily_players AS all_players
      ON all_players.id>=days.closed_day||':' AND all_players.id<days.closed_day||';'
    WHERE solved_at IS NOT NULL AND tries>0)
   SELECT day, CASE place WHEN 1 THEN 5 WHEN 2 THEN 3 ELSE 2 END AS reward
   FROM ranked WHERE player=? AND place<=3`).bind(player,today,player),
  db.prepare(`SELECT min(created_at) AS first,max(created_at>=? AND created_at<?) AS duringBeta
   FROM economy_ledger WHERE player=? AND currency='room'
   AND (id GLOB 'round:*' OR id GLOB 'solo:*' OR id GLOB 'match:*')`).bind(ALPHA_END,BETA_END,player),
  // An import cannot change the date of an existing server-created daily record.
  db.prepare(`SELECT min(day) AS first,max(day>=? AND day<?) AS duringBeta FROM personal_daily
   WHERE player=? AND source='live' AND id=day||':'||?`).bind(dailyDay(ALPHA_END),dailyDay(BETA_END),hash,hash),
 ];
 const sections=['parties','défis','récompenses du Mot du jour','anciennes statistiques','participation aux manches','classements clos','récompenses des salons','anciens défis','Avent'];
 let incomplete=false;
 const sources=await Promise.allSettled([...queries.map(query=>query.all().then(result=>result.results)),adventClaims(db,player)]);
 const data=sources.map((source,index)=>{
  if(source.status==='fulfilled') return source.value;
  showcaseError(sections[index],source.reason);
  incomplete=true;
  return [];
 });
 const matches=data[0] as MatchOutcome[];
 const days=new Map<string,DayResult>();
 for (const entry of data[1] as DayResult[]) days.set(entry.day,entry);
 const settled=data[2] as Settled[];
 const prizes=new Map<string,number>();
 for (const {day,reward} of [...data[5] as Settled[],...settled]) {
  if(day<today&&reward>1) prizes.set(day,reward);
 }
 const stats=roomStats(matches);
 for (const row of data[3] as LegacyEvent[]) {
  if (!roomInfo.has(row.room)) continue;
  const entry=stats.get(row.room)??blank();
  stats.set(row.room,{games:entry.games+row.matches,wins:entry.wins+row.wins,correct:entry.correct+row.solved,
   rounds:entry.rounds+row.rounds,streak:Math.max(entry.streak,row.streak)});
 }
 const words=sumRooms(stats,false), quiz=sumRooms(stats,true);
 const solvedDays=new Set(prizes.keys());
 const rounds=data[4][0] as ParticipationSummary<number>|undefined;
 const roomRewards=data[6][0] as ParticipationSummary<number>|undefined;
 const dailyArchive=data[7][0] as ParticipationSummary<string>|undefined;
 let firstPlayed=Math.min(target.profile?.firstPlayed??Infinity,matches[0]?.endedAt??Infinity,
  rounds?.first??Infinity,roomRewards?.first??Infinity,
  dailyParticipationTime(settled[0]?.day),dailyParticipationTime(dailyArchive?.first));
 let playedInBeta=participatedInBeta(target.profile?.firstPlayed)||
  !!(rounds?.duringBeta||roomRewards?.duringBeta||dailyArchive?.duringBeta)||
  matches.some(match=>participatedInBeta(match.endedAt))||
  settled.some(({day})=>participatedInBeta(dailyParticipationTime(day)));
 let bestMs:number|null=null;
 for (const {day,startedAt,solvedAt} of days.values()) {
  const started=startedAt>0?startedAt:dailyParticipationTime(day);
  firstPlayed=Math.min(firstPlayed,started);
  playedInBeta||=participatedInBeta(started);
  if (!solvedAt) continue;
  solvedDays.add(day);
  if(startedAt>0) bestMs=Math.min(bestMs??Infinity,Math.max(0,solvedAt-startedAt));
 }
 const daily={solved:solvedDays.size,streak:longestDailyStreak([...solvedDays]),podiums:prizes.size,
  wins:[...prizes.values()].filter(reward=>reward===5).length,bestMs};
 const playedRooms=[...stats.entries()].filter(([room,row])=>!room.startsWith('quiz-')&&row.correct>0);
 playedRooms.sort((a,b)=>b[1].correct-a[1].correct||a[0].localeCompare(b[0]));
 const first=Number.isFinite(firstPlayed)?firstPlayed:null;
 const roomBadgeScores=Object.fromEntries(ROOM_BADGES.map(({id})=>[id,stats.get(id)?.correct??0]));
 const badges=badgeProgress({
  ...roomBadgeScores,habitue:words.games,chasseur:words.correct,salons:playedRooms.length,
  'sans-pause':words.streak,quiz:quiz.correct,'sans-faute':quiz.streak,'rendez-vous':daily.solved,
  'chaque-jour':daily.streak,podium:daily.podiums,'premiere-marche':daily.wins,avent:data[8].length,
  'saisons-des-mots':daily.solved,'sans-manquer':daily.streak,semaines:qualifyingDailyWeeks(solvedDays),
  alpha:Number(first!==null&&first<ALPHA_END),beta:Number(playedInBeta),
  'j-etais-la-avant':Number(first!==null&&first<BADGES_LAUNCHED_AT),
 });
 const recent=matches.filter(m=>m.current&&m.endedAt>=now-historyWindow).slice(-5).reverse().map(({room,endedAt,rank,score,outcomes})=>{
  const rounds=outcomes?outcomes.split(','):[];
  return {room,endedAt,rank,score,solved:rounds.filter(r=>r.endsWith(':1')).length,rounds:rounds.length};
 });
 return {words:{...words,bestRoom:playedRooms[0]?.[0]??null},quiz,daily,badges,matches:recent,first,roomsSolved:playedRooms.map(([room])=>room),...(incomplete?{incomplete:true}:{})};
}

// The inbox polls this entry point. Gameplay triggers invalidate the checkpoint and the new
// Paris date always prompts another check for rankings settled after midnight.
export async function refreshBadgeRewards(db:D1Database,player:string,now=Date.now()) {
 const checked=await db.prepare('SELECT checked_at AS time FROM badge_reward_checks WHERE player=?')
  .bind(player).first<{time:number}>();
 if(checked&&now-checked.time<900000&&dailyDay(checked.time)===dailyDay(now)) return;
 const target={player,profile:await lookup(db,player)};
 const data=await results(db,target,now);
 if(!data.incomplete) await creditBadgeRewards(db,player,data.badges,now);
}

export async function readShowcase(db:D1Database,target:Target,viewer:string|undefined):Promise<Showcase>{
 const own=target.player===viewer;
 const current=await currentIdentity(db,target).catch(error=>{
  showcaseError('identité',error);
  if (!own) throw error;
  return null;
 });
 if (!own&&!current) throw invalid();
 const identity=current??{name:'Mon profil',avatar:cleanAvatar({})};
 const now=Date.now();
 const {first,...data}=await results(db,target,now);
 if(own&&!data.incomplete) await creditBadgeRewards(db,target.player,data.badges,now).catch(error=>showcaseError('récompenses',error));
 const credited=await creditedBadgeTiers(db,target.player).catch(error=>{
  showcaseError('paliers acquis',error);
  return new Map<string,number>();
 });
 const badges=keepEarnedTiers(data.badges,credited);
 const row=target.profile;
 if (own&&row&&first!==null&&(row.firstPlayed===null||first<row.firstPlayed)){
  await db.prepare('UPDATE player_showcases SET first_played=min(coalesce(first_played,?),?) WHERE player=?')
   .bind(first,first,target.player).run().catch(error=>showcaseError('date historique',error));
 }
 const pins:BadgeId[]=row?JSON.parse(row.pins):[];
 const settings:ShowcaseSettings=row?{visibility:row.visibility,history:!!row.history,
  pins:data.incomplete?pins:pins.filter(id=>badges.some(b=>b.id===id&&b.tier>0))}:initial;
 return {...data,...identity,own,slug:row?.slug??null,settings,
  badges:own?badges:badges.filter(b=>b.tier>0).map(b=>({...b,value:0})),
  roomsSolved:own?data.roomsSolved:undefined,
  matches:own||settings.history?data.matches:null};
}

export async function saveShowcase(db:D1Database,player:string,settings:ShowcaseSettings,fallback:unknown) {
 const target={player,profile:await lookup(db,player)};
 const current=await currentIdentity(db,target);
 const supplied=fallback as {name?:unknown;avatar?:unknown}|null;
 const identity=current??(typeof supplied?.name==='string'&&supplied.name.trim().length>0&&supplied.name.trim().length<=20
  ? {name:supplied.name.trim(),avatar:cleanAvatar(supplied.avatar)}:null);
 if (!identity) return null;
 const data=await results(db,target,Date.now());
 const savedPins:BadgeId[]=target.profile?JSON.parse(target.profile.pins):[];
 const badges=keepEarnedTiers(data.badges,await creditedBadgeTiers(db,player));
 if (settings.pins.some(id=>!badges.some(b=>b.id===id&&b.tier>0)&&!(data.incomplete&&savedPins.includes(id)))) return null;
 const avatar=await ownedAppearance(db,player,identity.avatar);
 const slug=target.profile?.slug??crypto.randomUUID().replaceAll('-','');
 await db.prepare(`INSERT INTO player_showcases(player,slug,visibility,history,pins,name,avatar,first_played) VALUES(?,?,?,?,?,?,?,?)
  ON CONFLICT(player) DO UPDATE SET visibility=excluded.visibility,history=excluded.history,pins=excluded.pins,
   name=excluded.name,avatar=excluded.avatar,first_played=coalesce(min(player_showcases.first_played,excluded.first_played),player_showcases.first_played,excluded.first_played)`)
  .bind(player,slug,settings.visibility,Number(settings.history),JSON.stringify(settings.pins),identity.name,JSON.stringify(avatar),data.first).run();
 return {slug,settings,name:identity.name,avatar};
}
