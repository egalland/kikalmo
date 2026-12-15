import { playerHash } from './analytics';
import { dailyDay } from './daily-ranking';
import { REWARDS_FROM, settleDailyStatement } from './economy';
import type {BadgeCurrency} from './player-badges';

type NotificationBase = { id: string; createdAt: number; read: boolean };
export type NotificationItem = NotificationBase & (
  | { kind: 'friend_request'; code: string; name: string }
  | { kind: 'daily_reward'; day: string; stars: number }
  | { kind: 'mission_reward'; title:string; currency:BadgeCurrency; amount:number }
  | { kind: 'badge_reward'; badgeId: string; tier: number; currency: BadgeCurrency; amount: number; costumeIds: number[] }
);
export type NotificationFeed = { view: string | null; items: NotificationItem[]; unreadCount: number };

// Compared alongside the resolved cookie identity on writes from a potentially stale tab.
export const notificationView = (player: string) => playerHash('notification-view:' + player);

type EventRow = Omit<NotificationBase, 'read'> & { isRead: number } & (
  | { kind: 'friend_request'; code: string; name: string }
  | { kind: 'daily_reward'; day: string; stars: number }
  | { kind: 'mission_reward'; day:null; stars:number; currency:BadgeCurrency }
  | { kind: 'badge_reward'; day: null; stars: number; currency: BadgeCurrency; costumes: string }
);

const rewardHistoryDays = 90;
const dayMs = 86400000;

// Key receipts by the public request instance or challenge day. The ledger ID contains
// the private player token and must never be returned to a guest or signed-in browser.
const visibleEvents = `WITH viewer(player, first_day, today) AS (VALUES (?, ?, ?)), events AS (
  SELECT 'friend:' || p.code || ':' || l.created_at AS id, 'friend_request' AS kind,
    l.created_at AS createdAt, p.code, p.name, NULL AS day, NULL AS stars, NULL AS currency
  FROM viewer v JOIN friend_links l ON l.recipient = v.player AND l.status = 'pending'
  JOIN friend_profiles p ON p.player = l.requester
  WHERE NOT EXISTS (SELECT 1 FROM friend_blocks b
    WHERE (b.owner = v.player AND b.target = l.requester) OR (b.owner = l.requester AND b.target = v.player))
  UNION ALL
  SELECT 'reward:' || substr(e.id, 7, 10), 'daily_reward', e.created_at,
    NULL, NULL, substr(e.id, 7, 10), e.delta, e.currency
  FROM viewer v JOIN economy_ledger e ON e.player = v.player AND e.currency = 'daily'
    AND e.id >= 'daily:' || v.first_day || ':' AND e.id < 'daily:' || v.today || ':'
  WHERE e.delta > 0 AND e.item IS NULL AND e.id = 'daily:' || substr(e.id, 7, 10) || ':' || v.player
  UNION ALL
  SELECT 'mission:' || substr(e.id,length(v.player)+10), 'mission_reward', e.created_at,
    NULL, NULL, NULL, e.delta, e.currency
  FROM viewer v JOIN economy_ledger e ON e.player=v.player
    AND e.id >= 'mission:' || v.player || ':' AND e.id < 'mission:' || v.player || ';'
  WHERE e.delta>0 AND e.created_at>=unixepoch(v.first_day)*1000
  UNION ALL
  SELECT 'badge:' || substr(e.id, length(v.player) + 11), 'badge_reward', e.created_at,
    NULL, NULL, NULL, e.delta, e.currency
  FROM viewer v JOIN economy_ledger e ON e.player = v.player
    AND e.id >= 'badge:v1:' || v.player || ':' AND e.id < 'badge:v1:' || v.player || ';'
  WHERE e.delta > 0 AND e.item IS NULL AND e.created_at >= unixepoch(v.first_day) * 1000
    AND e.id NOT GLOB '*:collection-noel:[2-5]'
    -- Retired badges keep their wallet credits but no longer produce inbox events.
    AND e.id NOT GLOB '*:saisons-des-mots:*'
    AND e.id NOT GLOB '*:sans-manquer:*'
    AND e.id NOT GLOB '*:semaines:*'
)`;

function eventParams(player: string, now: number): [string, string, string] {
  const today = dailyDay(now);
  // Subtract calendar dates, not 24-hour periods from the local clock on a DST transition.
  const firstDay = new Date(Date.parse(today + 'T00:00:00Z') - rewardHistoryDays * dayMs).toISOString().slice(0, 10);
  return [player, firstDay, today];
}

