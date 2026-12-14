import {rankingURI} from './economy-modules.mjs';
import ts from 'typescript';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
const compile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText;
const uri=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const authURI=uri(compile(readFileSync('lib/admin-auth.ts','utf8')));
const calendar=`const calendar=at=>({day:new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(at)});`;
const statsURI=uri(compile(readFileSync('lib/stats.ts','utf8').replace("'./daily-ranking'",JSON.stringify(rankingURI)).replace("import {calendar} from './analytics';",calendar)));
const logo=JSON.parse(readFileSync('lib/stats-logo.json','utf8'));
const themesURI=uri(compile(readFileSync('lib/themes.ts','utf8')));
const pdfURI=uri(compile(readFileSync('lib/stats-pdf.ts','utf8').replace("'./themes'",JSON.stringify(themesURI)).replace("import logo from './stats-logo.json';",'const logo='+JSON.stringify(logo)+';')));
const {period,readStats,parisMidnight}=await import(statsURI);
const {statsPDF}=await import(pdfURI);
const {issueSession,isAdmin}=await import(authURI);
assert.equal(parisMidnight('2026-10-25'),Date.parse('2026-10-24T22:00:00Z'));
assert.equal(parisMidnight('2026-10-26'),Date.parse('2026-10-25T23:00:00Z'));
assert.equal(parisMidnight('2026-03-29'),Date.parse('2026-03-28T23:00:00Z'));
assert.equal(parisMidnight('2026-03-30'),Date.parse('2026-03-29T22:00:00Z'));
for(const s of ['from=2026-02-30','from=2026-10-19&to=2026-10-18','from=2026-1-01','to=9999-01-01'])assert.throws(()=>period(new URL('https://test.local/?'+s)));
const sql=new DatabaseSync(':memory:');
// Anchor SQLite's retention trigger to the fixture period.
for(const file of ['0000_polite_next_avengers','0001_premium_miracleman','0002_giant_skrulls','0003_natural_polaris','0004_visitor_statistics','0005_publication_privacy'])sql.exec(readFileSync('drizzle/'+file+'.sql','utf8').replaceAll("date('now','-30 days')","date('2026-11-03','-30 days')"));
const db={async batch(list){return Promise.all(list.map(s=>s.all()));},prepare(query){let values=[];return {bind(...v){values=v;return this;},async all(){return {results:sql.prepare(query).all(...values)};},async first(){return sql.prepare(query).get(...values)||null;},async run(){return sql.prepare(query).run(...values);}}}};
globalThis.testAdminEnv={DB:db,KIKALMO_ADMIN_PASSWORD:'test-robust-password-2026',KIKALMO_ADMIN_SESSION_SECRET:'test-secret-not-for-production'};
function route(path){let source=readFileSync(path,'utf8').replace("import {env} from 'cloudflare:workers';",'const env=globalThis.testAdminEnv;').replaceAll("'../../../../lib/admin-auth'",JSON.stringify(authURI)).replaceAll("'../../../../lib/stats'",JSON.stringify(statsURI)).replaceAll("'../../../../lib/stats-pdf'",JSON.stringify(pdfURI));return import(uri(compile(source)));}
const auth=await route('app/api/admin/auth/route.ts'),stats=await route('app/api/admin/stats/route.ts'),pdf=await route('app/api/admin/export/route.ts');
const req=(path,method='GET',body,headers={})=>new Request('https://test.local'+path,{method,headers:{Origin:'https://test.local','Content-Type':'application/json',...headers},...(body?{body:JSON.stringify(body)}:{})});
assert.equal((await stats.GET(req('/api/admin/stats'))).status,401);
assert.equal((await pdf.GET(req('/api/admin/export'))).status,401);
assert.equal((await auth.POST(req('/api/admin/auth','POST',{username:'admin',password:'wrong'}))).status,401);
assert.equal((await auth.POST(req('/api/admin/auth','POST',{username:'admin',password:'test-robust-password-2026'},{Origin:'https://evil.test'}))).status,403);
const login=await auth.POST(req('/api/admin/auth','POST',{username:'admin',password:'test-robust-password-2026'}));assert.equal(login.status,200);const cookie=login.headers.get('set-cookie').split(';')[0];assert.match(login.headers.get('set-cookie'),/HttpOnly; Secure; SameSite=Strict/);
assert.equal(await isAdmin(req('/api/admin/stats','GET',null,{Cookie:cookie}),globalThis.testAdminEnv.KIKALMO_ADMIN_SESSION_SECRET),true);
assert.equal(await isAdmin(req('/api/admin/stats','GET',null,{Cookie:cookie+'0'}),globalThis.testAdminEnv.KIKALMO_ADMIN_SESSION_SECRET),false);
const now=Date.now;Date.now=()=>now()+45000000;assert.equal(await isAdmin(req('/api/admin/stats','GET',null,{Cookie:cookie}),globalThis.testAdminEnv.KIKALMO_ADMIN_SESSION_SECRET),false);Date.now=now;
for(const day of ['2026-10-17','2026-10-18']){sql.prepare('INSERT INTO analytics_player_days VALUES (?,?,?,?,?,?)').run(day,day,'same-browser','cinema',1,2);sql.prepare('INSERT INTO analytics_daily VALUES (?,?,?,?,?,?,?)').run(day,day,'cinema','match_started',2,2,1);sql.prepare('INSERT INTO site_visitor_days VALUES (?,?,?,?,?,?)').run(day,day,'same-visitor',1,2,5);}
sql.prepare('INSERT INTO analytics_sessions(id,player,room,started,last_seen,active_ms) VALUES (?,?,?,?,?,?)').run('a','same-browser','cinema',Date.parse('2026-10-17T22:30:00Z'),Date.parse('2026-10-17T22:31:00Z'),60000);
sql.prepare('INSERT INTO daily_players(id,day,player,name,avatar,state,tries,solved_at) VALUES (?,?,?,?,?,?,?,?)').run('d','2026-10-18','daily','<Test>','{}','{}',2,Date.now());
const data=await readStats(db,'2026-10-17','2026-10-18');assert.equal(data.players,1);assert.equal(data.visitors.visitors,1);assert.equal(data.visitors.views,10);assert.equal(data.totals.match_started.count,4);assert.equal(data.series.length,2);assert.equal(data.daily[0].errors,1);assert.equal(data.dailyPlayers,1);
assert.equal((await readStats(db,'2026-10-17','2026-10-17')).sessions.sessions,0);assert.equal((await readStats(db,'2026-10-18','2026-10-18')).sessions.activeMs,60000);
const response=await stats.GET(req('/api/admin/stats?from=2026-10-17&to=2026-10-18','GET',null,{Cookie:cookie}));assert.equal(response.status,200);const body=await response.json();assert.equal(body.players,1);assert.ok(!JSON.stringify(body).includes('same-browser'));assert.equal(response.headers.get('Cache-Control'),'private, no-store');
assert.equal((await stats.GET(req('/api/admin/stats?from=invalid','GET',null,{Cookie:cookie}))).status,400);
const pdfResponse=await pdf.GET(req('/api/admin/export?from=2026-10-17&to=2026-10-18','GET',null,{Cookie:cookie}));assert.equal(pdfResponse.status,200);assert.equal(pdfResponse.headers.get('content-type'),'application/pdf');
const bytes=Buffer.from(await pdfResponse.arrayBuffer());assert.equal(bytes.subarray(0,8).toString(),'%PDF-1.4');
const empty=await readStats(db,'2026-01-01','2026-01-02');assert.equal(empty.players,0);assert.equal(empty.sessions.activeMs,0);assert.equal(empty.daily.length,0);assert.ok(statsPDF(empty).length>1000);
const logout=await auth.DELETE(req('/api/admin/auth','DELETE'));assert.match(logout.headers.get('set-cookie'),/Max-Age=0/);
// Visits are browser-bound, counted once per opening, and aggregated by Paris date.
let visitSource=readFileSync('app/api/visits/route.ts','utf8').replace("import {statsAllowed,expireCookie} from '../../../lib/privacy';","const statsAllowed=req=>/(?:^|;\\s*)kk_consent=v1-yes(?:;|$)/.test(req.headers.get('cookie')||'');const expireCookie=key=>key+'=; Max-Age=0';").replace("import {env} from 'cloudflare:workers';",'const env=globalThis.testAdminEnv;').replace("import {calendar,playerHash} from '../../../lib/analytics';",calendar+`const playerHash=async id=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(id))),b=>b.toString(16).padStart(2,'0')).join('');`).replace("'../../../lib/admin-auth'",JSON.stringify(authURI));
const visits=await import(uri(compile(visitSource)));const first=await visits.POST(req('/api/visits','POST',null,{Cookie:'kk_consent=v1-yes'}));assert.equal(first.status,204);const visitCookie=first.headers.get('set-cookie').split(';')[0];assert.equal((await visits.POST(req('/api/visits','POST',null,{Cookie:visitCookie+'; kk_consent=v1-yes'}))).status,204);assert.equal((await visits.POST(req('/api/visits','POST',null,{Origin:'https://evil.test'}))).status,403);const recorded=sql.prepare('SELECT * FROM site_visitor_days WHERE day=? AND visitor<>?').get(todayParis(),'same-visitor');assert.equal(recorded.views,2);assert.ok(!recorded.visitor.includes(visitCookie.split('=')[1]));
function todayParis(){return new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(Date.now());}
console.log('Admin stats: authentication, origin, expiry, dates/DST, deduplication, filters, PDF, empty period and visits passed.');

