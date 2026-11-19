import {env} from 'cloudflare:workers';
import {playerHash,calendar} from '../../../lib/analytics';
import {browserId,statsAllowed,scrubRooms} from '../../../lib/privacy';
import {privateHeaders,sameOrigin} from '../../../lib/admin-auth';
import {collectArchive,summarize,validateArchive,importArchive} from '../../../lib/player-stats';
import {period} from '../../../lib/stats';
export const dynamic='force-dynamic';
const reply=(data:unknown,status=200,token?:string)=>Response.json(data,{status,headers:{...privateHeaders,...(token?{'Set-Cookie':`sv_player=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=2592000`}:{})}});
async function identity(req:Request){const id=browserId(req,'sv_player'),subject=req.headers.get('oai-authenticated-user-id');return {id,player:id?await playerHash(id):null,account:subject?await playerHash('account:'+subject):null};}
async function owners(db:D1Database,player:string|null,account:string|null){const rows=account?(await db.prepare('SELECT player FROM player_stat_accounts WHERE account=?').bind(account).all<{player:string}>()).results:[];return [...new Set([...(player?[player]:[]),...rows.map(r=>r.player)])];}
export async function GET(req:Request){try{
 const who=await identity(req);if(!statsAllowed(req)&&new URL(req.url).searchParams.get('export')!=='1')return reply({allowed:false,signedIn:!!who.account});
 const db=env.DB!,cutoff=Date.now()-395*86400000;await db.batch([db.prepare('DELETE FROM personal_events WHERE at<?').bind(cutoff),db.prepare('DELETE FROM personal_sessions WHERE last_seen<?').bind(cutoff),db.prepare('DELETE FROM personal_daily WHERE at<?').bind(cutoff),db.prepare('DELETE FROM player_stat_accounts WHERE linked_at<?').bind(cutoff)]);if(who.account)await db.prepare('UPDATE player_stat_accounts SET linked_at=? WHERE account=?').bind(Date.now(),who.account).run();
 const mine=who.player?await db.prepare('SELECT account FROM player_stat_accounts WHERE player=?').bind(who.player).first<{account:string}>():null;
 const players=await owners(db,who.player,who.account);const archive=await collectArchive(db,players);const url=new URL(req.url);
 if(url.searchParams.get('export')==='1'){const body={...archive,exportedAt:new Date().toISOString()};if(archive.events.length+archive.sessions.length+archive.daily.length>20000||new TextEncoder().encode(JSON.stringify(body)).length>3000000)return reply({error:'Cet historique dépasse la limite de sauvegarde (3 Mo / 20 000 entrées).'},413);const r=reply(body);r.headers.set('Content-Disposition','attachment; filename="Kikalmo_mes_statistiques.json"');return r;}
 let range;try{range=period(url);}catch{return reply({error:'Choisis des dates valides, dans le bon ordre.'},400);}return reply({allowed:true,signedIn:!!who.account,linked:!!who.account&&mine?.account===who.account,linkedElsewhere:!!mine&&mine.account!==who.account,devices:who.account?(await db.prepare('SELECT count(*) AS n FROM player_stat_accounts WHERE account=?').bind(who.account).first<{n:number}>())?.n||0:0,...summarize(archive,range.from,range.to),today:calendar(Date.now()).day});
 }catch{return reply({error:'Impossible de charger les statistiques. Réessaie.'},503);}}
