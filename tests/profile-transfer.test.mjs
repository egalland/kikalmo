import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {test} from 'node:test';
import ts from 'typescript';
import {identityURI} from './account-modules.mjs';

const source='https://kikalmo.emmanuel-galland117.chatgpt.site';
const destination='https://kikalmo.fr';
const lifetime=300_000;
const read=file=>readFileSync(file,'utf8');
const uri=source=>'data:text/javascript;base64,'+Buffer.from(ts.transpileModule(source,{
  compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022},
}).outputText).toString('base64');
const modules={
  'account-identity':identityURI,
  'admin-auth':uri(read('lib/admin-auth.ts')),
  'profile-transfer':uri(read('lib/profile-transfer.ts')),
  recovery:uri(read('lib/recovery.ts')),
  analytics:uri(read('lib/analytics.ts').replace(/import .* from '\.\/game';/,'const QUESTIONS=[];')),
};
let server=read('lib/profile-transfer-server.ts');
for(const [name,path] of Object.entries(modules))server=server.replace("'./"+name+"'",JSON.stringify(path));
const {transferProfile}=await import(uri(server));
const {playerHash}=await import(modules.analytics);
const {accountSession}=await import(identityURI);
const {sealRecovery,makeKey}=await import(modules.recovery);
const migrations=readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort().map(f=>read('drizzle/'+f)).join('\n');

function database(t){
  const sql=new DatabaseSync(':memory:');
  t.after(()=>sql.close());
  sql.exec(migrations);
  const db={
    prepare(query){
      const stmt=sql.prepare(query);
      const bound=(values=[])=>({
        bind:(...args)=>bound(args),
        first:()=>stmt.get(...values)??null,
        run:()=>({meta:{changes:Number(stmt.run(...values).changes)}}),
        all(){return stmt.columns().length?{results:stmt.all(...values)}:{results:[],...this.run()};},
      });
      return bound();
    },
    batch(statements){
      sql.exec('BEGIN');
      try{
        const results=statements.map(stmt=>stmt.all());
        sql.exec('COMMIT');
        return results;
      }catch(error){sql.exec('ROLLBACK');throw error;}
    },
  };
  return {sql,db};
}

