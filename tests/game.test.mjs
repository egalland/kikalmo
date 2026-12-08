import ts from 'typescript';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const source=readFileSync('lib/game.ts','utf8')
 .replace("import questionBank from './question-catalogue';", "import {readFileSync} from 'node:fs';const questionBank=JSON.parse(readFileSync('lib/question-bank.json','utf8'));")
 .replace("import questionClues from './question-clues.json';", "const questionClues=JSON.parse(readFileSync('lib/question-clues.json','utf8'));")
 .replace("import clueSources from './question-clue-sources.json';", "const clueSources=JSON.parse(readFileSync('lib/question-clue-sources.json','utf8'));");
const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText;
const {fresh,begin,advance,submit,view,QUESTIONS,mask,normalize,depart,personalRecap,restoreMatchPlayer}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
const player=(id,t)=>({id,name:id,score:0,seen:t,solved:false,gain:0,tries:0});
let now=100000,s=fresh();s.players=[player('alice',now),player('bob',now)];begin(s,'cinema',now);
assert.equal(s.deck.length,10);assert.equal(new Set(s.deck).size,10);assert.ok(s.deck.every(i=>QUESTIONS[i].theme==='cinema'));
assert.equal(s.deadline,now+10000);assert.equal(advance(s,now+9999).phase,'countdown');now+=10000;s=advance(s,now);assert.equal(s.round,1);assert.equal(s.phase,'guess');assert.ok(!JSON.stringify(view(s,'alice',now)).includes('"answer"'));
const correct=QUESTIONS[s.deck[0]].answer;
assert.equal(submit(s,'alice','wrong',now),'incorrect');assert.equal(s.players[0].score,0);
assert.equal(submit(s,'alice',correct,now+1000),'correct');assert.equal(s.players[0].score,964);assert.equal(submit(s,'alice',correct,now+2000),'wait');
s=advance(s,now+1000);assert.equal(s.phase,'guess');
assert.equal(submit(s,'bob',correct,now+2000),'correct');s.players.forEach(p=>p.seen=now+2000);s=advance(s,now+2000);assert.equal(s.phase,'reveal');assert.equal(s.deadline,now+7000);assert.equal(view(s,'alice',now).question.answer,correct);
s.players.push(player('carol',now+2000));assert.equal(s.players[2].score,0);
now+=7000;s.players.forEach(p=>p.seen=now);s=advance(s,now);assert.equal(s.round,2);assert.equal(s.phase,'guess');assert.ok(s.players.every(p=>!p.solved));
for(let round=2;round<=10;round++){now+=25000;s.players.forEach(p=>p.seen=now);s=advance(s,now);assert.equal(s.phase,'reveal');assert.equal(s.round,round);now+=5000;s.players.forEach(p=>p.seen=now);s=advance(s,now);assert.equal(s.phase,round===10?'podium':'guess');}
assert.equal(s.round,10);s.players=[];s=advance(s,now);assert.equal(s.phase,'empty');assert.equal(s.round,0);
s=fresh();s.players=[player('disconnected',now-12001)];begin(s,'general',now);s=advance(s,now);assert.ok(s.vacancy);assert.equal(advance(s,now+10000).phase,'empty');
assert.equal(normalize('Léonard DE Vinci !'),normalize('Leonard de Vinci'));assert.equal(mask('Bonjour à vous !'),'BNJR À VS !');
console.log('Passed: hidden answers, scoring, duplicate answers, late join, early reveal, all 10 rounds, podium, empty rooms, disconnected players, normalization.');

