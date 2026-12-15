import {moderationURI} from './moderation-modules.mjs';
import {identityURI} from './account-modules.mjs';
import {cosmeticsURI,economyURI,dailyBankURI,calendarURI} from './economy-modules.mjs';
import ts from 'typescript';
import {readFileSync,readdirSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
const compile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText;
const uri=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const profile=uri(compile(readFileSync('lib/profile.ts','utf8')));
globalThis.gameFixtures={
 bank:JSON.parse(readFileSync('lib/question-bank.json','utf8')),
 clues:JSON.parse(readFileSync('lib/question-clues.json','utf8')),
 sources:JSON.parse(readFileSync('lib/question-clue-sources.json','utf8')),
};
const game=uri(compile(readFileSync('lib/game.ts','utf8').replace("import questionBank from './question-catalogue';",'const questionBank=globalThis.gameFixtures.bank;').replace("import questionClues from './question-clues.json';",'const questionClues=globalThis.gameFixtures.clues;').replace("import clueSources from './question-clue-sources.json';",'const clueSources=globalThis.gameFixtures.sources;'))),themes=uri(compile(readFileSync('lib/themes.ts','utf8')));
const analytics=uri(compile(readFileSync('lib/analytics.ts','utf8').replace("'./game'",JSON.stringify(game))));
const sql=new DatabaseSync(':memory:');for(const f of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())sql.exec(readFileSync('drizzle/'+f,'utf8'));
let batchTail=Promise.resolve();
globalThis.__testDB={batch(statements){const task=batchTail.then(async()=>{sql.exec('BEGIN');try{const result=[];for(const s of statements)result.push(await s.run());sql.exec('COMMIT');return result;}catch(e){sql.exec('ROLLBACK');throw e;}});batchTail=task.catch(()=>{});return task;},prepare(query){let values=[];return {bind(...v){values=v;return this},async first(){return sql.prepare(query).get(...values)||null},async all(){return {results:sql.prepare(query).all(...values)}},async run(){const r=sql.prepare(query).run(...values);return {meta:{changes:Number(r.changes)}}}}}};
const historyURI=uri(compile(readFileSync('lib/match-history.ts','utf8')));
let source=readFileSync('app/api/game/route.ts','utf8').replace("'../../../lib/cosmetics'",JSON.stringify(cosmeticsURI)).replace("'../../../lib/request-guards'",JSON.stringify(uri(compile(readFileSync('lib/request-guards.ts','utf8'))))).replace("'../../../lib/match-history'",JSON.stringify(historyURI)).replaceAll("'../../../lib/account-identity'",JSON.stringify(identityURI)).replaceAll("'./account-identity'",JSON.stringify(identityURI)).replace("'../../../lib/economy'",JSON.stringify(economyURI)).replace("'../../../lib/daily-bank'",JSON.stringify(dailyBankURI)).replaceAll("'../../../lib/moderation'",JSON.stringify(moderationURI)).replaceAll("'../../../../lib/moderation'",JSON.stringify(moderationURI)).replace("import {env} from 'cloudflare:workers';",'const env={DB:globalThis.__testDB};').replace("'../../../lib/analytics'",JSON.stringify(analytics)).replace("'../../../lib/game'",JSON.stringify(game)).replace("'../../../lib/themes'",JSON.stringify(themes)).replace("'../../../lib/profile'",JSON.stringify(profile));
const {POST,GET}=await import(uri(compile(source)));
// Start inside the retention window enforced by SQLite’s real clock.
let now=Date.now();Date.now=()=>now;
async function post(action,cookie='',extra={}){const r=await POST(new Request('https://test.local/api/game',{method:'POST',headers:{'Content-Type':'application/json',Origin:'https://test.local',Cookie:cookie+'; kk_consent=v1-yes'},body:JSON.stringify({action,room:'cinema',...extra})}));return {status:r.status,body:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]||cookie}}

