import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {test} from 'node:test';
import ts from 'typescript';
import {rankingURI,economyURI,cosmeticsURI} from './economy-modules.mjs';

const uri=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const load=(file,replacements={})=>{
 let source=readFileSync(file,'utf8');
 for(const [from,to] of Object.entries(replacements)) source=source.replaceAll(from,to);
 return uri(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText);
};
const badgesURI=load('lib/player-badges.ts');
const {BADGES,ALPHA_END,BETA_END,BADGES_LAUNCHED_AT,ROOM_BADGES,isMixedRoom,participatedInBeta,badgeProgress,longestDailyStreak}=await import(badgesURI);
const analyticsURI=load('lib/analytics.ts',{"import {QUESTIONS, type State, type Player} from './game';":"const QUESTIONS=[];"});
const adventURI=load('lib/advent.ts');
const themesURI=load('lib/themes.ts');
const {THEMES}=await import(themesURI);
const profileURI=uri("export const parseProfile=JSON.parse,cleanAvatar=(a)=>a??{};");
const wardrobeURI=uri(`export {wardrobeBadgeCounts} from ${JSON.stringify(economyURI)}; export const ownedAppearance=async (db,player,avatar)=>avatar;`);
const {playerHash}=await import(analyticsURI);
const badgeRewardsURI=load('lib/badge-rewards.ts',{"'./cosmetics'":JSON.stringify(cosmeticsURI),"'./player-badges'":JSON.stringify(badgesURI),"'./economy'":JSON.stringify(economyURI)});
const showcaseURI=load('lib/player-showcase.ts',{
 "'./game'":JSON.stringify(uri("export const QUESTIONS=['cinema','quiz-cinema','noel','quiz-noel','quiz-food','animals'].map(theme=>({theme}));")),
 "'./advent'":JSON.stringify(adventURI),"'./analytics'":JSON.stringify(analyticsURI),
 "'./daily-ranking'":JSON.stringify(rankingURI),"'./profile'":JSON.stringify(profileURI),"'./economy'":JSON.stringify(wardrobeURI),
 "'./player-badges'":JSON.stringify(badgesURI),"'./themes'":JSON.stringify(themesURI),
 "'./badge-rewards'":JSON.stringify(badgeRewardsURI),
});
const {readShowcase,saveShowcase,resolveShowcase,canSeeShowcase,refreshBadgeRewards,checkRoomBadges,roomBadgeProgress}=await import(showcaseURI);
const {settleDailyStatement}=await import(economyURI);
const {wallet,ownedAppearance,allowedCosmetic}=await import(economyURI);

function database(withPublicProfiles=true){
 const sql=new DatabaseSync(':memory:');
 for(const file of readdirSync('drizzle').filter(name=>name.endsWith('.sql')&&(withPublicProfiles||name<'0020_')).sort()) sql.exec(readFileSync('drizzle/'+file,'utf8'));
 const db={
  async batch(statements){return Promise.all(statements.map(s=>s.query.trimStart().startsWith('INSERT')&&!s.query.includes('RETURNING')?s.run():s.all()));},
  prepare(query){
   let params=[];
   return {query,bind(...args){params=args;return this;},
    async first(){return sql.prepare(query).get(...params)??null;},
    async all(){return {results:sql.prepare(query).all(...params)};},
    async run(){return {meta:{changes:Number(sql.prepare(query).run(...params).changes)}};},
   };
  },
 };
 return {sql,db};
}

test('Le vestiaire réconcilie les paliers historiques et les collections en cascade dès sa première ouverture',async()=>{
 const {sql,db}=database();
 const player=crypto.randomUUID(),now=Date.now();
 const insert=sql.prepare('INSERT INTO economy_ledger VALUES(?,?,?,?,?,?)');
 for(const [id,tier] of [['habitue',5],['quiz',1],['cinema',1],['world',1]]){
  for(let step=1;step<=tier;step++)insert.run('badge:v1:'+player+':'+id+':'+step,player,'room',20,null,now-30000);
 }
 for(const item of [1,2,3,4])insert.run('purchase:'+player+':'+item,player,'room',-1,item,now-30000);
 sql.prepare('INSERT INTO badge_reward_checks VALUES(?,?)').run(player,now-2000);
 // Le Peinard devient le 5e cosmétique. Grand vestiaire devient le 5e écusson,
 // donnant le Chevalier de bronze, qui est le 6e cosmétique du même portefeuille.
 const first=await wallet(db,player,()=>refreshBadgeRewards(db,player,now));
 assert.deepEqual(first.owned,[1,2,3,4,240,245]);
 const target=await resolveShowcase(db,new URLSearchParams(),player);
 const view=await readShowcase(db,target,player);
 assert.deepEqual(view.badges.find(b=>b.id==='grand-vestiaire'),{id:'grand-vestiaire',tier:1,value:6});
 assert.deepEqual(view.badges.find(b=>b.id==='collection-ecussons'),{id:'collection-ecussons',tier:1,value:6});
 const [again,concurrent]=await Promise.all([wallet(db,player,()=>refreshBadgeRewards(db,player,now)),wallet(db,player)]);
 assert.deepEqual(again,first);assert.deepEqual(concurrent,first);
 assert.equal(sql.prepare("SELECT count(*) AS n FROM economy_ledger WHERE player=? AND id GLOB 'badge-costume:*'").get(player).n,2);
});

test('Les huit costumes sont rétroactifs, cumulatifs et réservés à leur propriétaire',async()=>{
 const {sql,db}=database(),player=crypto.randomUUID(),other=crypto.randomUUID(),now=Date.now();
 const insert=sql.prepare('INSERT INTO economy_ledger VALUES(?,?,?,?,?,?)');
 for(const [id,max] of [['collection-ecussons',5],['habitue',5],['chasseur',5],['premiere-marche',5]]){
  for(let step=1;step<=max;step++)insert.run('badge:v1:'+player+':'+id+':'+step,player,id==='premiere-marche'?'daily':'room',20,null,now-5000);
 }
 const ids=[240,241,242,243,244,245,246,247];
 assert.equal((await ownedAppearance(db,player,{costume:244})).costume,244);
 assert.equal(await allowedCosmetic(db,other,244),undefined);
 const expected={room:300,daily:100,owned:ids};
 const wallets=await Promise.all([wallet(db,player),wallet(db,player)]);
 assert.deepEqual(wallets,[expected,expected]);
 for(const id of ids)assert.equal((await ownedAppearance(db,player,{costume:id})).costume,id);
});

test('Les anciens propriétaires du platine gardent leur premier reçu en passant au diamant',async()=>{
 const {sql,db}=database(),player=crypto.randomUUID(),now=Date.now();
 const insert=sql.prepare('INSERT INTO economy_ledger VALUES(?,?,?,?,?,?)');
 const receiptRows=sql.prepare('SELECT id,item,created_at FROM economy_ledger WHERE player=? AND item IS NOT NULL ORDER BY item');
 const badges=[['habitue',245,'room'],['chasseur',246,'room'],['premiere-marche',247,'daily']];
 for(const [badge,item,currency] of badges){
  const prefix='badge:v1:'+player+':'+badge+':';
  for(let tier=1;tier<=4;tier++)insert.run(prefix+tier,player,currency,20,null,now-2000);
  insert.run('badge-costume:'+prefix+'4:'+item,player,currency,0,item,now-1000);
 }
 const original=receiptRows.all(player);
 assert.deepEqual((await wallet(db,player)).owned,[245,246,247]);
 for(const [badge,item,currency] of badges){
  assert.equal((await ownedAppearance(db,player,{costume:item})).costume,item);
  insert.run('badge:v1:'+player+':'+badge+':5',player,currency,20,null,now);
 }
 await Promise.all([wallet(db,player),wallet(db,player)]);
 assert.deepEqual(receiptRows.all(player),original);
});

test('Le GET du vestiaire ouvre les récompenses depuis les parties archivées sans visite du profil',async()=>{
 const {sql,db}=database(),player=crypto.randomUUID(),now=Date.now();
 const match=sql.prepare('INSERT INTO match_history VALUES(?,?,?,?,?,?,?)');
 const recap=JSON.stringify({rounds:Array.from({length:4},(_,i)=>({round:i+1,solved:true}))});
 function matches(from,to){for(let i=from;i<to;i++)match.run(player,'cinema','old-'+i,now-i,2,50,recap);}
 const daily=sql.prepare("INSERT INTO economy_ledger VALUES(?,?,'daily',5,NULL,?)");
 function dailyWins(from,to){
  for(let i=from;i<to;i++){
   const day=new Date(now-(i+1)*86400000).toISOString().slice(0,10);
   daily.run('daily:'+day+':'+player,player,now);
  }
 }
 matches(0,250);dailyWins(0,25);
 // Exercise the HTTP entry point with the real economy, showcase and guest identity modules.
 const identity=load('lib/account-identity.ts');
 const gifts=load('lib/gifts.ts',{"'./cosmetics'":JSON.stringify(cosmeticsURI)});
 const route=load('app/api/economy/route.ts',{
  "import {env} from 'cloudflare:workers';":"const env={DB:globalThis.wardrobeRouteDB};",
  "'../../../lib/account-identity'":JSON.stringify(identity),"'../../../lib/economy'":JSON.stringify(economyURI),
  "'../../../lib/cosmetics'":JSON.stringify(cosmeticsURI),"'../../../lib/player-showcase'":JSON.stringify(showcaseURI),
  "'../../../lib/gifts'":JSON.stringify(gifts),"'../../../lib/daily'":JSON.stringify(uri("export const dailyDate=()=>new Date().toISOString().slice(0,10);")),
 });
 globalThis.wardrobeRouteDB=db;
 try{
  const {GET}=await import(route);
  const get=async(cookie='')=>{
   const response=await GET(new Request('https://game.test/api/economy',{headers:{cookie}}));
   assert.equal(response.status,200);return response.json();
  };
  await get();
  assert.equal(sql.prepare('SELECT count(*) AS n FROM badge_reward_checks').get().n,0);
  const costumes=async()=>(await get('sv_player='+player)).owned.filter(id=>[245,246,247].includes(id));
  assert.deepEqual(await costumes(),[],'Le platine à 250 parties, 1 000 réponses, 25 victoires ne donne aucune des trois tenues');
  matches(250,499);dailyWins(25,49);
  assert.deepEqual(await costumes(),[],'499 parties, 1 996 réponses, 49 victoires');
  match.run(player,'cinema','500',now+1,2,0,'{}');
  assert.deepEqual(await costumes(),[245],'500 parties');
  match.run(player,'cinema','501',now+2,2,50,recap);
  assert.deepEqual(await costumes(),[245,246],'2 000 réponses');
  dailyWins(49,50);
  await refreshBadgeRewards(db,player,now+16*60000);
  assert.deepEqual(await costumes(),[245,246,247],'50 premières places au classement final');
  assert.deepEqual(await costumes(),[245,246,247]);
 }finally{delete globalThis.wardrobeRouteDB;}
});