// A recap is personal, covers only the rounds offered to the player and survives reconnecting.
{
 const start=100000;
 const word=QUESTIONS.findIndex(row=>!row.quiz);
 const pairs=QUESTIONS.findIndex(row=>row.quiz?.type==='match');
 const order=QUESTIONS.findIndex(row=>row.quiz?.type==='order');
 const a='aaaaaaaa-private',b='bbbbbbbb-private',late='cccccccc-private';
 const game={...fresh(),game:'private-recap',phase:'countdown',deadline:start,
  players:[{...player(a,start),name:'A'},{...player(b,start),name:'B'}],deck:[word,pairs,order,...Array(7).fill(word)]};
 const tick=at=>{game.players.forEach(p=>p.seen=at);advance(game,at);};
 const inspect=(id,at)=>JSON.parse(JSON.stringify(view(game,id,at)));
 tick(start);
 assert.equal(inspect(a,start).recap,undefined);
 assert.equal(submit(game,a,QUESTIONS[word].answer,start+1500),'correct');
 assert.equal(submit(game,b,'aucune idée',start+3000),'incorrect');
 tick(start+3000);
 assert.equal(inspect(a,start+3000).matchRounds,undefined);
 assert.ok(!JSON.stringify(inspect(a,start+3000)).includes(b));
 assert.equal(personalRecap(game,a),undefined);
 depart(game,a,start+4000);
 const restored=player(a,start+5000);
 restoreMatchPlayer(game,restored);game.players.push(restored);
 assert.equal(restored.score,946);
 assert.equal(submit(game,a,QUESTIONS[word].answer,start+5500),'wait');
 tick(game.deadline);
 assert.equal(inspect(a,game.deadline).recap,undefined);
 game.players.push(player(late,game.deadline));
 tick(game.deadline);
 assert.equal(game.round,2);
 depart(game,b,game.started+1);
 const expected=QUESTIONS[pairs].quiz.pairs.map(pair=>pair[1]);
 assert.equal(submit(game,late,JSON.stringify(expected),game.started+6000),'correct');
 for(let round=2;round<=10;round++){
  tick(game.deadline);
  tick(game.deadline);
 }
 assert.equal(game.phase,'podium');
 const own=inspect(a,game.deadline).recap.rounds;
 assert.equal(own.length,10);
 assert.deepEqual(own[0],{round:1,prompt:mask(QUESTIONS[word].answer),solution:QUESTIONS[word].answer,solved:true,points:946,elapsedMs:1500});
 assert.deepEqual(own[1],{round:2,prompt:QUESTIONS[pairs].quiz.prompt,solution:QUESTIONS[pairs].answer,solved:false,points:0,elapsedMs:null});
 assert.equal(own[2].solution,QUESTIONS[order].answer);
 const lateRounds=inspect(late,game.deadline).recap.rounds;
 assert.deepEqual(lateRounds.map(row=>row.round),[2,3,4,5,6,7,8,9,10]);
 assert.equal(lateRounds[0].elapsedMs,6000);
 assert.equal(personalRecap(game,b).rounds.length,2,'A departed player keeps only played rounds for the private archive');
 assert.equal(inspect('spectator',game.deadline).recap,undefined);
 game.players.push(player('podium-observer',game.deadline));
 assert.equal(inspect('podium-observer',game.deadline).recap,undefined);
 begin(game,'general',game.deadline);
 assert.equal(game.matchRounds,undefined);
 assert.equal(inspect(a,game.deadline).recap,undefined);
}
// Empty-room grace pauses the answer timer, and reconnecting cannot unlock a submitted quiz.
{
 const start=100000,id='returning';
 const index=QUESTIONS.findIndex(entry=>entry.quiz?.type==='qcm');
 const quiz=QUESTIONS[index].quiz;
 const state={...fresh(),game:'paused-game',phase:'guess',round:10,deck:Array(10).fill(index),
  started:start,deadline:start+15000,players:[player(id,start)]};
 advance(state,start);
 depart(state,id,start+1000);
 const again=player(id,start+7000);
 restoreMatchPlayer(state,again);
 state.players.push(again);
 advance(state,start+7000);
 assert.equal(submit(state,id,quiz.answer,start+8000),'correct');
 advance(state,start+8000);
 again.seen=start+13000;
 advance(state,start+13000);
 assert.equal(personalRecap(state,id).rounds[0].elapsedMs,2000);

 const other=player('other',start);
 const retry={...fresh(),game:'qcm-lock',phase:'guess',round:1,deck:[index],
  started:start,deadline:start+15000,players:[player(id,start),other]};
 advance(retry,start);
 assert.equal(submit(retry,id,quiz.options.find(option=>option!==quiz.answer),start+100),'incorrect');
 depart(retry,id,start+200);
 const returned=player(id,start+300);
 restoreMatchPlayer(retry,returned);
 retry.players.push(returned);
 assert.equal(submit(retry,id,quiz.answer,start+500),'wait');
}
// An older in-flight room can recover a known outcome without inventing missing times or rounds.
{
 const tick=123456, id='legacy', index=QUESTIONS.findIndex(q=>!q.quiz);
 const s={...fresh(),game:'legacy-game',phase:'guess',round:10,deck:Array(10).fill(index),started:tick-5000,deadline:tick+10000,
  players:[{...player(id,tick),score:2000,solved:true,gain:800,tries:1}]};
 advance(s,tick);advance(s,tick+5000);
 const recap=personalRecap(s,id);
 assert.deepEqual(recap.rounds.map(r=>[r.round,r.points,r.elapsedMs]),[[10,800,null]]);
}
console.log('Passed personal recap: private podium, exact time and score, late joins, spectators, reconnect, missed solutions, legacy matches and match reset.');