const gameURL='https://test.local/api/game';
const gameHeaders={Origin:'https://test.local','Content-Type':'application/json'};
assert.equal((await POST(new Request(gameURL,{method:'POST',body:'{}'}))).status,403);
assert.equal((await POST(new Request(gameURL,{method:'POST',headers:{Origin:gameHeaders.Origin},body:'{}'}))).status,415);
assert.equal((await POST(new Request(gameURL,{method:'POST',headers:gameHeaders,body:'null'}))).status,400);
assert.equal((await POST(new Request(gameURL,{method:'POST',headers:gameHeaders,body:JSON.stringify({name:'é'.repeat(4500)})}))).status,413);
let a=await post('join','',{name:'Alice'}),b=await post('join','',{name:'Bob'});assert.equal(a.status,200);assert.equal(a.body.phase,'countdown');assert.ok(a.cookie.startsWith('sv_player='));assert.equal(b.body.players.length,2);
const profileRow=sql.prepare('SELECT slug,visibility,history,name FROM player_showcases WHERE player=?');
const aliceId=a.cookie.slice('sv_player='.length);
const aliceSlug=profileRow.get(aliceId).slug;
assert.match(aliceSlug,/^[a-f0-9]{32}$/);
assert.equal(profileRow.get(aliceId).visibility,'public');
assert.equal(profileRow.get(aliceId).history,1);
now+=10000;let snap=(await post('sync',a.cookie)).body;assert.equal(snap.phase,'guess');assert.equal(snap.question.answer,undefined);
const {QUESTIONS}=await import(game);const state=JSON.parse(sql.prepare('SELECT state FROM rooms WHERE id=?').get('cinema').state);const answer=QUESTIONS[state.deck[0]].answer;
now+=1000;const guesses=await Promise.all([post('answer',a.cookie,{answer,game:snap.game,round:1}),post('answer',a.cookie,{answer,game:snap.game,round:1}),post('answer',b.cookie,{answer,game:snap.game,round:1})]);assert.ok(guesses.every(g=>g.status===200));snap=(await post('sync',a.cookie)).body;assert.equal(snap.phase,'reveal');assert.equal(snap.players.find(p=>p.id==='me').score,964);assert.equal(snap.question.answer,answer);assert.deepEqual(snap.players.map(p=>p.solveRank).sort(),[1,2],'Concurrent submissions must award exactly one first place');
assert.equal(sql.prepare("SELECT count(*) n FROM economy_ledger WHERE currency='room'").get().n,1,'Concurrent correct answers credit one round winner exactly once');
const forged=await post('profile',a.cookie,{name:'Alice',avatar:{cosmetic:24}});assert.equal(forged.body.players.find(p=>p.id==='me').avatar.cosmetic,undefined,'Unowned cosmetics cannot be equipped by a forged request');
const avatar={shape:4,hair:7,eyes:2,nose:6,mouth:5,accessory:1,outfit:4,color:'#c8b9ff'};
const edited=await post('profile',a.cookie,{name:'KiwiCosmique',avatar});assert.equal(edited.status,200);const editedMe=edited.body.players.find(p=>p.id==='me');assert.equal(editedMe.score,964);assert.equal(editedMe.name,'KiwiCosmique');assert.deepEqual(editedMe.avatar,avatar);
assert.equal(profileRow.get(aliceId).slug,aliceSlug);
assert.equal(profileRow.get(aliceId).name,'KiwiCosmique');
const otherView=(await post('sync',b.cookie)).body;assert.equal(otherView.players.find(p=>p.name==='KiwiCosmique').avatar.color,'#c8b9ff');assert.equal(otherView.players.find(p=>p.name==='KiwiCosmique').avatar.nose,6,'Custom nose propagates to remote players');
const blank=await post('profile',a.cookie,{name:'   ',avatar});assert.equal(blank.status,400);
const refresh=await post('join',a.cookie,{name:'KiwiCosmique',avatar});assert.deepEqual(refresh.body.players.find(p=>p.id==='me').avatar,avatar);assert.equal(refresh.body.players.find(p=>p.id==='me').score,964);
await post('leave',a.cookie);const empty=await post('leave',b.cookie);assert.equal(empty.body.phase,'reveal');assert.equal(empty.body.players.length,0);assert.equal(empty.body.vacancy,undefined);
const list=await GET(new Request(gameURL));assert.equal((await list.json()).rooms.find(r=>r.id==='cinema').count,0);
now+=100000;const restart=await post('join',a.cookie,{name:'Alice'});assert.equal(restart.body.phase,'countdown');assert.equal(restart.body.players.find(p=>p.id==='me').score,0);
// Chat visibility is enforced by the server, survives DB reloads and keeps late joiners out.
const third=await post('join','',{name:'Carol'});now+=10000;const start=(await post('sync',a.cookie)).body;
const stored=JSON.parse(sql.prepare('SELECT state FROM rooms WHERE id=?').get('cinema').state);
const target=QUESTIONS[stored.deck[0]].answer;
await post('answer',a.cookie,{answer:target,game:start.game,round:start.round});
const sent=await post('chat',a.cookie,{message:'secret-answer '+target,game:start.game,round:start.round});assert.equal(sent.body.result,'sent');
const outsider=await post('sync',third.cookie);assert.ok(!JSON.stringify(outsider.body).includes('secret-answer'));
const winner=await post('sync',a.cookie);assert.ok(JSON.stringify(winner.body).includes('secret-answer'));
const rejected=await post('chat',third.cookie,{message:'public shortcut',game:start.game,round:start.round});assert.equal(rejected.body.result,'wait');
const stale=await post('chat',a.cookie,{message:'stale',game:start.game,round:99});assert.equal(stale.status,409);
const emote=await post('emote',third.cookie,{message:'🔥',game:start.game,round:start.round});assert.equal(emote.body.result,'sent');
const observed=(await post('sync',a.cookie)).body;assert.ok(observed.players.some(p=>p.reaction?.text==='🔥'));assert.ok(!observed.messages.some(m=>m.kind==='emote'));
console.log('Passed: SQLite persistence, separate sessions, concurrent guesses, CAS scoring, early reveal, refresh recovery, leave, idle rooms and restart; profile edits preserve score and propagate avatar, blank names refused.');

