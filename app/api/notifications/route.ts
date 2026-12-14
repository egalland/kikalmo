import {ipWindowLimit,rateLimitResponse} from '../../../lib/request-guards';
import { env } from 'cloudflare:workers';
import { resolvePlayer, sessionToken } from '../../../lib/account-identity';
import { privateHeaders, sameOrigin } from '../../../lib/admin-auth';
import {checkRoomBadges,refreshBadgeRewards,showcaseError} from '../../../lib/player-showcase';
import { deviceNotificationSummary, notificationFeed, notificationSummary, notificationView, readNotifications } from '../../../lib/notifications';

const limitChecks=ipWindowLimit(90);
export const dynamic = 'force-dynamic';
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: privateHeaders });

export async function GET(request: Request) {
  try {
    const db = env.DB!;
    const player = await resolvePlayer(db, request);
    const params = new URL(request.url).searchParams;
    if (player) {
      await refreshBadgeRewards(db,player).catch(error=>showcaseError('récompenses',error));
    }
    const result = params.get('summary') !== '1' ? await notificationFeed(db, player)
      : params.get('device') === '1' ? await deviceNotificationSummary(db, player) : await notificationSummary(db, player);
    if (env.KIKALMO_PUSH_PUBLIC_KEY && player && 'unreadCount' in result && result.unreadCount) {
      const { queueRewardPush } = await import('../../../lib/web-push');
      const token = sessionToken(request);
      if (token) queueRewardPush(env, token);
    }
    return reply(result);
  } catch {
    return reply({ error: 'Les notifications sont momentanément indisponibles.' }, 503);
  }
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return reply({ error: 'Origine refusée.' }, 403);
  try {
    const db = env.DB!;
    const player = await resolvePlayer(db, request);
    if (!player) return reply({ error: 'Votre session a changé. Rechargez les notifications.' }, 401);
    const input = await request.json<{ action?: unknown; room?:unknown; game?:unknown; round?:unknown; ids?: unknown; view?: unknown }>().catch(() => null);
    if(input?.action==='room-badges'){
      if(limitChecks(request,Date.now()))return rateLimitResponse();
      if(typeof input.room!=='string'||typeof input.game!=='string'||input.room.length>100||input.game.length>128)
        return reply({error:'Partie invalide.'},400);
      const {round}=input;
      if(round!==undefined&&(typeof round!=='number'||!Number.isInteger(round)||round<1||round>10))
        return reply({error:'Manche invalide.'},400);
      const batch=await checkRoomBadges(db,player,input.room,input.game,round);
      return reply({...batch,view:batch.awards.length?await notificationView(player):null});
    }
    if (input?.action !== 'read' || !Array.isArray(input.ids) || input.ids.length > 512 ||
        !input.ids.every((id: unknown) => typeof id === 'string' && id.length > 0 && id.length <= 64)) {
      return reply({ error: 'Sélection de notifications invalide.' }, 400);
    }
    if (input.view !== await notificationView(player)) {
      return reply({ error: 'Votre profil a changé. Rechargez les notifications.' }, 409);
    }
    await readNotifications(db, player, input.ids);
    return reply(await notificationFeed(db, player));
  } catch {
    return reply({ error: 'Impossible de marquer ces notifications comme lues.' }, 503);
  }
}