// A player leaving a populated room never pauses the others.
s=fresh();s.players=[player('one',now),player('two',now)];begin(s,'cinema',now);
const runningDeadline=s.deadline;depart(s,'one',now+1000);s=advance(s,now+1000);
assert.equal(s.vacancy,undefined);assert.equal(s.deadline,runningDeadline);assert.equal(s.players[0].id,'two');
// A disconnected solo player gets ten seconds after the 12-second presence timeout.
s=fresh();s.players=[player('offline',now)];begin(s,'cinema',now);const match=s.game;
s=advance(s,now+12000);assert.equal(s.vacancy.until,now+22000);assert.equal(s.game,match);
const restored={...s.vacancy.players[0],seen:now+15000};s.players.push(restored);s=advance(s,now+15000);
assert.equal(s.game,match);assert.equal(s.deadline,now+40000);assert.equal(s.phase,'guess');
// A newly arriving player may also resume the still-paused room, but not inherit a score.
s=fresh();s.players=[{...player('old',now),score:200}];begin(s,'cinema',now);depart(s,'old',now+1000);
s.players.push(player('new',now+2000));s=advance(s,now+2000);assert.equal(s.players[0].score,0);assert.equal(s.phase,'countdown');

// Room rotation survives an empty room and does not reveal future question indices.
let rotation=fresh(),previous=[];
for(let game=0;game<13;game++){
 rotation.players=[player('rotation',now)];begin(rotation,'general',now);
 const blocked=new Set(previous.slice(-100).map(i=>normalize(QUESTIONS[i].answer)));
 assert.equal(rotation.deck.length,10);assert.ok(rotation.deck.every(i=>!blocked.has(normalize(QUESTIONS[i].answer))));
 assert.equal(new Set(rotation.deck.map(i=>normalize(QUESTIONS[i].answer))).size,10);
 assert.equal(view(rotation,'rotation',now).recentQuestions,undefined);
 previous.push(...rotation.deck);
 if(game===3){rotation.players=[];rotation=advance(rotation,now);assert.equal(rotation.phase,'empty');assert.ok(rotation.recentQuestions.length);}
}
assert.ok(rotation.recentQuestions.length<=100);
console.log('Passed room rotation: last ten decks excluded, unique answers, empty-room persistence, bounded private history and legacy state compatibility.');

// Shorter reviewed pools must never run dry or fall back to obscure words.
const policy=JSON.parse(readFileSync('data/accessible-selection.json','utf8')),allowed=new Set(policy.indexes);
for(const theme of Object.keys(policy.counts)){
 let state=fresh();let last=[];
 for(let match=0;match<20;match++){
  state.players=[player('reader',now)];begin(state,theme,now);
  assert.equal(state.deck.length,10,theme+' must always have a full match');
  assert.equal(new Set(state.deck.map(i=>normalize(QUESTIONS[i].answer))).size,10);
  assert.ok(state.deck.every(i=>allowed.has(i)&&(theme==='general'||QUESTIONS[i].theme===theme)));
  assert.ok(state.deck.every(i=>!last.includes(normalize(QUESTIONS[i].answer))),'Never repeat the immediately previous match');
  last=state.deck.map(i=>normalize(QUESTIONS[i].answer));
  if(match%3===2){state.players=[];state=advance(state,now);}
 }
}
for(const obscure of ['Zeuzère du poirier','Levana','Collège des Quatre-Nations','Final Fantasy VII Snowboarding'])assert.ok(!policy.indexes.some(i=>QUESTIONS[i].answer===obscure));
console.log('Passed accessible bank: all 13 rooms, 20 consecutive matches each, no obscure fallback, unique words and no immediate repeats.');