test('Palier, coupures Alpha/Bêta en heure de Paris et série sur un changement de mois',()=>{
 assert.equal(participatedInBeta(ALPHA_END-1),false);
 assert.equal(participatedInBeta(ALPHA_END),true);
 assert.equal(participatedInBeta(BETA_END-1),true);
 assert.equal(participatedInBeta(BETA_END),false);
 assert.equal(participatedInBeta(null),false);
 assert.equal(badgeProgress({avent:12}).find(b=>b.id==='avent').tier,3);
 assert.equal(longestDailyStreak(['2026-11-30','2026-12-01','2026-12-02','2026-12-02','2026-12-05']),3);
});

test('Les archives existantes produisent les écussons et le partage applique les réglages',async()=>{
 const {sql,db}=database();
 const originalNow=Date.now;
 const now=Date.parse('2026-12-03T11:00:00Z');
 Date.now=()=>now;
 try {
  const player=crypto.randomUUID(),friend=crypto.randomUUID(),other=crypto.randomUUID();
  const hash=await playerHash(player), avatar='{}';
  sql.prepare('INSERT INTO friend_profiles(player,code,name,avatar,seen) VALUES(?,?,?,?,?)').run(player,'AAAAAAAAAAAAAAAA','Flocon',avatar,now);
  const match=sql.prepare('INSERT INTO match_history VALUES(?,?,?,?,?,?,?)');
  const recap=JSON.stringify({rounds:Array.from({length:10},(_,i)=>({round:i+1,solved:true,solution:'interne'}))});
  for(let i=0;i<6;i++) match.run(player,'cinema','round'+i,ALPHA_END-3600000+i*10,1,1000,recap);
  match.run(player,'quiz-cinema','quiz',now-2000,2,900,recap);
  sql.prepare("INSERT INTO personal_events VALUES(?,?,?,?,?,?,?,'imported')").run(hash,'forged','2026-10-25','cinema','guess_correct',1000,now-30*86400000);
  const daily=sql.prepare('INSERT INTO daily_players(id,day,player,name,avatar,tries,state,started_at,solved_at,last_seen) VALUES(?,?,?,?,?,?,?,?,?,?)');
  for(const [day,index] of ['2026-11-30','2026-12-01','2026-12-02','2026-12-03'].map((day,index)=>[day,index])) {
   const started=Date.parse(day+'T08:00:00Z');
   daily.run(day+':'+player,day,player,'Flocon',avatar,1,'{}',started,started+15000,started+15000);
   if(index===1) daily.run(day+':'+other,day,other,'Autre',avatar,1,'{}',started,started+13000,started+13000);
  }
  await settleDailyStatement(db,'2026-12-03',now).run();
  const ledger=sql.prepare("INSERT INTO economy_ledger VALUES(?,?,'room',0,NULL,?)");
  for(let i=1;i<=6;i++) ledger.run('advent:2026:'+i+':'+player+':claim',player,now);
  const self=await resolveShowcase(db,new URLSearchParams(),player);
  assert.equal(await canSeeShowcase(db,self,other),true);
  const publicView=await readShowcase(db,self,undefined);
  assert.match(publicView.slug,/^[0-9a-f]{32}$/);
  assert.equal(publicView.matches.length,5);
  assert.equal(publicView.matches[0].room,'quiz-cinema');
  assert.equal(publicView.settings.visibility,'public');
  const mine=await readShowcase(db,self,player), progress=Object.fromEntries(mine.badges.map(b=>[b.id,b]));
  assert.equal(mine.matches.length,5);
  assert.equal(mine.matches[0].room,'quiz-cinema');
  assert.equal(mine.words.correct,60);
  assert.equal(mine.quiz.correct,10);
  assert.equal(mine.words.streak,60);
  assert.deepEqual(mine.daily,{solved:4,streak:4,podiums:3,wins:2,bestMs:15000});
  assert.equal(progress.alpha.tier,1);
  assert.equal(progress.beta.tier,1);
  assert.equal(progress.avent.tier,2);
  assert.equal(progress.cinema.tier,2);
  assert.ok(!JSON.stringify(mine).includes('interne'));

  assert.equal(await saveShowcase(db,player,['semaines'],null),null);
  const saved=await saveShowcase(db,player,['alpha','avent'],null);
  const query=new URLSearchParams({id:saved.slug});
  const found=await resolveShowcase(db,query,friend);
  assert.equal(await canSeeShowcase(db,found,friend),true);
  const visitor=await readShowcase(db,found,friend);
  assert.deepEqual(visitor.matches,mine.matches);
  assert.ok(visitor.badges.every(b=>b.tier>0&&b.value===0));
  assert.deepEqual(visitor.settings.pins,['alpha','avent']);
  assert.ok(!JSON.stringify(visitor).includes(player));
  sql.prepare('INSERT INTO friend_blocks VALUES (?,?)').run(friend,player);
  assert.equal(await canSeeShowcase(db,found,friend),false);

  // The expiry triggers preserve outcomes once and strip question data.
  sql.prepare("DELETE FROM match_history WHERE room='cinema'").run();
  sql.prepare("DELETE FROM daily_players WHERE day='2026-11-30'").run();
  const aged=await readShowcase(db,found,player);
  assert.equal(aged.words.correct,60);
  assert.equal(aged.daily.solved,4);
  assert.equal(aged.matches.length,1);
  assert.equal(aged.badges.find(b=>b.id==='alpha').tier,1);
  assert.doesNotMatch(JSON.stringify(sql.prepare('SELECT * FROM badge_matches').all()),/interne/);
 } finally {Date.now=originalNow;}
});

test('Une source indisponible ou un ancien récapitulatif invalide n’empêche pas d’ouvrir son profil',async()=>{
 const {sql,db}=database();
 const originalPrepare=db.prepare;
 const player=crypto.randomUUID(),now=Date.now();
 sql.prepare('INSERT INTO friend_profiles(player,code,name,avatar,seen) VALUES(?,?,?,?,?)').run(player,'CCCCCCCCCCCCCCCC','Mailles', 'ancienne valeur',now);
 sql.prepare('UPDATE player_showcases SET pins=? WHERE player=?')
  .run(JSON.stringify(['sans-manquer','avent','chaque-jour']),player);
 sql.prepare('INSERT INTO match_history VALUES(?,?,?,?,?,?,?)').run(player,'cinema','ancien',now-1000,2,2100,'{');
 sql.prepare('INSERT INTO economy_ledger VALUES(?,?,?,?,?,?)').run('advent:2026:1:'+player+':claim',player,'room',0,null,now);
 db.prepare=function(query){
  const stmt=originalPrepare(query);
  if(query.includes('WITH days AS')) stmt.all=async()=>{throw new Error('D1_ERROR: timed out');};
  return stmt;
 };
 const target=await resolveShowcase(db,new URLSearchParams(),player);
 const view=await readShowcase(db,target,player);
 assert.equal(view.name,'Mailles');
 assert.equal(view.incomplete,true);
 assert.deepEqual(view.settings.pins,[null,'avent','chaque-jour']);
 assert.equal(await saveShowcase(db,player,['sans-manquer'],null),null);
 assert.equal(view.matches[0].score,2100);
 assert.equal(view.matches[0].solved,0);
 assert.equal(view.badges.find(b=>b.id==='avent').tier,1);
});

test('Le premier Mot du jour lancé donne le badge historique, même sans réponse',async()=>{
 const {sql,db}=database();
 const originalNow=Date.now;
 Date.now=()=>Date.parse('2026-12-03T11:00:00Z');
 try {
  const cases=[
   ['2026-11-30',ALPHA_END-1,'alpha'],
   ['2026-12-01',ALPHA_END,'beta'],
  ];
  for (const [day,started,badge] of cases){
   const player=crypto.randomUUID();
   sql.prepare('INSERT INTO daily_players(id,day,player,name,avatar,state,started_at,last_seen) VALUES(?,?,?,?,?,?,?,?)')
    .run(day+':'+player,day,player,'Maille','{}','{}',started,started);
   const target=await resolveShowcase(db,new URLSearchParams(),player);
   const getCohort=view=>view.badges.filter(b=>['alpha','beta'].includes(b.id)&&b.tier).map(b=>b.id);
   assert.deepEqual(getCohort(await readShowcase(db,target,player)),[badge]);
   sql.prepare('DELETE FROM daily_players WHERE player=?').run(player);
   assert.deepEqual(getCohort(await readShowcase(db,target,player)),[badge]);
   const credits=sql.prepare('SELECT delta FROM economy_ledger WHERE player=? ORDER BY id').all(player);
   assert.deepEqual(credits.map(row=>row.delta),[25,25]);
  }
  for(const [source,expected] of [['live',1],['imported',0]]){
   const player=crypto.randomUUID(),hash=await playerHash(player),day='2026-11-30';
   sql.prepare('INSERT INTO personal_daily VALUES(?,?,?,?,?,?,?)').run(hash,day+':'+hash,day,0,null,ALPHA_END-1,source);
   const target=await resolveShowcase(db,new URLSearchParams(),player);
   const view=await readShowcase(db,target,player);
   assert.equal(view.badges.find(b=>b.id==='alpha').tier,expected);
  }
 } finally {Date.now=originalNow;}
});

