CREATE TABLE `badge_reward_checks` (
	`player` text PRIMARY KEY NOT NULL,
	`checked_at` integer NOT NULL
);

--> statement-breakpoint
CREATE TRIGGER keep_badge_daily_started BEFORE DELETE ON daily_players
 WHEN OLD.tries=0 AND OLD.started_at>0 AND OLD.day<'2027-01-01' BEGIN
 INSERT OR IGNORE INTO badge_days(player,day,started_at,solved_at)
 VALUES(OLD.player,OLD.day,OLD.started_at,NULL);
END;
--> statement-breakpoint
CREATE TRIGGER badge_check_match AFTER INSERT ON match_history BEGIN
 DELETE FROM badge_reward_checks WHERE player=NEW.player;
END;
--> statement-breakpoint
CREATE TRIGGER badge_check_daily_started AFTER INSERT ON daily_players
 WHEN NEW.started_at>0 AND NEW.day<'2027-01-01' BEGIN
 DELETE FROM badge_reward_checks WHERE player=NEW.player;
END;
--> statement-breakpoint
CREATE TRIGGER badge_check_daily_solved AFTER UPDATE OF solved_at ON daily_players
 WHEN OLD.solved_at IS NULL AND NEW.solved_at IS NOT NULL BEGIN
 DELETE FROM badge_reward_checks WHERE player=NEW.player;
END;
--> statement-breakpoint
CREATE TRIGGER badge_check_advent AFTER INSERT ON economy_ledger
 WHEN NEW.id GLOB 'advent:2026:*:claim' BEGIN
 DELETE FROM badge_reward_checks WHERE player=NEW.player;
END;