// Every quiz format accepts its reviewed correction and keeps it off the wire before reveal.
const formats=new Set();
for(const [index,entry] of QUESTIONS.entries()){
 if(!entry.quiz)continue;
 const q=entry.quiz;formats.add(q.type);
 let state={...fresh(),players:[player('quiz',now+10000)],game:'validation-'+index,phase:'guess',round:1,started:now+10000,deadline:now+25000,deck:Array(10).fill(index)};
 const prompt=view(state,'quiz',now+10000).question.quiz;
 assert.equal(prompt.answer,undefined);assert.equal(prompt.pairs,undefined);assert.equal(prompt.number,undefined);assert.equal(prompt.explain,undefined);assert.equal(prompt.sources,undefined);
 assert.equal(prompt.solutionPairs,undefined,q.id);assert.equal(prompt.solutionOrder,undefined,q.id);
 assert.notEqual(prompt.id,q.id,'Server-only question IDs may contain the answer');
 if(q.pairs){assert.deepEqual([...prompt.pairOptions].sort(),q.pairs.map(p=>p[1]).sort(),q.id);assert.notDeepEqual(prompt.pairOptions,q.pairs.map(p=>p[1]),q.id);}
 if(q.items){assert.deepEqual([...prompt.items].sort(),[...q.items].sort(),q.id);assert.notDeepEqual(prompt.items,q.items,q.id);}
 const answer=q.type==='order'?JSON.stringify(q.items):q.type==='match'?JSON.stringify(q.pairs.map(p=>p[1])):q.type==='estimate'?String(q.number):q.answer;
 assert.equal(submit(state,'quiz',answer,now+11000),'correct',q.id);
 assert.equal(submit(state,'quiz',answer,now+12000),'wait',q.id);
 state.players[0].seen=now+11000;state=advance(state,now+11000);
 assert.equal(state.phase,'reveal',q.id);
 const correction=view(state,'quiz',now+11000).question;
 assert.equal(correction.answer,entry.answer);
 if(q.pairs)assert.deepEqual(correction.quiz.solutionPairs,q.pairs,q.id);
 if(q.items)assert.deepEqual(correction.quiz.solutionOrder,q.items,q.id);
}
for (const format of ['qcm','write','match','order','rebus','estimate']) assert.ok(formats.has(format), format);
let quiz=fresh();quiz.players=[player('quiz',now)];begin(quiz,'quiz-general-qcm',now);
quiz.deck[0]=QUESTIONS.findIndex(row=>row.quiz?.type==='qcm'&&!row.quiz.poster&&!row.quiz.image&&!row.quiz.audio);
quiz=advance(quiz,now+10000);
assert.equal(submit(quiz,'quiz','not an option',now+11000),'invalid');assert.ok(!quiz.players[0].answered);
assert.equal(submit(quiz,'quiz','{"pass":true}',now+12000),'invalid');assert.ok(!quiz.players[0].answered);assert.equal(quiz.coinProgress?.quiz,undefined);
quiz.players[0].seen=now+24999;quiz=advance(quiz,now+24999);assert.equal(quiz.phase,'guess');
assert.equal(quiz.deadline-quiz.started,15000);
for(const elapsed of [0,7000,10000,14999]){
 const question=view(quiz,'quiz',quiz.started+elapsed).question;
 assert.equal(question.clue,undefined);assert.equal(question.quiz.clues,undefined);
 assert.equal(question.quiz.tiles, undefined);
}
assert.equal(submit(quiz,'quiz',QUESTIONS[quiz.deck[0]].answer,quiz.started+15000),'wait');
quiz.players[0].seen=now+25000;quiz=advance(quiz,now+25000);assert.equal(quiz.phase,'reveal');assert.equal(quiz.deadline,now+30000);
// Each real question opens with one shared deadline; half the allotted time
// earns the same points regardless of the interaction needed to answer.
const timings=[
 ['qcm',15000,q=>q.type==='qcm'&&!q.poster&&!q.image&&!q.audio],
 ['tf',15000,q=>q.type==='tf'],['intruder',15000,q=>q.type==='intruder'],
 ['write',20000,q=>q.type==='write'&&!q.image&&!q.audio],
 ['estimate',20000,q=>q.type==='estimate'],['image QCM',20000,q=>q.type==='qcm'&&q.image],
 ['image write',20000,q=>q.type==='write'&&q.image],
 ['audio QCM',25000,q=>q.type==='qcm'&&q.audio],['audio write',25000,q=>q.type==='write'&&q.audio],
 ['rebus',25000,q=>q.type==='rebus'],['order',30000,q=>q.type==='order'],['match',60000,q=>q.type==='match'],
];
for (const [label,duration,accept] of timings) {
 const index=QUESTIONS.findIndex(row=>row.quiz&&accept(row.quiz));assert.notEqual(index,-1,label);
 const question=QUESTIONS[index].quiz;
 const state={...fresh(),players:[player('a',now),player('b',now)],phase:'countdown',deadline:now,deck:[index]};
 advance(state,now);
 assert.equal(state.deadline,now+duration,label);
 const midpoint=now+duration/2;state.players.forEach(p=>p.seen=midpoint);
 advance(state,midpoint);
 const visible=view(state,'b',midpoint);
 assert.equal(visible.roundDurationMs,duration,label);
 assert.equal(visible.deadline-visible.serverNow,duration/2,label);
 const answer=question.pairs?JSON.stringify(question.pairs.map(pair=>pair[1])):question.items?JSON.stringify(question.items):question.type==='estimate'?String(question.number):question.answer;
 assert.equal(submit(state,'a',answer,midpoint),'correct',label);
 assert.equal(state.players[0].gain,550,label);
 assert.equal(submit(state,'b',answer,now+duration),'wait',label);
}
const inherited={...fresh(),phase:'guess',round:1,started:now,deadline:now+15000,deck:[QUESTIONS.findIndex(row=>row.quiz?.type==='match')],players:[player('a',now)]};
advance(inherited,now+1000);
assert.equal(view(inherited,'a',now+1000).roundDurationMs,15000,'An already running pre-upgrade round keeps its original timing');
// A lobby player can inspect the full public JSON. The original poster and
// attribution sometimes spell out the film even when its printed title is masked.
const posterQuiz={id:'poster-secret-film',category:'cinema',type:'write',poster:true,
 prompt:'Quel film évoque cette affiche ?',answer:'Film secret',image:'/quiz/posters/a314.webp',
 imageAlt:'Deux silhouettes dans une ville',revealImage:'/quiz/posters/b195.webp',
 imageCredit:'Crédit test, Film secret',src:'/old-media/legacy-film-name.webp',sources:['https://example.org/film-secret']};
