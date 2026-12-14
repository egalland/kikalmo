import type {PersonalRecap, State} from './game';
import type {StatsMode} from './stats';

type ArchivedRound = PersonalRecap['rounds'][number] & {questionIndex:number};
export type HistoryMatch = {
 room:string;
 game:string;
 endedAt:number;
 rank:number|null;
 score:number;
 recap:PersonalRecap;
};

type ArchivedMatch = Omit<HistoryMatch,'recap'> & {recap:{rounds:ArchivedRound[]}};
type StoredMatch = Omit<HistoryMatch,'recap'> & {recap:string};
const columns = 'room, game, ended_at AS endedAt, rank, score, recap';
const retentionMs = 90 * 24 * 60 * 60 * 1000;
const pageSize = 10;

function readMatch(row:StoredMatch):ArchivedMatch {
 return {...row, recap:JSON.parse(row.recap)};
}

export function visibleMatch(match:ArchivedMatch):HistoryMatch {
 const rounds = match.recap.rounds.map(({round,prompt,solution,solved,points,elapsedMs})=>({
  round, prompt, solution, solved, points, elapsedMs,
 }));
 return {...match, recap:{rounds}};
}

export async function savedMatch(db:D1Database, player:string, room:string, game:string) {
 const row = await db.prepare(`SELECT ${columns} FROM match_history
  WHERE player=? AND room=? AND game=? AND ended_at>=?`)
  .bind(player, room, game, Date.now() - retentionMs).first<StoredMatch>();
 return row ? readMatch(row) : null;
}

export async function savedMatches(db:D1Database, player:string, requestedPage:number, mode:StatsMode='all') {
 const cutoff = Date.now() - retentionMs;
 // Apply the same mode filter before counting and paginating the player's archive.
 const modeFilter = mode==='quiz' ? " AND room LIKE 'quiz-%'" : mode==='words' ? " AND room NOT LIKE 'quiz-%'" : '';
 const source = 'FROM match_history WHERE player=? AND ended_at>=?' + modeFilter;
 const count = await db.prepare('SELECT count(*) AS total ' + source)
  .bind(player, cutoff).first<{total:number}>();
 const total = count?.total ?? 0;
 const pages = Math.max(1, Math.ceil(total / pageSize));
 const page = Math.min(Math.max(1, requestedPage), pages);
 const entries = await db.prepare(`SELECT ${columns} ${source}
  ORDER BY ended_at DESC, game DESC, room DESC LIMIT ? OFFSET ?`)
  .bind(player, cutoff, pageSize, (page - 1) * pageSize).all<StoredMatch>();
 return {page, pages, total, matches:entries.results.map(row=>visibleMatch(readMatch(row)))};
}

/** Build the archive from the podium snapshot before a skip or restart can replace the deck. */
export function archiveMatchStatements(
 db:D1Database, room:string, state:State, endedAt:number, revision:number, nonce:string,
 getRecap:(state:State, player:string)=>PersonalRecap|undefined,
) {
 const podium = [...state.players].sort((a,b)=>b.score - a.score || b.gain - a.gain);
 const standings = new Map(podium.map((player,index)=>[player.id, {rank:index+1, score:player.score}]));
 const records = [];
 for (const player of Object.keys(state.matchRounds ?? {})) {
  const recap = getRecap(state, player);
  if (!recap?.rounds.length) continue;
  const standing = standings.get(player);
  const rounds = recap.rounds.map(round=>({...round, questionIndex:state.deck[round.round - 1]}));
  records.push({
   player, rank:standing?.rank ?? null,
   score:standing?.score ?? rounds.reduce((total,round)=>total + round.points, 0),
   recap:{rounds},
  });
 }
 // One guarded insert for all participants. A losing room update cannot publish its snapshot.
 return [
  db.prepare(`INSERT INTO match_history(player,room,game,ended_at,rank,score,recap)
   SELECT json_extract(value,'$.player'), ?, ?, ?, json_extract(value,'$.rank'),
    json_extract(value,'$.score'), json_extract(value,'$.recap')
   FROM json_each(?) WHERE EXISTS (
    SELECT 1 FROM rooms WHERE id=? AND revision=? AND json_extract(state,'$.telemetryCommit')=?
   ) ON CONFLICT(player,room,game) DO NOTHING`)
   .bind(room, state.game, endedAt, JSON.stringify(records), room, revision, nonce),
  db.prepare('DELETE FROM match_history WHERE ended_at<?').bind(endedAt - retentionMs),
 ];
}
