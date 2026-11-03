CREATE TABLE `cosmetic_settings` (
	`item` integer PRIMARY KEY NOT NULL,
	`price` integer NOT NULL,
	`currency` text NOT NULL,
	`mode` text DEFAULT 'shop' NOT NULL,
	`message` text DEFAULT '' NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `gift_attempts` (
	`account` text PRIMARY KEY NOT NULL,
	`attempts` integer NOT NULL,
	`window` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `gift_codes` (
	`id` text PRIMARY KEY NOT NULL,
	`code` text NOT NULL,
	`label` text NOT NULL,
	`room` integer DEFAULT 0 NOT NULL,
	`daily` integer DEFAULT 0 NOT NULL,
	`skins` text DEFAULT '[]' NOT NULL,
	`max_uses` integer,
	`used` integer DEFAULT 0 NOT NULL,
	`enabled` integer DEFAULT 1 NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `gift_codes_code_unique` ON `gift_codes` (`code`);--> statement-breakpoint
CREATE TABLE `gift_redemptions` (
	`id` text NOT NULL,
	`coupon` text NOT NULL,
	`account` text NOT NULL,
	`room` integer NOT NULL,
	`daily` integer NOT NULL,
	`skins` text NOT NULL,
	`created_at` integer NOT NULL,
	PRIMARY KEY(`coupon`, `account`)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `gift_redemptions_id_unique` ON `gift_redemptions` (`id`);