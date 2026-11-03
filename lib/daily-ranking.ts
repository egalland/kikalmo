// A closed day's awards keep the rule that was in force that day.
export const DAILY_SCORE_FROM='2026-11-03';
export const DAILY_ERROR_SECONDS=60;
export const DAILY_SCORE_SQL=`CAST((max(0,solved_at-started_at)+999)/1000 AS INTEGER)+${DAILY_ERROR_SECONDS}*max(0,tries-1)`;
export const DAILY_RANK_ORDER=`CASE WHEN day>='${DAILY_SCORE_FROM}' THEN ${DAILY_SCORE_SQL} ELSE 0 END ASC,tries ASC,solved_at ASC,id ASC`;
export function dailyElapsed(startedAt:number|null,solvedAt:number|null,now:number){return startedAt===null?0:Math.max(0,(solvedAt??now)-startedAt);}
export function dailyScore(elapsedMs:number,tries:number){return Math.ceil(Math.max(0,elapsedMs)/1000)+DAILY_ERROR_SECONDS*Math.max(0,tries-1);}
export function dailyDuration(ms:number){const seconds=Math.floor(Math.max(0,ms)/1000),h=Math.floor(seconds/3600),m=Math.floor(seconds%3600/60),s=seconds%60;return (h?String(h).padStart(2,'0')+':':'')+String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');}
