import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {createRequire} from 'node:module';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import * as lobby from '../lib/lobby.mjs';

const {roomPreview}=lobby;
const require=createRequire(import.meta.url);
function load(file,dependencies={}){
 const {outputText}=ts.transpileModule(readFileSync(file,'utf8'),{
  fileName:file,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}
 });
 const exports={};
 new Function('require','exports',outputText)(name=>dependencies[name]??require(name),exports);
 return exports;
}
const themes=load('lib/themes.ts');
const badges=load('lib/player-badges.ts');
const {THEMES,QUIZ_THEMES}=themes;
const {default:LobbyRooms}=load('app/components/LobbyRooms.tsx',{
 '../../lib/themes':themes,'../../lib/lobby.mjs':lobby,'../../lib/player-badges':badges,
 './Avatar':{default:()=>null},'./QuizWoolArt':load('app/components/QuizWoolArt.tsx'),
});
function renderRooms(themes,rooms=[],badgeProgress){
 return renderToStaticMarkup(createElement(LobbyRooms,{themes,rooms,badgeProgress,friends:[],loaded:true,disabled:false,onJoin:()=>{}}));
}

test('Each game lists every available room once without category buttons',()=>{
 for(const themes of [QUIZ_THEMES,THEMES.filter(t=>t.id.startsWith('quiz-')),THEMES.filter(t=>!t.id.startsWith('quiz-'))]){
  const html=renderRooms(themes);
  assert.equal((html.match(/<(?:a|button) /g)??[]).length,themes.length);
  assert.deepEqual(Array.from(html.matchAll(/data-room-theme="([^"]+)"/g),m=>m[1]),themes.map(t=>t.id.replace(/^quiz-/,'')));
  assert.doesNotMatch(html,/aria-pressed|quiz-categories|\?room=/);
  assert.equal((html.match(/<a /g)??[]).length,themes.filter(t=>!t.id.endsWith('noel')).length);
 }
});

test('Occupied and resumable quiz rooms keep their live state and directory order',()=>{
 const rooms=QUIZ_THEMES.map(t=>({...t,count:t.id==='quiz-series'?1:0,resumable:t.id==='quiz-cinema'}));
 const html=renderRooms(QUIZ_THEMES,[...rooms].reverse());
 assert.match(html,/En cours.*data-room-theme="series".*1 joueur.*Rejoindre.*Salons libres.*data-room-theme="cinema".*Reprendre/);
 assert.equal((html.match(/<(?:a|button) /g)??[]).length,QUIZ_THEMES.length);
});

test('Each room shows its own badge progress when available, including both Christmas rooms',()=>{
 const progress=badges.badgeProgress({general:4,'quiz-general':24,cinema:4,'quiz-cinema':24,noel:3,'quiz-noel':7});
 const rooms=THEMES.map(t=>({...t,count:t.id==='general'||t.id==='quiz-noel'?1:0,resumable:t.id==='quiz-general'}));
 const html=renderRooms(THEMES,rooms,progress);
 assert.equal((html.match(/class="room-tile-meter"/g)??[]).length,THEMES.length);
 const cards=html.match(/<(?:a|button) .*?<\/(?:a|button)>/g);
 assert.equal(cards.length,THEMES.length);
 for(const tile of cards){
  assert.match(tile,/<span class="room-tile-xp" aria-hidden="true">XP<\/span>.*room-tile-track/);
  assert.match(tile,/class="sr-only">Écusson [^<]+ sur \d+ XP<\/span>/);
 }
 const card=(mode,theme)=>cards.find(c=>c.includes(`data-room-theme="${theme}" data-room-mode="${mode}"`));
 assert.match(card('kikalmo','general'),/Rejoindre.*width:20%.*Bronze · 4\/20/);
 assert.match(card('kikalmo','general'),/Écusson Le grand mélange, palier Bronze, 4 sur 20 XP/);
 assert.match(card('quiz','general'),/Reprendre.*width:40%.*Argent · 24\/60/);
 assert.match(card('kikalmo','cinema'),/width:40%.*Bronze · 4\/10/);
 assert.match(card('quiz','cinema'),/width:80%.*Argent · 24\/30/);
 assert.match(card('kikalmo','noel'),/width:60%.*Bronze · 3\/5/);
 assert.match(card('quiz','noel'),/Rejoindre.*Argent · 7\/15/);
 assert.doesNotMatch(renderRooms(THEMES,rooms),/room-tile-meter/);
});

test('A completed badge fills its track without overflowing',()=>{
 const themes=THEMES.filter(t=>t.id==='cinema');
 const html=renderRooms(themes,[],badges.badgeProgress({cinema:310}));
 assert.match(html,/room-tile-track.*width:100%.*Diamant ✓ · 300\/300/);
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

test('Christmas rooms are visible when scheduled and absent outside the event',()=>{
 const quiz=THEMES.filter(theme=>theme.id.startsWith('quiz-'));
 assert.match(renderRooms(quiz),/data-room-theme="noel"[^>]*data-room-mode="quiz"/);
 assert.doesNotMatch(renderRooms(QUIZ_THEMES),/data-room-theme="noel"/);
 assert.equal(THEMES[1].id,'noel','Le salon suit le Généraliste dans Kikalmo.');
});

test('An ordinary click joins directly, a modified click opens the public sample, and full rooms stay closed',()=>{
 const theme=THEMES.find(t=>t.id==='cinema');
 const joins=[];
 const renderLink=(count=0,loaded=true)=>{
  const tree=LobbyRooms({themes:[theme],rooms:[{...theme,count}],friends:[],loaded,disabled:false,onJoin:id=>joins.push(id)});
  function find(node){
   if(Array.isArray(node))return node.map(find).find(Boolean);
   if(!node?.props)return;
   if(node.props.room===undefined)return find(node.props.children);
   return node.type(node.props);
  }
  return find(tree);
 };
 let prevented=0;
 const click={button:0,preventDefault:()=>{prevented++;}};
 const link=renderLink();
 assert.equal(link.type,'a');
 assert.equal(link.props.href,'/salons/cinema');
 link.props.onClick({...click,ctrlKey:true});
 link.props.onClick({...click,button:1});
 assert.equal(prevented,0);
 renderLink(30).props.onClick(click);
 renderLink(0,false).props.onClick(click);
 assert.deepEqual(joins,[]);
 link.props.onClick(click);
 renderLink(2).props.onClick(click);
 assert.deepEqual(joins,['cinema','cinema']);
 assert.equal(prevented,4);
});