for(let i=0;i<5;i++)await auth.POST(req('/api/admin/auth','POST',{username:'admin',password:'wrong'}));assert.equal((await auth.POST(req('/api/admin/auth','POST',{username:'admin',password:'test-robust-password-2026'}))).status,429);

// Read existing quiz rows without a migration or recounting a player who also played words.
for(const [id,room,metric,count,total] of [['quiz-starts','quiz-music','match_started',2,2],['quiz-correct','quiz-music','guess_correct',3,3],['quiz-legacy-hints','quiz-music','solve_after_hint',2,2],['quiz-anonymous-game','quiz-science','match_started',1,1]])sql.prepare('INSERT INTO analytics_daily VALUES (?,?,?,?,?,?,?)').run(id,'2026-10-18',room,metric,count,total,total);
sql.prepare('INSERT INTO analytics_player_days VALUES (?,?,?,?,?,?)').run('quiz-player','2026-10-18','same-browser','quiz-music',1,2);
sql.prepare('INSERT INTO analytics_sessions(id,player,room,started,last_seen,active_ms) VALUES (?,?,?,?,?,?)').run('quiz-session','same-browser','quiz-music',Date.parse('2026-10-18T10:00:00Z'),Date.parse('2026-10-18T10:01:00Z'),9000);
const allModes=await readStats(db,'2026-10-17','2026-10-18'),wordMode=await readStats(db,'2026-10-17','2026-10-18','words'),quizMode=await readStats(db,'2026-10-17','2026-10-18','quiz');
assert.equal(allModes.players,1,'Cross-mode totals deduplicate the same browser');assert.equal(allModes.totals.match_started.count,7);assert.equal(allModes.sessions.sessions,2);
assert.equal(wordMode.players,1);assert.equal(wordMode.totals.match_started.count,4);assert.equal(wordMode.sessions.activeMs,60000);
assert.equal(quizMode.players,1);assert.equal(quizMode.totals.match_started.count,3);assert.equal(quizMode.sessions.sessions,1);assert.equal(quizMode.sessions.activeMs,9000);assert.equal(quizMode.totals.guess_correct.count,3);
assert.equal(quizMode.daily.length,0);assert.equal(quizMode.leaders.length,0);assert.equal(quizMode.visitors.visitors,0);assert.equal(quizMode.totals.solve_after_hint,undefined);assert.equal(allModes.totals.solve_after_hint,undefined);
assert.equal(quizMode.rooms.find(r=>r.room==='quiz-science').players,0,'Anonymous global games remain visible without a tracked session');
const quizResponse=await stats.GET(req('/api/admin/stats?from=2026-10-17&to=2026-10-18&mode=quiz','GET',null,{Cookie:cookie}));assert.equal(quizResponse.status,200);assert.equal((await quizResponse.json()).totals.match_started.count,3);
assert.equal((await stats.GET(req('/api/admin/stats?mode=bad','GET',null,{Cookie:cookie}))).status,400);
const quizPdf=statsPDF({...quizMode,rooms:Array.from({length:29},(_,i)=>({...quizMode.rooms[0],room:i===0?'quiz-food':'quiz-room-'+i}))});const pdfText=Buffer.from(quizPdf).toString('latin1');assert.ok(Number(pdfText.match(/\/Type \/Pages \/Count (\d+)/)?.[1])>=4,'Long room tables paginate');assert.ok(!pdfText.includes(Buffer.from('Un mot, chaque jour').toString('hex')),'Quiz export excludes daily word page');
for(const title of ['Les chiffres de QUIZKALMO','QUIZKALMO - Cuisine & gourmandises']){
 assert.ok(pdfText.includes('<'+Buffer.from(title,'latin1').toString('hex')+'> Tj'),title+' must appear in full in the PDF');
}
console.log('Passed global quiz stats: old rows, unique players across modes, sessions/time, anonymous games, legacy hint correction, visitors/daily scope, authenticated API and paginated quiz PDFs.');

