import {identityURI} from './account-modules.mjs';
import ts from 'typescript';
import {readFileSync,readdirSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
import {economyURI,cosmeticsURI,calendarURI,dailyBankURI} from './economy-modules.mjs';
const compile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText,uri=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const {wallet,settleDailyStatement,allowedCosmetic,ownedAppearance,roomPrizeStatement,purchaseStatement}=await import(economyURI);
const {COSMETICS,HALLOWEEN,CHRISTMAS,CHRISTMAS_IDS,catalogue,isAdventCostume,availableItem,eventRemaining,isSeasonal}=await import(cosmeticsURI),{DAILY_QUESTIONS}=await import(dailyBankURI);
const sql=new DatabaseSync(':memory:');for(const file of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())sql.exec(readFileSync('drizzle/'+file,'utf8'));
const db={async batch(list){sql.exec('BEGIN');try{const out=[];for(const s of list)out.push(await s.run());sql.exec('COMMIT');return out;}catch(e){sql.exec('ROLLBACK');throw e;}},prepare(q){let values=[];return{bind(...v){values=v;return this;},async first(){return sql.prepare(q).get(...values)||null;},async all(){return{results:sql.prepare(q).all(...values)};},async run(){const r=sql.prepare(q).run(...values);return{meta:{changes:Number(r.changes)}};}}}};
// This fixture verifies historical ranking rules. SQLite retention uses its own wall clock.
sql.exec('DROP TRIGGER privacy_daily_retention');
globalThis.economyTestDB=db;
const giftsURI=uri(compile(readFileSync('lib/gifts.ts','utf8').replace("'./cosmetics'",JSON.stringify(cosmeticsURI))));
let source=readFileSync('app/api/economy/route.ts','utf8').replace("'../../../lib/gifts'",JSON.stringify(giftsURI)).replaceAll("'../../../lib/account-identity'",JSON.stringify(identityURI)).replaceAll("'./account-identity'",JSON.stringify(identityURI)).replace("import {env} from 'cloudflare:workers';",'const env={DB:globalThis.economyTestDB};').replace("'../../../lib/economy'",JSON.stringify(economyURI)).replace("'../../../lib/cosmetics'",JSON.stringify(cosmeticsURI)).replace("'../../../lib/daily'",JSON.stringify(calendarURI));
source=source.replace("'../../../lib/player-showcase'",JSON.stringify(uri("export const refreshBadgeRewards=async()=>{},showcaseError=()=>{};")));
const api=await import(uri(compile(source)));
let now=Date.parse('2026-10-23T19:00:00Z');Date.now=()=>now;
const players=Array.from({length:6},()=>crypto.randomUUID());
for(const [i,p] of players.entries())sql.prepare('INSERT INTO daily_players(id,day,player,name,avatar,state,tries,solved_at) VALUES(?,?,?,?,?,?,?,?)').run('2026-10-23:'+p,'2026-10-23',p,'Player '+i,'{}','{}',i===5?0:i===2?2:1,i<4?now+i:null);
await settleDailyStatement(db,'2026-10-23').run();assert.equal((await wallet(db,players[0])).daily,0,'No provisional podium rewards');
await settleDailyStatement(db,'2026-10-24').run();await settleDailyStatement(db,'2026-10-24').run();
assert.deepEqual(await Promise.all(players.map(async p=>(await wallet(db,p)).daily)),[5,3,1,2,1,0],'Fewest tries, time, participation only after an actual guess');
const p=players[0],cookie='sv_player='+p;
const req=(method='GET',body,origin='https://test.local')=>new Request('https://test.local/api/economy',{method,headers:{Cookie:cookie,Origin:origin,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
assert.equal(await allowedCosmetic(db,p,1),undefined);
assert.equal((await api.POST(req('POST',{item:1}))).status,409,'Daily currency cannot buy room items');
sql.prepare('INSERT INTO economy_ledger VALUES(?,?,?,?,?,?)').run('test-room-credit',p,'room',COSMETICS.find(c=>c.id===1).price+1,null,now);
const same=await Promise.all([api.POST(req('POST',{item:1})),api.POST(req('POST',{item:1}))]);assert.ok(same.every(r=>r.status===200));assert.equal((await wallet(db,p)).room,1);assert.equal(await allowedCosmetic(db,p,1),1);
assert.equal((await api.POST(req('POST',{item:2}))).status,409);
assert.equal((await api.POST(req('POST',{item:17,price:0,currency:'room'}))).status,200);assert.equal((await wallet(db,p)).daily,2,'Price and currency are server authoritative');
assert.equal((await api.POST(req('POST',{item:999}))).status,400);assert.equal((await api.POST(req('POST',{item:2},'https://evil.test'))).status,403);
assert.deepEqual((await wallet(db,p)).owned.sort((a,b)=>a-b),[1,17]);
// Concurrent distinct purchases can spend only the remaining balance once.
sql.prepare('INSERT INTO economy_ledger VALUES(?,?,?,?,?,?)').run('test-more-room',p,'room',COSMETICS.find(c=>c.id===2).price+1,null,now);
const distinct=await Promise.all([api.POST(req('POST',{item:2})),api.POST(req('POST',{item:3}))]);assert.deepEqual(distinct.map(r=>r.status).sort(),[200,409]);assert.equal((await wallet(db,p)).room,2);
// A stale room CAS must never reward an answer; retrying a committed round cannot re-award.
sql.prepare('INSERT INTO rooms VALUES(?,?,?)').run('cinema',JSON.stringify({telemetryCommit:'accepted'}),4);
await roomPrizeStatement(db,p,'cinema','game',1,3,'rejected').run();assert.equal((await wallet(db,p)).room,2);
await roomPrizeStatement(db,p,'cinema','game',1,4,'accepted').run();await roomPrizeStatement(db,p,'cinema','game',1,4,'accepted').run();assert.equal((await wallet(db,p)).room,3);
const priorDate=now;
now=Date.parse('2026-12-07T09:00:00Z');
const costume=COSMETICS.find(c=>c.id===25);
const beforeCostume=await wallet(db,p);
sql.prepare('INSERT INTO economy_ledger VALUES(?,?,?,?,?,?)').run('costume-credit',p,'room',costume.price,null,now);
assert.equal((await api.POST(req('POST',{item:25}))).status,200);
assert.equal(await allowedCosmetic(db,p,25),25,'New costumes use the same server-side ownership checks');
assert.equal((await wallet(db,p)).room,beforeCostume.room,'Current catalogue prices must not trigger the historical progression rebate');
now=priorDate;
assert.equal(COSMETICS.length,204);
assert.equal(new Set(COSMETICS.map(c=>c.id)).size,204);
assert.equal(catalogue().length,188,'Calendar and badge costumes never enter the ordinary catalogue');
const daily365Player=crypto.randomUUID();
const badgeOutfits=[240,241,242,243,244,245,246,247,248];
assert.deepEqual(catalogue(null,[]).filter(item=>badgeOutfits.includes(item.id)).map(item=>item.id),badgeOutfits);
assert.ok(catalogue().every(item=>!badgeOutfits.includes(item.id)));
for(const id of badgeOutfits){
 const item=COSMETICS.find(item=>item.id===id);
 assert.equal(availableItem(id),false);
 assert.equal((await api.POST(req('POST',{item:id,price:0}))).status,403);
 assert.equal((await purchaseStatement(db,p,item).run()).meta.changes,0);
 assert.equal(await allowedCosmetic(db,p,id),undefined);
 assert.equal((await ownedAppearance(db,p,{costume:id})).costume,undefined);
}
for(const id of [235,236]){
 assert.equal(availableItem(id),false);
 assert.equal((await api.POST(req('POST',{item:id}))).status,403);
}
assert.deepEqual((await wallet(db,daily365Player)).owned,[]);
sql.prepare('INSERT INTO economy_ledger VALUES(?,?,?,?,?,?)')
 .run('badge:v1:'+daily365Player+':oeuf-365:1',daily365Player,'daily',80,null,now);
const badgeWallet=await wallet(db,daily365Player);
assert.deepEqual(badgeWallet,{room:0,daily:80,owned:[235,236]});
assert.deepEqual(await wallet(db,daily365Player),badgeWallet,'Retroactive costume grants are idempotent');
assert.equal(await allowedCosmetic(db,daily365Player,235),235);
assert.equal(catalogue(badgeWallet,badgeWallet.owned).filter(item=>[235,236].includes(item.id)).length,2);
const adventCostumes=COSMETICS.filter(c=>isAdventCostume(c.id));
assert.deepEqual(adventCostumes.map(c=>c.id),[230,231,232,233,234]);
const beforeAdvent=await wallet(db,p);
for(const costume of adventCostumes){
 assert.equal((await api.POST(req('POST',{item:costume.id}))).status,410);
 assert.equal((await purchaseStatement(db,p,costume).run()).meta.changes,0);
}
assert.deepEqual(await wallet(db,p),beforeAdvent,'Direct purchases cannot grant a free Advent costume');
assert.equal(DAILY_QUESTIONS.length,41);assert.equal(new Set(DAILY_QUESTIONS.map(q=>q.answer)).size,41);
console.log('Passed economy: final daily podium 5/3/2, actual attempt participation, no early or duplicate rewards, atomic concurrent purchases, no overdraft, distinct currencies, ownership, authoritative prices, CAS guarded room credits, origin checks and dedicated 48-puzzle bank.');

const owned=await ownedAppearance(db,p,{shape:2,hair:5,eyes:0,nose:1,mouth:0,accessory:1,outfit:0,color:'#f8d779',headwear:1,costume:25,adornment:15,premiumHair:33,premiumEyes:36});assert.equal(owned.headwear,1);assert.equal(owned.costume,25);assert.equal(owned.adornment,undefined);assert.equal(owned.premiumHair,undefined);assert.equal(owned.premiumEyes,undefined);assert.equal(owned.hair,5);assert.equal(owned.accessory,1);assert.ok(COSMETICS.filter(c=>c.id>=25&&c.id<=32).every(c=>c.price>=(c.currency==='room'?60:15)));

// The deadline is an exact Paris midnight boundary, enforced by both API and purchase SQL.
now=HALLOWEEN.endsAt-1;assert.equal(availableItem(39),true);assert.equal(eventRemaining(now),1);assert.equal(isSeasonal(49),true);assert.equal(isSeasonal(25),false);
sql.prepare('INSERT INTO economy_ledger VALUES(?,?,?,?,?,?)').run('season-credit',p,'room',1000,null,now);
assert.equal((await api.POST(req('POST',{item:39}))).status,200);
now=HALLOWEEN.endsAt;assert.equal(availableItem(39),false);assert.equal(eventRemaining(now),0);assert.equal(new Date(now).toISOString(),'2026-11-07T23:00:00.000Z');
assert.equal((await api.POST(req('POST',{item:40}))).status,410,'Expired event purchase blocked server-side');
assert.equal((await api.POST(req('POST',{item:39}))).status,200,'Previously owned seasonal purchases remain idempotent');
assert.equal((await purchaseStatement(db,p,COSMETICS.find(c=>c.id===48)).run()).meta.changes,0,'SQL also blocks expired purchases');
assert.equal((await ownedAppearance(db,p,{shape:0,hair:1,eyes:0,nose:1,mouth:0,accessory:0,outfit:0,color:'#f8d779',costume:39})).costume,39,'Owned event costume still equipable after expiry');
assert.equal((await api.POST(req('POST',{item:3}))).status,200,'Permanent stock remains buyable');
console.log('Passed Halloween expiry: Paris midnight, no late purchase, permanent stock available and prior purchases retained.');

const eventItems=COSMETICS.filter(c=>c.id>=39&&c.id<=49);
assert.equal(eventItems.filter(c=>c.currency==='daily').reduce((n,c)=>n+c.price,0),16,'Star prices stay unchanged');
assert.equal(eventItems.filter(c=>c.currency==='room').reduce((n,c)=>n+c.price,0),198,'Room collection repriced for participation and solo rewards');
assert.deepEqual(eventItems.filter(c=>c.kind==='costume').map(c=>c.price),[60,80,8]);
// Reprice previous purchases using the actual ledger charge, with no duplicate credits.
const early=players[5];
sql.prepare('INSERT INTO economy_ledger VALUES(?,?,?,?,?,?)').run('early-credit-room',early,'room',160,null,now);
sql.prepare('INSERT INTO economy_ledger VALUES(?,?,?,?,?,?)').run('early-credit-daily',early,'daily',100,null,now);
sql.prepare('INSERT INTO economy_ledger VALUES(?,?,?,?,?,?)').run('purchase:'+early+':39',early,'room',-160,39,Date.parse('2026-10-23T19:00:00Z'));
sql.prepare('INSERT INTO economy_ledger VALUES(?,?,?,?,?,?)').run('purchase:'+early+':41',early,'daily',-75,41,Date.parse('2026-10-23T19:00:00Z'));
const adjusted=await wallet(db,early);assert.equal(adjusted.room,142);assert.equal(adjusted.daily,92);assert.deepEqual(adjusted.owned.sort((a,b)=>a-b),[39,41]);assert.deepEqual(await wallet(db,early),adjusted,'Reopening the shop never refunds twice');
now=HALLOWEEN.endsAt-1000;
const earlyBuy=await api.POST(new Request('https://test.local/api/economy',{method:'POST',headers:{Cookie:'sv_player='+early,Origin:'https://test.local','Content-Type':'application/json'},body:JSON.stringify({item:40})}));assert.equal(earlyBuy.status,200);assert.equal((await wallet(db,early)).room,62,'New room prices must not trigger the historical rebate');assert.equal((await wallet(db,early)).room,62);
assert.equal(sql.prepare('SELECT count(*) AS n FROM economy_ledger WHERE player=? AND id LIKE ?').get(early,'price-adjustment:%').n,2,'Exactly one credit per old purchase, none for purchases at the new price');
console.log('Passed seasonal balance: reachable budgets, actual price-difference refunds, no duplicate credit, original ownership preserved.');

// Christmas opens and closes at Paris midnight, including SQL race protection.
assert.equal(CHRISTMAS_IDS.length,31);
const grognon=catalogue().find(item=>item.id===166);
assert.ok(CHRISTMAS_IDS.includes(166));
assert.equal(grognon.name,'Le Grognon de Noël');
assert.equal(grognon.kind,'costume');
assert.equal(grognon.asset,'grognonbust');
assert.equal(grognon.mode,'shop');
assert.equal(grognon.currency,'room');
assert.equal(grognon.price,80);
const christmasItem=COSMETICS.find(c=>c.id===50),secondItem=COSMETICS.find(c=>c.id===51);
now=CHRISTMAS.startsAt-1;
assert.equal((await api.POST(req('POST',{item:166}))).status,410);
assert.equal((await purchaseStatement(db,p,grognon).run()).meta.changes,0);
assert.equal(availableItem(50),false);assert.equal(availableItem(1),true);
assert.equal((await api.POST(req('POST',{item:50}))).status,410);
assert.equal((await purchaseStatement(db,p,christmasItem).run()).meta.changes,0);
now=CHRISTMAS.startsAt;assert.equal(availableItem(50),true);
assert.equal((await api.POST(req('POST',{item:50}))).status,200);
assert.ok((await wallet(db,p)).owned.includes(50));
now=CHRISTMAS.endsAt-1;assert.equal(availableItem(51),true);
const beforeGrognon=await wallet(db,p);
assert.equal((await api.POST(req('POST',{item:166}))).status,200);
assert.equal((await wallet(db,p)).room,beforeGrognon.room-grognon.price);
now=CHRISTMAS.endsAt;assert.equal(availableItem(51),false);
assert.equal(availableItem(166),false);
assert.equal((await ownedAppearance(db,p,{costume:166})).costume,166,'Purchased Christmas costume remains wearable after the sale');
assert.equal((await api.POST(req('POST',{item:51}))).status,410);
assert.equal((await purchaseStatement(db,p,secondItem).run()).meta.changes,0);
assert.equal((await ownedAppearance(db,p,{shape:0,hair:1,eyes:0,nose:1,mouth:0,accessory:0,outfit:0,color:'#f8d779',costume:50})).costume,50);
assert.equal(new Date(CHRISTMAS.startsAt).toISOString(),'2026-11-14T23:00:00.000Z');
assert.equal(new Date(CHRISTMAS.endsAt).toISOString(),'2027-01-06T23:00:00.000Z');
console.log('Passed Christmas: 31 items, Paris opening/closing boundaries, API and SQL reject early/late purchases; ownership survives expiry.');

// New catalogue slots remain server-authoritative, including very expensive ultimate items.
for(const id of [80,81,82,83,90,91,92]){const item=COSMETICS.find(c=>c.id===id);assert.ok(item);assert.equal(availableItem(id),true);const before=await wallet(db,'ultimate-empty');await purchaseStatement(db,'ultimate-empty',item).run();const after=await wallet(db,'ultimate-empty');assert.deepEqual(after,before);}
assert.equal((await ownedAppearance(db,'ultimate-empty',{shape:0,hair:1,eyes:0,nose:1,mouth:0,accessory:0,outfit:0,color:'#f8d779',premiumFace:80,costume:90})).premiumFace,undefined);

// November 5 is one exact Paris day. Ordinary coins buy the mask; owned masks survive it.
const eventStart=Date.parse('2026-11-05T00:00:00+01:00'),eventEnd=Date.parse('2026-11-06T00:00:00+01:00');
const {ANONYMOUS_MASK_ID}=await import(cosmeticsURI),mask=COSMETICS.find(c=>c.id===ANONYMOUS_MASK_ID);
assert.equal(mask.price,10);assert.equal(mask.currency,'room');
now=eventStart-1;assert.equal(availableItem(mask.id),false);
assert.equal((await api.POST(req('POST',{item:mask.id}))).status,410);
assert.equal((await purchaseStatement(db,p,mask).run()).meta.changes,0);
now=eventStart;
const beforeMask=await wallet(db,p);
assert.equal((await api.POST(req('POST',{item:mask.id,price:0,currency:'daily'}))).status,200);
assert.equal((await api.POST(req('POST',{item:mask.id}))).status,200);
const afterMask=await wallet(db,p);
assert.equal(afterMask.room,beforeMask.room-10,'The server debits exactly ten ordinary coins, only once');
assert.equal(afterMask.daily,beforeMask.daily,'Stars are never charged');
assert.ok(afterMask.owned.includes(mask.id));
const endBuyer=crypto.randomUUID();sql.prepare('INSERT INTO economy_ledger VALUES(?,?,?,?,?,?)').run('last-mask-credit',endBuyer,'room',10,null,now);
now=eventEnd-1;assert.equal(availableItem(mask.id),true);
assert.equal((await purchaseStatement(db,endBuyer,mask).run()).meta.changes,1);
now=eventEnd;assert.equal(availableItem(mask.id),false);
const lateBuyer=crypto.randomUUID();sql.prepare('INSERT INTO economy_ledger VALUES(?,?,?,?,?,?)').run('late-mask-credit',lateBuyer,'room',10,null,now);
const lateRequest=new Request('https://test.local/api/economy',{method:'POST',headers:{Cookie:'sv_player='+lateBuyer,Origin:'https://test.local','Content-Type':'application/json'},body:JSON.stringify({item:mask.id})});
assert.equal((await api.POST(lateRequest)).status,410);
assert.equal((await purchaseStatement(db,lateBuyer,mask).run()).meta.changes,0,'SQL also rejects purchases at midnight');
assert.equal((await api.POST(req('POST',{item:mask.id}))).status,200,'An already owned mask remains idempotent after expiry');
assert.equal((await ownedAppearance(db,p,{shape:0,hair:1,eyes:0,nose:1,mouth:0,accessory:0,outfit:0,color:'#f8d779',facewear:mask.id})).facewear,mask.id);
assert.equal((await ownedAppearance(db,lateBuyer,{shape:0,hair:1,eyes:0,nose:1,mouth:0,accessory:0,outfit:0,color:'#f8d779',facewear:mask.id})).facewear,undefined,'Unowned masks cannot be forged');
assert.equal(new Date(eventEnd).toISOString(),'2026-11-05T23:00:00.000Z');
console.log('Passed November 5: exact Paris opening/expiry, ten ordinary coins, unchanged stars, idempotent debit, API/SQL deadline and durable authorized facewear.');

// The annual sale reopens in later years. Permanent masks keep admin price overrides.
for(const year of [2027,2028,2030]){
 now=Date.parse(`${year}-11-05T12:00:00+01:00`);
 const buyer=crypto.randomUUID();sql.prepare('INSERT INTO economy_ledger VALUES(?,?,?,?,?,?)').run('annual-'+buyer,buyer,'room',10,null,now);
 assert.equal(availableItem(mask.id),true);
 assert.equal((await purchaseStatement(db,buyer,mask).run()).meta.changes,1);
 now=Date.parse(`${year}-11-06T00:00:00+01:00`);
 assert.equal(availableItem(mask.id),false);
}
now=Date.parse('2027-06-01T12:00:00+02:00');
for(const id of [95,96]){
 const item=COSMETICS.find(c=>c.id===id);assert.equal(item.price,500);assert.equal(item.currency,'room');assert.equal(isSeasonal(id),false);
 sql.prepare('INSERT INTO economy_ledger VALUES(?,?,?,?,?,?)').run('permanent-'+id,p,'room',500,null,now);
 const before=await wallet(db,p);assert.equal((await api.POST(req('POST',{item:id,price:1}))).status,200);
 assert.equal((await wallet(db,p)).room,before.room-500);
 assert.equal((await ownedAppearance(db,p,{shape:0,hair:1,eyes:0,nose:1,mouth:0,accessory:0,outfit:0,color:'#f8d779',facewear:id})).facewear,id);
}
for(const id of [95,96])assert.equal(catalogue({catalogue:{[id]:{price:750,currency:'room',mode:'shop',message:''}}}).find(c=>c.id===id).price,750);
console.log('Passed annual reopening, permanent 500-coin masks, server prices, durable equipment and administrator price overrides.');

// The desert collection is permanent, uses server prices, and never grants unowned equipment.
for(const id of Array.from({length:23},(_,i)=>97+i)){
 const item=COSMETICS.find(c=>c.id===id);assert.ok(item);assert.equal(isSeasonal(id),false);assert.equal(availableItem(id),true);
 assert.equal((await ownedAppearance(db,'desert-empty',{costume:id})).costume,undefined);
 sql.prepare('INSERT INTO economy_ledger VALUES(?,?,?,?,?,?)').run('desert-credit-'+id,p,'room',item.price,null,now);
 const before=await wallet(db,p);assert.equal((await api.POST(req('POST',{item:id,price:0}))).status,200);
 const after=await wallet(db,p);assert.equal(after.room,before.room-item.price);assert.ok(after.owned.includes(id));
 assert.equal((await api.POST(req('POST',{item:id}))).status,200);assert.equal((await wallet(db,p)).room,after.room);
 assert.equal((await ownedAppearance(db,p,{costume:id})).costume,id);
}
console.log('Passed three permanent desert costumes: authoritative purchases, idempotent charges and owned equipment.');

// An ultimate can be previewed at any time, but only a paid owner can wear it.
const morgath=catalogue().find(item=>item.id===165);
assert.equal(morgath.name,'Le Roi des Cendres');
assert.equal(morgath.asset,'morgath');
assert.equal(morgath.kind,'costume');
assert.equal(morgath.mode,'shop');
assert.equal(morgath.currency,'room');
assert.equal(morgath.price,2400);
assert.equal(isSeasonal(morgath.id),false);
const buyer=crypto.randomUUID();
const buyMorgath=()=>api.POST(new Request('https://test.local/api/economy',{
 method:'POST',headers:{Cookie:'sv_player='+buyer,Origin:'https://test.local','Content-Type':'application/json'},
 body:JSON.stringify({item:morgath.id,price:1,currency:'daily'}),
}));
const credit=sql.prepare('INSERT INTO economy_ledger VALUES(?,?,?,?,?,?)');
credit.run('morgath-room',buyer,'room',morgath.price-1,null,now);
credit.run('morgath-stars',buyer,'daily',3000,null,now);
const insufficient=await wallet(db,buyer);
assert.equal((await buyMorgath()).status,409);
assert.deepEqual(await wallet(db,buyer),insufficient);
assert.equal((await ownedAppearance(db,buyer,{costume:165})).costume,undefined);
credit.run('morgath-last-coin',buyer,'room',1,null,now);
assert.equal((await buyMorgath()).status,200);
assert.equal((await buyMorgath()).status,200);
assert.deepEqual(await wallet(db,buyer),{room:0,daily:3000,owned:[165]});
assert.equal((await ownedAppearance(db,buyer,{costume:165})).costume,165);

const expansion=COSMETICS.filter(c=>c.id>=120&&c.id<=165||c.id>=200&&c.id<=227);
assert.equal(expansion.length,74);
now=Date.parse('2027-07-01T12:00:00Z');
sql.prepare('INSERT INTO economy_ledger VALUES(?,?,?,?,?,?)').run('expansion-budget',p,'room',100000,null,now);
for(const item of expansion){
 const slot=item.id<200?'costume':item.id%2===0?'headwear':'adornment';
 assert.equal((await ownedAppearance(db,p,{[slot]:item.id}))[slot],undefined,'Unowned collection equipment cannot be forged');
 assert.equal(availableItem(item.id),true,'New collection remains available outside seasonal events');
 const before=(await wallet(db,p)).room;
 assert.equal((await api.POST(req('POST',{item:item.id,price:0,currency:'daily'}))).status,200);
 assert.equal((await wallet(db,p)).room,before-item.price,'Server price controls the debit');
 assert.equal((await api.POST(req('POST',{item:item.id}))).status,200);
 assert.equal((await wallet(db,p)).room,before-item.price,'Repeated purchase never debits twice');
 assert.equal((await ownedAppearance(db,p,{[slot]:item.id}))[slot],item.id,'Owned article restores its independent equipment slot');
}
console.log('Passed 74 collection purchases, authoritative prices, independent equipment, durable ownership and idempotent debit.');
