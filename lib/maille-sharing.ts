import {accountSession,resolvePlayer,sessionToken} from './account-identity';
import {parseProfile,type Profile} from './profile';

const city='https://maille-city-kikalmo.emmanuel-galland117.chatgpt.site';
const lifetime=90*86400000;
const uuid=/^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i;
const prepared=new WeakMap<D1Database,Promise<void>>();

function ensureTable(db:D1Database){
  let ready=prepared.get(db);
  if(!ready){
    ready=db.batch([
      db.prepare(`CREATE TABLE IF NOT EXISTS maille_avatar_links (
        owner TEXT NOT NULL,kind TEXT NOT NULL,token TEXT NOT NULL,editor TEXT,profile TEXT,
        revision INTEGER DEFAULT 0 NOT NULL,expires_at INTEGER NOT NULL,PRIMARY KEY(owner,kind))`),
      db.prepare('CREATE UNIQUE INDEX IF NOT EXISTS maille_avatar_links_token_unique ON maille_avatar_links(token)')
    ]).then(()=>{},error=>{prepared.delete(db);throw error;});
    prepared.set(db,ready);
  }
  return ready;
}

function reply(req:Request,data:unknown,status=200,cookie?:string){
  const headers=new Headers({'Cache-Control':'no-store','Vary':'Origin','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'});
  if(req.headers.get('origin')===city){
    headers.set('Access-Control-Allow-Origin',city);
    headers.set('Access-Control-Allow-Headers','Authorization');
    headers.set('Access-Control-Allow-Methods','GET, DELETE, OPTIONS');
    headers.set('Access-Control-Max-Age','600');
  }
  if(cookie)headers.set('Set-Cookie',cookie);
  return status===204?new Response(null,{status,headers}):Response.json(data,{status,headers});
}
function appearance(profile:Profile){return {name:profile.name,avatar:profile.avatar};}
function profileFrom(input:unknown){return parseProfile(JSON.stringify(input)||null);}
async function scope(kind:string,token:string){
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('maille-avatar-v1:'+kind+':'+token));
  return Array.from(new Uint8Array(bytes),byte=>byte.toString(16).padStart(2,'0')).join('');
}
function editorCookie(editor:string){return 'kk_maille_edit='+editor+'; HttpOnly; Secure; SameSite=Strict; Path=/api/maille-avatar; Max-Age=7776000';}

async function ownRequest(db:D1Database,req:Request,now:number){
  if(req.headers.get('origin')!==new URL(req.url).origin)return reply(req,{},403);
  if(!req.headers.get('content-type')?.startsWith('application/json'))return reply(req,{},415);
  if(Number(req.headers.get('content-length')||0)>4096)return reply(req,{},413);
  const raw=await req.text();if(raw.length>4096)return reply(req,{},413);
  let body;try{body=JSON.parse(raw);}catch{return reply(req,{},400);}
  if(!body||!['preview','grant','updateGuest'].includes(body.action))return reply(req,{},400);
  const account=await accountSession(db,req);
  const kind=account?'account':'guest';
  const cookieToken=sessionToken(req);
  const id=account?.player||await resolvePlayer(db,req);
  const owner=id||crypto.randomUUID();
  const token=id&&cookieToken?cookieToken:owner;
  const sessionScope=await scope(kind,token);
  if(body.action==='preview'){
    const p=account?parseProfile(account.profile):null;
    const guestCookie=id?undefined:'sv_player='+owner+'; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=2592000';
    return reply(req,{connected:Boolean(account),scope:sessionScope,profile:p},200,guestCookie);
  }
  if(!id)return reply(req,{},409);
  if(body.action==='updateGuest'){
    const editor=req.headers.get('cookie')?.match(/(?:^|;\s*)kk_maille_edit=([^;]+)/)?.[1];
    if(account||!editor||!uuid.test(editor))return reply(req,{},404);
    const p=profileFrom(body.profile),revision=body.revision;
    if(!p||!Number.isSafeInteger(revision)||revision<=0)return reply(req,{},400);
    await ensureTable(db);
    const active=await db.prepare('SELECT revision FROM maille_avatar_links WHERE owner=? AND kind=? AND editor=? AND expires_at>?')
      .bind(owner,'guest',editor,now).first<{revision:number}>();
    if(!active)return reply(req,{},404);
    await db.prepare('UPDATE maille_avatar_links SET profile=?,revision=? WHERE owner=? AND kind=? AND editor=? AND expires_at>? AND revision<?')
      .bind(JSON.stringify(p),revision,owner,'guest',editor,now,revision).run();
    return reply(req,null,204);
  }
  if(body.scope!==sessionScope)return reply(req,{},409);
  const snapshot=profileFrom(body.profile);
  const canonical=account?parseProfile(account.profile):snapshot;
  if(!canonical||!snapshot || JSON.stringify(canonical)!==JSON.stringify(snapshot))return reply(req,{},409);
  await ensureTable(db);
  await db.prepare('DELETE FROM maille_avatar_links WHERE expires_at<=?').bind(now).run();
  const result=await db.prepare(`INSERT INTO maille_avatar_links(owner,kind,token,editor,profile,revision,expires_at)
    VALUES(?,?,?,?,?,0,?) ON CONFLICT(owner,kind) DO UPDATE SET
    expires_at=excluded.expires_at,profile=excluded.profile RETURNING token,editor`)
    .bind(owner,kind,crypto.randomUUID(),account?null:crypto.randomUUID(),account?null:JSON.stringify(canonical),now+lifetime)
    .first<{token:string;editor:string|null}>();
  if(!result)throw Error('Partage indisponible');
  return reply(req,{...appearance(canonical),link:result.token},200,result.editor?editorCookie(result.editor):undefined);
}

export async function handleMailleAvatar(db:D1Database,req:Request,now=Date.now()){
  try{
    if(req.method==='POST')return await ownRequest(db,req,now);
    if(req.headers.get('origin')!==city)return reply(req,{},403);
    if(req.method==='OPTIONS')return reply(req,null,204);
    if(req.method!=='GET'&&req.method!=='DELETE')return reply(req,{},405);
    const bearer=req.headers.get('authorization')?.match(/^Bearer ([^\s]+)$/i)?.[1];
    if(!bearer||!uuid.test(bearer))return reply(req,{},401);
    await ensureTable(db);
    if(req.method==='DELETE'){
      await db.prepare('DELETE FROM maille_avatar_links WHERE token=?').bind(bearer).run();
      return reply(req,null,204);
    }
    const row=await db.prepare(`SELECT l.expires_at,CASE WHEN l.kind='account' THEN a.profile ELSE l.profile END AS profile
      FROM maille_avatar_links l LEFT JOIN player_accounts a ON l.kind='account' AND a.player=l.owner
      WHERE l.token=? AND l.expires_at>?`).bind(bearer,now).first<{profile:string|null;expires_at:number}>();
    const p=row&&parseProfile(row.profile);
    if(!p)return reply(req,{},404);
    // Renew at most once a day, independently of the client's polling interval.
    if(row.expires_at<now+lifetime-86400000)await db.prepare('UPDATE maille_avatar_links SET expires_at=? WHERE token=? AND expires_at=?').bind(now+lifetime,bearer,row.expires_at).run();
    return reply(req,appearance(p));
  }catch{return reply(req,{},503);}
}