const playerCookie=token=>'sv_player='+token;
const request=(site,cookie,body,origin=site)=>new Request(site+'/api/profile-transfer',{
  method:'POST',headers:{Origin:origin,Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify(body),
});
const cookieValue=(response,name)=>response.headers.getSetCookie().find(c=>c.startsWith(name+'='))?.split(';')[0].slice(name.length+1);
async function rejected(pending){
  const response=await pending;
  assert.ok(response.status>=400&&response.status<500,'expected refusal, received '+response.status);
  assert.equal(cookieValue(response,'sv_player'),undefined);
  assert.equal(typeof (await response.json()).error,'string');
}

async function fixture(t,{sealed=false,keyCookie}={}){
  const {sql,db}=database(t);
  const env={DB:db,KIKALMO_RECOVERY_SECRET:'test-recovery-only'};
  const owner=crypto.randomUUID(),session=crypto.randomUUID(),guest=crypto.randomUUID();
  const key=makeKey(),hash=await playerHash('stats-key:'+key);
  const old=playerCookie(session)+(keyCookie?'; kk_account_key='+(keyCookie==='valid'?key:makeKey()):'');
  const local=playerCookie(guest);
  const scope=await playerHash('account-view:'+session);
  const profile=JSON.stringify({version:1,name:'Original',avatar:{costume:39}});
  let now=Date.now();
  sql.prepare('INSERT INTO player_accounts(player,key_hash,vault,profile,revision,created_at,sealed_key) VALUES (?,?,?,?,?,?,?)')
    .run(owner,hash,hash,profile,3,now,sealed?await sealRecovery(key,hash,env):null);
  sql.prepare('INSERT INTO account_sessions(token,player,created_at,expires_at) VALUES (?,?,?,?)')
    .run(session,owner,now,now+86400000);
  const post=(site,cookie,body,origin)=>transferProfile(request(site,cookie,body,origin),env,now);
  const start=async()=>{
    const response=await post(destination,local,{action:'start'});
    assert.equal(response.status,200);
    assert.match(response.headers.get('cache-control'),/no-store/);
    const body=await response.json();
    assert.deepEqual(Object.keys(body),['challenge']);
    assert.match(body.challenge,/^[0-9a-f]{64}$/);
    const binding=response.headers.getSetCookie().find(c=>c.startsWith('__Host-kk_move='));
    assert.match(binding,/; HttpOnly/i);
    assert.match(binding,/; Secure/i);
    assert.match(binding,/; Max-Age=300(?:;|$)/i);
    assert.doesNotMatch(binding,/; Domain=/i);
    const proof=binding.split(';')[0];
    return {proof,browser:local+'; '+proof,approval:{action:'authorize',challenge:body.challenge,scope}};
  };
  const authorize=async({approval})=>{
    const response=await post(source,old,approval);
    assert.equal(response.status,200);
    assert.match(response.headers.get('cache-control'),/no-store/);
    const body=await response.json();
    assert.deepEqual(Object.keys(body),['code']);
    assert.match(body.code,/^[0-9a-f]{64}$/);
    assert.notEqual(body.code,approval.challenge);
    return {action:'redeem',code:body.code};
  };
  return {sql,db,post,start,authorize,old,local,owner,guest,session,profile,key,advance:ms=>now+=ms};
}

test('a session alone transfers the same profile to a fresh session without returning a key',async t=>{
  const f=await fixture(t),flow=await f.start(),redeem=await f.authorize(flow);
  const response=await f.post(destination,flow.browser,redeem);
  assert.equal(response.status,200);
  assert.deepEqual(await response.json(),{ok:true});
  assert.match(response.headers.get('cache-control'),/no-store/);
  const token=cookieValue(response,'sv_player');
  assert.ok(token&&![f.session,f.guest,f.owner].includes(token));
  assert.equal(cookieValue(response,'kk_guest'),f.guest);
  assert.equal(cookieValue(response,'__Host-kk_move'),'');
  assert.ok(!cookieValue(response,'kk_account_key'));
  const imported=await accountSession(f.db,request(destination,playerCookie(token)));
  assert.equal(imported.player,f.owner);
  assert.equal(imported.profile,f.profile);
  assert.equal(imported.revision,3);
  assert.equal((await accountSession(f.db,request(source,f.old))).player,f.owner);
  assert.equal(f.sql.prepare('SELECT count(*) AS n FROM player_accounts').get().n,1);
});

for(const [sealed,keyCookie] of [[true,'valid'],[true,'invalid'],[true,undefined],[false,'valid']]){
  test('key export capability with sealed key '+sealed+' and '+(keyCookie??'missing')+' cookie',async t=>{
    const f=await fixture(t,{sealed,keyCookie}),flow=await f.start(),redeem=await f.authorize(flow);
    const pending=JSON.stringify(f.sql.prepare('SELECT * FROM profile_transfers').get());
    assert.ok(!pending.includes(f.key)&&!pending.includes(redeem.code));
    const response=await f.post(destination,flow.browser,redeem);
    assert.equal(response.status,200);
    assert.deepEqual(await response.json(),{ok:true});
    if(sealed&&keyCookie==='valid'){
      assert.equal(cookieValue(response,'kk_account_key'),f.key);
      const cookie=response.headers.getSetCookie().find(c=>c.startsWith('kk_account_key='));
      assert.match(cookie,/; HttpOnly/i);
      assert.match(cookie,/; Secure/i);
    }else assert.ok(!cookieValue(response,'kk_account_key'));
  });
}

test('each step requires its exact HTTPS host and a matching Origin',async t=>{
  const f=await fixture(t);
  for(const [site,origin] of [[source,source],[destination,source],['http://kikalmo.fr'],['https://kikalmo.fr.example']]){
    await rejected(f.post(site,f.local,{action:'start'},origin));
  }
  const flow=await f.start();
  await rejected(f.post(destination,f.old,flow.approval));
  await rejected(f.post(source,f.old,flow.approval,destination));
  await rejected(f.post(source+'.example',f.old,flow.approval));
  const redeem=await f.authorize(flow);
  await rejected(f.post(source,flow.browser,redeem));
  await rejected(f.post(destination,flow.browser,redeem,source));
  assert.equal((await f.post(destination,flow.browser,redeem)).status,200);
});

test('authorization requires a live source account and its current account scope',async t=>{
  const f=await fixture(t),flow=await f.start();
  await rejected(f.post(source,f.local,flow.approval));
  await rejected(f.post(source,f.old,{...flow.approval,scope:undefined}));
  await rejected(f.post(source,f.old,{...flow.approval,scope:await playerHash('account-view:'+f.guest)}));
  await rejected(f.post(source,f.old,{...flow.approval,challenge:'0'.repeat(64)}));
  await f.authorize(flow);
});

test('only the browser and guest that started the transfer can finish it',async t=>{
  const f=await fixture(t),flow=await f.start(),other=await f.start(),redeem=await f.authorize(flow);
  await rejected(f.post(destination,f.local,redeem));
  await rejected(f.post(destination,other.browser,redeem));
  await rejected(f.post(destination,playerCookie(crypto.randomUUID())+'; '+flow.proof,redeem));
  assert.equal((await f.post(destination,flow.browser,redeem)).status,200);
});

test('a challenge and its code are single-use even for simultaneous returns',async t=>{
  const f=await fixture(t),flow=await f.start(),redeem=await f.authorize(flow);
  await rejected(f.post(source,f.old,flow.approval));
  const finish=()=>f.post(destination,flow.browser,redeem);
  const responses=await Promise.all([finish(),finish()]);
  assert.equal(responses.filter(r=>r.status===200).length,1);
  await rejected(responses.find(r=>r.status!==200));
  await rejected(finish());
  assert.equal(f.sql.prepare('SELECT count(*) AS n FROM account_sessions').get().n,2);
});

test('a connected destination account cannot be silently replaced',async t=>{
  const f=await fixture(t);
  const flow=await f.start(),redeem=await f.authorize(flow);
  // Creating an account in another tab can promote the guest UUID without changing its cookie.
  const now=Date.now();
  f.sql.prepare('INSERT INTO player_accounts(player,key_hash,vault,profile,created_at) VALUES (?,?,?,?,?)')
    .run(f.guest,'local-key-hash','local-vault','{}',now);
  f.sql.prepare('INSERT INTO account_sessions(token,player,created_at,expires_at) VALUES (?,?,?,?)')
    .run(f.guest,f.guest,now,now+86400000);
  await rejected(f.post(destination,f.local,{action:'start'}));
  await rejected(f.post(destination,flow.browser,redeem));
  assert.equal((await accountSession(f.db,request(destination,f.local))).player,f.guest);
  assert.equal(f.sql.prepare('SELECT count(*) AS n FROM account_sessions').get().n,2);
});

test('transfer respects the same 100 active sessions limit as manual import',async t=>{
  const f=await fixture(t),now=Date.now();
  const add=f.sql.prepare('INSERT INTO account_sessions(token,player,created_at,expires_at) VALUES (?,?,?,?)');
  for(let i=1;i<100;i++)add.run(crypto.randomUUID(),f.owner,now,now+86400000);
  const full=await f.start();
  await rejected(f.post(destination,full.browser,await f.authorize(full)));
  f.sql.prepare('UPDATE account_sessions SET expires_at=0 WHERE token=(SELECT token FROM account_sessions WHERE token<>? LIMIT 1)').run(f.session);
  const room=await f.start();
  assert.equal((await f.post(destination,room.browser,await f.authorize(room))).status,200);
});

for(const stage of ['challenge','code']){
  test('an expired '+stage+' cannot advance the transfer',async t=>{
    const f=await fixture(t),flow=await f.start();
    f.advance(lifetime-1);
    const redeem=stage==='code'?await f.authorize(flow):null;
    f.advance(1);
    await rejected(redeem?f.post(destination,flow.browser,redeem):f.post(source,f.old,flow.approval));
  });
}

for(const [change,statement] of [
  ['logout','DELETE FROM account_sessions WHERE token=?'],
  ['session expiry','UPDATE account_sessions SET expires_at=0 WHERE token=?'],
  ['key rotation',"UPDATE player_accounts SET key_hash='rotated' WHERE player=?"],
]){
  test('pending authorization is invalidated on '+change,async t=>{
    const f=await fixture(t),flow=await f.start(),redeem=await f.authorize(flow);
    f.sql.prepare(statement).run(change==='key rotation'?f.owner:f.session);
    await rejected(f.post(destination,flow.browser,redeem));
    assert.equal(f.sql.prepare('SELECT count(*) AS n FROM account_sessions WHERE token<>?').get(f.session).n,0);
  });
}
