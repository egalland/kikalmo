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
const {profileRedirect}=await import(uri(read('lib/profile-redirect.ts')
  .replace("'./account-identity'",JSON.stringify(identityURI))
  .replace("'./profile-transfer'",JSON.stringify(modules['profile-transfer']))));
const {legacyReturnPath}=await import(modules['profile-transfer']);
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

const visit=(url,cookie='',headers={},method='GET')=>new Request(url,{method,headers:{Cookie:cookie,...headers}});
async function follow(req,db,now){
  const res=await profileRedirect(req,db,now);
  assert.equal(res?.status,307);
  assert.match(res.headers.get('cache-control'),/no-store/);
  assert.equal(res.headers.get('referrer-policy'),'no-referrer');
  assert.equal(res.headers.get('set-cookie'),null);
  return res.headers.get('location');
}
function addSession(f,player=f.owner){
  const token=crypto.randomUUID(),now=Date.now();
  f.sql.prepare('INSERT INTO account_sessions(token,player,created_at,expires_at) VALUES (?,?,?,?)')
    .run(token,player,now,now+3600000);
  return playerCookie(token);
}

test('only completed recovery redirects the returning old session, retaining the requested page',async t=>{
  const f=await fixture(t),flow=await f.start();
  const path='/quiz?room=quiz-cinema&invite=x%2By&invite=deux%20mots';
  const home=visit(source+path,f.old,{'Sec-Fetch-Dest':'document'});
  assert.equal(await profileRedirect(home,f.db),null);
  const redeem=await f.authorize(flow);
  assert.equal(await profileRedirect(home,f.db),null);
  const done=await f.post(destination,flow.browser,redeem);
  const token=cookieValue(done,'sv_player');
  const check=await follow(home,f.db);
  assert.equal(new URL(check).origin,destination);
  assert.notEqual(await follow(home,f.db),check);
  for(const secret of [f.key,f.session,f.owner,token,redeem.code,await playerHash('stats-key:'+f.key)]) {
    assert.ok(!check.includes(secret));
  }
  const final=await follow(visit(check,playerCookie(token)),f.db);
  assert.equal(final,destination+path);
  assert.equal(await profileRedirect(visit(final,playerCookie(token)),f.db),null);
  f.sql.prepare('DELETE FROM account_sessions WHERE token=?').run(token);
  assert.equal(await profileRedirect(home,f.db),null);
});

test('sessions already active on both domains work without a new recovery or a database write',async t=>{
  const f=await fixture(t),current=addSession(f);
  const before=f.sql.prepare('SELECT total_changes() AS n').get().n;
  for(const path of ['/','/?room=cinema','/compte','/profil?id=abc','/boutique/','/cadeau?carte=abc','/statistiques?mode=quiz']){
    const check=await follow(visit(source+path,f.old),f.db);
    assert.equal(await follow(visit(check,current),f.db),destination+path);
  }
  assert.equal(f.sql.prepare('SELECT total_changes() AS n').get().n,before);
});

test('a different account, missing cookies, expired proof or unavailable database keep the old page, without looping',async t=>{
  const f=await fixture(t),current=addSession(f),other=crypto.randomUUID(),now=Date.now();
  f.sql.prepare('INSERT INTO player_accounts(player,key_hash,vault,profile,created_at) VALUES (?,?,?,?,?)')
    .run(other,'different-hash','different-vault','{}',now);
  addSession(f,other);
  const different=addSession(f,other);
  for(const path of ['/','/boutique?a=b%20c&choix=1&choix=2']){
    const check=await follow(visit(source+path,f.old),f.db,now);
    for(const [cookie,db,at] of [['',f.db,now],[different,f.db,now],[current,f.db,now+30000],[current,undefined,now]]){
      const back=await follow(visit(check,cookie),db,at);
      assert.equal(new URL(back).origin,source);
      assert.equal(await profileRedirect(visit(back,f.old),f.db),null);
      assert.equal(legacyReturnPath(new URL(back+'#details')),path+'#details');
    }
    const altered=await follow(visit(check+(path.includes('?')?'&':'?')+'changed=1',current),f.db);
    assert.equal(new URL(altered).origin,source);
  }
});

test('a first visit goes directly to .fr without creating a legacy guest or looking up an account',async()=>{
  const paths=['/','/?room=cinema','/quiz?room=quiz-cinema&invite=x%2By&invite=deux%20mots',
    '/boutique/','/avent','/cadeau?carte=abc','/compte','/profil?id=abc','/statistiques?mode=quiz'];
  for(const path of paths){
    const first=visit(source+path,'',{'Sec-Fetch-Dest':'document'});
    const next=await follow(first,undefined);
    assert.equal(next,destination+path);
    assert.equal(await profileRedirect(visit(next),undefined),null);
  }
  const unrelated='kk_consent=v1-no; kk_visitor='+crypto.randomUUID();
  assert.equal(await follow(visit(source,unrelated,{},'HEAD'),undefined),destination+'/');
});

test('a new visitor can still reach recovery, and background requests never trigger navigation',async()=>{
  for(const req of [
    ...['/transfert','/transfert/','/api/account?transfer=1','/api/profile-transfer','/admin','/sw.js',
      '/favicon.ico','/robots.txt','/sitemap.xml','//example.org','/?__kk_rester=1'].map(p=>visit(source+p)),
    visit(source,'',{},'POST'),visit(source,'',{'Sec-Fetch-Dest':'empty'}),
    visit(source,'',{RSC:'1'}),visit(source,'',{'Next-Router-Prefetch':'1'}),
    visit(destination),visit('https://example.org/'),
  ])assert.equal(await profileRedirect(req,undefined),null);
});

test('existing guests and recovery cookies retain access even if the session lookup cannot run',async()=>{
  for(const cookie of [playerCookie(crypto.randomUUID()),'kk_guest='+crypto.randomUUID(),
    'kk_account_key='+makeKey(),'kk_consent=v1-yes; kk_stats='+makeKey(),'kk_maille_edit=existing']){
    assert.equal(await profileRedirect(visit(source,cookie),undefined),null);
  }
});

test('guests, expired sessions, admin, the recovery flow and background requests stay untouched',async t=>{
  const f=await fixture(t);
  addSession(f);
  for(const req of [
    visit(source,f.local),visit(source,f.old,{},'POST'),
    visit(source,f.old,{'Sec-Fetch-Dest':'empty'}),visit(source,f.old,{RSC:'1'}),
    ...['/transfert','/transfert/','/api/account','/api/profile-transfer','/admin','/sw.js','//example.org'].map(p=>visit(source+p,f.old)),
    visit(destination,f.old),visit('https://example.org/',f.old),
  ])assert.equal(await profileRedirect(req,f.db),null);
  f.sql.prepare('UPDATE account_sessions SET expires_at=0 WHERE token=?').run(f.session);
  assert.equal(await profileRedirect(visit(source,f.old),f.db),null);
});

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