const posterIndex=QUESTIONS.push({quiz:posterQuiz,theme:'quiz-cinema',answer:posterQuiz.answer,wiki:'',hint:''})-1;
try {
 const state={...fresh(),game:'affiches',players:[player('alice',now)],phase:'guess',round:1,started:now,deadline:now+20000,deck:[posterIndex]};
 const publicRound=view(state,'alice',now);
 assert.equal(publicRound.question.quiz.image,posterQuiz.image);
 assert.equal(publicRound.question.quiz.poster,true);
 for(const secret of [posterQuiz.id,posterQuiz.answer,posterQuiz.revealImage,posterQuiz.imageCredit,'legacy-film-name.webp',...posterQuiz.sources]){
  assert.ok(!JSON.stringify(publicRound).includes(secret),'Original poster data was exposed during the round');
 }
 for(const phase of ['reveal','podium']){
  const solved=view({...state,phase},'alice',now).question.quiz;
  assert.equal(solved.revealImage,posterQuiz.revealImage);assert.equal(solved.imageCredit,posterQuiz.imageCredit);
  assert.deepEqual(solved.sources,posterQuiz.sources);
 }
} finally {QUESTIONS.pop();}
const collectionQuiz={...posterQuiz,type:'qcm',posterCard:'opaque-824',posterPublisher:'Musée du cinéma',
 image:undefined,revealImage:undefined,options:['Un','Deux','Trois',posterQuiz.answer]};
