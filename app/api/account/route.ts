import {env} from 'cloudflare:workers';
import {accountSession,resolvePlayer,sessionToken,accountCookie} from '../../../lib/account-identity';
import {playerHash} from '../../../lib/analytics';
import {parseProfile,type Profile} from '../../../lib/profile';
import {MAX_OUTFITS, parseOutfit, outfitOwned} from '../../../lib/favorite-outfits';
import {ownedAppearance} from '../../../lib/economy';
import {sameOrigin,privateHeaders} from '../../../lib/admin-auth';
export const dynamic='force-dynamic';
const validKey=(key:unknown):key is string=>typeof key==='string'&&/^KK1_[a-zA-Z0-9_-]{43}$/.test(key);
const guestCookie=(token:string)=>`sv_player=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=2592000`;
const keyCookie=(key:string)=>`kk_account_key=${key}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=34128000`;
const cookie=(req:Request,name:string)=>req.headers.get('cookie')?.match(new RegExp('(?:^|;\\s*)'+name+'=([^;]+)'))?.[1];
const expire=(name:string)=>`${name}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`;
import {makeKey,sealRecovery} from '../../../lib/recovery';
function response(body:unknown,status=200,cookies:string[]=[]){const headers=new Headers(privateHeaders);for(const c of cookies)headers.append('Set-Cookie',c);return Response.json(body,{status,headers});}
const viewScope=(req:Request)=>playerHash('account-view:'+sessionToken(req));
async function snapshot(req:Request){
 const db=env.DB!,account=await accountSession(db,req);
 if(!account)return {connected:false,profile:null,revision:0,devices:0,hasKey:false};
 const key=cookie(req,'kk_account_key')||cookie(req,'kk_stats');
 const hasKey=validKey(key)&&await playerHash('stats-key:'+key)===account.key_hash;
 if(hasKey&&!account.key_v2){
  const encrypted=await sealRecovery(key,account.key_hash,env);
  await db.prepare("UPDATE player_accounts SET sealed_key=? WHERE player=? AND key_hash=? AND (sealed_key IS NULL OR substr(sealed_key,1,3)<>'v2:')")
   .bind(encrypted,account.player,account.key_hash).run();
 }
 const devices=await db.prepare('SELECT count(*) AS n FROM account_sessions WHERE player=? AND expires_at>?')
  .bind(account.player,Date.now()).first<{n:number}>();
 return {connected:true,scope:await viewScope(req),profile:parseProfile(account.profile),revision:account.revision,devices:devices?.n||1,hasKey};
}
async function cleanProfile(raw:unknown,player:string):Promise<Profile|null>{const p=parseProfile(JSON.stringify(raw));if(!p)return null;return {...p,avatar:await ownedAppearance(env.DB!,player,p.avatar)};}
// Visiting the old address to check for a profile must not create a new guest there.
async function transferGuest(req:Request){
 const token=sessionToken(req);
 if(!token||cookie(req,'kk_account_key')||await resolvePlayer(env.DB!,req)!==token)return;
 return {player:token,scope:await playerHash('transfer-guest:'+token)};
}
export async function GET(req:Request){try{
 const state=await snapshot(req);
 if(new URL(req.url).searchParams.get('transfer')==='1'){
  if(state.connected)return response(state);
  return response({...state,guestTransferScope:(await transferGuest(req))?.scope});
 }
 return response(state,200,sessionToken(req)?[]:[guestCookie(crypto.randomUUID())]);
}catch{return response({error:'Le compte est momentanément indisponible.'},503);}}
export async function POST(req:Request){if(!sameOrigin(req))return response({error:'Origine refusée.'},403);try{
 if(Number(req.headers.get('content-length')||0)>16000)return response({error:'Demande trop volumineuse.'},413);
 const raw=await req.text();if(raw.length>16000)return response({error:'Demande trop volumineuse.'},413);
 const b=JSON.parse(raw) as {action:string;key?:string;profile?:unknown;revision?:number;outfits?:unknown;guestOutfitScope?:string;guestTransferScope?:string;transferChallenge?:string};const db=env.DB!,current=await accountSession(db,req),now=Date.now(),token=sessionToken(req);
 if(b.action==='import'){
  const key=typeof b.key==='string'?b.key.trim():undefined;if(!validKey(key))return response({error:'Clé Kikalmo invalide.'},400);
  const hash=await playerHash('stats-key:'+key),target=await db.prepare('SELECT player FROM player_accounts WHERE key_hash=?').bind(hash).first<{player:string}>();
  if(!target)return response({error:'Cette clé n’ouvre pas encore de compte joueur. Si elle servait aux statistiques, liez-la au compte depuis l’appareil qui possède votre personnage et vos achats.'},400);
  await db.prepare("UPDATE player_accounts SET sealed_key=? WHERE key_hash=? AND (sealed_key IS NULL OR substr(sealed_key,1,3)<>'v2:')").bind(await sealRecovery(key,hash,env),hash).run();
  if(current?.player===target.player)return response({...await snapshot(req),hasKey:true,key},200,[keyCookie(key)]);
  const guest=!current?await resolvePlayer(db,req):undefined,newToken=crypto.randomUUID();
  const added=await db.prepare('INSERT INTO account_sessions(token,player,created_at,expires_at) SELECT ?,player,?,? FROM player_accounts WHERE player=? AND key_hash=? AND (SELECT count(*) FROM account_sessions WHERE player=? AND expires_at>?)<100').bind(newToken,now,now+395*86400000,target.player,hash,target.player,now).run();
  if(!added.meta.changes)return response({error:'Clé renouvelée ou limite de 100 appareils atteinte. Vérifiez la clé ou renouvelez-la depuis un appareil connecté.'},409);
  if(current&&token&&env.KIKALMO_PUSH_PRIVATE_KEY){
   try { await (await import('../../../lib/web-push')).detachPush(db,token); }
   catch {
    await db.prepare('DELETE FROM account_sessions WHERE token=?').bind(newToken).run();
    return response({error:'Impossible de désactiver les notifications du compte précédent. Réessaie.'},503);
   }
  }
  const headers=[accountCookie(newToken),keyCookie(key)];if(guest)headers.push(`kk_guest=${guest}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=2592000`);
  const next=new Request(req.url,{headers:{cookie:'sv_player='+newToken+'; kk_account_key='+key}});return response({...await snapshot(next),key},200,headers);
 }
 if(b.action==='create'){
  const transferring=b.guestTransferScope!==undefined||b.transferChallenge!==undefined;
  const guest=transferring&&!current?await transferGuest(req):undefined;
  if(transferring&&(!guest||guest.scope!==b.guestTransferScope||b.key!==undefined))return response({error:'Le profil invité a changé. Recommencez le transfert.'},409);
  if(transferring&&(typeof b.transferChallenge!=='string'||!/^[a-f0-9]{64}$/.test(b.transferChallenge)||
   !await db.prepare('SELECT 1 FROM profile_transfers WHERE challenge=? AND expires_at>? AND code_hash IS NULL').bind(b.transferChallenge,now).first())){
   return response({error:'Ce transfert a expiré. Recommencez sur Kikalmo.fr.'},409);
  }
  if(current)return response(await snapshot(req));
  const player=guest?.player||await resolvePlayer(db,req)||crypto.randomUUID(),profile=await cleanProfile(b.profile,player);if(!profile)return response({error:'Créez votre personnage avant de lier votre compte.'},400);
  const supplied=typeof b.key==='string'?b.key.trim():undefined;let key=supplied||(cookie(req,'kk_account_key')||cookie(req,'kk_stats')),vault:string|undefined;
  if(b.key!==undefined&&!validKey(supplied))return response({error:'Ancienne clé invalide.'},400);
  if(validKey(key)){const hash=await playerHash('stats-key:'+key);const legacy=await db.prepare('SELECT id FROM personal_stat_keys WHERE id=? AND last_seen>=?').bind(hash,now-395*86400000).first<{id:string}>();if(legacy)vault=legacy.id;else if(b.key)return response({error:'Cette ancienne clé de statistiques est invalide ou expirée.'},400);else key=undefined;}
  if(!validKey(key))key=makeKey();const hash=await playerHash('stats-key:'+key);
  const link=await db.prepare('SELECT vault FROM player_stat_links WHERE player=?').bind(await playerHash(player)).first<{vault:string}>();vault=vault||link?.vault||hash;
  const existing=await db.prepare('SELECT player FROM player_accounts WHERE key_hash=?').bind(hash).first<{player:string}>();if(existing&&existing.player!==player)return response({error:'Cette clé est déjà liée à un compte. Utilisez Récupérer mon compte.'},409);
  const outfitWrites:D1PreparedStatement[]=[];
  if(b.outfits!==undefined){
   if(!Array.isArray(b.outfits)||b.outfits.length>MAX_OUTFITS)return response({error:'Liste de tenues favorites invalide.'},400);
   if(b.guestOutfitScope!==await playerHash('guest-outfits:'+player))return response({error:'Le profil invité a changé. Rechargez vos tenues avant de lier le compte.'},409);
   const {results}=await db.prepare('SELECT DISTINCT item FROM economy_ledger WHERE player=? AND item IS NOT NULL').bind(player).all<{item:number}>();
   const owned=results.map(row=>row.item);
   for(const entry of b.outfits){
    const outfit=parseOutfit(entry);
    if(!outfit||!outfitOwned(outfit.avatar,owned))return response({error:'Une tenue favorite contient des articles indisponibles. Retirez-la de vos favoris puis réessayez.'},409);
    outfitWrites.push(db.prepare(`INSERT OR IGNORE INTO favorite_outfits(player,id,name,avatar,created_at)
     SELECT player,?,?,?,? FROM player_accounts WHERE player=? AND key_hash=?
     AND (SELECT count(*) FROM favorite_outfits WHERE player=?)<?`)
     .bind(outfit.id,outfit.name,JSON.stringify(outfit.avatar),now-outfitWrites.length,player,hash,player,MAX_OUTFITS));
   }
  }
  const browser=token&&await resolvePlayer(db,req)?token:player;
  await db.batch([
   db.prepare('INSERT OR IGNORE INTO player_accounts(player,key_hash,vault,profile,created_at,sealed_key) VALUES(?,?,?,?,?,?)').bind(player,hash,vault,JSON.stringify(profile),now,await sealRecovery(key,hash,env)),
   ...outfitWrites,
   db.prepare('INSERT OR IGNORE INTO personal_stat_keys(id,created_at,last_seen) VALUES(?,?,?)').bind(vault,now,now),
   db.prepare('INSERT OR IGNORE INTO player_stat_links(player,vault,linked_at) VALUES(?,?,?)').bind(await playerHash(player),vault,now),
   db.prepare('INSERT OR IGNORE INTO account_sessions(token,player,created_at,expires_at) SELECT ?,player,?,? FROM player_accounts WHERE player=? AND key_hash=?').bind(browser,now,now+395*86400000,player,hash),
  ]);
  const next=new Request(req.url,{headers:{cookie:'sv_player='+browser+'; kk_account_key='+key}});const state=await snapshot(next);if(!state.connected||!state.hasKey)return response({error:'Association concurrente. Rechargez le compte puis réessayez.'},409);
  return response({...state,key:transferring?undefined:key,guestOutfitsImported:b.outfits!==undefined},200,[accountCookie(browser),keyCookie(key)]);
 }
 if(!current)return response({error:'Connectez votre compte avec sa clé.'},401);
 if(b.action==='profile'){
  const profile=await cleanProfile(b.profile,current.player);if(!profile||!Number.isInteger(b.revision))return response({error:'Personnage ou version invalide.'},400);
  const saved=await db.prepare('UPDATE player_accounts SET profile=?,revision=revision+1 WHERE player=? AND revision=?').bind(JSON.stringify(profile),current.player,b.revision).run();
  if(!saved.meta.changes)return response({error:'Votre personnage a été modifié sur un autre appareil. Rechargez-le avant d’enregistrer.',...await snapshot(req)},409);
  await db.prepare('UPDATE friend_profiles SET name=?,avatar=? WHERE player=?').bind(profile.name,JSON.stringify(profile.avatar),current.player).run();
  return response(await snapshot(req));
 }
 if(b.action==='export'){
  const key=(cookie(req,'kk_account_key')||cookie(req,'kk_stats'));if(!validKey(key)||await playerHash('stats-key:'+key)!==current.key_hash)return response({error:'La clé n’est plus disponible ici. Renouvelez-la depuis ce compte connecté.'},409);
  await db.prepare("UPDATE player_accounts SET sealed_key=? WHERE player=? AND key_hash=? AND (sealed_key IS NULL OR substr(sealed_key,1,3)<>'v2:')").bind(await sealRecovery(key,current.key_hash,env),current.player,current.key_hash).run();
  return response({key,scope:await viewScope(req)});
 }
 if(b.action==='rotate'){
  const key=makeKey(),hash=await playerHash('stats-key:'+key);const updated=await db.prepare('UPDATE player_accounts SET key_hash=?,sealed_key=? WHERE player=? AND key_hash=?').bind(hash,await sealRecovery(key,hash,env),current.player,current.key_hash).run();
  if(!updated.meta.changes)return response({error:'La clé vient de changer sur un autre appareil. Rechargez le compte.'},409);
  await db.batch([db.prepare('DELETE FROM account_sessions WHERE player=? AND token<>?').bind(current.player,token),db.prepare('DELETE FROM personal_stat_keys WHERE id=? OR id=?').bind(current.key_hash,current.vault)]);
  return response({...await snapshot(req),hasKey:true,key},200,[keyCookie(key)]);
 }
 if(b.action==='logout'){
  await db.prepare('DELETE FROM account_sessions WHERE token=?').bind(token).run();
  const guest=cookie(req,'kk_guest'),restore=guest&&/^[a-f0-9-]{36}$/.test(guest)&&!await db.prepare('SELECT player FROM player_accounts WHERE player=?').bind(guest).first()?guest:crypto.randomUUID();
  return response({connected:false,restoredGuest:!!guest&&restore===guest},200,[guestCookie(restore),expire('kk_guest'),expire('kk_stats'),expire('kk_account_key')]);
 }
 return response({error:'Action inconnue.'},400);
 }catch{return response({error:'L’opération n’a pas pu être terminée. Réessayez.'},503);}}