// Admin history uses the published archive, including days without participants.
for(const [day,question] of [['2026-10-16',JSON.stringify({answer:'Petit à petit, l’oiseau fait son nid'})],['2026-10-18',JSON.stringify({answer:'Réponse historique conservée'})],['2026-10-15','invalid-json']])sql.prepare('INSERT INTO daily_challenges(day,question) VALUES (?,?)').run(day,question);
const history=await readStats(db,'2026-10-15','2026-10-18');
assert.deepEqual(history.daily.map(d=>d.day),['2026-10-18','2026-10-16','2026-10-15']);
assert.equal(history.daily[0].answer,'Réponse historique conservée');assert.equal(history.daily[0].participants,1);
assert.equal(history.daily[1].answer,'Petit à petit, l’oiseau fait son nid');assert.equal(history.daily[1].participants,0);
assert.equal(history.daily[2].answer,null,'Malformed archives do not break statistics');
assert.equal((await readStats(db,'2026-10-16','2026-10-16')).daily.length,1,'Date filters include unplayed archived challenges');
const currentDay=todayParis();sql.prepare('INSERT INTO daily_challenges(day,question) VALUES (?,?)').run(currentDay,JSON.stringify({answer:'Current secret'}));
assert.equal((await readStats(db,currentDay,currentDay)).daily[0].answer,null,'Today’s answer stays hidden');
assert.equal((await readStats(db,'2026-10-15',currentDay,'quiz')).daily.length,0);
console.log('Admin daily archives: exact answers, unplayed days, date filters, malformed archives, current-day protection and quiz isolation passed.');

