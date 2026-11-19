CREATE TABLE `favorite_outfits` (
	`player` text NOT NULL,
	`id` text NOT NULL,
	`name` text NOT NULL,
	`avatar` text NOT NULL,
	`created_at` integer NOT NULL,
	PRIMARY KEY(`player`, `id`),
	FOREIGN KEY (`player`) REFERENCES `player_accounts`(`player`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `match_history` (
	`player` text NOT NULL,
	`room` text NOT NULL,
	`game` text NOT NULL,
	`ended_at` integer NOT NULL,
	`rank` integer,
	`score` integer NOT NULL,
	`recap` text NOT NULL,
	PRIMARY KEY(`player`, `room`, `game`)
);
--> statement-breakpoint
CREATE INDEX `match_history_player_date` ON `match_history` (`player`,`ended_at`,`game`);--> statement-breakpoint
CREATE INDEX `match_history_expiry` ON `match_history` (`ended_at`);