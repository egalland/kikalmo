import { sqliteTable, text, integer, primaryKey, real, index } from 'drizzle-orm/sqlite-core';
export const rooms = sqliteTable('rooms', {id:text('id').primaryKey(), state:text('state').notNull(), revision:integer('revision').notNull().default(0)});

// Server-side telemetry. Reporting requires the admin session cookie.
export const analyticsCommits = sqliteTable('analytics_commits', {
 id:text('id').primaryKey(), at:integer('at').notNull(), day:text('day').notNull(),
 room:text('room').notNull(), events:text('events').notNull(),
});
export const analyticsDaily = sqliteTable('analytics_daily', {
 id:text('id').primaryKey(), day:text('day').notNull(), room:text('room').notNull(),
 metric:text('metric').notNull(), count:integer('count').notNull().default(0),
 total:integer('total').notNull().default(0), maximum:integer('maximum').notNull().default(0),
});
export const analyticsPlayers = sqliteTable('analytics_players', {
 id:text('id').primaryKey(), firstSeen:integer('first_seen').notNull(), lastSeen:integer('last_seen').notNull(),
});
export const analyticsPlayerDays = sqliteTable('analytics_player_days', {
 id:text('id').primaryKey(), day:text('day').notNull(), player:text('player').notNull(),
 room:text('room').notNull(), firstSeen:integer('first_seen').notNull(), lastSeen:integer('last_seen').notNull(),
});
export const analyticsSessions = sqliteTable('analytics_sessions', {
 id:text('id').primaryKey(), player:text('player').notNull(), room:text('room').notNull(),
 started:integer('started').notNull(), lastSeen:integer('last_seen').notNull(),
 activeMs:integer('active_ms').notNull().default(0), ended:integer('ended'), reason:text('reason'),
});

// Shared daily puzzle and browser-bound attempts. Never expose player identifiers.
export const dailyChallenges = sqliteTable('daily_challenges', {
 day:text('day').primaryKey(), question:text('question').notNull(),
});
export const dailyPlayers = sqliteTable('daily_players', {
 id:text('id').primaryKey(), day:text('day').notNull(), player:text('player').notNull(),
 name:text('name').notNull(), avatar:text('avatar').notNull(), state:text('state').notNull(),
 revision:integer('revision').notNull().default(0), tries:integer('tries').notNull().default(0),
 solvedAt:integer('solved_at'), startedAt:integer('started_at').notNull().default(0), lastSeen:integer('last_seen').notNull().default(0),
},t=>[index('daily_players_player_day').on(t.player,t.day)]);

// Browser visits are separate from game room participation. No raw IP or user agent.
export const siteVisitorDays = sqliteTable('site_visitor_days', {
 id:text('id').primaryKey(), day:text('day').notNull(), visitor:text('visitor').notNull(),
 firstSeen:integer('first_seen').notNull(), lastSeen:integer('last_seen').notNull(),
 views:integer('views').notNull().default(1),
});

// Short-lived HMAC pseudonyms, not raw IP addresses.
export const adminLoginLimits = sqliteTable('admin_login_limits', {
 id:text('id').primaryKey(), attempts:integer('attempts').notNull().default(0), expiresAt:integer('expires_at').notNull(),
});

export const personalEvents=sqliteTable('personal_events',{player:text('player').notNull(),id:text('id').notNull(),day:text('day').notNull(),room:text('room').notNull(),kind:text('kind').notNull(),value:real('value').notNull().default(0),at:integer('at').notNull(),source:text('source').notNull().default('live')},t=>[primaryKey({columns:[t.player,t.id]})]);
export const personalSessions=sqliteTable('personal_sessions',{player:text('player').notNull(),id:text('id').notNull(),room:text('room').notNull(),started:integer('started').notNull(),lastSeen:integer('last_seen').notNull(),activeMs:integer('active_ms').notNull(),source:text('source').notNull().default('live')},t=>[primaryKey({columns:[t.player,t.id]})]);
export const personalDaily=sqliteTable('personal_daily',{player:text('player').notNull(),id:text('id').notNull(),day:text('day').notNull(),tries:integer('tries').notNull(),solvedAt:integer('solved_at'),at:integer('at').notNull(),source:text('source').notNull().default('live')},t=>[primaryKey({columns:[t.player,t.id]})]);
export const playerStatLinks=sqliteTable('player_stat_links',{player:text('player').primaryKey(),vault:text('vault').notNull(),linkedAt:integer('linked_at').notNull()});

export const personalStatKeys=sqliteTable('personal_stat_keys',{id:text('id').primaryKey(),createdAt:integer('created_at').notNull(),lastSeen:integer('last_seen').notNull()});