const dailyAnswers=await import(uri(compile(readFileSync('app/api/admin/daily-answers/route.ts','utf8').replace("import {env} from 'cloudflare:workers';",'const env=globalThis.testAdminEnv;').replace("'../../../../lib/admin-auth'",JSON.stringify(authURI)).replace("'../../../../lib/stats'",JSON.stringify(statsURI)).replace("import {dailyDate} from '../../../../lib/daily';",'const dailyDate=()=>"2026-11-16";'))));
const archiveCookie='kk_admin='+await issueSession(globalThis.testAdminEnv.KIKALMO_ADMIN_SESSION_SECRET);
const archiveReq=query=>req('/api/admin/daily-answers?'+query,'GET',null,{Cookie:archiveCookie});
assert.equal((await dailyAnswers.GET(req('/api/admin/daily-answers?day=2026-10-18'))).status,401);
for(const query of ['day=2026-11-16','day=2026-11-17','day=2026-02-30','day=2026-10-18&page=-1','day=2026-10-18&page=1.5'])assert.equal((await dailyAnswers.GET(archiveReq(query))).status,400);
const guesses=Array.from({length:53},(_,i)=>({id:'request-'+i,text:i===0?'<script>test</script>':'Réponse '+i,result:i===52?'correct':'incorrect',at:1000+i}));
sql.prepare('UPDATE daily_players SET state=? WHERE id=?').run(JSON.stringify({guesses}),'d');
const firstPage=await dailyAnswers.GET(archiveReq('day=2026-10-18'));assert.equal(firstPage.status,200);assert.equal(firstPage.headers.get('Cache-Control'),'private, no-store');
const answerArchive=await firstPage.json();assert.equal(answerArchive.total,53);assert.equal(answerArchive.pages,2);assert.equal(answerArchive.answers.length,50);assert.equal(answerArchive.answers[0].text,'<script>test</script>');assert.equal(answerArchive.answers[0].name,'<Test>');assert.equal(answerArchive.answers[0].attempt,1);assert.equal(answerArchive.answers[0].at,1000);assert.ok(!JSON.stringify(answerArchive).includes('request-'),'Internal request identifiers stay private');
const lastPage=await (await dailyAnswers.GET(archiveReq('day=2026-10-18&page=999'))).json();assert.equal(lastPage.page,2);assert.equal(lastPage.answers.length,3);assert.equal(lastPage.answers[2].result,'correct');assert.equal(lastPage.answers[2].attempt,53);
assert.equal((await (await dailyAnswers.GET(archiveReq('day=2026-10-16'))).json()).total,0);
sql.prepare('UPDATE daily_players SET state=? WHERE id=?').run('bad-json','d');assert.equal((await dailyAnswers.GET(archiveReq('day=2026-10-18'))).status,200);
console.log('Admin player answers: authentication, past-day validation, full attempts, timestamps, paging, private identifiers, empty and malformed archives passed.');

