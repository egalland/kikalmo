import ts from 'typescript';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {roomHref} from '../lib/lobby.mjs';
const source=readFileSync('app/page.tsx','utf8'),start=source.indexOf('async function call('),end=source.indexOf('async function join(',start);
const js=ts.transpileModule(source.slice(start,end),{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText.trim();
const active={current:'new-room'},messages={current:'keep'},countdown={current:'keep'},changes=[];
const create=new Function('fetch','active','lastMessage','countdown','setRoom','setS','return ('+js+');');
const call=create(async()=>Response.json({expired:true,error:'Old room expired'},{status:409}),active,messages,countdown,v=>changes.push(['room',v]),v=>changes.push(['snapshot',v]));
await assert.rejects(()=>call('sync','old-room'));assert.equal(active.current,'new-room');assert.equal(messages.current,'keep');assert.equal(countdown.current,'keep');assert.equal(changes.length,0,'A late response from the old room cannot clear the new session');
await assert.rejects(()=>call('sync','new-room'),e=>e.expired===true);assert.equal(active.current,'new-room');assert.equal(changes.length,0,'Sync expiry preserves current room for automatic recovery');
await assert.rejects(()=>call('answer','new-room'));assert.equal(active.current,'');assert.equal(changes.length,2,'Non-sync expired operations retain their explicit exit behavior');
console.log('Passed room switching: stale old-room expiry cannot clear a newly joined friend room; current-room expiration remains effective.');

const joinSource=source.slice(end,source.indexOf('async function saveProfile(',end));
const compiledJoin=ts.transpileModule(joinSource,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
const ref=current=>({current});
const modes=[],historyUpdates=[],pendingRequest=[],joiningRooms=[];
const ctx={roomHref,busy:false,joining:ref(false),active:ref('cinema'),profile:{name:'Test',avatar:{}},
 setBusy(){},setError(){},setJoiningRoom:value=>joiningRooms.push(value),sound:false,session:ref(1),heardEmotes:ref(new Map()),heardSolves:ref(new Set(['previous'])),
 lastMessage:ref('draft'),lastPhase:ref('old'),countdown:ref('old'),snapshot:ref('old'),latest:ref(9),
 setAnswer(){},setFeedback(){},setQuizVerdict(){},setVerdict(){},setArt(){},setBurst(){},
 setQuizMode:value=>modes.push(value),setRoom(){},receive(){},
 call:action=>action==='join'?new Promise((resolve,reject)=>pendingRequest.push({resolve,reject})):Promise.resolve(),
 location:{search:''},history:{replaceState:(_,__,url)=>historyUpdates.push(url)}};
const join=new Function(...Object.keys(ctx),compiledJoin+';return join;')(...Object.values(ctx));
const failed=join('quiz-mix');await join('quiz-mix');assert.equal(pendingRequest.length,1);
pendingRequest[0].reject(Error('Salon indisponible'));await failed;
assert.deepEqual(joiningRooms,['quiz-mix','']);assert.deepEqual(modes,[]);assert.equal(ctx.active.current,'cinema');assert.equal(ctx.snapshot.current,'old');
const success=join('quiz-mix');pendingRequest[1].resolve({revision:1});await success;
assert.deepEqual(joiningRooms,['quiz-mix','','quiz-mix','']);assert.deepEqual(modes,[true]);assert.equal(ctx.active.current,'quiz-mix');assert.equal(ctx.countdown.current,null);
assert.equal(ctx.lastPhase.current,'');assert.equal(ctx.heardSolves.current,null);assert.deepEqual(historyUpdates,['/quiz?room=quiz-mix']);