// Each newly listed room creates durable state and serves its own deck.
for(const room of ['videogames','series','food','music','characters','expressions','objects','myths']){
 const joined=await post('join','',{room,name:'Test salon'});assert.equal(joined.status,200,room);now+=10000;
 const playing=await post('sync',joined.cookie,{room});assert.equal(playing.body.phase,'guess',room);assert.equal(playing.body.question.theme,room);assert.equal(playing.body.question.answer,undefined);
 await post('leave',joined.cookie,{room});
}
console.log('Passed: all eight new room IDs persist independently and serve the correct category.');

// Private analytics: exact counts despite duplicate/concurrent answer requests.
const allEvents=()=>sql.prepare('SELECT events FROM analytics_commits').all().flatMap(r=>JSON.parse(r.events));
const correct=allEvents().filter(e=>e.kind==='guess_correct');
assert.equal(correct.length,3,'Two concurrent solvers, plus Alice in the next match');
assert.equal(allEvents().filter(e=>e.kind==='first_solve_ms').length,2);
assert.equal(allEvents().filter(e=>e.kind==='round_completed').length,1);
assert.equal(sql.prepare("SELECT count FROM analytics_daily WHERE room='cinema' AND metric='guess_correct'").get().count,3);
assert.ok(sql.prepare('SELECT * FROM analytics_player_days').all().length>=3);
assert.ok(allEvents().every(e=>!e.player||/^[a-f0-9]{64}$/.test(e.player)));
assert.ok(!JSON.stringify(allEvents()).includes('secret-answer'));
assert.ok(!JSON.stringify(observed).includes('tracking'));
assert.ok(!JSON.stringify(observed).includes('telemetryCommit'));
const {calendar,telemetryStatements,collector}=await import(analytics);
assert.equal(calendar(Date.parse('2026-10-17T22:30:00Z')).day,'2026-10-18');
assert.equal(calendar(Date.parse('2026-12-17T22:30:00Z')).day,'2026-12-17');
// A deliberately stale CAS cannot leave an analytics event or a session behind.
const c=collector('cinema',now);c.events.push({kind:'must_not_exist',at:now});
await globalThis.__testDB.batch([
 globalThis.__testDB.prepare('UPDATE rooms SET revision=revision+1 WHERE id=? AND revision=?').bind('cinema',-1),
 ...telemetryStatements(globalThis.__testDB,c,{players:[]},99999,'wrong','',0)
]);
assert.ok(!allEvents().some(e=>e.kind==='must_not_exist'));
assert.ok(sql.prepare('SELECT count(*) AS n FROM analytics_sessions WHERE ended IS NOT NULL').get().n>0);
console.log('Passed: atomic analytics, duplicate answers, private pseudonyms, daily totals, sessions and Paris day/DST boundaries.');