test('150 jours résolus créditent une seule fois les paliers actifs et aucun des badges retirés',async()=>{
 const {sql,db}=database();
 const originalNow=Date.now;
 const start=Date.parse('2026-12-07T08:00:00Z');
 Date.now=()=>start+240*86400000;
 try{
  const player=crypto.randomUUID();
  const insert=sql.prepare('INSERT INTO badge_days(player,day,started_at,solved_at) VALUES(?,?,?,?)');
  for(let i=0;i<150;i++){
   const stamp=start+i*86400000;
   insert.run(player,new Date(stamp).toISOString().slice(0,10),stamp,stamp+10000);
  }
  const target=await resolveShowcase(db,new URLSearchParams(),player);
  await Promise.all([refreshBadgeRewards(db,player),refreshBadgeRewards(db,player)]);
  const view=await readShowcase(db,target,player);
  const progress=Object.fromEntries(view.badges.map(b=>[b.id,[b.value,b.tier]]));
  const rewards=sql.prepare("SELECT substr(id,47) AS award,delta FROM economy_ledger WHERE player=? AND id GLOB 'badge:v1:*' ORDER BY award").all(player);
  for(const id of ['saisons-des-mots','sans-manquer','semaines']){
   assert.equal(progress[id],undefined);
   assert.equal(rewards.some(r=>r.award.startsWith(id+':')),false);
  }
  assert.deepEqual(progress['rendez-vous'],[150,4]);
  assert.deepEqual(rewards.filter(r=>r.award.startsWith('rendez-vous:')).map(r=>r.delta),[5,10,20,40]);
  assert.deepEqual(progress['chaque-jour'],[150,5]);
  assert.deepEqual(rewards.filter(r=>r.award.startsWith('chaque-jour')).map(r=>r.delta),[5,10,20,40,80]);
  assert.equal(rewards.filter(row=>!row.award.startsWith('collection-ecussons')).length,10);
 }finally{Date.now=originalNow;}
});

test('Les anciens écussons quittent les profils sans modifier les étoiles, le chevalier ou les épingles actives',async()=>{
 const {sql,db}=database(),player=crypto.randomUUID(),now=Date.now();
 const old=['saisons-des-mots','sans-manquer','semaines'];
 const insert=sql.prepare('INSERT INTO economy_ledger VALUES(?,?,?,?,?,?)');
 for(const id of old)insert.run('badge:v1:'+player+':'+id+':1',player,'daily',10,null,now);
 insert.run('badge:v1:'+player+':collection-ecussons:1',player,'room',20,null,now);
 sql.prepare("INSERT INTO player_showcases(player,slug,visibility,history,pins,name,avatar) VALUES(?,?,'public',1,?,'Maille','{}')")
  .run(player,'a'.repeat(32),JSON.stringify(['semaines','collection-ecussons','saisons-des-mots']));
 const target=await resolveShowcase(db,new URLSearchParams(),player);
 for(const viewer of [player,crypto.randomUUID()]){
  const view=await readShowcase(db,target,viewer);
  assert.deepEqual(view.settings.pins,[null,'collection-ecussons',null]);
  assert.equal(view.badges.find(b=>b.id==='collection-ecussons').tier,1);
  assert.ok(view.badges.every(b=>!old.includes(b.id)));
  assert.ok(old.every(id=>!view.badgeDates[id]));
 }
 assert.deepEqual(await wallet(db,player),{room:20,daily:30,owned:[240]});
});

test('Le 365e jour résolu débloque et crédite une seule fois l’œuf',async()=>{
 const {sql,db}=database();
 const originalNow=Date.now;
 const start=Date.parse('2026-12-07T08:00:00Z');
 Date.now=()=>start+370*86400000;
 try{
  const player=crypto.randomUUID();
  const insert=sql.prepare('INSERT INTO badge_days(player,day,started_at,solved_at) VALUES(?,?,?,?)');
  for(let i=0;i<364;i++){
   const stamp=start+i*86400000;
   insert.run(player,new Date(stamp).toISOString().slice(0,10),stamp,stamp+10000);
  }
  const live=sql.prepare('INSERT INTO daily_players(id,day,player,name,avatar,state,started_at,last_seen,solved_at) VALUES(?,?,?,?,?,?,?,?,?)');
  live.run('2026-12-07:'+player,'2026-12-07',player,'Maille','{}','{}',start,start,null);
  const target=await resolveShowcase(db,new URLSearchParams(),player);
  const egg=async()=>(await readShowcase(db,target,player)).badges.find(b=>b.id==='oeuf-365');
  assert.deepEqual(await egg(),{id:'oeuf-365',value:364,tier:0});
  const stamp=start+364*86400000;
  insert.run(player,new Date(stamp).toISOString().slice(0,10),stamp,stamp+10000);
  assert.deepEqual(await Promise.all([egg(),egg()]),Array(2).fill({id:'oeuf-365',value:365,tier:1}));
  assert.deepEqual(sql.prepare('SELECT currency,delta FROM economy_ledger WHERE id=?').all('badge:v1:'+player+':oeuf-365:1')
   .map(({currency,delta})=>[currency,delta]),[['daily',80]]);
 }finally{Date.now=originalNow;}
});

test('Le registre du Mot du jour conserve le podium et la première participation archivés',async()=>{
 const {sql,db}=database();
 const originalNow=Date.now;
 const now=Date.parse('2026-12-03T11:00:00Z');
 Date.now=()=>now;
 try {
  const player=crypto.randomUUID(),other=crypto.randomUUID();
  const add=sql.prepare("INSERT INTO economy_ledger VALUES(?,?,'daily',?,NULL,?)");
  add.run('daily:2026-11-30:'+player,player,1,now);
  add.run('daily:2026-12-01:'+player,player,5,now);
  add.run('daily:2026-11-29:'+other,player,5,now);
  add.run('gift:2026-11-28:'+player,player,5,now);
  const target=await resolveShowcase(db,new URLSearchParams(),player);
  const view=await readShowcase(db,target,player);
  assert.equal(view.incomplete,undefined);
  assert.deepEqual(view.daily,{solved:1,streak:1,podiums:1,wins:1,bestMs:null});
  assert.equal(view.badges.find(b=>b.id==='alpha').tier,1);
  assert.equal(view.badges.find(b=>b.id==='beta').tier,1);
 }finally{Date.now=originalNow;}
});

test('J’étais là avant utilise l’heure réelle pour le Mot du jour et coexiste avec Bêta',async()=>{
 const {sql,db}=database();
 const originalNow=Date.now;
 Date.now=()=>BADGES_LAUNCHED_AT+3600000;
 try{
  const day='2026-12-03';
  const insert=sql.prepare('INSERT INTO daily_players(id,day,player,name,avatar,state,started_at,last_seen) VALUES(?,?,?,?,?,?,?,?)');
  for(const [stamp,expected] of [[BADGES_LAUNCHED_AT-1,1],[BADGES_LAUNCHED_AT,0]]){
   const player=crypto.randomUUID();
   insert.run(day+':'+player,day,player,'Maille','{}','{}',stamp,stamp);
   const target=await resolveShowcase(db,new URLSearchParams(),player);
   const view=await readShowcase(db,target,player);
   assert.equal(view.badges.find(b=>b.id==='j-etais-la-avant').tier,expected);
   assert.equal(view.badges.find(b=>b.id==='beta').tier,1);
   await readShowcase(db,target,player);
   const prize=sql.prepare('SELECT delta FROM economy_ledger WHERE id=?')
    .get('badge:v1:'+player+':j-etais-la-avant:1');
   assert.equal(prize?.delta,expected?25:undefined);
  }

  const roomPlayer=crypto.randomUUID();
  sql.prepare('INSERT INTO match_history VALUES(?,?,?,?,?,?,?)')
   .run(roomPlayer,'cinema','historique',BADGES_LAUNCHED_AT-1,1,1,'{}');
  const target=await resolveShowcase(db,new URLSearchParams(),roomPlayer);
  const view=await readShowcase(db,target,roomPlayer);
  assert.equal(view.badges.find(b=>b.id==='j-etais-la-avant').tier,1);
 }finally{Date.now=originalNow;}
});

test('Un joueur Alpha débloque Bêta grâce aux parties et défis de décembre conservés',async()=>{
 const {sql,db}=database();
 const originalNow=Date.now;
 Date.now=()=>BETA_END+3600000;
 try{
  const match=sql.prepare('INSERT INTO match_history VALUES(?,?,?,?,?,?,?)');
  const event=sql.prepare('INSERT INTO personal_events VALUES(?,?,?,?,?,?,?,?)');
  const archived=sql.prepare('INSERT INTO personal_daily VALUES(?,?,?,?,?,?,?)');
  const reward=sql.prepare("INSERT INTO economy_ledger VALUES(?,?,'room',1,NULL,?)");
  const cases=[
   ['une partie',player=>match.run(player,'cinema','beta',ALPHA_END,1,1,'{}'),true],
   ['une manche enregistrée',(_,hash)=>event.run(hash,'beta','2026-12-01','cinema','round_participation',1,ALPHA_END,'live'),true],
   ['une pièce gagnée en salon',player=>reward.run('solo:cinema:'+player,player,BETA_END-1),true],
   ['un Mot du jour archivé',(_,hash)=>archived.run(hash,'2026-12-31:'+hash,'2026-12-31',0,null,BETA_END-1,'live'),true],
   ['un Mot du jour importé',(_,hash)=>archived.run(hash,'2026-12-31:'+hash,'2026-12-31',0,null,BETA_END-1,'imported'),false],
   ['une partie en janvier',player=>match.run(player,'cinema','janvier',BETA_END,1,1,'{}'),false],
  ];
  for (const [source,record,expected] of cases){
   const player=crypto.randomUUID();
   match.run(player,'cinema','alpha',ALPHA_END-1000,1,1,'{}');
   const target=await resolveShowcase(db,new URLSearchParams(),player);
   const earlier=await readShowcase(db,target,player);
   assert.equal(earlier.badges.find(b=>b.id==='alpha').tier,1);
   assert.equal(earlier.badges.find(b=>b.id==='beta').tier,0);
   record(player,await playerHash(player));
   const view=await readShowcase(db,target,player);
   assert.equal(view.badges.find(b=>b.id==='alpha').tier,1);
   assert.equal(view.badges.find(b=>b.id==='beta').tier,Number(expected),source);
   await readShowcase(db,target,player);
   const amounts=sql.prepare("SELECT delta FROM economy_ledger WHERE id IN (?,?) ORDER BY id")
    .all('badge:v1:'+player+':alpha:1','badge:v1:'+player+':beta:1').map(row=>row.delta);
   assert.deepEqual(amounts,expected?[25,25]:[25]);
  }
 }finally{Date.now=originalNow;}
});

