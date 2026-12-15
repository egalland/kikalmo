import {QUESTIONS,type State} from './game';
import {adventClaims} from './advent';
import {playerHash} from './analytics';
import {ownedAppearance,wardrobeBadgeCounts} from './economy';
import {badgeReceipts,badgeAwardHistory,type BadgeReceipt,hasUnpaidBadge,creditBadgeRewards,progressWithCostumes,type BadgeAwardHistory} from './badge-rewards';
import {dailyDay, DAILY_RANK_ORDER} from './daily-ranking';
import {cleanAvatar,parseProfile,type Avatar} from './profile';
import {answerBadgeId,isMixedRoom,badgeProgress,profileBadgeCount,includeLive,liveMatch,thematicSolves,ALPHA_END,BETA_END,BADGES_LAUNCHED_AT,ROOM_BADGES,QUIZ_BADGES,CHRISTMAS_BADGES,participatedInBeta,longestDailyStreak,roomStats,type BadgeId,type BadgeProgress,type MatchOutcome,type RoomStats} from './player-badges';
import {THEMES} from './themes';

type Identity = {name:string;avatar:Avatar};
export type BadgeSlots = Array<BadgeId|null>;
type ShowcaseSettings = {visibility:'public';history:true;pins:BadgeSlots};
export type PublicMatch = {room:string;endedAt:number;rank:number|null;score:number;solved:number;rounds:number};
type ScoreRecord = {highScore:number|null;highScoreAt:number|null};
export type ModeStats = RoomStats & ScoreRecord & {highScoreRoom:string|null;averageScore:number|null;bestRoom:string|null};
export type QuizRoomStats = RoomStats & {room:string;highScore:number|null};
export type Showcase = Identity & {
 own:boolean; slug:string|null; settings:ShowcaseSettings; badgeCount:number; badges:BadgeProgress[]; badgeDates?:Partial<Record<BadgeId,Array<string|null>>>; incomplete?:boolean;
 words:ModeStats; quiz:ModeStats; quizRooms:QuizRoomStats[];
 daily:{solved:number;streak:number;podiums:number;wins:number;bestMs:number|null};
 matches:PublicMatch[]; roomsSolved?:string[]; roomsMastered?:string[];
};
type ShowcaseRow = {player:string;slug:string;pins:string;name:string;avatar:string;firstPlayed:number|null};
export type Target = {player:string; profile:ShowcaseRow|null};

const fields='player,slug,pins,name,avatar,first_played AS firstPlayed';
const lookup=(db:D1Database, player:string)=>db.prepare('SELECT '+fields+' FROM player_showcases WHERE player=?').bind(player).first<ShowcaseRow>();
const archiveStart=Date.parse('2026-11-19T06:05:48Z');
const historyWindow=90*86400000;
const roomInfo=new Map(THEMES.map(theme=>[theme.id,theme]));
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
 if (!target.profile) return false;
 if (!viewer) return true;
 const other=target.player;
 const blocked=await db.prepare('SELECT 1 FROM friend_blocks WHERE (owner=? AND target=?) OR (owner=? AND target=?) LIMIT 1')
  .bind(viewer,other,other,viewer).first();
 return !blocked;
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
type LegacyEvent=ScoreRecord & {room:string;matches:number;wins:number;solved:number;rounds:number;streak:number;points:number};
type Settled={day:string;reward:number};
type ParticipationSummary<T>={first:T|null; duringBeta:number|null};
const recapOutcomes=`coalesce((SELECT group_concat(outcome, ',') FROM (
 SELECT json_extract(value,'$.round') || ':' || coalesce(json_extract(value,'$.solved'),0) ||
  CASE WHEN match_history.room IN ('general','quiz-general','quiz-general-qcm','quiz-general-rebus')
   AND json_extract(value,'$.solved')=1 AND json_type(value,'$.questionIndex')='integer'
  THEN ':' || json_extract(value,'$.questionIndex') ELSE '' END AS outcome
 FROM json_each(CASE WHEN json_valid(match_history.recap) THEN match_history.recap ELSE '{}' END,'$.rounds')
 WHERE type='object' ORDER BY json_extract(value,'$.round')
 )), '')`;
