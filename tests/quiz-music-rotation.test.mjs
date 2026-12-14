import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import ts from 'typescript';
import {createHash} from 'node:crypto';
import {addMusicEdition} from '../lib/music-edition.ts';
import {musicListeningEdition} from '../scripts/quiz-listening-edition.mjs';
import {popAndPostersEdition} from '../scripts/quiz-pop-and-posters.mjs';

const read = path=>JSON.parse(readFileSync(path, 'utf8'));
const bank = read('lib/question-bank.json');
assert.ok(bank.some(row=>row.quiz?.family==='blindtest:korob'),'The shipped bank must contain the revised listening edition.');
assert.deepEqual(bank,musicListeningEdition(bank),'Listening updates must be safe to repeat.');
assert.deepEqual(bank,popAndPostersEdition(bank),'Media updates must be safe to repeat.');
const audioEdition=read('lib/blind-test.json'),clueEdition=read('lib/tubes.json');
const legacy=bank.filter(row=>row.quiz?.family?.startsWith('recording:'));
const previous=bank.map(row=>row.quiz?.id);
const scores=read('data/quiz-scores.json');
assert.deepEqual(scores.map(row=>row.key),audioEdition.map(row=>row.key));
assert.equal(audioEdition.length,30);
assert.equal(audioEdition.filter(track=>track.hit).length,12);
assert.equal(clueEdition.length,18);
assert.equal(new Set([...audioEdition,...clueEdition].map(row=>row.replaces)).size,48);
addMusicEdition(bank,audioEdition,clueEdition);
assert.deepEqual(bank.slice(0,previous.length).map(row=>row.quiz?.id),previous);
assert.equal(legacy.length,20);
assert.ok(legacy.every(row=>row.archived&&existsSync('public'+row.quiz.audio)));
assert.equal(bank.filter(row=>row.archived&&row.theme==='quiz-music').length,48);
const newRows=bank.slice(previous.length);
assert.equal(new Set(newRows.map(row=>row.quiz.id)).size,48);
assert.equal(new Set(newRows.map(row=>row.quiz.answer)).size,48);
for(const {quiz,answer} of newRows){
  assert.equal(quiz.answer,answer);
  assert.equal(quiz.type,'qcm');
  assert.equal(quiz.options.length,4);
  assert.equal(new Set(quiz.options).size,4);
  assert.ok(quiz.options.includes(answer));
  assert.ok(quiz.sources[0].startsWith('https://'));
  if(!quiz.audio)continue;
  const data=readFileSync('public'+quiz.audio);
  const hash=createHash('sha256').update(data).digest('hex').slice(0,16);
  assert.equal(quiz.audio,'/quiz/music/'+hash+'.mp3');
  assert.equal(data[0],255,'No title metadata before the MP3 frames');
  assert.ok(data.length>90000&&data.length<200000,'8–16 seconds of local 96 kb/s audio');
}
globalThis.__quizMusicTest={bank,clues:read('lib/question-clues.json'),sources:read('lib/question-clue-sources.json')};
const server = readFileSync('lib/game.ts','utf8')
  .replace("import questionBank from './question-catalogue';",'const questionBank = globalThis.__quizMusicTest.bank;')
  .replace("import questionClues from './question-clues.json';",'const questionClues = globalThis.__quizMusicTest.clues;')
  .replace("import clueSources from './question-clue-sources.json';",'const clueSources = globalThis.__quizMusicTest.sources;');
const js=ts.transpileModule(server,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const {fresh,begin}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
delete globalThis.__quizMusicTest;

const music=bank.filter(row=>!row.archived).map(row=>row.quiz).filter(q=>q?.category==='music');
assert.equal(music.length,1000);
const tracks = music.filter(q=>q.audio);
const titleCount = tracks.filter(q=>q.family?.startsWith('recording:')).length;
assert.equal(new Set(tracks.map(q=>q.audio)).size,tracks.length);
assert.equal(titleCount,30);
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
  assert.ok(room.deck.every(i=>!bank[i].archived));
  assert.equal(new Set(questions.map(q=>q.id)).size,10);
  assert.equal(questions[0].audioRole,'title','A music game opens with a real blind test');
  const titles=questions.filter(q=>q.audio);
  assert.equal(titles.length,5);
  assert.equal(titles.filter(q=>q.family.startsWith('recording:hit:')).length,2);
  assert.equal(titles.filter(q=>q.family.startsWith('recording:air:')).length,3);
  assert.equal(questions.filter(q=>q.family?.startsWith('pop-history:clue:')).length,1);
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
 ['quiz-general',qs=>qs.some(q=>q.audioRole==='title'&&audioEdition.some(track=>track.audio===q.audio))],
 ['quiz-general-qcm',qs=>qs.every(q=>q.type==='qcm')],
 ['quiz-general-rebus',qs=>qs.every(q=>q.type==='rebus')],
 ['quiz-cinema',qs=>qs.filter(q=>q.poster && q.image && q.revealImage && !/^\d{4}$/.test(q.answer)).length===3],
]){
 const state=fresh();
 for(let i=0;i<20;i++){begin(state,kind,i*200000);assert.ok(predicate(state.deck.map(index=>bank[index].quiz)),kind);}
}
console.log('Verified '+titleCount+' new recordings across 60 music games, rotation, three cinema poster rounds and specialty-room restrictions.');
