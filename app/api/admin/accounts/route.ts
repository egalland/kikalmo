import {env} from 'cloudflare:workers';
import {isAdmin,privateHeaders,sameOrigin} from '../../../../lib/admin-auth';
import {makeKey,sealRecovery,openRecovery} from '../../../../lib/recovery';
import {playerHash} from '../../../../lib/analytics';

export const dynamic='force-dynamic';
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:privateHeaders});
export async function GET(req:Request){
  if(!await isAdmin(req,env.KIKALMO_ADMIN_SESSION_SECRET)) return reply({error:'Connexion requise.'},401);
  const params=new URL(req.url).searchParams;
  const term=(params.get('q')||'').trim().slice(0,100);
  const offset=Math.max(0,Math.min(Number(params.get('offset'))||0,1e7))|0;
  const limit=params.get('limit')==='25'?25:50;
  const filters:Record<string,string>={linked:'version IS NOT NULL',stored:'available=1',historical:'version IS NOT NULL AND available=0',guest:'version IS NULL'};
  const filter=params.get('filter')||'';
  const condition=Object.hasOwn(filters,filter)?filters[filter]:'1';
  const directory=`WITH profiles AS (
    SELECT a.player, COALESCE(json_extract(a.profile,'$.name'),f.name,'Joueur') AS name,
      f.code, a.created_at AS created, a.key_hash AS version, a.sealed_key IS NOT NULL AS available
    FROM player_accounts a LEFT JOIN friend_profiles f USING(player)
    UNION ALL
    SELECT f.player,f.name,f.code,f.seen,NULL,0 FROM friend_profiles f
    WHERE NOT EXISTS (SELECT 1 FROM player_accounts a WHERE a.player=f.player)
  ), filtered AS (SELECT * FROM profiles WHERE ${condition} AND
     (instr(lower(name),lower(?)) OR instr(lower(COALESCE(code,'')),lower(?))))`;
  const db=env.DB!;
  const [count,rows]=await db.batch([
    db.prepare(directory+' SELECT count(*) AS total FROM filtered').bind(term,term),
    db.prepare(directory+`, page AS (SELECT * FROM filtered ORDER BY created DESC,player LIMIT ? OFFSET ?)
  SELECT name,code,created,version,available,
    (SELECT COALESCE(sum(delta),0) FROM economy_ledger WHERE player=p.player AND currency='room') AS coins,
    (SELECT COALESCE(sum(delta),0) FROM economy_ledger WHERE player=p.player AND currency='daily') AS stars,
    (SELECT count(DISTINCT item) FROM economy_ledger WHERE player=p.player) AS purchases
  FROM page p ORDER BY created DESC,player`).bind(term,term,limit,offset),
  ]);
  const total=Number((count.results[0] as {total:number}).total);
  return reply({rows:rows.results,more:offset+limit<total,total});
}
export async function POST(req:Request){
  const secret=env.KIKALMO_ADMIN_SESSION_SECRET;
  if(!sameOrigin(req)||!secret||!await isAdmin(req,secret)) return reply({error:'Accès refusé.'},403);
  const {version,action}=await req.json() as {version:string;action:string};
  if(typeof version!=='string'||!['reveal','replace'].includes(action)) return reply({error:'Demande invalide.'},400);
  const db=env.DB!;
  const row=await db.prepare('SELECT player,vault,sealed_key FROM player_accounts WHERE key_hash=?').bind(version).first<{player:string;vault:string;sealed_key:string|null}>();
  if(!row) return reply({error:'Ce compte a changé. Relance la recherche.'},409);
  if(action==='reveal'){
    if(!row.sealed_key) return reply({error:'Clé historique indisponible.'},409);
    try {
      const key=await openRecovery(row.sealed_key,version,env);
      if(!row.sealed_key.startsWith('v2:')){
        const upgraded=await db.prepare('UPDATE player_accounts SET sealed_key=? WHERE player=? AND key_hash=? AND sealed_key=?')
          .bind(await sealRecovery(key,version,env),row.player,version,row.sealed_key).run();
        if(!upgraded.meta.changes)return reply({error:'Ce compte a changé. Relance la recherche.'},409);
      }
      return reply({key});
    }
    catch {return reply({error:'Clé illisible. Tu peux en émettre une nouvelle.'},409);}
  }
  const key=makeKey(),hash=await playerHash('stats-key:'+key);
  const updated=await db.batch([
    db.prepare('UPDATE player_accounts SET key_hash=?,sealed_key=? WHERE player=? AND key_hash=?').bind(hash,await sealRecovery(key,hash,env),row.player,version),
    db.prepare('DELETE FROM account_sessions WHERE player=? AND EXISTS(SELECT 1 FROM player_accounts WHERE player=? AND key_hash=?)').bind(row.player,row.player,hash),
    db.prepare('DELETE FROM personal_stat_keys WHERE id IN (?,?) AND EXISTS(SELECT 1 FROM player_accounts WHERE player=? AND key_hash=?)').bind(version,row.vault,row.player,hash),
  ]);
  return updated[0].meta.changes?reply({key,version:hash}):reply({error:'La clé a déjà changé.'},409);
}