type RoomResult=QuizRoomStats & ScoreRecord & {points:number};
function beatsRecord(record:ScoreRecord,score:number,at:number) {
 return record.highScore===null||score>record.highScore||(score===record.highScore&&at<(record.highScoreAt??Infinity));
}

function collectRooms(matches:MatchOutcome[],legacy:LegacyEvent[]) {
 const stats=roomStats(matches);
 const rooms=new Map<string,RoomResult>();
 function roomFor(room:string) {
  let entry=rooms.get(room);
  if (!entry) {
   const row=stats.get(room);
   entry={room,games:row?.games??0,wins:row?.wins??0,correct:row?.correct??0,rounds:row?.rounds??0,
    streak:row?.streak??0,points:0,highScore:null,highScoreAt:null};
   rooms.set(room,entry);
  }
  return entry;
 }
 for (const match of matches) {
  const entry=roomFor(match.room);
  if (match.rank===null) continue;
  entry.points+=match.score;
  if (beatsRecord(entry,match.score,match.endedAt)) {
   entry.highScore=match.score;
   entry.highScoreAt=match.endedAt;
  }
 }
 for (const row of legacy) {
  if (!roomInfo.has(row.room)) continue;
  const entry=roomFor(row.room);
  entry.games+=row.matches;
  entry.wins+=row.wins;
  entry.correct+=row.solved;
  entry.rounds+=row.rounds;
  entry.streak=Math.max(entry.streak,row.streak);
  entry.points+=row.points;
  if (row.highScore!==null&&row.highScoreAt!==null&&beatsRecord(entry,row.highScore,row.highScoreAt)) {
   entry.highScore=row.highScore;
   entry.highScoreAt=row.highScoreAt;
  }
 }
 return rooms;
}

function sumRooms(rooms:RoomResult[]):ModeStats {
 const total:ModeStats={games:0,wins:0,correct:0,rounds:0,streak:0,highScore:null,highScoreAt:null,highScoreRoom:null,
  averageScore:null,bestRoom:rooms.find(row=>row.correct>0)?.room??null};
 let points=0;
 for (const row of rooms) {
  total.games+=row.games;
  total.wins+=row.wins;
  total.correct+=row.correct;
  total.rounds+=row.rounds;
  total.streak=Math.max(total.streak,row.streak);
  points+=row.points;
  if (row.highScore!==null&&row.highScoreAt!==null&&beatsRecord(total,row.highScore,row.highScoreAt)) {
   total.highScore=row.highScore;
   total.highScoreAt=row.highScoreAt;
   total.highScoreRoom=row.room;
  }
 }
 if (total.games) total.averageScore=Math.round(points/total.games);
 return total;
}

function dailyParticipationTime(day:string|null|undefined) {
 const time=day?Date.parse(day+'T12:00:00Z'):NaN;
 return Number.isFinite(time)?time:Infinity;
}

function matchQuery(db:D1Database,player:string) {
 return db.prepare(`SELECT room,game,ended_at AS endedAt,rank,score,outcomes,0 AS current FROM badge_matches b WHERE player=?
   AND NOT EXISTS (SELECT 1 FROM match_history m WHERE m.player=b.player AND m.room=b.room AND m.game=b.game)
   UNION ALL SELECT room,game,ended_at AS endedAt,rank,score,${recapOutcomes} AS outcomes,1 AS current FROM match_history
   WHERE player=? ORDER BY endedAt,game`).bind(player,player);
}

// Once recaps became available, the same scores also appeared in personal_events.
function legacyQuery(db:D1Database,hash:string) {
 return db.prepare(`WITH legacy AS (
   SELECT room,kind,at,value,max(CASE WHEN kind='match_score' THEN value END) OVER (PARTITION BY room) AS best
   FROM personal_events WHERE player=? AND source='live' AND at<?
   AND kind IN ('match_score','victory','guess_correct','round_participation','streak'))
   SELECT room,sum(kind='match_score') AS matches,sum(kind='victory') AS wins,
   sum(CASE WHEN kind='match_score' THEN value ELSE 0 END) AS points,max(best) AS highScore,
   min(CASE WHEN kind='match_score' AND value=best THEN at END) AS highScoreAt,
   sum(kind='guess_correct') AS solved,sum(kind='round_participation') AS rounds,
   max(CASE WHEN kind='streak' THEN value ELSE 0 END) AS streak FROM legacy GROUP BY room`).bind(hash,archiveStart);
}