export async function POST(req:Request){if(!sameOrigin(req))return reply({error:'Origine refusée.'},403);if(!statsAllowed(req))return reply({error:'Accepte les statistiques dans les préférences pour activer cette fonction.'},403);try{
 const length=Number(req.headers.get('content-length')||0);if(length>3000000)return reply({error:'Fichier trop volumineux (3 Mo maximum).'},413);let raw='',size=0;const reader=req.body?.getReader(),decoder=new TextDecoder();if(reader){while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>3000000){await reader.cancel();return reply({error:'Fichier trop volumineux.'},413);}raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();}const b=JSON.parse(raw) as {action:string;archive?:unknown};const who=await identity(req),id=who.id||crypto.randomUUID(),player=who.player||await playerHash(id),db=env.DB!;
 if(b.action==='link'){
 if(!who.account)return reply({error:'Connecte-toi à ton compte ChatGPT pour synchroniser.'},401);
 const existing=await db.prepare('SELECT account FROM player_stat_accounts WHERE player=?').bind(player).first<{account:string}>();if(existing&&existing.account!==who.account)return reply({error:'Ce navigateur est déjà associé à un autre compte. Déconnecte-toi puis reconnecte-toi avec ce compte pour le dissocier.'},409);
 const total=await db.prepare('SELECT count(*) AS n FROM player_stat_accounts WHERE account=?').bind(who.account).first<{n:number}>();if(!existing&&(total?.n||0)>=100)return reply({error:'La limite de 100 navigateurs associés est atteinte.'},409);
 await db.prepare('INSERT OR IGNORE INTO player_stat_accounts(player,account,linked_at) VALUES(?,?,?)').bind(player,who.account,Date.now()).run();const saved=await db.prepare('SELECT account FROM player_stat_accounts WHERE player=?').bind(player).first<{account:string}>();if(saved?.account!==who.account)return reply({error:'Association concurrente refusée. Réessaie.'},409);return reply({linked:true},200,who.id?undefined:id);
 }
 if(b.action==='unlink'){if(!who.account)return reply({error:'Connexion requise.'},401);await db.prepare('DELETE FROM player_stat_accounts WHERE player=? AND account=?').bind(player,who.account).run();return reply({linked:false});}
 if(b.action==='import'){const owner=await db.prepare('SELECT account FROM player_stat_accounts WHERE player=?').bind(player).first<{account:string}>();if(owner&&owner.account!==who.account)return reply({error:'Connecte-toi au compte associé pour importer dans cet historique, ou utilise un autre navigateur.'},409);let archive;try{archive=validateArchive(b.archive);}catch(e){return reply({error:(e as Error).message},400);}const count=await importArchive(db,player,archive);return reply({imported:count},200,who.id?undefined:id);}
 return reply({error:'Action inconnue.'},400);
 }catch{return reply({error:'L’opération n’a pas pu être terminée. Tu peux réessayer sans dupliquer les données.'},503);}}
export async function DELETE(req:Request){if(!sameOrigin(req))return reply({error:'Origine refusée.'},403);try{
 const who=await identity(req),db=env.DB!,players=await owners(db,who.player,who.account),hashes=new Set(players);
 const rooms=await db.prepare('SELECT state FROM rooms').all<{state:string}>();const ids=new Set<string>();for(const row of rooms.results){const s=JSON.parse(row.state);for(const p of [...s.players,...(s.vacancy?.players||[])])if(hashes.has(await playerHash(p.id)))ids.add(p.id);}for(const id of ids)await scrubRooms(db,id,false);
 for(const player of players){await db.batch([
 ...['personal_events','personal_sessions','personal_daily','player_stat_accounts','analytics_sessions','analytics_player_days'].map(table=>db.prepare(`DELETE FROM ${table} WHERE player=?`).bind(player)),
 db.prepare('DELETE FROM analytics_players WHERE id=?').bind(player),
 db.prepare("UPDATE analytics_commits SET events=coalesce((SELECT json_group_array(json(value)) FROM json_each(analytics_commits.events) WHERE coalesce(json_extract(value,'$.player'),'')<>?),'[]') WHERE EXISTS (SELECT 1 FROM json_each(analytics_commits.events) WHERE json_extract(value,'$.player')=?)").bind(player,player),
 ]);}
 return reply({deleted:true});}catch{return reply({error:'Effacement incomplet. Réessaie.'},503);}}
