import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';

// Load the same compressed catalogue, game engine and browser clock as the app.
function libraryModule(name) {
  const file = new URL('../lib/' + name + '.ts', import.meta.url);
  const js = ts.transpileModule(readFileSync(file, 'utf8'), {
    compilerOptions: {module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}
  }).outputText.replace(/from ['"]\.\/([^'"]+)['"]/g, (_, ref) =>
    ref.endsWith('.json') ? "from '" + new URL(ref, file).href + "' with {type:'json'}" :
      "from '" + libraryModule(ref) + "'");
  return 'data:text/javascript;base64,' + Buffer.from(js).toString('base64');
}
const {QUESTIONS, fresh, advance, view, submit, communicate} = await import(libraryModule('game'));
const {synchronizeCountdown, countdownRemaining} = await import(libraryModule('countdown'));
const photo = QUESTIONS.findIndex(({quiz:q}) => q?.image && q.type === 'write' && q.answer === 'Hermione Granger');
const board = QUESTIONS.findIndex(({quiz:q}) => q?.type === 'match' && q.pairs?.length === 5);
assert.ok(photo >= 0 && board >= 0, 'The player-reported portrait and five-card board are playable');
const participants = ['alice','bob'].map(id => ({id,name:id,seen:1000,score:0,solved:false,gain:0,tries:0}));
const room = {...fresh(),phase:'countdown',deadline:1000,game:'mobile-session',deck:[photo,board],players:participants};
let lastPoll = 1000;
function syncBoth(at) {
  // The room's normal heartbeat keeps both clients active even on a 60-second board.
  while (lastPoll + 5000 < at) {
    lastPoll += 5000;
    advance(room,lastPoll);
    for (const player of participants) player.seen = lastPoll;
  }
  advance(room, at);
  for (const player of participants) player.seen = at;
  lastPoll = at;
  const snapshots = participants.map(({id})=>view(room,id,at));
  assert.equal(snapshots[0].deadline,snapshots[1].deadline);
  return snapshots;
}
function checkTime(snapshot, remaining) {
  const receivingClock = 100;
  const displayed = synchronizeCountdown(null,snapshot,receivingClock);
  assert.equal(countdownRemaining(displayed,receivingClock), remaining);
}

let [alice,bob] = syncBoth(1000);
assert.equal(alice.question.quiz.image,QUESTIONS[photo].quiz.image);
checkTime(alice,20000);
[alice,bob] = syncBoth(19000);
assert.equal(alice.phase,'guess');
checkTime(bob,2000);
assert.equal(communicate(room,'alice','Granger',19000),'wait', 'Chat cannot submit a quiz answer');
assert.equal(submit(room,'alice','granger',19000),'correct');
assert.equal(submit(room,'alice','Hermione Granger',19000),'wait', 'A retry cannot score twice');
assert.equal(participants[0].gain,190);
assert.equal(participants[0].solveRank,1);
assert.equal(view(room,'bob',19000).question.answer,undefined);
assert.equal(submit(room,'bob','Hermione',19500),'correct');
[alice,bob] = syncBoth(19500);
assert.equal(alice.phase,'reveal');
assert.equal(bob.question.answer,'Hermione Granger');
assert.equal(room.coinProgress.alice.first.length,1);
assert.equal(room.coinProgress.bob.first.length,0);