const roomBadgeIds=new Set<BadgeId>([...ROOM_BADGES,...QUIZ_BADGES,...CHRISTMAS_BADGES].map(b=>b.id));
// Only completed games before the change can keep an old mixed-room receipt active.
// A live solve or a later archive must still be able to earn the new reward.
const mixedChange=Date.parse('2026-12-14T20:31:00+01:00');
const previousTargets=[10,30,75,150,300] as const;
function roomBadgeState(stats:ReadonlyMap<string,RoomResult>,matches:MatchOutcome[],legacy:LegacyEvent[],receipts:BadgeReceipt[]){
 const scores=Object.fromEntries([...roomBadgeIds].map(id=>[id,stats.get(id)?.correct??0]));
 const beforeChange=new Map<string,number>();
 for(const {award} of receipts){
  const [room,step,revision]=award.split(':');
  if(!isMixedRoom(room)||revision)continue;
  // A past award proves at least the old target, even if a game was never archived.
  const floor=previousTargets[Number(step)-1]??0;
  scores[room]=Math.max(scores[room],floor);
  beforeChange.set(room,Math.max(floor,beforeChange.get(room)??0));
 }
 if(beforeChange.size){
  const past=roomStats(matches.filter(m=>beforeChange.has(m.room)&&m.endedAt<mixedChange));
  for(const [room,floor] of beforeChange){
   const correct=(past.get(room)?.correct??0)+(legacy.find(row=>row.room===room)?.solved??0);
   beforeChange.set(room,Math.max(floor,correct));
  }
 }
 return {scores,beforeChange,badgeHistory:badgeAwardHistory(receipts,beforeChange)};
}
function creditedTiers(history:BadgeAwardHistory) {
 return new Map([...history].map(([id,dates])=>[id,Math.max(...dates.keys())]));
}

async function currentMatch(db:D1Database,player:string,room:string,game:string) {
 if(!roomInfo.has(room))return;
 const row=await db.prepare(`SELECT json_extract(state,'$.deck') AS deck,json_extract(state,?) AS rounds
  FROM rooms WHERE id=? AND json_extract(state,'$.game')=?`)
  .bind('$.matchRounds."'+player+'"',room,game).first<{deck:string;rounds:string|null}>();
 if(!row?.rounds)return;
 return liveMatch(room,{game,deck:JSON.parse(row.deck),matchRounds:{[player]:JSON.parse(row.rounds)}},player,Date.now());
}

// The room list only needs personal counters. Never issue rewards or report a partial read as zero.
export async function roomBadgeProgress(db:D1Database,player?:string,room?:string,game?:string):Promise<BadgeProgress[]> {
 if(!player)return [...roomBadgeIds].map(id=>({id,value:0,tier:0}));
 const hash=await playerHash(player);
 const [matches,legacy,receipts,live]=await Promise.all([
  matchQuery(db,player).all<MatchOutcome>(),legacyQuery(db,hash).all<LegacyEvent>(),badgeReceipts(db,player),
  room&&game?currentMatch(db,player,room,game):undefined,
 ]);
 const allMatches=includeLive(matches.results,live);
 const stats=collectRooms(allMatches,legacy.results);
 const {scores,badgeHistory}=roomBadgeState(stats,matches.results,legacy.results,receipts);
 return badgeProgress(scores,creditedTiers(badgeHistory),thematicSolves(allMatches,QUESTIONS))
  .filter(b=>roomBadgeIds.has(b.id));
}

