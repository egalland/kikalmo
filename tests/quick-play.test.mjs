import {test} from 'node:test';
import assert from 'node:assert/strict';
import {quickRoom} from '../lib/lobby.mjs';
import {DatabaseSync} from 'node:sqlite';
import {economyURI} from './economy-modules.mjs';
const {progressionPriceAdjustment}=await import(economyURI);
test('quick play groups players, skips full rooms and retains stable ties',()=>{
 assert.equal(quickRoom([{id:'general',count:0},{id:'cinema',count:2}]),'cinema');
 assert.equal(quickRoom([{id:'full',count:30},{id:'general',count:0}]),'general');
 assert.equal(quickRoom([{id:'full',count:30}]),null);
 assert.equal(quickRoom([{id:'a',count:2},{id:'b',count:2}]),'a');
 assert.equal(quickRoom([]),null);
});
test('price adjustment credits only actual excess once, preserves gifted items',async()=>{
 const sql=new DatabaseSync(':memory:');sql.exec('CREATE TABLE economy_ledger(id TEXT PRIMARY KEY,player TEXT,currency TEXT,delta INTEGER,item INTEGER,created_at INTEGER)');
 const db={prepare(q){return {bind(...v){return {run(){return sql.prepare(q).run(...v)}}}}}};
 const put=sql.prepare('INSERT INTO economy_ledger VALUES(?,?,?,?,?,0)');
 put.run('purchase:p:92','p','daily',-650,92);put.run('purchase:p:25','p','room',-60,25);put.run('gift:p:91','p','daily',0,91);put.run('purchase:other:92','other','daily',-650,92);
 await progressionPriceAdjustment(db,'p').run();await progressionPriceAdjustment(db,'p').run();
 const rows=sql.prepare("SELECT * FROM economy_ledger WHERE id LIKE 'price-adjustment:%'").all();
 assert.equal(rows.length,1);assert.equal(rows[0].delta,530);assert.equal(rows[0].currency,'daily');assert.equal(rows[0].item,null);
 sql.close();
});