test('Les salons spécialisés ne créditent qu’une fois leurs bonnes réponses, même archivées',async()=>{
 const {sql,db}=database();
 const player=crypto.randomUUID();
 const now=Date.now();
 const recap=JSON.stringify({rounds:Array.from({length:10},(_,i)=>({round:i+1,solved:true}))});
 const match=sql.prepare('INSERT INTO match_history VALUES(?,?,?,?,?,?,?)');
 const ids=THEMES.filter(theme=>theme.id!=='noel'&&!theme.id.startsWith('quiz-')).map(theme=>theme.id);
 assert.deepEqual(ROOM_BADGES.map(b=>b.id).sort(),ids.toSorted());
 for(const room of ids) match.run(player,room,'room-1',now-2000,1,1000,recap);
 match.run(player,'animals','room-2',now-1000,1,1000,recap);
 match.run(player,'animals','room-3',now,1,1000,recap);
 match.run(player,'quiz-animals','quiz-1',now,1,1000,recap);
 sql.prepare("DELETE FROM match_history WHERE room='animals' AND game='room-2'").run();
 const target=await resolveShowcase(db,new URLSearchParams(),player);
 const view=await readShowcase(db,target,player);
 for(const room of ids){
  const progress=view.badges.find(b=>b.id===room);
  assert.deepEqual([progress.value,progress.tier],room==='animals'?[30,2]:[10,room==='general'?0:1],room);
 }
 assert.equal(view.quiz.correct,10);
 const stored=await saveShowcase(db,player,['animals'], {name:'Maille',avatar:{}});
 assert.deepEqual(stored.settings.pins,['animals']);
 const idsPrefix='badge:v1:'+player+':animals:';
 const credit=sql.prepare('SELECT delta FROM economy_ledger WHERE id>=? AND id<? ORDER BY id');
 assert.deepEqual(credit.all(idsPrefix,idsPrefix.slice(0,-1)+';').map(row=>row.delta),[20,50]);
});

test('Les scores des parties terminées cumulent archives et événements live sans doubler les résultats',async()=>{
 const {sql,db}=database();
 const player=crypto.randomUUID(),hash=await playerHash(player);
 const old=Date.parse('2026-11-15T09:00:00Z'),recent=Date.parse('2026-12-01T09:00:00Z');
 const event=sql.prepare('INSERT INTO personal_events VALUES(?,?,?,?,?,?,?,?)');
 const add=(id,room,kind,value,at,source='live')=>event.run(hash,id,new Date(at).toISOString().slice(0,10),room,kind,value,at,source);
 add('a','animals','match_score',1777,old);
 add('b','animals','match_score',150,old+1000);
 add('c','animals','match_score',1777,old+2000);
 add('d','animals','match_score',9999,old-1000,'imported');
 add('e','cinema','match_score',301,recent);
 add('f','quiz-science','match_score',550,old);
 add('g','quiz-science','guess_correct',1,old-200);
 add('h','quiz-science','round_participation',1,old-500);
 const match=sql.prepare('INSERT INTO match_history VALUES(?,?,?,?,?,?,?)');
 const recap=(...values)=>JSON.stringify({rounds:values.map((solved,i)=>({round:i+1,solved}))});
 match.run(player,'cinema','one',recent,2,301,recap(true,true));
 match.run(player,'cinema','two',recent+1,1,701,recap(true));
 match.run(player,'cinema','left',recent+2,null,9000,recap(true));
 match.run(player,'quiz-animals','one',recent,1,1101,recap(true,true,false));
 match.run(player,'quiz-science','one',recent+1,2,449,recap(true,true,false));
 match.run(player,'quiz-general-qcm','left',recent+2,null,9999,recap(true));
 match.run(player,'quiz-general','zero',recent+3,2,0,recap(false));
 sql.prepare("DELETE FROM match_history WHERE room='quiz-animals' OR game='two'").run();
 // If a game exists in both stores, the current recap takes precedence.
 sql.prepare("INSERT INTO badge_matches VALUES(?,?,?,?,?,?,?)").run(player,'cinema','one',recent,1,5000,'1:1');
 const target=await resolveShowcase(db,new URLSearchParams(),player);
 const view=await readShowcase(db,target,player);
 assert.deepEqual(view.words,{games:5,wins:1,correct:4,rounds:4,streak:2,bestRoom:'cinema',
  highScore:1777,highScoreAt:old,highScoreRoom:'animals',averageScore:941});
 assert.deepEqual(view.quiz,{games:4,wins:1,correct:6,rounds:9,streak:2,bestRoom:'quiz-science',
  highScore:1101,highScoreAt:recent,highScoreRoom:'quiz-animals',averageScore:525});
 assert.deepEqual(view.quizRooms,[
  {room:'quiz-science',games:2,wins:0,correct:3,rounds:4,streak:2,highScore:550},
  {room:'quiz-animals',games:1,wins:1,correct:2,rounds:3,streak:2,highScore:1101},
  {room:'quiz-general-qcm',games:0,wins:0,correct:1,rounds:1,streak:1,highScore:null},
  {room:'quiz-general',games:1,wins:0,correct:0,rounds:1,streak:0,highScore:0},
 ]);
 const badges=Object.fromEntries(view.badges.map(b=>[b.id,b.value]));
 assert.equal(badges['quiz-science'],3);
 assert.equal(badges['quiz-animals'],2);
 assert.equal(badges['quiz-general-qcm'],1);
 assert.equal(badges.animals,0);
 assert.equal(badges.salons,1);
});

test('Un record à zéro se distingue d’un profil sans partie terminée',async()=>{
 const {sql,db}=database();
 const player=crypto.randomUUID(),now=Date.now();
 const target=await resolveShowcase(db,new URLSearchParams(),player);
 const empty=await readShowcase(db,target,player);
 assert.deepEqual(empty.quizRooms,[]);
 for(const mode of [empty.words,empty.quiz]){
  assert.deepEqual([mode.highScore,mode.highScoreAt,mode.highScoreRoom,mode.averageScore,mode.bestRoom],[null,null,null,null,null]);
 }
 sql.prepare('INSERT INTO match_history VALUES(?,?,?,?,?,?,?)').run(player,'quiz-food','zero',now,2,0,'{}');
 const {quiz}=await readShowcase(db,target,player);
 assert.deepEqual([quiz.highScore,quiz.highScoreAt,quiz.highScoreRoom,quiz.averageScore,quiz.bestRoom],[0,now,'quiz-food',0,null]);
});

test('Les catégories Quiz créditent une seule fois les paliers acquis dans les archives',async()=>{
 const {sql,db}=database();
 const player=crypto.randomUUID(),now=Date.now();
 const ids=THEMES.filter(theme=>theme.id.startsWith('quiz-')).map(theme=>theme.id);
 const match=sql.prepare('INSERT INTO match_history VALUES(?,?,?,?,?,?,?)');
 const recap=JSON.stringify({rounds:Array.from({length:10},(_,i)=>({round:i+1,solved:true}))});
 for(const room of ids) match.run(player,room,'game',now,1,1000,recap);
 for(let i=1;i<30;i++) match.run(player,'quiz-science','game'+i,now+i,1,1000,recap);
 sql.prepare("DELETE FROM match_history WHERE room='quiz-science'").run();
 const target=await resolveShowcase(db,new URLSearchParams(),player);
 await Promise.all([refreshBadgeRewards(db,player),refreshBadgeRewards(db,player)]);
 const view=await readShowcase(db,target,player);
 for(const room of ids){
  const badge=view.badges.find(b=>b.id===room);
  assert.deepEqual([badge.value,badge.tier],room==='quiz-science'?[300,5]:[10,room.startsWith('quiz-general')?0:1],room);
 }
 assert.equal(view.quizRooms.length,ids.length);
 assert.equal(view.quiz.games,ids.length+29);
 assert.equal(view.words.games,0);
 assert.equal(view.badges.find(b=>b.id==='salons').value,0);
 const credits=sql.prepare("SELECT delta FROM economy_ledger WHERE player=? AND id GLOB 'badge:v1:*:quiz-science:*' ORDER BY id").all(player);
 assert.deepEqual(credits.map(row=>row.delta),[20,50,100,200,400]);
 const stored=await saveShowcase(db,player,['quiz-science'],{name:'Maille',avatar:{}});
 assert.deepEqual(stored.settings.pins,['quiz-science']);
 const publicView=await readShowcase(db,await resolveShowcase(db,new URLSearchParams({id:stored.slug})),undefined);
 assert.deepEqual(publicView.quizRooms,view.quizRooms);
 assert.deepEqual(publicView.badges.find(b=>b.id==='quiz-science'),{id:'quiz-science',value:0,tier:5});
});