// A complete ten-word match reaches the podium once, including streaks and durations.
let solo=await post('join','',{room:'animals',name:'Solo'});
for(let round=1;round<=10;round++){
 now+=round===1?10000:5000;
 const started=await post('sync',solo.cookie,{room:'animals'});
 assert.equal(started.body.round,round);
 const stored=JSON.parse(sql.prepare("SELECT state FROM rooms WHERE id='animals'").get().state);
 now+=1000;
 const solved=await post('answer',solo.cookie,{room:'animals',game:stored.game,round,answer:QUESTIONS[stored.deck[round-1]].answer});
 assert.equal(solved.body.result,'correct');assert.equal(solved.body.phase,'reveal');
}
now+=5000;const podium=await post('sync',solo.cookie,{room:'animals'});assert.equal(podium.body.phase,'podium');
await post('sync',solo.cookie,{room:'animals'});
const animalEvents=sql.prepare("SELECT events FROM analytics_commits WHERE room='animals'").all().flatMap(r=>JSON.parse(r.events));
assert.equal(animalEvents.filter(e=>e.kind==='round_started').length,10);
assert.equal(animalEvents.filter(e=>e.kind==='round_completed').length,10);
assert.equal(animalEvents.filter(e=>e.kind==='match_completed').length,1);
assert.equal(animalEvents.filter(e=>e.kind==='victory').length,1);
assert.equal(Math.max(...animalEvents.filter(e=>e.kind==='streak').map(e=>e.value)),10);
assert.equal(animalEvents.filter(e=>e.kind==='match_duration_ms').length,1);
// Export/report reproduces the actual accepted metrics rather than UI snapshots.
const {report}=await import('../scripts/analytics-report.mjs');
const tables=['analytics_commits','analytics_daily','analytics_player_days','analytics_players','analytics_sessions'];
const exported=Object.fromEntries(tables.map(t=>[t,sql.prepare('SELECT * FROM '+t).all()]));
const stats=report(exported,'0000-00-00','9999-99-99','animals');
assert.equal(stats.counts.match_completed,1);assert.equal(stats.counts.guess_correct,10);
assert.equal(stats.solveMs.median,1000);assert.equal(stats.uniquePlayers,1);
assert.ok(stats.sessionActiveMs.max>0);
// Timeout is inferred from presence and finalized when the room is touched again.
now+=13000;await post('join','',{room:'animals',name:'Next'});
assert.ok(sql.prepare("SELECT * FROM analytics_sessions WHERE room='animals' AND reason='timeout'").all().length);
console.log('Passed: complete match, ten rounds, winner, streak, durations, report export and expired session.');

// A solo player can leave to the menu and recover the same word, score and clock.
let grace=await post('join','',{room:'food',name:'Retour'});
now+=10000;grace=await post('sync',grace.cookie,{room:'food'});
const graceGame=grace.body.game;
now+=2000;
const beforeLeave=await post('sync',grace.cookie,{room:'food'});
const deadline=beforeLeave.body.deadline;
const words=beforeLeave.body.question.masked;
const abandonedBefore=allEvents().filter(e=>e.kind==='match_abandoned').length;
await post('leave',grace.cookie,{room:'food'});
let listing=await GET(new Request(gameURL));assert.equal((await listing.json()).rooms.find(r=>r.id==='food').resumable,true);
now+=9999;
const recovered=await post('join',grace.cookie,{room:'food',name:'Retour'});
assert.equal(recovered.body.game,graceGame);assert.equal(recovered.body.round,1);
assert.equal(recovered.body.question.masked,words);assert.equal(recovered.body.deadline,deadline+9999);
assert.equal(allEvents().filter(e=>e.kind==='match_abandoned').length,abandonedBefore);
assert.equal(allEvents().filter(e=>e.kind==='match_started'&&e.game===graceGame).length,1);
assert.ok(!JSON.stringify(recovered.body).includes('vacancy'));
// Resume a solved player's score and reveal state, not just the word.
const gstate=JSON.parse(sql.prepare("SELECT state FROM rooms WHERE id='food'").get().state);
now+=1000;const won=await post('answer',grace.cookie,{room:'food',game:graceGame,round:1,answer:QUESTIONS[gstate.deck[0]].answer});
await post('leave',grace.cookie,{room:'food'});now+=1000;
const scoreRecovered=await post('join',grace.cookie,{room:'food',name:'Retour'});
assert.equal(scoreRecovered.body.players[0].score,won.body.players[0].score);
assert.equal(scoreRecovered.body.players[0].solved,true);assert.equal(scoreRecovered.body.phase,'reveal');
// Exactly ten seconds is the expiry boundary, including repeated leave requests.
await post('leave',grace.cookie,{room:'food'});now+=5000;
await post('leave',grace.cookie,{room:'food'});now+=5000;
listing=await GET(new Request(gameURL));assert.equal((await listing.json()).rooms.find(r=>r.id==='food').resumable,false);
const replacement=await post('join',grace.cookie,{room:'food',name:'Retour'});
assert.notEqual(replacement.body.game,graceGame);assert.equal(replacement.body.phase,'countdown');
assert.equal(replacement.body.players[0].score,0);
assert.equal(allEvents().filter(e=>e.kind==='match_abandoned'&&e.game===graceGame).length,1);
console.log('Passed: solo room grace, 9.999s recovery, paused timer, score restoration, no duplicate matches, private state and 10s expiry.');