// Functional progression: authoritative credits and one-time cosmetic purchases.
export const economyLedger=sqliteTable('economy_ledger',{
 id:text('id').primaryKey(),player:text('player').notNull(),currency:text('currency').notNull(),
 delta:integer('delta').notNull(),item:integer('item'),createdAt:integer('created_at').notNull(),
},t=>[index('economy_ledger_player_currency_id').on(t.player,t.currency,t.id)]);

// Browser-bound social identities. Codes are public; raw player cookies never leave the server.
export const friendProfiles=sqliteTable('friend_profiles',{player:text('player').primaryKey(),code:text('code').notNull().unique(),name:text('name').notNull(),avatar:text('avatar').notNull(),seen:integer('seen').notNull(),visible:integer('visible').notNull().default(1)});
export const friendLinks=sqliteTable('friend_links',{requester:text('requester').notNull(),recipient:text('recipient').notNull(),status:text('status').notNull().default('pending'),createdAt:integer('created_at').notNull()},t=>[primaryKey({columns:[t.requester,t.recipient]}),index('friend_links_recipient').on(t.recipient,t.status)]);
export const friendBlocks=sqliteTable('friend_blocks',{owner:text('owner').notNull(),target:text('target').notNull()},t=>[primaryKey({columns:[t.owner,t.target]})]);

// Private, browser-bound conversations. Reads and writes require a current accepted friendship.
export const directMessages=sqliteTable('direct_messages',{
 id:text('id').primaryKey(),sender:text('sender').notNull(),recipient:text('recipient').notNull(),
 text:text('text').notNull(),createdAt:integer('created_at').notNull(),readAt:integer('read_at'),
},t=>[index('direct_messages_pair').on(t.sender,t.recipient,t.createdAt),index('direct_messages_unread').on(t.recipient,t.readAt)]);

// Player reports are reviewed by the publisher; no automatic sanctions.
export const playerReports=sqliteTable('player_reports',{
 id:text('id').primaryKey(),reporter:text('reporter').notNull(),kind:text('kind').notNull(),
 room:text('room').notNull(),itemKey:text('item_key').notNull(),reason:text('reason').notNull(),
 detail:text('detail').notNull(),context:text('context').notNull(),createdAt:integer('created_at').notNull(),
 status:text('status').notNull().default('open'),
 targetPlayer:text('target_player'),
},t=>[index('player_reports_created').on(t.createdAt)]);

// Publisher decisions, tied to the server identity and retained for 90 days.
export const moderationActions=sqliteTable('moderation_actions',{
 id:text('id').primaryKey(),reportId:text('report_id').notNull(),player:text('player').notNull(),
 kind:text('kind').notNull(),reason:text('reason').notNull(),createdAt:integer('created_at').notNull(),
 expiresAt:integer('expires_at'),revokedAt:integer('revoked_at'),acknowledgedAt:integer('acknowledged_at'),
 revokeReason:text('revoke_reason').notNull().default(''),
},t=>[index('moderation_actions_player').on(t.player,t.createdAt),index('moderation_actions_report').on(t.reportId)]);

// Functional accounts and independently revocable browser sessions. Recovery secrets are hashed.
export const playerAccounts=sqliteTable('player_accounts',{
 player:text('player').primaryKey(),keyHash:text('key_hash').notNull().unique(),sealedKey:text('sealed_key'),vault:text('vault').notNull(),
 profile:text('profile').notNull(),revision:integer('revision').notNull().default(0),createdAt:integer('created_at').notNull(),
});
export const accountSessions=sqliteTable('account_sessions',{
 token:text('token').primaryKey(),player:text('player').notNull(),createdAt:integer('created_at').notNull(),expiresAt:integer('expires_at').notNull(),
},t=>[index('account_sessions_player').on(t.player)]);

// One short-lived browser handoff. No recovery key or return code is stored here.
export const profileTransfers = sqliteTable('profile_transfers', {
 challenge: text('challenge').primaryKey(),
 codeHash: text('code_hash'),
 sourceSession: text('source_session').references(() => accountSessions.token, {onDelete:'cascade'}),
 keyHash: text('key_hash'),
 hasKey: integer('has_key').notNull().default(0),
 expiresAt: integer('expires_at').notNull(),
}, t=>[index('profile_transfers_expiry').on(t.expiresAt), index('profile_transfers_session').on(t.sourceSession)]);