test('La migration publie les anciens profils et active le résumé des parties sans changer leurs liens',async()=>{
 const {sql,db}=database(false);
 const now=Date.now();
 const players=Object.fromEntries(['account','friend','daily','room','private'].map(key=>[key,crypto.randomUUID()]));
 sql.prepare('INSERT INTO player_accounts(player,key_hash,vault,profile,created_at) VALUES(?,?,?,?,?)')
  .run(players.account,'key','vault',JSON.stringify({name:'Compte',avatar:{}}),now);
 const friend=sql.prepare('INSERT INTO friend_profiles(player,code,name,avatar,seen) VALUES(?,?,?,?,?)');
 friend.run(players.friend,'AAAAAAAAAAAAAAAA','Compagnon','{}',now);
 friend.run(players.private,'BBBBBBBBBBBBBBBB','Privé','{}',now);
 const day='2026-12-03';
 const daily=sql.prepare('INSERT INTO daily_players(id,day,player,name,avatar,state,started_at,last_seen) VALUES(?,?,?,?,?,?,?,?)');
 daily.run(day+':'+players.daily,day,players.daily,'Défi','{}','{}',now,now);
 sql.prepare('INSERT INTO rooms(id,state) VALUES(?,?)').run('cinema',JSON.stringify({players:[
  {id:players.room,name:'Salon',avatar:{},seen:now},
 ]}));
 const keptSlug='0123456789abcdef0123456789abcdef';
 sql.prepare("INSERT INTO player_showcases(player,slug,visibility,history,pins,name,avatar) VALUES(?,?,'private',0,'[]','Privé','{}')")
  .run(players.private,keptSlug);
 sql.exec(readFileSync('drizzle/0020_public_player_profiles.sql','utf8'));
 sql.exec(readFileSync('drizzle/0021_public_profile_history.sql','utf8'));

 for(const player of Object.values(players).filter(id=>id!==players.private)){
  const own=await resolveShowcase(db,new URLSearchParams(),player);
  assert.match(own.profile.slug,/^[a-f0-9]{32}$/);
  const target=await resolveShowcase(db,new URLSearchParams({id:own.profile.slug}),undefined);
  assert.equal(await canSeeShowcase(db,target,undefined),true);
  const data=await readShowcase(db,target,undefined);
  assert.deepEqual(data.matches,[]);
  assert.equal(data.settings.history,true);
  assert.ok(!JSON.stringify(data).includes(player));
 }
 const privateTarget=await resolveShowcase(db,new URLSearchParams({id:keptSlug}),undefined);
 assert.equal(privateTarget.profile.slug,keptSlug);
 assert.deepEqual({...sql.prepare('SELECT visibility,history FROM player_showcases WHERE slug=?').get(keptSlug)},
  {visibility:'public',history:1});
 assert.equal(await canSeeShowcase(db,privateTarget,undefined),true);

 const after=crypto.randomUUID();
 daily.run(day+':'+after,day,after,'Nouveau','{}','{}',now,now);
 const owned=await resolveShowcase(db,new URLSearchParams(),after);
 assert.deepEqual((await readShowcase(db,owned,after)).quizRooms,[]);
 assert.deepEqual({...sql.prepare('SELECT visibility,history FROM player_showcases WHERE player=?').get(after)},
  {visibility:'public',history:1});
});

test('L’API épingle les écussons et garde le profil public même depuis une ancienne page',async()=>{
 const {sql,db}=database();
 const player=crypto.randomUUID();
 const now=Date.now();
 sql.prepare('INSERT INTO friend_profiles(player,code,name,avatar,seen) VALUES(?,?,?,?,?)').run(player,'AAAAAAAAAAAAAAAA','Maille','{}',now);
 globalThis.showcaseTestDb=db;
 const identity=uri("export const resolvePlayer=async (_db,request)=>request.headers.get('x-test-player')??undefined;");
 const headers=uri("export const privateHeaders={},sameOrigin=()=>true;");
 const route=await import(load('app/api/profil/route.ts',{
  "import {env} from 'cloudflare:workers';":"const env={DB:globalThis.showcaseTestDb};",
  "'../../../lib/account-identity'":JSON.stringify(identity),"'../../../lib/admin-auth'":JSON.stringify(headers),
  "'../../../lib/player-badges'":JSON.stringify(badgesURI),"'../../../lib/player-showcase'":JSON.stringify(showcaseURI),
 }));
 try {
  const response=await route.POST(new Request('https://kikalmo.test/api/profil',{
   method:'POST',headers:{'x-test-player':player},body:JSON.stringify({visibility:'private',history:false,pins:[]}),
  }));
  assert.equal(response.status,200);
  const updated=await response.json();
  assert.deepEqual(updated.settings,{visibility:'public',history:true,pins:[]});
  const guest=await route.GET(new Request('https://kikalmo.test/api/profil?id='+updated.slug));
  assert.equal(guest.status,200);
  assert.deepEqual((await guest.json()).matches,[]);

  const recap=JSON.stringify({rounds:Array.from({length:10},(_,i)=>({round:i+1,solved:true}))});
  const add=sql.prepare('INSERT INTO match_history VALUES(?,?,?,?,?,?,?)');
  add.run(player,'cinema','cinema-1',now,1,1000,recap);
  add.run(player,'animals','animals-1',now,1,1000,recap);
  const pin=pins=>route.POST(new Request('https://kikalmo.test/api/profil',{
   method:'POST',headers:{'x-test-player':player},body:JSON.stringify({pins}),
  }));
  const choose=await pin([null,null,'cinema']);
  assert.equal(choose.status,200);
  assert.deepEqual((await choose.json()).settings.pins,[null,null,'cinema']);
  assert.equal((await pin(['cinema',null,'cinema'])).status,400);
  assert.equal((await pin([null,null,'oeuf-365'])).status,422);
  assert.equal((await pin([null,null,'semaines'])).status,400);
  assert.equal((await pin(['animals',null,'cinema'])).status,200);
  assert.equal((await pin([null,null,'cinema'])).status,200);
  const publicProfile=await route.GET(new Request('https://kikalmo.test/api/profil?id='+updated.slug));
  assert.deepEqual((await publicProfile.json()).settings.pins,[null,null,'cinema']);
  const change=async(character,owner=player)=>route.POST(new Request('https://kikalmo.test/api/profil',{
   method:'POST',headers:{'x-test-player':owner},body:JSON.stringify({appearanceOnly:true,character,pins:[]}),
  }));
  const outfit={version:1,name:'Maille bleue',avatar:{eyes:2}};
  assert.equal((await change(outfit,crypto.randomUUID())).status,422);
  assert.equal((await change(null)).status,422);
  assert.equal((await change(outfit)).status,200);
  const dressed=await (await route.GET(new Request('https://kikalmo.test/api/profil?id='+updated.slug))).json();
  assert.equal(dressed.name,outfit.name);
  assert.equal(dressed.avatar.eyes,2);
  assert.deepEqual(dressed.settings.pins,[null,null,'cinema']);
 }finally{
  delete globalThis.showcaseTestDb;
 }
});

test('Les deux salons de Noël conservent leurs écussons sans compter dans le tour permanent',async()=>{
 const {sql,db}=database();
 const player=crypto.randomUUID(),now=Date.now();
 const recap=JSON.stringify({rounds:Array.from({length:10},(_,i)=>({round:i+1,solved:true}))});
 const add=sql.prepare('INSERT INTO match_history VALUES(?,?,?,?,?,?,?)');
 add.run(player,'noel','noel-1',now,1,1000,recap);
 add.run(player,'quiz-noel','noel-2',now,1,1000,recap);
 const result=await readShowcase(db,await resolveShowcase(db,new URLSearchParams(),player),player);
 assert.equal(result.badges.find(b=>b.id==='noel').tier,1);
 assert.equal(result.badges.find(b=>b.id==='quiz-noel').tier,1);
 assert.equal(result.badges.find(b=>b.id==='collection-noel').tier,1);
 assert.equal(result.badges.find(b=>b.id==='salons').value,0);
 assert.deepEqual(result.roomsSolved,[]);
});

test('Noël recalcule les rangs, conserve les pièces et repaie chaque nouveau seuil une fois',async()=>{
 const {sql,db}=database(),player=crypto.randomUUID(),target={player,profile:null};
 const prefix='badge:v1:'+player+':',id='collection-noel',now=Date.now();
 const insert=sql.prepare("INSERT INTO economy_ledger VALUES(?,?,'room',?,NULL,?)");
 [20,50,100,200,400].forEach((amount,i)=>insert.run(prefix+id+':'+(i+1),player,amount,now-60000));
 for(const source of ['avent','quiz-noel','vestiaire-noel','noel'])insert.run(prefix+source+':1',player,20,now-60000);
 const first=await readShowcase(db,target,player);
 assert.deepEqual(first.badges.find(b=>b.id===id),{id,tier:2,value:6});
 for(const [key,tier] of [['avent',4],['quiz-noel',5],['noel',5],['vestiaire-noel',5]])insert.run(prefix+key+':'+tier,player,200,now);
 await Promise.all([readShowcase(db,target,player),readShowcase(db,target,player)]);
 const view=await readShowcase(db,target,player);
 assert.deepEqual(view.badges.find(b=>b.id===id),{id,tier:5,value:23});
 assert.ok((await wallet(db,player)).owned.includes(248));
 assert.equal(view.badgeDates[id].filter(Boolean).length,5);
 const rows=sql.prepare('SELECT id,delta FROM economy_ledger WHERE player=? AND id GLOB ? ORDER BY id').all(player,prefix+id+':*');
 assert.deepEqual(rows.map(row=>row.delta),[20,50,50,100,100,200,200,400,400]);
});

test('Le Père Noël impérial exige le nouveau Diamant et ne réattribue pas les pièces',async()=>{
 const {sql,db}=database(),player=crypto.randomUUID(),now=Date.now();
 const add=sql.prepare("INSERT INTO economy_ledger VALUES(?,?,'room',?,NULL,?)");
 const prefix='badge:v1:'+player+':collection-noel:';
 add.run(prefix+'5',player,400,now-2000);
 add.run(prefix+'4:v2',player,200,now-1000);
 assert.equal(await allowedCosmetic(db,player,248),undefined);
 add.run(prefix+'5:v2',player,400,now);
 for(const w of await Promise.all([wallet(db,player),wallet(db,player)])){
  assert.deepEqual(w.owned,[248]);
  assert.equal(w.room,1000);
 }
 assert.equal((await ownedAppearance(db,player,{costume:248})).costume,248);
 assert.equal(sql.prepare('SELECT count(*) n FROM economy_ledger WHERE item=248').get().n,1);
});