// Reward rules run independently of optional analytics and persist across real API retries.
async function rewardPost(action,cookie='',extra={}){
 const response=await POST(new Request('https://test.local/api/game',{method:'POST',headers:{'Content-Type':'application/json',Origin:'https://test.local',Cookie:cookie+'; kk_consent=v1-no'},body:JSON.stringify({action,room:'general',...extra})}));
 const body=await response.json();assert.equal(response.status,200,JSON.stringify(body));
 return {body,cookie:response.headers.get('set-cookie')?.split(';')[0]||cookie};
}
sql.prepare("DELETE FROM rooms WHERE id IN ('general','food')").run();
const racers=[];for(const name of ['First','Participant','Idle','Leaves'])racers.push(await rewardPost('join','',{name}));
let activeRacers=[...racers];now+=10000;
async function pulseRacers(){return Promise.all(activeRacers.map(p=>rewardPost('sync',p.cookie)));}
let rewardSnapshot=(await pulseRacers())[0].body;const rewardGame=rewardSnapshot.game;
for(let round=1;round<=10;round++){
 assert.equal(rewardSnapshot.round,round);assert.equal(rewardSnapshot.phase,'guess');
 if(round===7){const late=await rewardPost('join','',{name:'Late'});racers.push(late);activeRacers.push(late);}
 const stored=JSON.parse(sql.prepare("SELECT state FROM rooms WHERE id='general'").get().state),answer=QUESTIONS[stored.deck[round-1]].answer;
 if(round<=5)await rewardPost('answer',racers[1].cookie,{answer:'Definitely incorrect xyz',game:rewardGame,round});
 await Promise.all([rewardPost('answer',racers[0].cookie,{answer,game:rewardGame,round}),rewardPost('answer',racers[0].cookie,{answer,game:rewardGame,round})]);
 if(round<=5)await rewardPost('answer',racers[1].cookie,{answer,game:rewardGame,round});
 if(round===2)await rewardPost('answer',racers[2].cookie,{answer:'   ',game:rewardGame,round});
 if(round<=5)await rewardPost('answer',racers[3].cookie,{answer:'Definitely incorrect xyz',game:rewardGame,round});
 if(round>=7)await rewardPost('answer',racers[4].cookie,{answer,game:rewardGame,round});
 if(round===4){await rewardPost('leave',racers[1].cookie);await rewardPost('join',racers[1].cookie,{name:'Participant'});const duplicate=await rewardPost('answer',racers[1].cookie,{answer,game:rewardGame,round});assert.equal(duplicate.body.roomCoinProgress.attemptedRounds,4,'Reconnect and repeat cannot count the same round twice');}
 for(const ms of [9000,9000,7000]){now+=ms;rewardSnapshot=(await pulseRacers())[0].body;}
 assert.equal(rewardSnapshot.phase,'reveal');
 if(round===5){await rewardPost('leave',racers[3].cookie);activeRacers=activeRacers.filter(p=>p!==racers[3]);}
 now+=5000;rewardSnapshot=(await pulseRacers())[0].body;
}
assert.equal(rewardSnapshot.phase,'podium');assert.equal(rewardSnapshot.coinProgress,undefined,'Private reward identities never leave the server');
const idOf=p=>p.cookie.split('=')[1],earned=p=>sql.prepare("SELECT coalesce(sum(delta),0) AS n FROM economy_ledger WHERE player=? AND currency='room' AND id NOT GLOB 'mission:*'").get(idOf(p)).n;
assert.deepEqual(racers.map(earned),[13,3,0,0,0],'First places plus completion, real attempts required, late and departed players excluded');
assert.equal((await rewardPost('sync',racers[1].cookie)).body.roomCoinProgress.attemptedRounds,5,'Exactly five attempted rounds qualify');
assert.equal(rewardSnapshot.roomCoinProgress.completionEarned,3);assert.equal(rewardSnapshot.roomCoinProgress.earned,13);
for(let i=0;i<3;i++)await pulseRacers();assert.deepEqual(racers.map(earned),[13,3,0,0,0],'Concurrent finish and repeated sync cannot repeat the payout');
const lateReturn=await rewardPost('join',racers[3].cookie,{name:'Leaves'});assert.equal(lateReturn.body.roomCoinProgress.completionEarned,0,'Returning after the match ends cannot show or award a completion bonus');assert.equal(earned(racers[3]),0);
// A solo player earns one coin per three different solved rounds, capped at three, plus completion.
const soloReward=await rewardPost('join','',{room:'food',name:'Solo'});now+=10000;let soloSnapshot=(await rewardPost('sync',soloReward.cookie,{room:'food'})).body;
for(let round=1;round<=10;round++){
 const stored=JSON.parse(sql.prepare("SELECT state FROM rooms WHERE id='food'").get().state),answer=QUESTIONS[stored.deck[round-1]].answer;
 const responses=await Promise.all([rewardPost('answer',soloReward.cookie,{room:'food',answer,game:soloSnapshot.game,round}),rewardPost('answer',soloReward.cookie,{room:'food',answer,game:soloSnapshot.game,round})]);
 assert.equal(responses.reduce((n,r)=>n+r.body.roomCoinsEarned,0),round%3===0?1:0);
 if(round===3){await rewardPost('leave',soloReward.cookie,{room:'food'});await rewardPost('join',soloReward.cookie,{room:'food',name:'Solo'});assert.equal(earned(soloReward),1);}
 now+=5000;soloSnapshot=(await rewardPost('sync',soloReward.cookie,{room:'food'})).body;
}
assert.equal(sql.prepare("SELECT words FROM weekly_progress WHERE player=?").get(idOf(soloReward)).words,10);
assert.equal(sql.prepare("SELECT sum(delta) n FROM economy_ledger WHERE player=? AND id GLOB 'mission:*'").get(idOf(soloReward)).n,8);
assert.equal(soloSnapshot.phase,'podium');assert.equal(earned(soloReward),6);assert.equal(soloSnapshot.roomCoinProgress.earned,6);
assert.equal(sql.prepare("SELECT count(*) n FROM economy_ledger WHERE player=? AND id LIKE 'solo:%'").get(idOf(soloReward)).n,3);
console.log('Passed coin API: +3 completion after 5 distinct attempted rounds, +1 multiplayer first, solo 3/6/9 thresholds, 13/6 maximums, no AFK/late/left bonus, no duplicate reconnect/concurrent credit, no analytics dependency and private match progress.');

