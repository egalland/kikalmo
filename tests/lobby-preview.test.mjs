import {test} from 'node:test';
import assert from 'node:assert/strict';
import {roomPreview} from '../lib/lobby.mjs';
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