test('Les missions sont atomiques, cumulables en solo, uniques et renouvelées le lundi à Paris',async()=>{
 const {sql,db}=database(),player=crypto.randomUUID();
 const {weeklyMissions,missionStatements,readMissions}=await import(economyURI);
 const now=Date.parse('2026-12-20T22:59:59Z'),next=now+1000;
 const room=weeklyMissions(now).quests[2].rooms[0];
 for(const r of [room,'quiz-'+room])sql.prepare('INSERT INTO rooms VALUES(?,?,?)').run(r,JSON.stringify({telemetryCommit:'ok'}),1);
 const earn=(r,time=now,nonce='ok')=>db.batch(missionStatements(db,player,r,time,1,nonce));
 await earn(room,now,'lost');
 assert.equal((await readMissions(db,player,now)).quests[0].value,0);
 for(let i=0;i<11;i++)await earn(room);
 const result=await earn('quiz-'+room);
 assert.equal(result[1].results[0].id,'mission:'+player+':2026-12-14:focus');
 for(let i=0;i<12;i++)await earn('quiz-'+room);
 assert.deepEqual((await readMissions(db,player,now)).quests.map(q=>q.value),[10,10,12]);
 assert.deepEqual(sql.prepare("SELECT delta FROM economy_ledger WHERE id GLOB 'mission:*' ORDER BY delta").all().map(r=>r.delta),[3,8,8]);
 assert.deepEqual((await readMissions(db,player,next)).quests.map(q=>q.value),[0,0,0]);
 await earn(room,next);await earn(room);
 assert.equal((await readMissions(db,player,next)).quests[0].value,1);
 const view=await readShowcase(db,{player,profile:null},player);
 assert.deepEqual(view.badges.find(b=>b.id==='missions'),{id:'missions',tier:1,value:3});
});

test('Les achats rétroactifs distinguent les costumes, les cadeaux et les doublons',async()=>{
 const {sql,db}=database();
 const player=crypto.randomUUID(), now=Date.now();
 const add=sql.prepare('INSERT INTO economy_ledger VALUES(?,?,?,?,?,?)');
 sql.prepare('INSERT INTO badge_reward_checks VALUES(?,?)').run(player,now);
 add.run('purchase:'+player+':50',player,'room',-70,50,now-30000);
 assert.equal(sql.prepare('SELECT checked_at FROM badge_reward_checks WHERE player=?').get(player),undefined);
 add.run('purchase:ancien-invite:50',player,'room',-70,50,now-40000);
 add.run('purchase:'+player+':55',player,'daily',-8,55,now-20000);
 add.run('purchase:'+player+':58',player,'room',-12,58,now-20000);
 add.run('purchase:'+player+':39',player,'room',-30,39,now-10000);
 add.run('gift:code:skin:166',player,'room',0,166,now-10000);
 add.run('gift:code:skin:50',player,'room',0,50,now-9000);
 add.run('gift:code:room',player,'room',20,null,now-9000);
 add.run('unknown-item',player,'room',0,999,now-9000);
 add.run('other-wardrobe','another-player','room',0,96,now-9000);
 const target=await resolveShowcase(db,new URLSearchParams(),player);
 const [first,second]=await Promise.all([readShowcase(db,target,player),readShowcase(db,target,player)]);
 for(const view of [first,second]){
  assert.deepEqual(view.badges.find(b=>b.id==='vestiaire-noel'),{id:'vestiaire-noel',value:2,tier:2});
  assert.deepEqual(view.badges.find(b=>b.id==='grand-vestiaire'),{id:'grand-vestiaire',value:5,tier:1});
  assert.deepEqual(view.badges.find(b=>b.id==='collection-noel'),{id:'collection-noel',value:3,tier:1});
  assert.deepEqual(view.badges.find(b=>b.id==='collection-ecussons'),{id:'collection-ecussons',value:3,tier:0});
 }
 assert.equal(sql.prepare("SELECT count(*) AS count FROM economy_ledger WHERE player=? AND id GLOB 'badge:v1:*:vestiaire-noel:*'").get(player).count,2);
 assert.equal(sql.prepare("SELECT count(*) AS count FROM economy_ledger WHERE player=? AND id GLOB 'badge:v1:*:grand-vestiaire:*'").get(player).count,1);
});

test('Les dates par palier sont rétroactives, stables et publiques au jour près',async()=>{
 const {sql,db}=database();
 const originalNow=Date.now;
 const player=crypto.randomUUID();
 const bronze=Date.parse('2026-12-05T23:15:00Z');
 const silver=Date.parse('2026-12-07T08:30:00Z');
 Date.now=()=>silver;
 try{
  const match=sql.prepare('INSERT INTO match_history VALUES(?,?,?,?,?,?,?)');
  const recap=JSON.stringify({rounds:Array.from({length:10},(_,i)=>({round:i+1,solved:true}))});
  for(let i=0;i<3;i++)match.run(player,'cinema','cinema-'+i,silver-i*60000,1,1000,recap);
  sql.prepare("INSERT INTO economy_ledger VALUES(?,?,'room',20,NULL,?)")
   .run('badge:v1:'+player+':cinema:1',player,bronze);
  const saved=await saveShowcase(db,player,['cinema'],{name:'Maille',avatar:{}});
  const target=await resolveShowcase(db,new URLSearchParams({id:saved.slug}));
  const uncredited=await readShowcase(db,target,undefined);
  assert.deepEqual(uncredited.badgeDates.cinema,['2026-12-06',null]);
  assert.equal(uncredited.badgeDates.animals,undefined);
  const own=await readShowcase(db,target,player);
  assert.deepEqual(own.badgeDates.cinema,['2026-12-06','2026-12-07']);
  Date.now=()=>silver+86400000;
  const visitor=await readShowcase(db,target,undefined);
  assert.deepEqual(visitor.badgeDates.cinema,own.badgeDates.cinema);
  assert.equal(visitor.badges.find(b=>b.id==='cinema').value,0);
 }finally{Date.now=originalNow;}
});

test('Les quatre salons généraux créditent leur thème, y compris Noël, et conservent les scores après expiration',async()=>{
 const {sql,db}=database(),player=crypto.randomUUID(),now=Date.now();
 const save=sql.prepare('INSERT INTO match_history VALUES(?,?,?,?,?,?,?)');
 const match=(room,indexes)=>save.run(player,room,'session',now,1,1000,JSON.stringify({rounds:indexes.map((index,i)=>({
  round:i+1,solved:index!==null,questionIndex:index===null?5:index,solution:'interne',
 }))}));
 match('general',[0,0,null,2,undefined]);
 match('quiz-general',[1,3,4,null]);
 match('quiz-general-qcm',[1,4,4]);
 match('quiz-general-rebus',[1,4]);
 match('cinema',[0]);
 const target=await resolveShowcase(db,new URLSearchParams(),player);
 for(const expired of [false,true]){
  if(expired)sql.exec('DELETE FROM match_history');
  const view=await readShowcase(db,target,player);
  const values=Object.fromEntries(view.badges.map(b=>[b.id,b.value]));
  assert.deepEqual([values.general,values.cinema,values.noel,values.animals,values.salons],[4,3,1,0,2]);
  assert.deepEqual([values['quiz-general'],values['quiz-general-qcm'],values['quiz-general-rebus']],[3,3,2]);
  assert.deepEqual([values['quiz-cinema'],values['quiz-food'],values['quiz-noel']],[3,4,1]);
  assert.deepEqual([view.words.correct,view.words.rounds,view.words.games,values.chasseur],[5,6,2,5]);
  assert.deepEqual([view.quiz.correct,view.quiz.rounds,view.quiz.games,values.quiz],[8,9,3,8]);
  assert.deepEqual(view.roomsSolved.toSorted(),['cinema','general']);
  assert.equal(view.matches.reduce((acc,m)=>acc+m.solved,0),expired?0:13);
  assert.doesNotMatch(JSON.stringify(view),/interne|questionIndex/);
 }
 assert.doesNotMatch(JSON.stringify(sql.prepare('SELECT * FROM badge_matches').all()),/interne|questionIndex/);
});

test('La vue salons renvoie uniquement les compteurs personnels, même en arrivant en cours de partie',async t=>{
 const {sql,db}=database(),player=crypto.randomUUID(),token=crypto.randomUUID(),other=crypto.randomUUID(),now=Date.now();
 globalThis.roomBadgeTestDb=db;
 t.after(()=>{delete globalThis.roomBadgeTestDb;});
 const {GET}=await import(load('app/api/profil/route.ts',{
  "import {env} from 'cloudflare:workers';":"const env={DB:globalThis.roomBadgeTestDb};",
  "'../../../lib/account-identity'":JSON.stringify(load('lib/account-identity.ts')),
  "'../../../lib/admin-auth'":JSON.stringify(load('lib/admin-auth.ts')),
  "'../../../lib/player-badges'":JSON.stringify(badgesURI),"'../../../lib/player-showcase'":JSON.stringify(showcaseURI),
 }));
 sql.prepare('INSERT INTO player_accounts(player,key_hash,vault,profile,created_at) VALUES(?,?,?,?,?)').run(player,'clé','secret','{}',now);
 sql.prepare('INSERT INTO account_sessions VALUES(?,?,?,?)').run(token,player,now,now+60000);
 const get=(cookie,params='')=>GET(new Request('https://kikalmo.test/api/profil?vue=salons'+params,
  {headers:cookie?{cookie:'sv_player='+cookie}:{}}));
 const active='&room=quiz-general-qcm&game=direct';
 const state={game:'direct',deck:[1,3,4],matchRounds:{
  [player]:{1:{points:800},2:{points:800},3:{points:0}},[other]:{3:{points:900}},
 }};
 sql.prepare("INSERT INTO rooms(id,state,revision) VALUES('quiz-general-qcm',?,0)").run(JSON.stringify(state));
 const anonymous=await get(undefined,active);
 assert.equal(anonymous.status,200);
 assert.equal(anonymous.headers.get('cache-control'),'private, no-store');
 const empty=await anonymous.json();
 assert.deepEqual(Object.keys(empty),['badges']);
 assert.deepEqual(empty.badges.map(b=>b.id).sort(),THEMES.map(b=>b.id).sort());
 assert.ok(empty.badges.every(b=>b.value===0&&b.tier===0));
 assert.deepEqual(await (await get(player,active)).json(),empty,'L’identifiant du compte ne remplace jamais sa session');
 assert.deepEqual(await (await get(token,'&room=quiz-general-qcm&game=autre')).json(),empty);
 for(const params of ['&id='+other,'&ami=AAAAAAAAAAAAAAAA','&salon=general&joueur=12345678','&room=general','&game=seul'])
  assert.equal((await get(token,params)).status,400);
 const expected={'quiz-general-qcm':2,'quiz-cinema':1,'quiz-noel':1};
 const live={badges:empty.badges.map(({id})=>({id,value:expected[id]??0,tier:0}))};
 assert.deepEqual(await (await get(token,active)).json(),live);
 const rounds=state.deck.map((questionIndex,i)=>({round:i+1,questionIndex,solved:i<2}));
 sql.prepare("INSERT INTO match_history VALUES(?,'quiz-general-qcm','direct',?,1,1600,?)").run(player,now,JSON.stringify({rounds}));
 assert.deepEqual(await (await get(token,active)).json(),live,'Le podium ne double pas les réponses du direct');
 sql.exec('DELETE FROM match_history');
 assert.deepEqual(await (await get(token)).json(),live,'Les parties archivées restent comptées');
 sql.exec('DROP TABLE personal_events');
 t.mock.method(console,'error',()=>{});
 assert.equal((await get(token)).status,503,'Une lecture incomplète ne doit pas remettre les barres à zéro');
});

