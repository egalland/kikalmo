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
