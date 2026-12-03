import {env} from 'cloudflare:workers';
import {accountSession, resolvePlayer, sessionToken} from '../../../lib/account-identity';
import {privateHeaders, sameOrigin} from '../../../lib/admin-auth';
import {playerHash} from '../../../lib/analytics';
import {ownedAppearance} from '../../../lib/economy';
import {MAX_OUTFITS, parseOutfit, validOutfitId, type FavoriteOutfit} from '../../../lib/favorite-outfits';
import {SHOP_SLOTS} from '../../../lib/profile';

export const dynamic = 'force-dynamic';
const reply = (data: unknown, status = 200) => Response.json(data, {status, headers: privateHeaders});

async function list(db: D1Database, player: string) {
 const {results} = await db.prepare('SELECT id,name,avatar FROM favorite_outfits WHERE player=? ORDER BY created_at DESC,id').bind(player).all<{id: string; name: string; avatar: string}>();
 return results.map(row => parseOutfit({...row, avatar: JSON.parse(row.avatar)})).filter((outfit): outfit is FavoriteOutfit => !!outfit);
}

async function matchingView(req: Request) {
 return req.headers.get('X-Kikalmo-View') === await playerHash('account-view:' + sessionToken(req));
}

export async function GET(req: Request) {
 try {
  const db = env.DB!, account = await accountSession(db, req);
  if (!account) {
   if (req.headers.get('X-Kikalmo-View') !== 'guest') return reply({error: 'Votre session a changé. Rouvrez les favoris.'}, 409);
   const player = await resolvePlayer(db, req);
   if (!player) return reply({error: 'Session invitée indisponible. Rechargez la page.'}, 409);
   return reply({guestScope: await playerHash('guest-outfits:' + player)});
  }
  if (!await matchingView(req)) return reply({error: 'Votre compte a changé. Rouvrez les favoris.'}, 409);
  return reply({outfits: await list(db, account.player)});
 } catch {
  return reply({error: 'Les tenues favorites sont momentanément indisponibles.'}, 503);
 }
}

export async function POST(req: Request) {
 if (!sameOrigin(req)) return reply({error: 'Origine refusée.'}, 403);
 try {
  const db = env.DB!, account = await accountSession(db, req);
  if (!account) return reply({error: 'Reconnectez votre compte pour modifier ses tenues.'}, 401);
  if (!await matchingView(req)) return reply({error: 'Votre compte a changé. Rouvrez les favoris.'}, 409);
  if (Number(req.headers.get('content-length')) > 4096) return reply({error: 'Tenue trop volumineuse.'}, 413);
  const raw = await req.text();
  if (raw.length > 4096) return reply({error: 'Tenue trop volumineuse.'}, 413);
  let data;
  try { data = JSON.parse(raw); } catch { return reply({error: 'Demande illisible.'}, 400); }
  if (data?.action === 'save') {
   const outfit = parseOutfit(data.outfit);
   if (!outfit) return reply({error: 'Donnez un nom valide à cette tenue.'}, 400);
   const checked = await ownedAppearance(db, account.player, outfit.avatar);
   if (SHOP_SLOTS.some(slot => checked[slot] !== outfit.avatar[slot])) return reply({error: 'Certains articles ne sont pas dans votre collection.'}, 409);
   const insert = await db.prepare(`INSERT OR IGNORE INTO favorite_outfits(player,id,name,avatar,created_at)
    SELECT ?,?,?,?,? WHERE (SELECT count(*) FROM favorite_outfits WHERE player=?) < ?`)
    .bind(account.player, outfit.id, outfit.name, JSON.stringify(checked), Date.now(), account.player, MAX_OUTFITS).run();
   if (!insert.meta.changes && !await db.prepare('SELECT id FROM favorite_outfits WHERE player=? AND id=?').bind(account.player, outfit.id).first())
    return reply({error: 'Vos douze emplacements sont occupés. Retirez une tenue pour faire de la place.'}, 409);
  } else if (data?.action === 'remove' && validOutfitId(data.id)) {
   await db.prepare('DELETE FROM favorite_outfits WHERE player=? AND id=?').bind(account.player, data.id).run();
  } else {
   return reply({error: 'Action inconnue.'}, 400);
  }
  return reply({outfits: await list(db, account.player)});
 } catch {
  return reply({error: 'Impossible de modifier les tenues pour le moment.'}, 503);
 }
}