// Authoritative catalogue settings and account-bound gift redemptions.
export const cosmeticSettings=sqliteTable('cosmetic_settings',{item:integer('item').primaryKey(),price:integer('price').notNull(),currency:text('currency').notNull(),mode:text('mode').notNull().default('shop'),message:text('message').notNull().default(''),updatedAt:integer('updated_at').notNull()});
export const giftCodes=sqliteTable('gift_codes',{id:text('id').primaryKey(),code:text('code').notNull().unique(),label:text('label').notNull(),room:integer('room').notNull().default(0),daily:integer('daily').notNull().default(0),skins:text('skins').notNull().default('[]'),maxUses:integer('max_uses'),used:integer('used').notNull().default(0),enabled:integer('enabled').notNull().default(1),createdAt:integer('created_at').notNull()});
export const giftRedemptions=sqliteTable('gift_redemptions',{id:text('id').notNull().unique(),coupon:text('coupon').notNull(),account:text('account').notNull(),room:integer('room').notNull(),daily:integer('daily').notNull(),skins:text('skins').notNull(),createdAt:integer('created_at').notNull()},t=>[primaryKey({columns:[t.coupon,t.account]})]);
export const giftAttempts=sqliteTable('gift_attempts',{account:text('account').primaryKey(),attempts:integer('attempts').notNull(),window:integer('window').notNull()});

// Named wardrobe presets, private to the account on every signed-in device.
export const favoriteOutfits = sqliteTable('favorite_outfits', {
 player: text('player').notNull().references(() => playerAccounts.player, {onDelete: 'cascade'}),
 id: text('id').notNull(),
 name: text('name').notNull(),
 avatar: text('avatar').notNull(),
 createdAt: integer('created_at').notNull(),
}, table => [primaryKey({columns: [table.player, table.id]})]);

// Private results for completed room games, including guests who later create an account.
export const matchHistory = sqliteTable('match_history', {
 player: text('player').notNull(),
 room: text('room').notNull(),
 game: text('game').notNull(),
 endedAt: integer('ended_at').notNull(),
 rank: integer('rank'),
 score: integer('score').notNull(),
 recap: text('recap').notNull(),
}, table => [
 primaryKey({columns: [table.player, table.room, table.game]}),
 index('match_history_player_date').on(table.player, table.endedAt, table.game),
 index('match_history_expiry').on(table.endedAt),
]);

// Appearance sharing is opt-in per source, with independent guest and account grants.
export const mailleAvatarLinks=sqliteTable('maille_avatar_links',{
  owner:text('owner').notNull(), kind:text('kind').notNull(), token:text('token').notNull().unique(),
  editor:text('editor'), profile:text('profile'), revision:integer('revision').notNull().default(0),
  expiresAt:integer('expires_at').notNull(),
},t=>[primaryKey({columns:[t.owner,t.kind]})]);

// Receipts for private inbox items. Event content remains in friendships and the reward ledger.
export const notificationReads = sqliteTable('notification_reads', {
 player: text('player').notNull(),
 notificationId: text('notification_id').notNull(),
 readAt: integer('read_at').notNull(),
}, table => [primaryKey({columns: [table.player, table.notificationId]})]);

// Profile visibility and shared match summaries are independent of social presence.
export const playerShowcases = sqliteTable('player_showcases', {
 player: text('player').primaryKey(),
 slug: text('slug').notNull().unique(),
 visibility: text('visibility').notNull(),
 history: integer('history').notNull(),
 pins: text('pins').notNull().default('[]'),
 name: text('name').notNull(),
 avatar: text('avatar').notNull(),
 firstPlayed: integer('first_played'),
});

// Keep outcomes for badges when the detailed, private replay archive expires.
export const badgeMatches = sqliteTable('badge_matches', {
 player: text('player').notNull(),
 room: text('room').notNull(),
 game: text('game').notNull(),
 endedAt: integer('ended_at').notNull(),
 rank: integer('rank'),
 score: integer('score').notNull(),
 outcomes: text('outcomes').notNull(),
}, table => [primaryKey({columns: [table.player, table.room, table.game]})]);

export const badgeDays = sqliteTable('badge_days', {
 player: text('player').notNull(),
 day: text('day').notNull(),
 startedAt: integer('started_at').notNull(),
 solvedAt: integer('solved_at'),
}, table => [primaryKey({columns: [table.player, table.day]})]);

export const badgeRewardChecks = sqliteTable('badge_reward_checks', {
 player: text('player').primaryKey(),
 checkedAt: integer('checked_at').notNull(),
});

export const weeklyProgress = sqliteTable('weekly_progress', {
 player: text('player').primaryKey(),
 week: text('week').notNull(),
 words: integer('words').notNull(),
 quiz: integer('quiz').notNull(),
 focus: integer('focus').notNull(),
});