async function settleIfNeeded(db: D1Database, player: string, today: string, now: number) {
  const pending = await db.prepare(`SELECT 1 FROM daily_players d
    WHERE d.player = ? AND d.day >= ? AND d.day < ? AND d.tries > 0 AND NOT EXISTS (
      SELECT 1 FROM economy_ledger e WHERE e.id = 'daily:' || d.day || ':' || d.player
    ) LIMIT 1`).bind(player, REWARDS_FROM, today).first();
  if (pending) await settleDailyStatement(db, today, now).run();
}

const receiptJoin = `FROM events e CROSS JOIN viewer v
  LEFT JOIN notification_reads r ON r.player = v.player AND r.notification_id = e.id`;

export async function notificationSummary(db: D1Database, player?: string, now = Date.now()) {
  if (!player) return { unreadCount: 0 };
  const params = eventParams(player, now);
  await settleIfNeeded(db, player, params[2], now);
  const result = await db.prepare(`${visibleEvents} SELECT count(*) AS unreadCount ${receiptJoin}
    WHERE r.notification_id IS NULL`).bind(...params).first<{ unreadCount: number }>();
  return { unreadCount: result?.unreadCount ?? 0 };
}

export async function deviceNotificationSummary(db: D1Database, player?: string, now = Date.now()) {
  if (!player) return { unreadCount: 0, rewards: 0, latestReward: null, friends: 0 };
  const params = eventParams(player, now);
  await settleIfNeeded(db, player, params[2], now);
  const counts = await db.prepare(`${visibleEvents}
    SELECT count(*) AS unreadCount,
      count(CASE WHEN e.kind = 'daily_reward' THEN 1 END) AS rewards,
      max(CASE WHEN e.kind = 'daily_reward' THEN e.day END) AS latestReward,
      count(CASE WHEN e.kind = 'friend_request' THEN 1 END) AS friends
    ${receiptJoin} WHERE r.notification_id IS NULL`).bind(...params).first<{
      unreadCount: number; rewards: number; latestReward: string | null; friends: number;
    }>();
  return counts ?? { unreadCount: 0, rewards: 0, latestReward: null, friends: 0 };
}

export async function notificationFeed(db: D1Database, player?: string, now = Date.now()): Promise<NotificationFeed> {
  if (!player) return { view: null, items: [], unreadCount: 0 };
  const params = eventParams(player, now);
  await settleIfNeeded(db, player, params[2], now);
  const grantPrefix='badge-costume:badge:v1:'+player+':';
  // The original costume receipt survives changes to the required tier. Only the full
  // feed needs it. Each badge looks up its small range in the (player,currency,id) index.
  const rows = await db.prepare(`${visibleEvents}
    SELECT e.*, r.notification_id IS NOT NULL AS isRead,
      CASE WHEN e.kind='badge_reward' THEN (
        SELECT json_group_array(g.item) FROM economy_ledger g
        WHERE g.player=v.player AND g.currency=e.currency
          AND g.id>=?||substr(e.id,7)||':' AND g.id<?||substr(e.id,7)||';'
          AND g.delta=0 AND g.item IS NOT NULL
      ) END AS costumes
    ${receiptJoin}
    ORDER BY e.createdAt DESC, e.id DESC`).bind(...params,grantPrefix,grantPrefix).all<EventRow>();
  const items: NotificationItem[] = rows.results.map(row => {
    const base = { id: row.id, createdAt: row.createdAt, read: !!row.isRead };
    if(row.kind==='mission_reward'){
      const key=row.id.split(':')[2];
      return {...base,kind:row.kind,title:key==='words'?'Kikalmo':key==='quiz'?'QUIZKALMO':'Salons de la semaine',currency:row.currency,amount:row.stars};
    }
    if (row.kind === 'badge_reward') {
      const [,badgeId,tier]=row.id.split(':');
      return { ...base, kind: row.kind, badgeId, tier:Number(tier), currency:row.currency, amount:row.stars, costumeIds:JSON.parse(row.costumes) as number[] };
    }
    return row.kind === 'friend_request'
      ? { ...base, kind: row.kind, code: row.code, name: row.name }
      : { ...base, kind: row.kind, day: row.day, stars: row.stars };
  });
  return { view: await notificationView(player), items, unreadCount: items.filter(item => !item.read).length };
}

export async function readNotifications(db: D1Database, player: string, ids: string[], now = Date.now()) {
  // Intersect client IDs with this player's current events. Cancelled requests, guessed
  // dates, another player's events and already-read notifications cause no new receipt.
  if (!ids.length) return;
  await db.prepare(`${visibleEvents}
    INSERT OR IGNORE INTO notification_reads (player, notification_id, read_at)
    SELECT v.player, e.id, ? FROM events e CROSS JOIN viewer v
    WHERE e.id IN (SELECT value FROM json_each(?))`)
    .bind(...eventParams(player, now), now, JSON.stringify(ids)).run();
}
