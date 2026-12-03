CREATE TABLE `badge_days` (
	`player` text NOT NULL,
	`day` text NOT NULL,
	`started_at` integer NOT NULL,
	`solved_at` integer,
	PRIMARY KEY(`player`, `day`)
);
--> statement-breakpoint
CREATE TABLE `badge_matches` (
	`player` text NOT NULL,
	`room` text NOT NULL,
	`game` text NOT NULL,
	`ended_at` integer NOT NULL,
	`rank` integer,
	`score` integer NOT NULL,
	`outcomes` text NOT NULL,
	PRIMARY KEY(`player`, `room`, `game`)
);
--> statement-breakpoint
CREATE TABLE `player_showcases` (
	`player` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`visibility` text NOT NULL,
	`history` integer NOT NULL,
	`pins` text DEFAULT '[]' NOT NULL,
	`name` text NOT NULL,
	`avatar` text NOT NULL,
	`first_played` integer
);
--> statement-breakpoint
CREATE UNIQUE INDEX `player_showcases_slug_unique` ON `player_showcases` (`slug`);
--> statement-breakpoint
CREATE TRIGGER keep_badge_match BEFORE DELETE ON match_history BEGIN
 INSERT OR IGNORE INTO badge_matches(player,room,game,ended_at,rank,score,outcomes)
 VALUES(OLD.player,OLD.room,OLD.game,OLD.ended_at,OLD.rank,OLD.score,
  coalesce((SELECT group_concat(outcome, ',') FROM (
   SELECT json_extract(value,'$.round') || ':' || coalesce(json_extract(value,'$.solved'),0) AS outcome
   FROM json_each(OLD.recap,'$.rounds') ORDER BY json_extract(value,'$.round')
  )), ''));
END;
--> statement-breakpoint
CREATE TRIGGER keep_badge_daily BEFORE DELETE ON daily_players WHEN OLD.tries>0 BEGIN
 INSERT OR IGNORE INTO badge_days(player,day,started_at,solved_at)
 VALUES(OLD.player,OLD.day,OLD.started_at,OLD.solved_at);
END;