// Majority skip is authoritative and uses the same CAS as game state updates.
const voteRoom='objects',votePost=(action,cookie,extra={})=>post(action,cookie,{room:voteRoom,...extra});
const voters=[];for(const name of ['Vote A','Vote B','Vote C','Vote D'])voters.push(await votePost('join','',{name}));
function setPodium(){const row=sql.prepare('SELECT state FROM rooms WHERE id=?').get(voteRoom),state=JSON.parse(row.state);state.phase='podium';state.round=10;state.game=crypto.randomUUID();state.deadline=now+60000;state.skipVotes=[];state.players.forEach(p=>p.seen=now);sql.prepare('UPDATE rooms SET state=?,revision=revision+1 WHERE id=?').run(JSON.stringify(state),voteRoom);return {game:state.game,round:10};}
let match=setPodium();
let vote=await votePost('skip',voters[0].cookie,{...match,skipVotes:voters.map(idOf)});assert.equal(vote.status,200);assert.deepEqual(vote.body.skipVote,{votes:1,required:3,total:4,voted:true});assert.equal(vote.body.skipVotes,undefined,'Raw voter identities never reach the client');
assert.equal((await votePost('skip',voters[0].cookie,match)).body.skipVote.votes,1,'Duplicate vote is idempotent');
assert.equal((await votePost('skip',voters[1].cookie,{...match,game:'old-match'})).status,409,'Stale votes refused');
assert.equal((await votePost('skip','',match)).status,409,'Non-members cannot vote');
assert.equal((await votePost('skip',voters[1].cookie,match)).body.phase,'podium','Two out of four is not a strict majority');
const lastVotes=await Promise.all([votePost('skip',voters[2].cookie,match),votePost('skip',voters[2].cookie,match)]);assert.ok(lastVotes.some(r=>r.status===200));let restarted=(await votePost('sync',voters[0].cookie)).body;assert.equal(restarted.phase,'countdown');assert.notEqual(restarted.game,match.game);assert.equal(restarted.skipVote,undefined);assert.equal(restarted.round,0);const nextGame=restarted.game;assert.equal((await votePost('skip',voters[3].cookie,match)).status,409);assert.equal((await votePost('sync',voters[0].cookie)).body.game,nextGame,'Concurrent or delayed votes cannot start a second match');
match=setPodium();await votePost('skip',voters[0].cookie,match);await votePost('leave',voters[0].cookie);assert.equal((await votePost('sync',voters[1].cookie)).body.skipVote.votes,0,'Departed player vote removed');
await votePost('skip',voters[1].cookie,match);await votePost('leave',voters[2].cookie);const sole=await votePost('leave',voters[3].cookie);assert.equal(sole.body.phase,'countdown','Departure recalculates strict majority and starts for the remaining solo voter');
const soloMatch=setPodium();const soloVote=await votePost('skip',voters[1].cookie,soloMatch);assert.equal(soloVote.body.phase,'countdown','Solo needs exactly one vote');
console.log('Passed majority skip API: membership, stale match guard, strict majority, duplicate/concurrent votes, private voter IDs, departure recalculation, solo and vote reset on new match.');

