CREATE TABLE `moderation_actions` (
	`id` text PRIMARY KEY NOT NULL,
	`report_id` text NOT NULL,
	`player` text NOT NULL,
	`kind` text NOT NULL,
	`reason` text NOT NULL,
	`created_at` integer NOT NULL,
	`expires_at` integer,
	`revoked_at` integer,
	`acknowledged_at` integer,
	`revoke_reason` text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE INDEX `moderation_actions_player` ON `moderation_actions` (`player`,`created_at`);--> statement-breakpoint
CREATE INDEX `moderation_actions_report` ON `moderation_actions` (`report_id`);--> statement-breakpoint
ALTER TABLE `player_reports` ADD `target_player` text;