async function results(db:D1Database,target:Target,now:number,live?:MatchOutcome) {
 const player=target.player, hash=await playerHash(player), today=dailyDay(now);
 const queries=[
  matchQuery(db,player),
  db.prepare(`SELECT day,coalesce(min(nullif(started_at,0)),0) AS startedAt,min(solved_at) AS solvedAt FROM (
   SELECT day,started_at,solved_at FROM badge_days WHERE player=?
   UNION ALL SELECT day,started_at,solved_at FROM daily_players WHERE player=? AND (tries>0 OR started_at>0)
  ) GROUP BY day`).bind(player,player),
  db.prepare(`SELECT substr(id,7,10) AS day,delta AS reward FROM economy_ledger
   WHERE player=? AND currency='daily' AND id>='daily:' AND id<'daily;'
   AND delta IN (1,2,3,5) AND item IS NULL
   AND id='daily:'||substr(id,7,10)||':'||player ORDER BY id`).bind(player),
  legacyQuery(db,hash),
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
  db.prepare(`SELECT min(created_at) AS first,max(created_at>=? AND created_at<?) AS duringBeta,
    (SELECT count(*) FROM economy_ledger WHERE player=? AND id GLOB 'mission:*' AND delta>0) AS missions
   FROM economy_ledger WHERE player=? AND currency='room'
   AND (id GLOB 'round:*' OR id GLOB 'solo:*' OR id GLOB 'match:*')`).bind(ALPHA_END,BETA_END,player,player),
  // An import cannot change the date of an existing server-created daily record.
  db.prepare(`SELECT min(day) AS first,max(day>=? AND day<?) AS duringBeta FROM personal_daily
   WHERE player=? AND source='live' AND id=day||':'||?`).bind(dailyDay(ALPHA_END),dailyDay(BETA_END),hash,hash),
 ];
 const sections=['parties','défis','récompenses du Mot du jour','anciennes statistiques','participation aux manches','classements clos','récompenses des salons','anciens défis','Avent','collections du vestiaire','paliers acquis'];
 let incomplete=false;
 const sources=await Promise.allSettled([
  ...queries.map(query=>query.all().then(result=>result.results)),adventClaims(db,player),
  wardrobeBadgeCounts(db,player).then(counts=>[counts]),badgeReceipts(db,player),
 ]);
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
 const allMatches=includeLive(matches,live);
 const stats=collectRooms(allMatches,data[3] as LegacyEvent[]);
 const rooms=[...stats.values()].sort((a,b)=>b.correct-a.correct||a.room.localeCompare(b.room));
 const wordResults=rooms.filter(row=>!row.room.startsWith('quiz-'));
 const quizResults=rooms.filter(row=>row.room.startsWith('quiz-')&&(row.games||row.rounds||row.correct));
 const words=sumRooms(wordResults),quiz=sumRooms(quizResults);
 const quizRooms=quizResults.map(({room,games,wins,correct,rounds,streak,highScore})=>({room,games,wins,correct,rounds,streak,highScore}));
 const solvedDays=new Set(prizes.keys());
 const rounds=data[4][0] as ParticipationSummary<number>|undefined;
 const roomRewards=data[6][0] as (ParticipationSummary<number>&{missions:number})|undefined;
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
 const roomsSolved=ROOM_BADGES.filter(({id})=>(stats.get(id)?.correct??0)>0).map(({id})=>id);
 const roomsMastered=roomsSolved.filter(id=>(stats.get(id)?.correct??0)>=5);
 const first=Number.isFinite(firstPlayed)?firstPlayed:null;
 const [wardrobe]=data[9] as Awaited<ReturnType<typeof wardrobeBadgeCounts>>[];
 const {scores,beforeChange,badgeHistory}=roomBadgeState(stats,matches,data[3] as LegacyEvent[],data[10] as BadgeReceipt[]);
 const {badges,missingCostumes}=progressWithCostumes({
  ...scores,habitue:words.games,chasseur:words.correct,salons:roomsSolved.length,
  'sans-pause':words.streak,quiz:quiz.correct,'sans-faute':quiz.streak,'rendez-vous':daily.solved,
  'chaque-jour':daily.streak,podium:daily.podiums,'premiere-marche':daily.wins,avent:data[8].length,
  'vestiaire-noel':wardrobe?.christmasPurchases??0,'grand-vestiaire':wardrobe?.owned??0,
  'oeuf-365':daily.solved,
  missions:roomRewards?.missions??0,alpha:Number(first!==null&&first<ALPHA_END),beta:Number(playedInBeta),
  'j-etais-la-avant':Number(first!==null&&first<BADGES_LAUNCHED_AT),
 },creditedTiers(badgeHistory),wardrobe?.badgeCostumes??[],thematicSolves(allMatches,QUESTIONS));
 const recent=matches.filter(m=>m.current&&m.endedAt>=now-historyWindow).slice(-5).reverse().map(({room,endedAt,rank,score,outcomes})=>{
  const rounds=outcomes?outcomes.split(','):[];
  return {room,endedAt,rank,score,solved:rounds.filter(r=>r.split(':')[1]==='1').length,rounds:rounds.length};
 });
 return {words,quiz,quizRooms,daily,badges,badgeHistory,beforeChange,missingCostumes,matches:recent,first,roomsSolved,roomsMastered,...(incomplete?{incomplete:true}:{})};
}

