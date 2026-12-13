CREATE TABLE `profile_transfers` (
	`challenge` text PRIMARY KEY NOT NULL,
	`code_hash` text,
	`source_session` text,
	`key_hash` text,
	`has_key` integer DEFAULT 0 NOT NULL,
	`expires_at` integer NOT NULL,
	FOREIGN KEY (`source_session`) REFERENCES `account_sessions`(`token`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `profile_transfers_expiry` ON `profile_transfers` (`expires_at`);--> statement-breakpoint
CREATE INDEX `profile_transfers_session` ON `profile_transfers` (`source_session`);