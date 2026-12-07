import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {quizRoomGroups,roomPreview} from '../lib/lobby.mjs';

const themes=ts.transpileModule(readFileSync('lib/themes.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}});
const {QUIZ_THEMES,THEMES}=await import('data:text/javascript;base64,'+Buffer.from(themes.outputText).toString('base64'));

test('Quiz categories cover each salon once and leave the word lobby alone',()=>{
 const [all,...groups]=quizRoomGroups(QUIZ_THEMES);
 assert.equal(all.rooms,QUIZ_THEMES);
 assert.deepEqual(groups.map(group=>group.rooms.length),[3,4,4,3,2]);
 assert.deepEqual(groups.flatMap(group=>group.rooms.map(room=>room.id)).sort(),QUIZ_THEMES.map(room=>room.id).sort());
 assert.deepEqual(quizRoomGroups(THEMES.filter(room=>!room.id.startsWith('quiz-'))),[]);
 assert.deepEqual(quizRoomGroups([]),[]);
});

test('Filtering keeps occupied and resumable rooms in directory order with their live data',()=>{
 const rooms=[{id:'quiz-series',count:1,players:[{id:'a'}]},{id:'quiz-music'},{id:'quiz-cinema',resumable:true}];
 const groups=quizRoomGroups(rooms);
 assert.deepEqual(groups.map(group=>group.id),['all','screens','culture']);
 assert.equal(groups[1].rooms[0],rooms[0]);
 assert.equal(groups[1].rooms[1],rooms[2]);
});
test('Five previews prioritize friends without duplicates or mutation',()=>{
 const players=Array.from({length:12},(_,i)=>({id:String(i),name:'Joueur '+i,avatar:{shape:i%6}}));
 const friends=[{playerKey:'9',name:'Ami',hidden:false},{playerKey:'10',name:'Masqué',hidden:true}];
 const result=roomPreview(players,friends);
 assert.equal(result.length,5);assert.equal(result[0].id,'9');assert.equal(result[0].friend,true);
 assert.equal(new Set(result.map(p=>p.id)).size,5);assert.equal(players[0].id,'0');
 assert.equal(roomPreview(players,[friends[1]])[0].friend,false);
 assert.equal(roomPreview([],[]).length,0);
});
test('Friend presence arriving before the room refresh appears once',()=>{
 const f={code:'ABC',playerKey:'friend',name:'Alice',avatar:{shape:2},hidden:false};
 assert.equal(roomPreview([{id:'other',name:'Bob'}],[f])[0].id,'friend');
 assert.equal(roomPreview([{id:'friend',name:'Alice'}],[f]).length,1);
});

test('Room directory serializes refreshes, skips background tabs and cancels on exit',async()=>{
 const {watchRoomDirectory}=await import('../lib/lobby.mjs');
 const previous={document:globalThis.document,window:globalThis.window,fetch:globalThis.fetch};
 const doc=Object.assign(new EventTarget(),{hidden:true});
 globalThis.document=doc;globalThis.window=new EventTarget();
 const requests=[],delays=[],received=[];
 globalThis.fetch=(url,options)=>new Promise(resolve=>{requests.push(options);delays.push(resolve);});
 const stop=watchRoomDirectory(3000,rooms=>received.push(rooms),()=>received.push('error'));
 try{
  assert.equal(requests.length,0);doc.hidden=false;doc.dispatchEvent(new Event('visibilitychange'));
  globalThis.window.dispatchEvent(new Event('online'));assert.equal(requests.length,1);
  delays.shift()(Response.json({rooms:[{id:'cinema'}]}));await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(received,[[{id:'cinema'}]]);
  globalThis.window.dispatchEvent(new Event('online'));delays.shift()(new Response(null,{status:503}));await new Promise(resolve=>setImmediate(resolve));
  assert.equal(received.at(-1),'error');
  globalThis.window.dispatchEvent(new Event('online'));stop();assert.equal(requests.at(-1).signal.aborted,true);
  delays.shift()(Response.json({rooms:[]}));await new Promise(resolve=>setImmediate(resolve));assert.equal(received.length,2);
 }finally{stop();for(const [key,value] of Object.entries(previous))if(value===undefined)delete globalThis[key];else globalThis[key]=value;}
});

test('Le salon éphémère Quiz Noël figure dans Général',()=>{
 const quiz=THEMES.filter(theme=>theme.id.startsWith('quiz-'));
 const general=quizRoomGroups(quiz).find(group=>group.id==='general');
 assert.ok(general.rooms.some(room=>room.id==='quiz-noel'));
 assert.equal(THEMES[1].id,'noel','Le salon suit le Généraliste dans Kikalmo.');
});