const rankingRoute=await route('app/api/admin/daily-ranking/route.ts');
const rankingRequest=(day,page,headers={Cookie:cookie})=>req('/api/admin/daily-ranking?day='+day+'&page='+page,'GET',null,headers);
assert.equal((await rankingRoute.GET(rankingRequest('2026-10-17',1,{}))).status,401);
for(const [date,page] of [['2026-02-30',1],['bad',1],['2026-10-17',0],['2026-10-17',1.5]]){
 assert.equal((await rankingRoute.GET(rankingRequest(date,page))).status,400);
}
const archivedPlayer=sql.prepare('INSERT INTO daily_players(id,day,player,name,avatar,state,tries,solved_at) VALUES (?,?,?,?,?,?,?,?)');
for(let i=0;i<215;i++)archivedPlayer.run('new-'+i,'2026-10-16','p'+i,'Joueur '+i,'{}','{}',1,10+i);
archivedPlayer.run('older','2026-10-15','older','Ancien','{}','{}',1,11);
const latestPage=await (await rankingRoute.GET(rankingRequest('2026-10-16',500))).json();
assert.equal(latestPage.total,215);assert.equal(latestPage.page,22);assert.equal(latestPage.rows.length,5);
assert.equal(latestPage.rows.at(-1).name,'Joueur 214');
const earlierPage=await (await rankingRoute.GET(rankingRequest('2026-10-15',1))).json();
assert.equal(earlierPage.total,1);assert.equal(earlierPage.rows[0].name,'Ancien');
const report=await readStats(db,'2026-10-15','2026-10-16');
assert.deepEqual(report.leaders.map(player=>player.name),['Joueur 0','Joueur 1','Joueur 2']);
