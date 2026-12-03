import { env } from 'cloudflare:workers';
import { accountSession, sessionToken } from '../../../lib/account-identity';
import { playerHash } from '../../../lib/analytics';
import { privateHeaders, sameOrigin } from '../../../lib/admin-auth';
import { detachPush, ensurePushTable, parseSubscription, parsePushPreferences, readPushPreferences, savePushPreferences, queueRewardPush, readRewardPush, saveRewardPush, sendTestPush, vapidKeys } from '../../../lib/web-push';

export const dynamic = 'force-dynamic';
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: privateHeaders });

export async function GET(req: Request) {
  const keys = vapidKeys(env);
  if (!keys) return reply({ available: false, enabled: false });
  try {
    const db = env.DB!;
    const account = await accountSession(db, req);
    if (!account) return reply({ available: true, enabled: false });
    await ensurePushTable(db);
    const token = sessionToken(req)!;
    const [active, preferences, rewardPush] = await Promise.all([
      db.prepare('SELECT 1 FROM browser_push WHERE token=?').bind(token).first(),
      readPushPreferences(db, token),
      readRewardPush(db, token),
    ]);
    return reply({ available: true, enabled: !!active, publicKey: keys.publicKey, preferences, rewardPush });
  } catch { return reply({ error: 'Notifications momentanément indisponibles.' }, 503); }
}

export async function POST(req: Request) {
  if (!sameOrigin(req)) return reply({ error: 'Origine refusée.' }, 403);
  if (!vapidKeys(env)) return reply({ error: 'Notifications momentanément indisponibles.' }, 503);
  try {
    const db = env.DB!;
    const account = await accountSession(db, req);
    if (!account) return reply({ error: 'Connecte ton compte Kikalmo.' }, 401);
    const token = sessionToken(req)!;
    if (Number(req.headers.get('Content-Length')) > 4096) return reply({ error: 'Abonnement invalide.' }, 413);
    const raw = await req.text();
    if (raw.length > 4096) return reply({ error: 'Abonnement invalide.' }, 413);
    let data;
    try { data = JSON.parse(raw); } catch { return reply({ error: 'Abonnement invalide.' }, 400); }
    if (data?.scope !== await playerHash('account-view:' + token)) {
      return reply({ error: 'Le compte a changé. Recharge les réglages.' }, 409);
    }
    if (data?.action === 'reward' || data?.action === 'legacyReward') {
      const legacy = data.action === 'legacyReward';
      if (typeof data.enabled !== 'boolean' || (legacy && !data.enabled)) return reply({ error: 'Préférence invalide.' }, 400);
      await ensurePushTable(db);
      if (!await db.prepare('SELECT 1 FROM browser_push WHERE token=?').bind(token).first()) {
        return reply({ error: 'Active les notifications sur cet appareil.' }, 409);
      }
      const rewardPush = await saveRewardPush(db, token, data.enabled, legacy);
      if (rewardPush) queueRewardPush(env, token);
      return reply({ rewardPush });
    }
    if (data?.action === 'test') {
      const result = await sendTestPush(env, token);
      if (result === 'accepted') return reply({ accepted: true });
      if (result === 'cooldown') return reply({ error: 'Attends une minute avant de refaire un test.' }, 429);
      if (result === 'missing') return reply({ error: 'Réactive les notifications sur cet appareil.' }, 409);
      return reply({ error: 'Le service de notifications n’a pas accepté le test.' }, 503);
    }
    if (data?.action === 'preferences') {
      const preferences = parsePushPreferences(data.preferences);
      if (!preferences) return reply({ error: 'Préférences invalides.' }, 400);
      await savePushPreferences(db, token, preferences);
      return reply({ preferences });
    }
    if (data?.action === 'disable') {
      await detachPush(db, token);
      return reply({ enabled: false });
    }
    const subscription = data?.action === 'enable' && parseSubscription(data.subscription);
    if (!subscription) return reply({ error: 'Abonnement invalide.' }, 400);
    await ensurePushTable(db);
    await db.batch([
      db.prepare('DELETE FROM browser_push WHERE token=? AND endpoint<>?').bind(token, subscription.endpoint),
      db.prepare(`INSERT INTO browser_push_rewards(token,enabled) VALUES(?,1)
        ON CONFLICT(token) DO UPDATE SET enabled=1 WHERE browser_push_rewards.enabled IS NULL`).bind(token),
      db.prepare(`INSERT INTO browser_push(endpoint,token,p256dh,auth,updated_at) VALUES(?,?,?,?,?)
        ON CONFLICT(endpoint) DO UPDATE SET token=excluded.token,p256dh=excluded.p256dh,
        auth=excluded.auth,updated_at=excluded.updated_at`)
        .bind(subscription.endpoint, token, subscription.keys.p256dh, subscription.keys.auth, Date.now()),
    ]);
    queueRewardPush(env, token);
    return reply({ enabled: true, rewardPush: await readRewardPush(db, token) });
  } catch { return reply({ error: 'Le réglage des notifications n’a pas été enregistré.' }, 503); }
}
