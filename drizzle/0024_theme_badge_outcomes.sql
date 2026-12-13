-- Only solved mixed-room rounds need a catalogue key for their thematic badge.
-- Keep the existing round:solved format for all other rounds. Never keep answer text.
DROP TRIGGER keep_badge_match;
--> statement-breakpoint
CREATE TRIGGER keep_badge_match BEFORE DELETE ON match_history BEGIN
 INSERT OR IGNORE INTO badge_matches(player,room,game,ended_at,rank,score,outcomes)
 VALUES(OLD.player,OLD.room,OLD.game,OLD.ended_at,OLD.rank,OLD.score,
  coalesce((SELECT group_concat(outcome, ',') FROM (
   SELECT json_extract(value,'$.round') || ':' || coalesce(json_extract(value,'$.solved'),0) ||
    CASE WHEN OLD.room IN ('general','quiz-general','quiz-general-qcm','quiz-general-rebus')
     AND json_extract(value,'$.solved')=1 AND json_type(value,'$.questionIndex')='integer'
    THEN ':' || json_extract(value,'$.questionIndex') ELSE '' END AS outcome
   FROM json_each(CASE WHEN json_valid(OLD.recap) THEN OLD.recap ELSE '{}' END,'$.rounds')
   WHERE type='object' ORDER BY json_extract(value,'$.round')
  )), ''));
END;
