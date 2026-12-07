CREATE TRIGGER badge_check_purchase AFTER INSERT ON economy_ledger
 WHEN NEW.item IS NOT NULL AND NEW.id GLOB 'purchase:*' BEGIN
 DELETE FROM badge_reward_checks WHERE player=NEW.player;
END;
--> statement-breakpoint
DELETE FROM badge_reward_checks;