[alice] = syncBoth(24500);
assert.equal(alice.question.quiz.type,'match');
checkTime(alice,60000);
[alice,bob] = syncBoth(77500);
assert.equal(alice.phase,'guess');
checkTime(bob,7000);
const matches = QUESTIONS[board].quiz.pairs.map(pair=>pair[1]);
assert.equal(submit(room,'bob',JSON.stringify(matches.slice(1)),77500),'invalid');
assert.equal(submit(room,'bob',JSON.stringify(matches),77500),'correct');
assert.equal(participants[1].solveRank,1);
assert.equal(participants[1].gain,205);
assert.equal(submit(room,'alice',JSON.stringify([...matches.slice(1),matches[0]]),78000),'incorrect');
[alice,bob] = syncBoth(78000);
assert.equal(bob.phase,'reveal', 'The last locked answer can end a long round before its timer');
assert.deepEqual(alice.question.quiz.solutionPairs,QUESTIONS[board].quiz.pairs);
assert.deepEqual(room.coinProgress.bob.first,[2]);
const coverIndex = QUESTIONS.findIndex(({quiz:q})=>q?.revealVideo?.id==='t_vOhQL1soU');
assert.ok(coverIndex>=0);
for(const early of [true,false]){
  const at=100000;
  const solo={...fresh(),game:'cover',phase:'countdown',deadline:at,deck:[coverIndex,photo],
    players:[{id:'alice',name:'Alice',seen:at,score:0,solved:false,gain:0,tries:0}]};
  advance(solo,at);
  assert.equal(view(solo,'alice',at).question.quiz.revealVideo,undefined);
  const revealedAt=early?at+1500:solo.deadline;
  solo.players[0].seen=revealedAt;
  if(early) assert.equal(submit(solo,'alice',QUESTIONS[coverIndex].quiz.answer,revealedAt),'correct');
  advance(solo,revealedAt);
  const correction=view(solo,'alice',revealedAt);
  assert.equal(correction.phase,'reveal');
  assert.equal(correction.question.quiz.revealVideo.id,'t_vOhQL1soU');
  checkTime(correction,15000);
  solo.players[0].seen=revealedAt+14999;
  assert.equal(advance(solo,revealedAt+14999).phase,'reveal');
  advance(solo,revealedAt+15000);
  assert.equal(solo.phase,'guess');
  assert.equal(solo.round,2);
  assert.equal(view(solo,'alice',revealedAt+15000).question.quiz.revealVideo,undefined);
}
console.log('Passed two-player portrait and five-pair board through actual game view, browser timer, input validation, scaled scoring and early reveal.');

// Exercise the exact server catalogue, not a separately edited copy of the bank.
const christmas=QUESTIONS.flatMap((q,i)=>!q.archived&&['noel','quiz-noel'].includes(q.theme)?[i]:[]);
assert.equal(christmas.filter(i=>!QUESTIONS[i].quiz).length,113);
assert.equal(christmas.filter(i=>QUESTIONS[i].quiz).length,193);
for(const index of christmas){
 const q=QUESTIONS[index];
 const round={...fresh(),game:'xmas',phase:'guess',round:1,deck:[index]};
 const before=view(round,'player',1000).question;
 const shown=view({...round,phase:'reveal'},'player',25000).question;
 assert.equal(before.illustration,undefined,q.answer);
 assert.equal(before.wiki,undefined,q.answer);
 assert.ok(shown.wiki,q.answer);
 assert.match(shown.illustration.url,/^https:\/\/(thumb|upload)\.wikimedia\.org\/wikipedia\//,q.answer);
 assert.match(shown.illustration.page,/^https:\/\/(fr|en)\.wikipedia\.org\/wiki\//,q.answer);
 assert.ok(!JSON.stringify(before).includes(shown.illustration.url));
 assert.match(shown.illustration.fallback,/^\/quiz\/noel\/(secours\/)?[a-z0-9-]+\.webp$/);
 assert.equal(readFileSync('public'+shown.illustration.fallback).toString('ascii',8,12),'WEBP');
 if(q.quiz?.poster)assert.equal(before.quiz.image,q.quiz.image);
}
const capra=QUESTIONS.find(q=>q.theme==='noel'&&q.answer==='La vie est belle');
assert.match(capra.illustration.page,/1946|Wonderful_Life/);
console.log('Verified source, local fallback and reveal-only visibility for all 306 seasonal questions.');

// A song title can be the only single-word answer among four choices.
const listening=QUESTIONS.flatMap(({quiz,archived},i)=>!archived&&quiz?.family?.startsWith('recording:')?[i]:[]);
assert.equal(listening.length,30);
for(const index of listening){
 const {answer,quiz}=QUESTIONS[index];
 const s={...fresh(),game:'blind',phase:'countdown',deadline:500,deck:[index],players:[{id:'p',seen:500,score:0,solved:false,gain:0,tries:0}]};
 advance(s,500);
 const before=view(s,'p',600);
 assert.equal(before.roundDurationMs,25000);
 assert.equal(before.question.words,0);
 assert.equal(before.question.answer,undefined);
 assert.equal(before.question.quiz.audio,quiz.audio);
 assert.equal(before.question.quiz.explain,undefined);
 assert.equal(before.question.quiz.sources,undefined);
 assert.ok(before.question.quiz.options.includes(answer));
 assert.equal(before.question.quiz.id,'blind-1');
 const after=view({...s,phase:'reveal'},'p',25500);
 assert.equal(after.question.answer,answer);
 assert.equal(after.question.quiz.explain,quiz.explain);
 assert.deepEqual(after.question.quiz.sources,quiz.sources);
}
console.log('Verified 30 local instrumentals in the published catalogue with timing, choices and reveal-only credits.');
