CREATE TABLE `notification_reads` (
	`player` text NOT NULL,
	`notification_id` text NOT NULL,
	`read_at` integer NOT NULL,
	PRIMARY KEY(`player`, `notification_id`)
);
--> statement-breakpoint
CREATE INDEX `daily_players_player_day` ON `daily_players` (`player`,`day`);--> statement-breakpoint
CREATE INDEX `economy_ledger_player_currency_id` ON `economy_ledger` (`player`,`currency`,`id`);