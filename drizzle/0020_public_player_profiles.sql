-- Give recorded player identities a shareable profile without changing existing choices.
INSERT OR IGNORE INTO player_showcases(player,slug,visibility,history,name,avatar)
 SELECT player,lower(hex(randomblob(16))),'public',0,json_extract(profile,'$.name'),
        coalesce(json_extract(profile,'$.avatar'),'{}')
 FROM player_accounts WHERE json_valid(profile) AND json_type(profile,'$.name')='text';
--> statement-breakpoint
INSERT OR IGNORE INTO player_showcases(player,slug,visibility,history,name,avatar)
 SELECT player,lower(hex(randomblob(16))),'public',0,name,avatar FROM friend_profiles;
--> statement-breakpoint
INSERT OR IGNORE INTO player_showcases(player,slug,visibility,history,name,avatar)
 SELECT player,lower(hex(randomblob(16))),'public',0,name,avatar
 FROM daily_players ORDER BY last_seen DESC,day DESC;
--> statement-breakpoint
INSERT OR IGNORE INTO player_showcases(player,slug,visibility,history,name,avatar)
 SELECT json_extract(p.value,'$.id'),lower(hex(randomblob(16))),'public',0,
        json_extract(p.value,'$.name'),coalesce(json_extract(p.value,'$.avatar'),'{}')
 FROM rooms r,json_each(CASE WHEN json_valid(r.state) THEN r.state ELSE '{}' END,'$.players') p
 WHERE p.type='object' AND json_type(p.value,'$.id')='text' AND json_type(p.value,'$.name')='text'
 ORDER BY json_extract(p.value,'$.seen') DESC;
--> statement-breakpoint
CREATE TRIGGER init_showcase_from_account AFTER INSERT ON player_accounts
 WHEN json_valid(NEW.profile) AND json_type(NEW.profile,'$.name')='text' BEGIN
 INSERT OR IGNORE INTO player_showcases(player,slug,visibility,history,name,avatar)
 VALUES(NEW.player,lower(hex(randomblob(16))),'public',0,json_extract(NEW.profile,'$.name'),
        coalesce(json_extract(NEW.profile,'$.avatar'),'{}'));
END;
--> statement-breakpoint
CREATE TRIGGER init_showcase_from_friends AFTER INSERT ON friend_profiles BEGIN
 INSERT OR IGNORE INTO player_showcases(player,slug,visibility,history,name,avatar)
 VALUES(NEW.player,lower(hex(randomblob(16))),'public',0,NEW.name,NEW.avatar);
END;
--> statement-breakpoint
CREATE TRIGGER init_showcase_from_daily AFTER INSERT ON daily_players BEGIN
 INSERT OR IGNORE INTO player_showcases(player,slug,visibility,history,name,avatar)
 VALUES(NEW.player,lower(hex(randomblob(16))),'public',0,NEW.name,NEW.avatar);
END;
