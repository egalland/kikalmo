import {accountSession,resolvePlayer,sessionToken,accountCookie} from './account-identity';
import {playerHash} from './analytics';
import {privateHeaders,sameOrigin} from './admin-auth';
import {CURRENT_ORIGIN,LEGACY_ORIGIN} from './profile-transfer';
import {openRecovery} from './recovery';

const lifetime = 300;
const random = () => Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2,'0')).join('');
const valid = (value:unknown):value is string => typeof value==='string' && /^[a-f0-9]{64}$/.test(value);
const challengeFor = (guest:string, proof:string) => playerHash('transfer-v1:'+guest+':'+proof);
const codeHash = (code:string) => playerHash('transfer-code:'+code);
const validKey = (value?:string):value is string => !!value && /^KK1_[a-zA-Z0-9_-]{43}$/.test(value);
function proofCookie(value:string){
  return '__Host-kk_move='+value+'; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age='+(value?lifetime:0);
}
function reply(body:unknown,status=200,cookies:string[]=[]){
  const headers=new Headers(privateHeaders);
  headers.set('Referrer-Policy','no-referrer');
  for(const cookie of cookies)headers.append('Set-Cookie',cookie);
  return Response.json(body,{status,headers});
}
const invalid=()=>reply({error:'Ce transfert a expiré ou le profil a changé. Recommencez sur Kikalmo.fr.'},409);

async function authorize(db:D1Database,req:Request,challenge:string,scope:string,now:number){
  const token=sessionToken(req);
  const account=await accountSession(db,req);
  if(!account||!token||scope!==await playerHash('account-view:'+token))return invalid();
  const cookies=req.headers.get('cookie')||'';
  const key=cookies.match(/(?:^|;\s*)kk_account_key=([^;]+)/)?.[1]||cookies.match(/(?:^|;\s*)kk_stats=([^;]+)/)?.[1];
  const hasKey=validKey(key)&&await playerHash('stats-key:'+key)===account.key_hash;
  // Return an independent one-time code only to the browser that confirmed the profile.
  const code=random();
  const saved=await db.prepare(
    'UPDATE profile_transfers SET code_hash=?,source_session=?,key_hash=?,has_key=? '+
    'WHERE challenge=? AND expires_at>? AND code_hash IS NULL AND EXISTS ('+
    'SELECT 1 FROM account_sessions s JOIN player_accounts a ON a.player=s.player '+
    'WHERE s.token=? AND s.expires_at>? AND a.key_hash=?)'
  ).bind(await codeHash(code),token,account.key_hash,hasKey?1:0,challenge,now,token,now,account.key_hash).run();
  return saved.meta.changes===1?reply({code}):invalid();
}

async function redeem(db:D1Database,env:Cloudflare.Env,guest:string,challenge:string,code:string,now:number){
  const hash=await codeHash(code), token=crypto.randomUUID();
  // Recheck the session, its key and the destination inside the same transaction that
  // consumes the code. Concurrent callbacks cannot both create a session.
  const grant=' FROM profile_transfers t JOIN account_sessions s ON s.token=t.source_session '+
    'JOIN player_accounts a ON a.player=s.player AND a.key_hash=t.key_hash '+
    'WHERE t.challenge=? AND t.code_hash=? AND t.expires_at>? AND s.expires_at>?';
  const [capability,created]=await db.batch([
    db.prepare('SELECT a.key_hash,a.sealed_key'+grant+' AND t.has_key=1').bind(challenge,hash,now,now),
    db.prepare('INSERT INTO account_sessions(token,player,created_at,expires_at) SELECT ?,a.player,?,?'+grant+
      ' AND NOT EXISTS (SELECT 1 FROM account_sessions WHERE token=?)'+
      ' AND NOT EXISTS (SELECT 1 FROM player_accounts WHERE player=?)'+
      ' AND (SELECT count(*) FROM account_sessions WHERE player=a.player AND expires_at>?)<100')
      .bind(token,now,now+395*86400000,challenge,hash,now,now,guest,guest,now),
    db.prepare('DELETE FROM profile_transfers WHERE challenge=? AND code_hash=?').bind(challenge,hash),
  ]);
  if(created.meta.changes!==1)return invalid();
  const cookies=[accountCookie(token),proofCookie(''),
    'kk_guest='+guest+'; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=2592000'];
  // Carry over the ability to export the key only if the original browser proved
  // it had it. The key stays server-side and in HttpOnly cookies throughout.
  const row=capability.results[0] as {key_hash:string;sealed_key:string|null}|undefined;
  let key:string|undefined;
  if(row?.sealed_key){
    const restored=await openRecovery(row.sealed_key,row.key_hash,env).catch(()=>undefined);
    if(validKey(restored)&&await playerHash('stats-key:'+restored)===row.key_hash)key=restored;
  }
  cookies.push('kk_account_key='+(key||'')+'; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age='+(key?34128000:0));
  return reply({ok:true},200,cookies);
}

export async function transferProfile(req:Request,environment:Cloudflare.Env,now=Date.now()):Promise<Response>{
  const origin=new URL(req.url).origin;
  if(req.method!=='POST'||!sameOrigin(req)||![CURRENT_ORIGIN,LEGACY_ORIGIN].includes(origin)){
    return reply({error:'Origine refusée.'},403);
  }
  if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||''))return reply({error:'Format invalide.'},415);
  if(Number(req.headers.get('content-length'))>1024)return reply({error:'Demande trop volumineuse.'},413);
  try{
    const raw=await req.text();
    if(raw.length>1024)return reply({error:'Demande trop volumineuse.'},413);
    const body=JSON.parse(raw) as {action?:unknown;challenge?:unknown;scope?:unknown;code?:unknown}|null;
    const db=environment.DB!;
    if(body?.action==='authorize'){
      if(origin!==LEGACY_ORIGIN||!valid(body.challenge)||!valid(body.scope))return invalid();
      return await authorize(db,req,body.challenge,body.scope,now);
    }
    if(origin!==CURRENT_ORIGIN||(body?.action!=='start'&&body?.action!=='redeem'))return invalid();
    const guest=sessionToken(req);
    if(!guest||await accountSession(db,req)||await resolvePlayer(db,req)!==guest)return invalid();
    if(body.action==='start'){
      // The proof never leaves the new host. A challenge or a copied return link
      // alone is insufficient to sign in, even during the five-minute window.
      const proof=random(),challenge=await challengeFor(guest,proof);
      await db.batch([
        db.prepare('DELETE FROM profile_transfers WHERE expires_at<=?').bind(now),
        db.prepare('INSERT INTO profile_transfers(challenge,expires_at) VALUES(?,?)').bind(challenge,now+lifetime*1000),
      ]);
      return reply({challenge},200,[proofCookie(proof)]);
    }
    const proof=req.headers.get('cookie')?.match(/(?:^|;\s*)__Host-kk_move=([^;]+)/)?.[1];
    if(!valid(proof)||!valid(body.code))return invalid();
    return await redeem(db,environment,guest,await challengeFor(guest,proof),body.code,now);
  }catch(error){
    if(error instanceof SyntaxError)return reply({error:'Demande invalide.'},400);
    return reply({error:'Le transfert est momentanément indisponible. Réessayez dans quelques instants.'},503);
  }
}
