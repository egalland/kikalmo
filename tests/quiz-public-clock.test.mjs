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
  // The room's normal heartbeat keeps both clients active even on a 35-second board.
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
checkTime(alice,35000);
[alice,bob] = syncBoth(52500);
assert.equal(alice.phase,'guess');
checkTime(bob,7000);
const matches = QUESTIONS[board].quiz.pairs.map(pair=>pair[1]);
assert.equal(submit(room,'bob',JSON.stringify(matches.slice(1)),52500),'invalid');
assert.equal(submit(room,'bob',JSON.stringify(matches),52500),'correct');
assert.equal(participants[1].solveRank,1);
assert.equal(participants[1].gain,280);
assert.equal(submit(room,'alice',JSON.stringify([...matches.slice(1),matches[0]]),53000),'incorrect');
[alice,bob] = syncBoth(53000);
assert.equal(bob.phase,'reveal', 'The last locked answer can end a long round before its timer');
assert.deepEqual(alice.question.quiz.solutionPairs,QUESTIONS[board].quiz.pairs);
assert.deepEqual(room.coinProgress.bob.first,[2]);
console.log('Passed two-player portrait and five-pair board through actual game view, browser timer, input validation, scaled scoring and early reveal.');