// Quiz rooms share authenticated identities, CAS transactions and the wallet ledger.
const quizRoom='quiz-general-qcm';
let qa=await post('join','',{room:quizRoom,name:'Quiz Alice'}),qb=await post('join','',{room:quizRoom,name:'Quiz Bob'});
assert.equal(qa.status,200);assert.equal(qb.body.players.length,2);
let quizSnapshot=qa.body, expectedQuizScore=0;
now+=10000;
for(let round=1;round<=10;round++){
 quizSnapshot=(await post('sync',qa.cookie,{room:quizRoom})).body;
 await post('sync',qb.cookie,{room:quizRoom});
 assert.equal(quizSnapshot.phase,'guess');assert.equal(quizSnapshot.round,round);
 assert.equal(quizSnapshot.question.quiz.type,'qcm');assert.equal(quizSnapshot.question.quiz.options.length,4);
 assert.equal(quizSnapshot.question.quiz.answer,undefined);assert.equal(quizSnapshot.question.quiz.explain,undefined);const duration=quizSnapshot.question.quiz.audio?25000:(quizSnapshot.question.quiz.image||quizSnapshot.question.quiz.poster)?20000:15000;
 assert.equal(quizSnapshot.roundDurationMs,duration);assert.equal(quizSnapshot.deadline-quizSnapshot.serverNow,duration);
 const saved=JSON.parse(sql.prepare('SELECT state FROM rooms WHERE id=?').get(quizRoom).state),question=QUESTIONS[saved.deck[round-1]];
 now+=1000;
 const payload={room:quizRoom,game:saved.game,round,answer:question.answer};
 const corrects=await Promise.all([post('answer',qa.cookie,payload),post('answer',qa.cookie,payload)]);
 assert.equal(corrects[0].body.phase,'guess');const expectedGain=Math.round(1000-900*1000/duration);expectedQuizScore+=expectedGain;assert.equal(corrects[0].body.players.find(p=>p.id==='me').gain,expectedGain);
 const wrong=question.quiz.options.find(option=>option!==question.answer);
 const wrongResult=await post('answer',qb.cookie,{...payload,answer:wrong});
 assert.equal(wrongResult.body.phase,'reveal','All choices submitted triggers reveal even with a wrong choice');
 assert.equal(wrongResult.body.players.find(p=>p.id==='me').solved,false);
 assert.equal(wrongResult.body.players.find(p=>p.id==='me').answered,true);
 assert.equal(wrongResult.body.question.answer,question.answer);
 assert.equal((await post('answer',qb.cookie,payload)).body.result,'wait','A choice cannot be changed');
 now+=5000;
 await post('sync',qb.cookie,{room:quizRoom});
}
const quizFinal=(await post('sync',qa.cookie,{room:quizRoom})).body;
assert.equal(quizFinal.phase,'podium');assert.equal(quizFinal.players.find(p=>p.id==='me').score,expectedQuizScore);
assert.equal(quizFinal.roomCoinProgress.earned,13);
assert.equal((await post('sync',qb.cookie,{room:quizRoom})).body.roomCoinProgress.earned,3);
const ledger=sql.prepare('SELECT SUM(delta) total FROM economy_ledger WHERE id LIKE ?').get('%:'+quizFinal.game+':%');
assert.equal(ledger.total,16,'Wallet receives exactly ten first-place coins and two completion bonuses');
assert.ok((await GET(new Request(gameURL))).status===200);
console.log('Passed quiz API: real two-player room, ten shared rounds, hidden solutions, locked choices, early reveal, concurrent duplicate answers, same wallet coins and completion rewards.');

// A finished match belongs to each participant from the podium commit onward, even after they leave.
const archiveRoute = await import(uri(compile(readFileSync('app/api/history/route.ts','utf8')
 .replace("import {env} from 'cloudflare:workers';", 'const env={DB:globalThis.__testDB};')
 .replace("'../../../lib/account-identity'",JSON.stringify(identityURI))
 .replace("'../../../lib/admin-auth'",JSON.stringify(uri(compile(readFileSync('lib/admin-auth.ts','utf8')))))
 .replace("'../../../lib/match-history'",JSON.stringify(historyURI)))));
async function history(cookie='', query='') {
 const response = await archiveRoute.GET(new Request('https://test.local/api/history'+query, {headers:{cookie}}));
 assert.equal(response.headers.get('Cache-Control'),'private, no-store');
 return {status:response.status, data:await response.json()};
}
const participantHistory = await history(racers[0].cookie);
assert.equal(participantHistory.data.total,1);
const participantMatch = participantHistory.data.matches[0];
assert.equal(participantMatch.game,rewardGame);
assert.equal(participantMatch.rank,1);
assert.equal(participantMatch.recap.rounds.length,10);
assert.equal(participantMatch.score,participantMatch.recap.rounds.reduce((total,r)=>total+r.points,0));
assert.ok(participantMatch.recap.rounds.every(r=>!('questionIndex' in r)));
const storedRounds=JSON.parse(sql.prepare('SELECT recap FROM match_history WHERE player=? AND game=?')
 .get(idOf(racers[0]),rewardGame).recap).rounds;