type RoomBadgeCheck={
 awards:Awaited<ReturnType<typeof creditBadgeRewards>>;
 progress?:{round:number;badges:BadgeProgress[]};
};

export async function checkRoomBadges(db:D1Database,player:string,room:string,game:string,round?:number):Promise<RoomBadgeCheck>{
 const row=await db.prepare('SELECT state FROM rooms WHERE id=?').bind(room).first<{state:string}>();
 if(!row)return {awards:[]};
 const state=JSON.parse(row.state) as State;
 if(state.game!==game)return {awards:[]};
 const now=Date.now(),live=liveMatch(room,state,player,now);
 const played=state.matchRounds?.[player];
 const outcome=round!==undefined&&round===state.round?played?.[round]:undefined;
 const show=outcome&&(state.phase==='reveal'||(state.phase==='guess'&&(outcome.points>0||outcome.answered)));
 // A miss only asks for the current counter. Reward checks still run on solves and podiums.
 const checkAwards=show?outcome.points>0:!!(live||state.phase==='podium'&&played);
 if(!checkAwards&&!show)return {awards:[]};
 const data=await results(db,{player,profile:await lookup(db,player)},now,live);
 if(data.incomplete)return {awards:[]};
 const awards=checkAwards&&hasUnpaidBadge(data.badges,data.badgeHistory)
  ?await creditBadgeRewards(db,player,data.badges,now,data.badgeHistory):[];
 if(!show)return {awards};
 // Reuse this calculation on subsequent misses without exposing the deck or other players.
 const badges=data.badges.filter(b=>answerBadgeId(room,b.id)===b.id);
 return {awards,progress:{round:state.round,badges}};
}

