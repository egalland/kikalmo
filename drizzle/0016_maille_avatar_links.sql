CREATE TABLE IF NOT EXISTS `maille_avatar_links` (
	`owner` text NOT NULL,
	`kind` text NOT NULL,
	`token` text NOT NULL,
	`editor` text,
	`profile` text,
	`revision` integer DEFAULT 0 NOT NULL,
	`expires_at` integer NOT NULL,
	PRIMARY KEY(`owner`, `kind`)
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `maille_avatar_links_token_unique` ON `maille_avatar_links` (`token`);