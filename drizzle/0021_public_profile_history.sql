UPDATE player_showcases SET visibility='public',history=1
 WHERE visibility<>'public' OR history<>1;
--> statement-breakpoint
DROP TRIGGER init_showcase_from_account;
--> statement-breakpoint
DROP TRIGGER init_showcase_from_friends;
--> statement-breakpoint
DROP TRIGGER init_showcase_from_daily;
--> statement-breakpoint
CREATE TRIGGER init_showcase_from_account AFTER INSERT ON player_accounts
 WHEN json_valid(NEW.profile) AND json_type(NEW.profile,'$.name')='text' BEGIN
 INSERT OR IGNORE INTO player_showcases(player,slug,visibility,history,name,avatar)
 VALUES(NEW.player,lower(hex(randomblob(16))),'public',1,json_extract(NEW.profile,'$.name'),
        coalesce(json_extract(NEW.profile,'$.avatar'),'{}'));
END;
--> statement-breakpoint
CREATE TRIGGER init_showcase_from_friends AFTER INSERT ON friend_profiles BEGIN
 INSERT OR IGNORE INTO player_showcases(player,slug,visibility,history,name,avatar)
 VALUES(NEW.player,lower(hex(randomblob(16))),'public',1,NEW.name,NEW.avatar);
END;
--> statement-breakpoint
CREATE TRIGGER init_showcase_from_daily AFTER INSERT ON daily_players BEGIN
 INSERT OR IGNORE INTO player_showcases(player,slug,visibility,history,name,avatar)
 VALUES(NEW.player,lower(hex(randomblob(16))),'public',1,NEW.name,NEW.avatar);
END;