test('Les barres réutilisent les anciens scores et les paliers du profil sans verser de récompense',async()=>{
 const {sql,db}=database(),player=crypto.randomUUID(),now=Date.now();
 sql.prepare("INSERT INTO personal_events VALUES(?, 'ancien','2026-10-25','cinema','guess_correct',1,?,'live')")
  .run(await playerHash(player),Date.parse('2026-10-25T10:00:00Z'));
 sql.prepare("INSERT INTO economy_ledger VALUES(?,?,'room',20,NULL,?)").run('badge:v1:'+player+':world:2',player,now);
 const rounds=Array.from({length:10},(_,i)=>({round:i+1,solved:true,questionIndex:i===9?2:0}));
 sql.prepare("INSERT INTO match_history VALUES(?,'general','m',?,1,1000,?)").run(player,now,JSON.stringify({rounds}));
 const changes=()=>sql.prepare('SELECT total_changes() AS n').get().n;
 const before=changes();
 const badges=await roomBadgeProgress(db,player);
 assert.equal(changes(),before);
 const badge=id=>badges.find(b=>b.id===id);
 assert.deepEqual(badge('cinema'),{id:'cinema',value:10,tier:1});
 assert.deepEqual(badge('noel'),{id:'noel',value:1,tier:0});
 assert.deepEqual(badge('world'),{id:'world',value:30,tier:2});
 const view=await readShowcase(db,{player,profile:null},player);
 assert.deepEqual(badges,view.badges.filter(b=>THEMES.some(theme=>theme.id===b.id)));
 sql.exec('DROP TABLE daily_players');
 assert.deepEqual(await roomBadgeProgress(db,player),badges,'Aucune dépendance au Mot du jour');
});

test('Le dixième succès en cours de jeu est crédité une seule fois avant et après le podium',async()=>{
 const {sql,db}=database(),player=crypto.randomUUID(),now=Date.now();
 const save=sql.prepare('INSERT INTO match_history VALUES(?,?,?,?,?,?,?)');
 const rounds=Array.from({length:9},(_,i)=>({round:i+1,solved:true,questionIndex:0}));
 save.run(player,'cinema','avant',now-2000,1,900,JSON.stringify({rounds}));
 const state={game:'live',deck:[0,5],round:1,phase:'guess',matchRounds:{[player]:{1:{points:800}}}};
 sql.prepare("INSERT INTO rooms(id,state,revision) VALUES('general',?,0)").run(JSON.stringify(state));
 const check=()=>checkRoomBadges(db,player,'general','live',1);
 const first=await check();
 assert.equal(first.awards.filter(a=>a.id==='badge:cinema:1').length,1);
 assert.deepEqual(first.progress.badges.find(b=>b.id==='cinema'),{id:'cinema',value:10,tier:1});
 assert.deepEqual(await check(),{awards:[],progress:first.progress});
 save.run(player,'general','live',now,1,800,JSON.stringify({rounds:[rounds[0]]}));
 assert.deepEqual(await check(),{awards:[],progress:first.progress});
 state.phase='podium';
 sql.prepare("UPDATE rooms SET state=? WHERE id='general'").run(JSON.stringify(state));
 assert.deepEqual(await checkRoomBadges(db,player,'general','live'),{awards:[]});
 const view=await readShowcase(db,{player,profile:null},player);
 assert.equal(view.badges.find(b=>b.id==='cinema').value,10);
 assert.equal(view.words.correct,10);
 assert.equal(sql.prepare("SELECT count(*) n FROM economy_ledger WHERE id LIKE 'badge:v1:%:cinema:1'").get().n,1);
});

for(const [room,index,badge] of [
 ['general',0,'cinema'],['quiz-general',1,'quiz-cinema'],['quiz-general-qcm',4,'quiz-food'],
 ['quiz-general-rebus',3,'quiz-noel'],['cinema',0,'cinema'],['quiz-noel',3,'quiz-noel'],
]){
 test('Progression personnelle à la réponse · '+room,async()=>{
  const {sql,db}=database(),player=crypto.randomUUID(),other=crypto.randomUUID();
  const outcome={points:0,tries:1};
  const state={game:'live',deck:[index,index],round:1,phase:'guess',
   matchRounds:{[player]:{1:outcome},[other]:{1:{points:900}}}};
  const update=()=>sql.prepare('INSERT OR REPLACE INTO rooms(id,state,revision) VALUES(?,?,0)').run(room,JSON.stringify(state));
  const check=(round=state.round)=>checkRoomBadges(db,player,room,state.game,round);
  const current=result=>result.progress.badges.find(b=>b.id===badge);
  update();
  assert.deepEqual(await check(),{awards:[]},'Un essai non définitif ne déclenche rien');
  assert.deepEqual(await checkRoomBadges(db,player,room,'ancienne',1),{awards:[]});
  assert.deepEqual(await checkRoomBadges(db,'absent',room,'live',1),{awards:[]});
  if(room.startsWith('quiz-'))outcome.answered=true;
  else state.phase='reveal';
  update();
  assert.deepEqual(await check(2),{awards:[]});
  const missed=await check();
  assert.deepEqual(missed.awards,[]);
  assert.equal(missed.progress.round,1);
  assert.deepEqual(current(missed),{id:badge,value:0,tier:0});
  assert.equal(sql.prepare('SELECT count(*) n FROM economy_ledger').get().n,0);
  assert.doesNotMatch(JSON.stringify(missed),/questionIndex|deck|matchRounds/);
  state.round=2;
  state.phase='guess';
  state.matchRounds[player][2]={points:850,answered:true};
  update();
  const solved=await check();
  assert.equal(solved.progress.round,2);
  assert.deepEqual(current(solved),{id:badge,value:1,tier:0});
  assert.equal(solved.progress.badges.find(b=>b.id===room).value,1);
  if(room===badge)assert.equal(solved.progress.badges.length,1);
  assert.ok(solved.progress.badges.every(b=>b.id.startsWith('quiz-')===room.startsWith('quiz-')));
  assert.deepEqual(await check(1),{awards:[]},'Aucune progression pour la manche précédente');
  state.phase='reveal';
  update();
  assert.deepEqual(await check(),{awards:[],progress:solved.progress});
 });
}

test('Tour des salons exige toujours des visites réelles pour le Diamant',async()=>{
 const {sql,db}=database(),player=crypto.randomUUID();
 const save=sql.prepare('INSERT INTO match_history VALUES(?,?,?,?,?,?,?)');
 for(const {id} of ROOM_BADGES){
  const rounds=Array.from({length:id==='cinema'?4:5},(_,i)=>({round:i+1,solved:true,questionIndex:0}));
  save.run(player,id,'m',Date.now(),1,500,JSON.stringify({rounds}));
 }
 const view=await readShowcase(db,{player,profile:null},player);
 assert.equal(view.badges.find(b=>b.id==='cinema').value,9);
 assert.deepEqual(view.badges.find(b=>b.id==='salons'),{id:'salons',tier:4,value:64});
 assert.equal(view.roomsMastered.length,12);
 assert.ok(!view.roomsMastered.includes('cinema'));
});

test('40 écussons donnent un total de 41, un seul Diamant et un seul Chevalier, même sur deux appareils',async()=>{
 const {sql,db}=database(),player=crypto.randomUUID(),now=Date.now();
 const insert=sql.prepare('INSERT INTO economy_ledger VALUES(?,?,?,?,?,?)');
 const prefix='badge:v1:'+player+':';
 const pool=BADGES.filter(b=>!['Événements','Collection'].includes(b.category));
 for(const badge of [...pool.slice(0,38),{id:'grand-vestiaire'}])
  insert.run(prefix+badge.id+':1'+(isMixedRoom(badge.id)?':v2':''),player,'room',20,null,now-30000);
 for(let step=1;step<=4;step++)insert.run(prefix+'collection-ecussons:'+step,player,'room',20,null,now-30000);
 const target=await resolveShowcase(db,new URLSearchParams(),player);
 const [first,second]=await Promise.all([readShowcase(db,target,player),readShowcase(db,target,player)]);
 for(const view of [first,second,await readShowcase(db,target,player)]){
  assert.equal(view.badges.filter(b=>b.tier>0).length,40);
  assert.equal(view.badgeCount,41);
  assert.deepEqual(view.badges.find(b=>b.id==='collection-ecussons'),{id:'collection-ecussons',tier:5,value:41});
  assert.equal(view.badgeDates['collection-ecussons'].filter(Boolean).length,5);
 }
 const saved=await saveShowcase(db,player,['collection-ecussons'],{name:'Maille',avatar:{}});
 const profile=await resolveShowcase(db,new URLSearchParams({id:saved.slug}));
 const visitor=await readShowcase(db,profile,undefined);
 assert.equal(visitor.badgeCount,41);
 assert.equal(visitor.badges.length,40);
 assert.ok(visitor.badges.every(b=>b.value===0));
 const diamond=sql.prepare('SELECT delta FROM economy_ledger WHERE id=?').all(prefix+'collection-ecussons:5');
 assert.deepEqual(diamond.map(row=>row.delta),[400]);
 assert.equal(sql.prepare('SELECT count(*) AS n FROM economy_ledger WHERE player=? AND item=244').get(player).n,1);
});

