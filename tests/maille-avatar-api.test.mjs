import assert from 'node:assert/strict';
import {test} from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {identityURI} from './account-modules.mjs';

const site='https://kikalmo.emmanuel-galland117.chatgpt.site';
const city='https://maille-city-kikalmo.emmanuel-galland117.chatgpt.site';
const uri=source=>'data:text/javascript;base64,'+Buffer.from(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText).toString('base64');
const profileURI=uri(readFileSync('lib/profile.ts','utf8'));
const {handleMailleAvatar}=await import(uri(readFileSync('lib/maille-sharing.ts','utf8').replace("'./account-identity'",JSON.stringify(identityURI)).replace("'./profile'",JSON.stringify(profileURI))));
const accountId=crypto.randomUUID(),accountSession=crypto.randomUUID(),otherSession=crypto.randomUUID();
const local={version:1,name:'Original',avatar:{hair:5,costume:132,facewear:94,color:'#ABDDEE',unshared:'private'}};
const updated={version:1,name:'Nouveau',avatar:{hair:2,costume:101,headwear:202,color:'#345678'}};
const day=86400000;

function fixture(){
  let now=Date.now();
  const sql=new DatabaseSync(':memory:');
  sql.exec('CREATE TABLE player_accounts(player TEXT PRIMARY KEY,key_hash TEXT,vault TEXT,profile TEXT,revision INT,sealed_key TEXT); CREATE TABLE account_sessions(token TEXT PRIMARY KEY,player TEXT,expires_at INT);');
  sql.prepare('INSERT INTO player_accounts VALUES (?,?,?,?,?,?)').run(accountId,'private_hash','private_vault',JSON.stringify(local),1,'private_key');
  sql.prepare('INSERT INTO account_sessions VALUES(?,?,?)').run(accountSession,accountId,now+365*day);
  const db={
    prepare(source){
      const make=(args=[])=>({bind:(...values)=>make(values),run:()=>sql.prepare(source).run(...args),first:()=>sql.prepare(source).get(...args)??null});
      return make();
    },
    async batch(stmts){sql.exec('BEGIN');try{const r=stmts.map(s=>s.run());sql.exec('COMMIT');return r;}catch(e){sql.exec('ROLLBACK');throw e;}}
  };
  const send=(method,origin,headers={},body)=>handleMailleAvatar(db,new Request(site+'/api/maille-avatar',{method,headers:{Origin:origin,...headers},...(body===undefined?{}:{body:JSON.stringify(body)})}),now);
  const own=(body,cookie='',origin=site)=>send('POST',origin,{'Content-Type':'application/json',Cookie:cookie},body);
  const read=(link,origin=city)=>send('GET',origin,{Authorization:'Bearer '+link});
  return {sql,send,own,read,advance:days=>now+=days*day};
}
async function consent(f,cookie,profile=local){
  const preview=await f.own({action:'preview'},cookie);
  const p=await preview.json();
  const currentCookie=cookie||preview.headers.get('set-cookie').split(';')[0];
  const result=await f.own({action:'grant',scope:p.scope,profile},currentCookie);
  assert.equal(result.status,200);const body=await result.json();
  return {p,cookie:currentCookie,editor:result.headers.get('set-cookie')?.split(';')[0],...body};
}
test('live account reads fresh authoritative appearance across devices, with no private account fields',async()=>{
  const f=fixture(),cookie='sv_player='+accountSession;
  const grant=await consent(f,cookie);assert.equal(grant.editor,undefined);assert.equal(grant.name,'Original');assert.equal(grant.avatar.unshared,undefined);
  const again=await consent(f,cookie);assert.equal(again.link,grant.link);
  f.sql.prepare('UPDATE player_accounts SET profile=? WHERE player=?').run(JSON.stringify(updated),accountId);
  const response=await f.read(grant.link);assert.equal(response.status,200);assert.equal(response.headers.get('Access-Control-Allow-Origin'),city);assert.equal(response.headers.get('Cache-Control'),'no-store');
  const latest=await response.json();assert.deepEqual(Object.keys(latest).sort(),['avatar','name']);assert.equal(latest.name,'Nouveau');assert.equal(latest.avatar.costume,101);
  const stale=await f.own({action:'grant',scope:grant.p.scope,profile:local},cookie);assert.equal(stale.status,409);
  const other=await f.own({action:'grant',scope:grant.p.scope,profile:local},'sv_player='+otherSession);assert.equal(other.status,409);
});
test('guest edits need both the original browser cookie and an HttpOnly edit secret; older saves cannot overwrite a new outfit',async()=>{
  const f=fixture();const g=await consent(f,'');assert.equal(g.p.connected,false);assert.equal(g.p.profile,null);assert.ok(g.editor);
  assert.notEqual(g.link,g.editor.split('=')[1]);assert.equal((await f.read(g.link)).status,200);
  const body={action:'updateGuest',profile:updated,revision:40};
  assert.equal((await f.own(body,g.cookie)).status,404);
  assert.equal((await f.own(body,'sv_player='+otherSession+'; '+g.editor)).status,404);
  assert.equal((await f.own(body,'sv_player='+accountSession+'; '+g.editor)).status,404);
  assert.equal((await f.own(body,g.cookie+'; '+g.editor)).status,204);
  assert.equal((await f.own({...body,revision:26,profile:local},g.cookie+'; '+g.editor)).status,204);
  const latest=await (await f.read(g.link)).json();assert.equal(latest.avatar.costume,101);assert.equal(latest.name,'Nouveau');
  f.sql.prepare('UPDATE player_accounts SET profile=? WHERE player=?').run(JSON.stringify(local),accountId);
  assert.equal((await (await f.read(g.link)).json()).name,'Nouveau');
});
test('origin and token restrictions, revocation, expiry, and lazy D1 bootstrap before applying migration',async()=>{
  const f=fixture(),grant=await consent(f,'');
  assert.equal((await f.own({action:'preview'},grant.cookie,'https://other.example')).status,403);
  const foreign=await f.read(grant.link,'https://other.example');assert.equal(foreign.status,403);assert.equal(foreign.headers.get('Access-Control-Allow-Origin'),null);
  assert.equal((await f.send('OPTIONS',city)).status,204);
  assert.equal((await f.send('GET',city,{Cookie:grant.cookie})).status,401);
  assert.equal((await f.send('DELETE',city,{Authorization:'Bearer '+grant.link})).status,204);
  assert.equal((await f.read(grant.link)).status,404);
  const second=await consent(f,grant.cookie);assert.notEqual(second.link,grant.link);
  f.advance(65);assert.equal((await f.read(second.link)).status,200);f.advance(84);assert.equal((await f.read(second.link)).status,200);
  f.advance(91);assert.equal((await f.read(second.link)).status,404);
  const next=await consent(f,grant.cookie);assert.notEqual(next.link,second.link);
  f.sql.exec(readFileSync('drizzle/0016_maille_avatar_links.sql','utf8'));
  assert.equal((await f.read(next.link)).status,200);
});