// The inbox polls this entry point. Gameplay triggers invalidate the checkpoint and the new
// Paris date always prompts another check for rankings settled after midnight.
export async function refreshBadgeRewards(db:D1Database,player:string,now=Date.now()) {
 const checked=await db.prepare('SELECT checked_at AS time FROM badge_reward_checks WHERE player=?')
  .bind(player).first<{time:number}>();
 if(checked&&now-checked.time<900000&&dailyDay(checked.time)===dailyDay(now)) return;
 const target={player,profile:await lookup(db,player)};
 const data=await results(db,target,now);
 if(!data.incomplete) await creditBadgeRewards(db,player,data.badges,now,data.badgeHistory);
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
 const {first,badgeHistory,beforeChange,missingCostumes,...data}=await results(db,target,now);
 let awardHistory=badgeHistory;
 const badges=data.badges;
 if(own&&!data.incomplete&&(missingCostumes||hasUnpaidBadge(badges,badgeHistory))){
  try{
   await creditBadgeRewards(db,target.player,badges,now,badgeHistory);
   awardHistory=badgeAwardHistory(await badgeReceipts(db,target.player),beforeChange);
  }catch(error){showcaseError('récompenses',error);}
 }
 const badgeCount=profileBadgeCount(badges,awardHistory);
 const collector=badges.find(b=>b.id==='collection-ecussons');
 if(collector)collector.value=badgeCount;
 // Dates use the Paris calendar day, including on public profiles.
 const badgeDates:Showcase['badgeDates']=Object.fromEntries(badges.flatMap(({id,tier})=>{
  const dates=awardHistory.get(id);
  if(!dates||tier===0)return [];
  return [[id,Array.from({length:tier},(_,i)=>{
   const stamp=dates.get(i+1);
   return stamp===undefined?null:dailyDay(stamp);
  })]];
 }));
 const row=target.profile;
 if (own&&row&&first!==null&&(row.firstPlayed===null||first<row.firstPlayed)){
  await db.prepare('UPDATE player_showcases SET first_played=min(coalesce(first_played,?),?) WHERE player=?')
   .bind(first,first,target.player).run().catch(error=>showcaseError('date historique',error));
 }
 const pins:BadgeSlots=row?JSON.parse(row.pins):[];
 const settings:ShowcaseSettings={visibility:'public',history:true,
  pins:pins.map(id=>badges.some(b=>b.id===id&&(data.incomplete||b.tier>0))?id:null)};
 return {...data,...identity,own,slug:row?.slug??null,settings,badgeDates,
  badgeCount,
  badges:own?badges:badges.filter(b=>b.tier>0).map(b=>({...b,value:0})),
  roomsSolved:own?data.roomsSolved:undefined,roomsMastered:own?data.roomsMastered:undefined};
}

// Guests store their character locally. Mirror only an existing public identity,
// leaving the profile link, pinned badges and connected accounts untouched.
export async function updateGuestAppearance(db:D1Database,player:string,raw:unknown){
 const profile=parseProfile(JSON.stringify(raw??null));
 if(!profile?.name||!profile.avatar)return false;
 const avatar=await ownedAppearance(db,player,cleanAvatar(profile.avatar));
 const updated=await db.prepare(`UPDATE player_showcases SET name=?,avatar=?
  WHERE player=? AND NOT EXISTS (SELECT 1 FROM player_accounts WHERE player=?)
  RETURNING slug`).bind(profile.name,JSON.stringify(avatar),player,player).first();
 return !!updated;
}

export async function saveShowcase(db:D1Database,player:string,pins:BadgeSlots,fallback:unknown) {
 const target={player,profile:await lookup(db,player)};
 const current=await currentIdentity(db,target);
 const supplied=fallback as {name?:unknown;avatar?:unknown}|null;
 const identity=current??(typeof supplied?.name==='string'&&supplied.name.trim().length>0&&supplied.name.trim().length<=20
  ? {name:supplied.name.trim(),avatar:cleanAvatar(supplied.avatar)}:null);
 if (!identity) return null;
 const data=await results(db,target,Date.now());
 const savedPins:BadgeSlots=target.profile?JSON.parse(target.profile.pins):[];
 const badges=data.badges;
 if (pins.some(id=>id!==null&&!badges.some(b=>b.id===id&&(b.tier>0||(data.incomplete&&savedPins.includes(id)))))) return null;
 const avatar=await ownedAppearance(db,player,identity.avatar);
 const slug=target.profile?.slug??crypto.randomUUID().replaceAll('-','');
 await db.prepare(`INSERT INTO player_showcases(player,slug,visibility,history,pins,name,avatar,first_played) VALUES(?,?,'public',1,?,?,?,?)
  ON CONFLICT(player) DO UPDATE SET visibility=excluded.visibility,history=excluded.history,pins=excluded.pins,
   name=excluded.name,avatar=excluded.avatar,first_played=coalesce(min(player_showcases.first_played,excluded.first_played),player_showcases.first_played,excluded.first_played)`)
  .bind(player,slug,JSON.stringify(pins),identity.name,JSON.stringify(avatar),data.first).run();
 const settings:ShowcaseSettings={visibility:'public',history:true,pins};
 return {slug,settings,name:identity.name,avatar};
}