test('Grand vestiaire Platine après Collectionneur Diamant passe le compteur de 41 à 42',async()=>{
 const {sql,db}=database(),player=crypto.randomUUID();
 const insert=sql.prepare('INSERT INTO economy_ledger VALUES(?,?,?,?,?,?)');
 const prefix='badge:v1:'+player+':';
 const diamondAt=Date.parse('2026-12-14T06:46:35+01:00');
 const award=(id,tier,stamp)=>insert.run(prefix+id+':'+tier+(isMixedRoom(id)?':v2':''),player,'room',[20,50,100,200,400][tier-1],null,stamp);
 const pool=BADGES.filter(b=>!['Événements','Collection'].includes(b.category));
 for(const badge of pool.slice(0,38))award(badge.id,1,diamondAt-86400000);
 for(let i=1;i<=3;i++)award('grand-vestiaire',i,diamondAt-3*86400000);
 for(let i=1;i<=4;i++)award('collection-ecussons',i,diamondAt-7*86400000);
 award('collection-ecussons',5,diamondAt);
 // Earlier upgrades, the Diamond batch and retired badges cannot inflate the total.
 award('habitue',2,diamondAt-1);
 award('habitue',3,diamondAt);
 award('semaines',2,diamondAt+1);
 const saved=await saveShowcase(db,player,['collection-ecussons'],{name:'Maille',avatar:{}});
 const target=await resolveShowcase(db,new URLSearchParams({id:saved.slug}));
 const own=()=>readShowcase(db,target,player);
 const publicView=()=>readShowcase(db,target,undefined);
 assert.equal((await own()).badgeCount,41);
 award('grand-vestiaire',4,diamondAt+180000);
 for(const view of [await own(),await publicView(),await own()]){
  assert.equal(view.badgeCount,42);
  assert.equal(view.badges.filter(b=>b.tier>0).length,40);
  assert.equal(view.badges.find(b=>b.id==='grand-vestiaire').tier,4);
  assert.equal(view.badges.find(b=>b.id==='collection-ecussons').value,view.own?42:0);
 }
 // A Bronze is already counted once as a new distinct badge.
 award(pool[38].id,1,diamondAt+200000);
 assert.equal((await own()).badgeCount,43);
 award(pool[38].id,2,diamondAt+210000);
 award(pool[38].id,3,diamondAt+210000);
 assert.equal((await publicView()).badgeCount,45);
 assert.equal((await own()).badgeCount,45);
 assert.equal(sql.prepare('SELECT sum(delta) AS amount FROM economy_ledger WHERE id IN (?,?)')
  .get(prefix+'collection-ecussons:5',prefix+'grand-vestiaire:4').amount,600);
});

for(const room of ['general','quiz-general','quiz-general-qcm','quiz-general-rebus']){
 test(room+' · les pièces du premier Bronze restent, puis le nouveau Bronze paie une seule fois à 20',async()=>{
  const {db,sql}=database(),player=crypto.randomUUID(),target={player,profile:null};
  const old=Date.parse('2026-12-10T09:00:00Z'),prefix='badge:v1:'+player+':'+room+':';
  sql.prepare("INSERT INTO economy_ledger VALUES(?,?,'room',20,NULL,?)").run(prefix+'1',player,old);
  const receipts=()=>sql.prepare('SELECT id,delta FROM economy_ledger WHERE player=? AND id GLOB ? ORDER BY id')
   .all(player,prefix+'*').map(r=>[r.id,r.delta]);
  const match=sql.prepare('INSERT INTO match_history VALUES(?,?,?,?,?,?,?)');
  const recap=count=>JSON.stringify({rounds:Array.from({length:count},(_,i)=>({round:i+1,solved:true}))});
  match.run(player,room,'a',old,2,900,recap(10));
  match.run(player,room,'b',old+1,2,900,recap(9));
  const select=badges=>badges.find(b=>b.id===room);
  const before=await readShowcase(db,target,player);
  assert.deepEqual(select(before.badges),{id:room,value:19,tier:0});
  assert.equal(before.badgeDates[room],undefined);
  assert.deepEqual(select(await roomBadgeProgress(db,player)),select(before.badges));
  assert.deepEqual(receipts(),[[prefix+'1',20]]);
  const state={game:'c',deck:[room==='general'?0:1],round:1,phase:'guess',matchRounds:{[player]:{1:{points:700}}}};
  sql.prepare('INSERT INTO rooms(id,state,revision) VALUES(?,?,0)').run(room,JSON.stringify(state));
  const check=()=>checkRoomBadges(db,player,room,'c',1);
  const attempts=await Promise.all([check(),check()]);
  const wins=attempts.flatMap(batch=>batch.awards).filter(a=>a.id==='badge:'+room+':1:v2');
  assert.deepEqual(wins.map(a=>[a.tier,a.amount]),[[1,20]]);
  for(const batch of attempts)assert.deepEqual(select(batch.progress.badges),{id:room,value:20,tier:1});
  const theme=room==='general'?'cinema':'quiz-cinema';
  assert.equal(attempts[0].progress.badges.find(b=>b.id===theme).value,1);
  match.run(player,room,'c',Date.parse('2026-12-15T12:00:00Z'),1,700,recap(1));
  assert.deepEqual((await check()).awards,[]);
  await refreshBadgeRewards(db,player);
  const after=await readShowcase(db,target,player);
  assert.deepEqual(select(after.badges),{id:room,value:20,tier:1});
  assert.equal(after.badgeDates[room].length,1);
  assert.notEqual(after.badgeDates[room][0],'2026-12-10');
  assert.deepEqual(receipts(),[[prefix+'1',20],[prefix+'1:v2',20]]);
 });
}

test('À 59 réponses, le Bronze reste daté et payé une fois, seul l’Argent se regagne à 60',async()=>{
 const {db,sql}=database(),player=crypto.randomUUID(),prefix='badge:v1:'+player+':general:';
 const old=Date.parse('2026-12-09T08:00:00Z'),now=Date.parse('2026-12-15T08:00:00Z');
 const insert=sql.prepare("INSERT INTO economy_ledger VALUES(?,?,'room',?,NULL,?)");
 insert.run(prefix+'1',player,20,old);
 insert.run(prefix+'2',player,50,old);
 const save=sql.prepare("INSERT INTO match_history VALUES(?,'general',?,?,1,1000,?)");
 const recap=n=>JSON.stringify({rounds:Array.from({length:n},(_,i)=>({round:i+1,solved:true}))});
 for(let i=0;i<6;i++)save.run(player,'old'+i,old+i,recap(i===5?9:10));
 sql.exec('DELETE FROM match_history');
 const view=()=>readShowcase(db,{player,profile:null},player);
 const general=profile=>profile.badges.find(b=>b.id==='general');
 const total=()=>sql.prepare('SELECT sum(delta) AS n FROM economy_ledger WHERE player=? AND id GLOB ?').get(player,prefix+'*').n;
 await refreshBadgeRewards(db,player,now);
 const first=await view();
 assert.deepEqual(general(first),{id:'general',value:59,tier:1});
 assert.deepEqual(first.badgeDates.general,['2026-12-09']);
 assert.equal(total(),70);
 save.run(player,'new',now+1,recap(1));
 await Promise.all([refreshBadgeRewards(db,player,now+2),view()]);
 const final=await view();
 assert.deepEqual(general(final),{id:'general',value:60,tier:2});
 assert.equal(final.badgeDates.general[0],'2026-12-09');
 assert.equal(total(),120);
 assert.equal(sql.prepare('SELECT count(*) n FROM economy_ledger WHERE id=?').get(prefix+'1:v2').n,0);
 assert.equal(sql.prepare('SELECT count(*) n FROM economy_ledger WHERE id=?').get(prefix+'2:v2').n,1);
});

test('Le Diamant général passe de 300 à 600 sans perdre les anciennes pièces ni repayer le Platine',async()=>{
 const {db,sql}=database(),player=crypto.randomUUID(),room='quiz-general-rebus';
 const prefix='badge:v1:'+player+':'+room+':',old=Date.parse('2026-12-08T10:00:00Z');
 const amounts=[20,50,100,200,400];
 const grant=sql.prepare("INSERT INTO economy_ledger VALUES(?,?,'room',?,NULL,?)");
 amounts.forEach((amount,i)=>grant.run(prefix+(i+1),player,amount,old+i));
 const archive=sql.prepare('INSERT INTO badge_matches VALUES(?,?,?,?,1,1000,?)');
 const solved=n=>Array.from({length:n},(_,i)=>(i+1)+':1').join(',');
 for(let i=0;i<30;i++)archive.run(player,room,'a'+i,old+i,solved(10));
 const view=async()=>(await readShowcase(db,{player,profile:null},player)).badges.find(b=>b.id===room);
 const total=()=>sql.prepare('SELECT sum(delta) n FROM economy_ledger WHERE player=? AND id GLOB ?').get(player,prefix+'*').n;
 assert.deepEqual(await view(),{id:room,value:300,tier:4});
 assert.equal(total(),770);
 const later=Date.parse('2026-12-18T10:00:00Z');
 for(let i=0;i<30;i++)archive.run(player,room,'b'+i,later+i,solved(i===29?9:10));
 assert.deepEqual(await view(),{id:room,value:599,tier:4});
 assert.equal(total(),770);
 archive.run(player,room,'c',later+31,solved(1));
 await Promise.all([view(),view()]);
 assert.deepEqual(await view(),{id:room,value:600,tier:5});
 assert.equal(total(),1170);
});