const cardIndex=QUESTIONS.push({quiz:collectionQuiz,theme:'quiz-cinema',answer:collectionQuiz.answer,wiki:'',hint:''})-1;
try {
 const round={...fresh(),game:'source-cards',players:[player('alice',now)],phase:'countdown',round:0,deadline:now,deck:[cardIndex]};
 advance(round,now);
 const snapshot=view(round,'alice',now);
 const card=snapshot.question.quiz;
 assert.equal(snapshot.roundDurationMs,20000,'An externally hosted poster QCM uses image timing');
 assert.equal(card.posterCard,collectionQuiz.posterCard);assert.equal(card.posterPublisher,collectionQuiz.posterPublisher);
 assert.equal(card.sources,undefined);assert.equal(card.imageCredit,undefined);assert.equal(card.src,undefined);
 assert.equal(card.revealImage,undefined);assert.equal(card.image,undefined);
 const correction=view({...round,phase:'reveal'},'alice',now).question.quiz;
 assert.equal(correction.imageCredit,collectionQuiz.imageCredit);
 assert.deepEqual(correction.sources,collectionQuiz.sources);
} finally {QUESTIONS.pop();}
// Materialize media on actual round views; the URL must work for nested asset paths.
for (const [index, {quiz:q}] of QUESTIONS.entries()) {
 if (!q || !(q.image || q.audio)) continue;
 const round = {...fresh(), players:[player('viewer',now)], game:'media', phase:'guess', round:1, started:now, deadline:now+15000, deck:[index]};
 const visible = view(round,'viewer',now).question.quiz;
 if(q.image) assert.equal(visible.image,q.image,q.id);
 if(q.audio) assert.equal(visible.audio,q.audio,q.id);
 assert.equal(visible.explain,undefined,q.id);
}
const matchIndex = QUESTIONS.findIndex(entry => entry.quiz?.type === 'match');
const fiveAnswers = QUESTIONS[matchIndex].quiz.pairs.map(pair => pair[1]);
const twoPlayers = {...fresh(), players:[player('playerA',now),player('playerB',now)], game:'pairs', phase:'guess',round:1,started:now,deadline:now+15000,deck:[matchIndex]};
for (const invalid of [fiveAnswers.slice(1),fiveAnswers.map(() => fiveAnswers[0])]) {
 assert.equal(submit(twoPlayers,'playerA',JSON.stringify(invalid),now+100),'invalid');
 assert.ok(!twoPlayers.players[0].answered);
}
assert.equal(submit(twoPlayers,'playerA',JSON.stringify(fiveAnswers),now+200),'correct');
const writeIndex = QUESTIONS.findIndex(entry => entry.quiz?.type === 'write');
const writeState = {...twoPlayers, players:[player('playerA',now),player('playerB',now)],messages:[],deck:[writeIndex]};
const privateAttempt = 'Tentative de réponse du joueur A';
assert.equal(submit(writeState,'playerA',privateAttempt,now+100),'incorrect');
assert.ok(!view(writeState,'playerB',now+100).messages.some(m=>m.text.includes(privateAttempt)), 'Another player must not receive typed attempts');
console.log('Passed all quiz answers, media transport, hidden solutions, five-pair submissions, private guesses, deadline and early reveal.');

const noelWord=fresh(),noelQuiz=fresh(),inSeason=Date.parse('2026-12-24T12:00:00+01:00');
for(let match=0;match<15;match++){
 begin(noelWord,'noel',inSeason);
 assert.equal(noelWord.deck.length,10);
 assert.ok(noelWord.deck.every(i=>QUESTIONS[i].theme==='noel'&&!QUESTIONS[i].quiz&&!QUESTIONS[i].archived));
 begin(noelQuiz,'quiz-noel',inSeason);
 const quizzes=noelQuiz.deck.map(i=>QUESTIONS[i].quiz);
 assert.equal(quizzes.length,10);
 assert.ok(noelQuiz.deck.every(i=>!QUESTIONS[i].archived));
 assert.ok(quizzes.every(q=>q.category==='noel'));
 assert.equal(new Set(quizzes.map(q=>q.family)).size,10);
 assert.ok(quizzes.some(q=>q.poster)&&quizzes.some(q=>q.tune),'Every Christmas quiz has an image and a melody, even after media rotation.');
}
for(const [id,seasonal] of [['general','noel'],['quiz-general','quiz-noel']]){
 const room=fresh();
 begin(room,id,inSeason,true);
 assert.equal(room.deck.length,10);
 assert.equal(room.deck.filter(i=>QUESTIONS[i].theme===seasonal).length,1);
 begin(room,id,inSeason,false);
 assert.equal(room.deck.filter(i=>QUESTIONS[i].theme===seasonal).length,0);
}
