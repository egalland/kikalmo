import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import ts from 'typescript';
import {musicListeningEdition} from '../scripts/quiz-listening-edition.mjs';
import {popAndPostersEdition} from '../scripts/quiz-pop-and-posters.mjs';

const read = path=>JSON.parse(readFileSync(path, 'utf8'));
const bank = read('lib/question-bank.json');
assert.ok(bank.some(row=>row.quiz?.family==='blindtest:korob'),'The shipped bank must contain the revised listening edition.');
assert.deepEqual(bank,musicListeningEdition(bank),'Listening updates must be safe to repeat.');
assert.deepEqual(bank,popAndPostersEdition(bank),'Media updates must be safe to repeat.');
globalThis.__quizMusicTest={bank,clues:read('lib/question-clues.json'),sources:read('lib/question-clue-sources.json')};
const server = readFileSync('lib/game.ts','utf8')
  .replace("import questionBank from './question-catalogue';",'const questionBank = globalThis.__quizMusicTest.bank;')
  .replace("import questionClues from './question-clues.json';",'const questionClues = globalThis.__quizMusicTest.clues;')
  .replace("import clueSources from './question-clue-sources.json';",'const clueSources = globalThis.__quizMusicTest.sources;');
const js=ts.transpileModule(server,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const {fresh,begin}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
delete globalThis.__quizMusicTest;

const music=bank.map(row=>row.quiz).filter(q=>q?.category==='music');
assert.equal(music.length,1000);
const tracks = music.filter(q=>q.audio);
const titleCount = tracks.filter(q=>q.family?.startsWith('recording:')).length;
assert.equal(new Set(tracks.map(q=>q.audio)).size,tracks.length);
assert.ok(titleCount>=20);
for(const q of tracks) {
  assert.ok(existsSync('public'+q.audio),q.id+' has a playable local file');
  assert.ok(['title','ear'].includes(q.audioRole));
  assert.ok(!q.tune, q.id+' serves a recording instead of showing notes');
}
const room = fresh();
const lastGames=[];
for(let game=0;game<60;game++) {
  begin(room,'quiz-music',game*200000);
  const questions=room.deck.map(i=>bank[i].quiz);
  assert.equal(questions.length,10);
  assert.equal(new Set(questions.map(q=>q.id)).size,10);
  assert.equal(questions[0].audioRole,'title','A music game opens with a real blind test');
  const titles=questions.filter(q=>q.audio);
  assert.equal(titles.length,5);
  assert.ok(titles.every(q=>q.family?.startsWith('recording:')));
  assert.equal(questions.filter(q=>q.family?.startsWith('pop-history:')).length,2);
  const cover = questions.filter(q=>q.revealVideo);
  assert.equal(cover.length,1);
  assert.match(cover[0].revealVideo.id,/^[\w-]{11}$/);
  for(let i=0;i<10;i+=2)assert.equal(questions.slice(i,i+2).filter(q=>q.audio).length,1);
  for(const q of titles)assert.ok(!lastGames.flat().includes(q.audio),'Recent title repeated prematurely '+q.answer);
  lastGames.push(titles.map(q=>q.audio));
  // The ten-game server history exceeds this title rotation.
  if(lastGames.length >= Math.floor(titleCount/5))lastGames.shift();
}
for(const [kind,predicate] of [
 ['quiz-general',qs=>qs.some(q=>q.audioRole==='title')],
 ['quiz-general-qcm',qs=>qs.every(q=>q.type==='qcm')],
 ['quiz-general-rebus',qs=>qs.every(q=>q.type==='rebus')],
 ['quiz-cinema',qs=>qs.filter(q=>q.poster && q.image && q.revealImage && !/^\d{4}$/.test(q.answer)).length===3],
]){
 const state=fresh();
 for(let i=0;i<20;i++){begin(state,kind,i*200000);assert.ok(predicate(state.deck.map(index=>bank[index].quiz)),kind);}
}
console.log('Verified '+titleCount+' new recordings across 60 music games, rotation, three cinema poster rounds and specialty-room restrictions.');
