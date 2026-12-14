import {env} from 'cloudflare:workers';
import {resolvePlayer} from '../../../lib/account-identity';
import {privateHeaders} from '../../../lib/admin-auth';
import {savedMatch, savedMatches, visibleMatch} from '../../../lib/match-history';

export const dynamic = 'force-dynamic';
const reply = (body:unknown, status=200)=>Response.json(body, {status, headers:privateHeaders});

export async function GET(req:Request) {
 try {
  const query = new URL(req.url).searchParams;
  const db = env.DB!;
  const player = await resolvePlayer(db, req);
  if (query.has('game') || query.has('room')) {
   const room = query.get('room');
   const game = query.get('game');
   if (!room || !game) return reply({error:'Le salon et la partie sont nécessaires.'}, 400);
   const match = player ? await savedMatch(db, player, room, game) : null;
   return match ? reply({match:visibleMatch(match)}) : reply({error:'Cette partie est introuvable.'}, 404);
  }
  const mode = query.get('mode') || 'all';
  if (mode!=='words' && mode!=='quiz' && mode!=='all') return reply({error:'Mode de jeu invalide.'}, 400);
  if (!player) return reply({page:1, pages:1, total:0, matches:[]});
  const page = Number(query.get('page'));
  return reply(await savedMatches(db, player, Number.isSafeInteger(page) ? page : 1, mode));
 } catch {
  return reply({error:'L’historique est momentanément indisponible.'}, 503);
 }
}
