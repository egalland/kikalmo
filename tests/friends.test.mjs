import {identityURI} from './account-modules.mjs';
import ts from 'typescript';import assert from 'node:assert/strict';import {readFileSync,readdirSync} from 'node:fs';import {DatabaseSync} from 'node:sqlite';import {economyURI} from './economy-modules.mjs';
const compile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText,uri=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const profile=uri(compile(readFileSync('lib/profile.ts','utf8'))),themes=uri(compile(readFileSync('lib/themes.ts','utf8'))),friends=uri(compile(readFileSync('lib/friends.ts','utf8').replace("'./themes'",JSON.stringify(themes)).replace("'./profile'",JSON.stringify(profile))));
const sql=new DatabaseSync(':memory:');for(const file of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())sql.exec(readFileSync('drizzle/'+file,'utf8'));
const db={async batch(list){sql.exec('BEGIN');try{const out=[];for(const statement of list)out.push(await statement.run());sql.exec('COMMIT');return out;}catch(e){sql.exec('ROLLBACK');throw e;}},prepare(q){let values=[];return{bind(...v){values=v;return this},async first(){return sql.prepare(q).get(...values)||null},async all(){return{results:sql.prepare(q).all(...values)}},async run(){const result=sql.prepare(q).run(...values);return{meta:{changes:Number(result.changes)}}}}}};
globalThis.friendsDB=db;
const source=readFileSync('app/api/friends/route.ts','utf8').replaceAll("'../../../lib/account-identity'",JSON.stringify(identityURI)).replaceAll("'./account-identity'",JSON.stringify(identityURI)).replace("import {env} from 'cloudflare:workers';",'const env={DB:globalThis.friendsDB};').replace("'../../../lib/profile'",JSON.stringify(profile)).replace("'../../../lib/economy'",JSON.stringify(economyURI)).replace("'../../../lib/friends'",JSON.stringify(friends));
const api=await import(uri(compile(source)));const originalNow=Date.now;let now=1800000000000;Date.now=()=>now;
async function request(cookie='',body,origin='https://test.local'){const req=new Request('https://test.local/api/friends',{method:body?'POST':'GET',headers:{Cookie:cookie,Origin:origin,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});const r=await(body?api.POST(req):api.GET(req));return{status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]||cookie};}
try{
 const anonymous=await request();assert.equal(anonymous.data.me,null);assert.equal(anonymous.cookie,'');
 const a=await request('',{action:'register',name:'Alice',avatar:{costume:39}}),b=await request('',{action:'register',name:'Bob'}),c=await request('',{action:'register',name:'Carol'});assert.equal(a.status,200);assert.match(a.data.me.code,/^[A-F0-9]{16}$/);assert.notEqual(a.cookie,b.cookie);
 const aid=a.cookie.split('=')[1],bid=b.cookie.split('=')[1];assert.ok(!JSON.stringify(a.data).includes(aid));assert.equal(JSON.parse(sql.prepare('SELECT avatar FROM friend_profiles WHERE player=?').get(aid).avatar).costume,undefined,'Paid appearance cannot be forged through friend profiles');
 assert.equal((await request('',{action:'pulse',name:'X'})).status,401);assert.equal((await request(a.cookie,{action:'visibility',visible:false},'https://evil.test')).status,403);
 assert.equal((await request(a.cookie,{action:'request',code:a.data.me.code})).status,400);
 await request(a.cookie,{action:'request',code:b.data.me.code.match(/.{1,4}/g).join('-')});let snapshot=(await request(b.cookie)).data;assert.equal(snapshot.incoming.length,1);assert.equal(snapshot.incoming[0].online,false);assert.equal(snapshot.incoming[0].room,null);
 await request(a.cookie,{action:'accept',code:b.data.me.code});assert.equal((await request(a.cookie)).data.friends.length,0,'Sender cannot accept their own request');
 await request(b.cookie,{action:'accept',code:a.data.me.code});assert.equal((await request(a.cookie)).data.friends.length,1);
 sql.prepare('INSERT INTO rooms(id,state,revision) VALUES(?,?,0)').run('cinema',JSON.stringify({players:[{id:bid,seen:now}]}));
 snapshot=(await request(a.cookie)).data;assert.equal(snapshot.friends[0].name,'Bob');assert.equal(snapshot.friends[0].room,'cinema');assert.equal(snapshot.friends[0].online,true);assert.ok(!JSON.stringify(snapshot).includes(bid),'Public codes must never expose session identity');
 assert.equal((await request(c.cookie,{action:'locate',code:b.data.me.code})).status,409,'Non-friends cannot locate a player');assert.equal((await request(a.cookie,{action:'locate',code:b.data.me.code})).data.room,'cinema');
 sql.prepare('UPDATE rooms SET state=? WHERE id=?').run(JSON.stringify({players:[{id:bid,seen:now},...Array.from({length:29},()=>({id:crypto.randomUUID(),seen:now}))]}),'cinema');assert.equal((await request(a.cookie,{action:'locate',code:b.data.me.code})).status,409,'Panel must keep a full-room error rather than pretending to join');sql.prepare('UPDATE rooms SET state=? WHERE id=?').run(JSON.stringify({players:[{id:bid,seen:now}]}),'cinema');
 await request(b.cookie,{action:'visibility',visible:false});snapshot=(await request(a.cookie)).data;assert.equal(snapshot.friends[0].room,null);assert.equal(snapshot.friends[0].online,false);assert.equal((await request(a.cookie,{action:'locate',code:b.data.me.code})).status,409);
 await request(b.cookie,{action:'visibility',visible:true});now+=12001;assert.equal((await request(a.cookie,{action:'locate',code:b.data.me.code})).status,409,'Stale room presence must not permit a join');
 await request(a.cookie,{action:'block',code:b.data.me.code});assert.equal((await request(a.cookie)).data.friends.length,0);assert.equal((await request(b.cookie)).data.friends.length,0);assert.equal((await request(b.cookie,{action:'request',code:a.data.me.code})).status,403);
 await request(a.cookie,{action:'unblock',code:b.data.me.code});await Promise.all([request(a.cookie,{action:'request',code:b.data.me.code}),request(b.cookie,{action:'request',code:a.data.me.code})]);assert.equal(sql.prepare('SELECT count(*) AS n FROM friend_links').get().n,1,'Simultaneous crossed requests cannot create duplicate pairs');
 const pending=sql.prepare('SELECT requester,recipient FROM friend_links').get();const recipient=pending.recipient===aid?a:b,requester=pending.requester===aid?a:b;await request(recipient.cookie,{action:'accept',code:requester.data.me.code});assert.equal((await request(a.cookie)).data.friends.length,1);
 await request(c.cookie,{action:'remove',code:a.data.me.code});assert.equal((await request(a.cookie)).data.friends.length,1,'Third party cannot remove another friendship');await request(a.cookie,{action:'remove',code:b.data.me.code});assert.equal((await request(b.cookie)).data.friends.length,0);
 console.log('Passed friends: identity isolation, real requests/acceptance, forged appearance, current/stale/hidden presence, authoritative join lookup, blocks, crossed requests and scoped removal.');
 // A stale notification may no longer refer to the incoming request from this person.
 const firstRequest=now;
 const reply=(action,requestedAt)=>request(b.cookie,{action,code:a.data.me.code,requestedAt});
 await request(a.cookie,{action:'request',code:b.data.me.code});
 await request(a.cookie,{action:'cancel',code:b.data.me.code});
 now+=1000;
 await request(a.cookie,{action:'request',code:b.data.me.code});
 for(const action of ['accept','decline']){
  assert.equal((await reply(action,firstRequest)).status,409);
  for(const invalid of [null,0.5,-1,String(now),{},true]){
   assert.equal((await reply(action,invalid)).status,400);
  }
 }
 assert.equal((await request(b.cookie)).data.incoming.length,1);
 assert.equal((await reply('decline',now)).status,200);
 assert.equal((await reply('decline',now)).status,409);
 now+=1000;
 await request(a.cookie,{action:'request',code:b.data.me.code});
 const decisions=await Promise.all([reply('accept',now),reply('accept',now)]);
 assert.deepEqual(decisions.map(r=>r.status).sort(),[200,409]);
 assert.equal((await request(b.cookie)).data.friends.length,1);
 const d=await request('',{action:'register',name:'Dora'}),did=d.cookie.split('=')[1],eid=crypto.randomUUID(),ecookie='sv_player='+eid;
 sql.prepare('INSERT INTO rooms(id,state,revision) VALUES(?,?,0)').run('food',JSON.stringify({players:[{id:did,name:'Dora',seen:now},{id:eid,name:'Eli',avatar:{shape:2},seen:now}]}));
 assert.equal((await request(c.cookie,{action:'request-room',room:'food',target:eid.slice(0,8)})).status,403,'Must share the live room');
 const shortcut=await request(d.cookie,{action:'request-room',room:'food',target:eid.slice(0,8)});assert.equal(shortcut.status,200);assert.equal(shortcut.data.outgoing.length,1);assert.equal(shortcut.data.roomTarget.id,eid.slice(0,8));assert.ok(!JSON.stringify(shortcut.data).includes(eid),'Shortcuts never expose session cookies');
 const eli=(await request(ecookie)).data;assert.equal(eli.incoming[0].name,'Dora');assert.equal(eli.me.code,shortcut.data.roomTarget.code);
 await request(d.cookie,{action:'request-room',room:'food',target:eid.slice(0,8)});assert.equal(sql.prepare('SELECT count(*) n FROM friend_links WHERE requester=?').get(did).n,1);
 await request(ecookie,{action:'accept',code:d.data.me.code});assert.equal((await request(d.cookie)).data.friends[0].name,'Eli');assert.equal((await request(d.cookie)).data.friends[0].playerKey,eid.slice(0,8),'Room identity is available before an Add click');
 await request(ecookie,{action:'visibility',visible:false});await request(d.cookie,{action:'request-room',room:'food',target:eid.slice(0,8)});assert.equal((await request(ecookie)).data.me.visible,false,'A room shortcut preserves existing privacy choices');
 await request(ecookie,{action:'block',code:d.data.me.code});assert.equal((await request(d.cookie,{action:'request-room',room:'food',target:eid.slice(0,8)})).status,403);
 const blockedByRoom=await request(d.cookie,{action:'block-room',room:'food',target:eid.slice(0,8)});assert.equal(blockedByRoom.status,200);assert.equal(blockedByRoom.data.blocked[0].playerKey,eid.slice(0,8));
 now+=12000;assert.equal((await request(d.cookie,{action:'request-room',room:'food',target:eid.slice(0,8)})).status,403,'Presence expires exactly at twelve seconds');
 console.log('Passed room friend shortcuts: shared live room, automatic public contact, recipient acceptance, idempotence, session isolation, preserved visibility and blocking.');
}finally{Date.now=originalNow;delete globalThis.friendsDB;}