assert.ok(storedRounds.every(r=>Number.isInteger(r.questionIndex) && r.solution===QUESTIONS[r.questionIndex].answer));
const leftMatch = (await history(racers[3].cookie)).data.matches[0];
assert.equal(leftMatch.rank,null);
assert.deepEqual(leftMatch.recap.rounds.map(r=>r.round),[1,2,3,4,5]);
assert.equal(leftMatch.recap.rounds.every(r=>!r.solved),true);
assert.equal((await history(racers[4].cookie)).data.matches[0].recap.rounds[0].round,7);
assert.equal((await history(racers[2].cookie,'?room=general&game='+rewardGame)).data.match.score,0);
const foreignMatch = await history(solo.cookie,'?room=general&game='+rewardGame+'&player='+idOf(racers[0]));
assert.equal(foreignMatch.status,404);
assert.deepEqual((await history()).data,{page:1,pages:1,total:0,matches:[]});
assert.equal((await history(solo.cookie,'?room=animals')).status,400);
assert.equal(JSON.stringify(participantHistory.data).includes(idOf(racers[0])),false);

const owner = idOf(racers[0]);
const insertHistory = sql.prepare('INSERT INTO match_history(player,room,game,ended_at,score,recap) VALUES(?,?,?,?,0,?)');
for(let n=0;n<10;n++)insertHistory.run(owner,'food','fixture-'+n,now-1000+n,'{"rounds":[]}');
const cutoff = now-90*86400000;
insertHistory.run(owner,'food','expired',cutoff-1,'{"rounds":[]}');
const newest = (await history(racers[0].cookie,'?page=-1')).data;
assert.deepEqual([newest.total,newest.page,newest.pages,newest.matches.length],[11,1,2,10]);
assert.equal(newest.matches[0].game,'fixture-9');
assert.deepEqual((await history(racers[0].cookie,'?page=999')).data.matches.map(m=>m.game),[rewardGame]);
assert.equal((await history(racers[0].cookie,'?room=food&game=expired')).status,404);
insertHistory.run(owner,'quiz-food','quiz-fixture',now,'{"rounds":[]}');
insertHistory.run(owner,'quiz-noel','quiz-expired',cutoff-1,'{"rounds":[]}');
const quizOnly = (await history(racers[0].cookie,'?mode=quiz&page=2')).data;
assert.deepEqual([quizOnly.total,quizOnly.pages,quizOnly.page],[1,1,1]);
assert.deepEqual(quizOnly.matches.map(m=>m.game),['quiz-fixture']);
const wordsOnly = (await history(racers[0].cookie,'?mode=words&page=2')).data;
assert.deepEqual([wordsOnly.total,wordsOnly.pages,wordsOnly.page],[11,2,2]);
assert.deepEqual(wordsOnly.matches.map(m=>m.game),[rewardGame]);
assert.equal((await history(racers[0].cookie,'?mode=all')).data.total,12);
assert.equal((await history(racers[0].cookie,'?mode=unknown')).status,400);
assert.equal((await history(racers[3].cookie,'?mode=quiz')).data.total,0);

const {archiveMatchStatements} = await import(historyURI);
const {personalRecap} = await import(game);
const previous = JSON.parse(sql.prepare('SELECT state FROM rooms WHERE id=?').get(quizRoom).state);
previous.game='uncommitted-match';
const lostUpdate = archiveMatchStatements(globalThis.__testDB,quizRoom,previous,now,999,'stale',personalRecap);
await globalThis.__testDB.batch(lostUpdate);
assert.equal(sql.prepare("SELECT count(*) AS n FROM match_history WHERE game='uncommitted-match'").get().n,0);
assert.equal(sql.prepare("SELECT count(*) AS n FROM match_history WHERE game='expired'").get().n,0);
console.log('Passed match history: podium commit, departed and late participants, final rank, question context, unique archives, owner-only lookup, stable pagination, stale transaction and 90-day expiry.');

const beforeSeasonCheck=now;
const seasonDirectory=async()=>(await (await GET(new Request(gameURL))).json()).rooms.map(room=>room.id);
now=Date.parse('2026-12-07T08:00:00+01:00');
for(const room of ['noel','quiz-noel']){
 assert.ok((await seasonDirectory()).includes(room));
 const join=await post('join','',{room,name:'Noël test'});
 assert.equal(join.status,200);
 await post('leave',join.cookie,{room});
}
now=Date.parse('2027-01-07T00:00:00+01:00');
const closed=await seasonDirectory();
for(const room of ['noel','quiz-noel']){
 assert.ok(!closed.includes(room));
 const result=await post('join','',{room,name:'Noël test'});
 assert.equal(result.status,410);
 assert.equal(result.body.seasonClosed,true);
}
now=beforeSeasonCheck;
