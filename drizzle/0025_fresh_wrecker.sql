CREATE TABLE `weekly_progress` (
	`player` text PRIMARY KEY NOT NULL,
	`week` text NOT NULL,
	`words` integer NOT NULL,
	`quiz` integer NOT NULL,
	`focus` integer NOT NULL
);
