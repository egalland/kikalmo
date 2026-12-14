import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {dailyBankURI,rankingURI} from './economy-modules.mjs';

const moduleURL=source=>'data:text/javascript;base64,'+Buffer.from(ts.transpileModule(source,{
  compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}
}).outputText).toString('base64');
// Use the game's actual masking rules without loading any room questions.
const gameURL=moduleURL(readFileSync('lib/game.ts','utf8')
  .replace("import questionBank from './question-catalogue';",'const questionBank=[];')
  .replace("import questionClues from './question-clues.json';",'const questionClues={};')
  .replace("import clueSources from './question-clue-sources.json';",'const clueSources={};'));
const {pastChallenges}=await import(moduleURL(readFileSync('lib/daily-archive.ts','utf8')
  .replace("import 'server-only';",'')
  .replace("'./daily-ranking'",JSON.stringify(rankingURI))
  .replace("'./daily-bank'",JSON.stringify(dailyBankURI))
  .replace("'./game'",JSON.stringify(gameURL))));
const {mask}=await import(gameURL);
const {DAILY_QUESTIONS:bank,CHRISTMAS_QUESTIONS:christmas}=await import(dailyBankURI);

function fixture(t,rows) {
  const sql=new DatabaseSync(':memory:');
  t.after(()=>sql.close());
  sql.exec('CREATE TABLE daily_challenges(day TEXT PRIMARY KEY,question TEXT NOT NULL)');
  const insert=sql.prepare('INSERT INTO daily_challenges VALUES(?,?)');
  for(const [day,q] of rows)insert.run(day,typeof q==='string'?q:JSON.stringify(q));
  sql.exec('PRAGMA query_only=ON');
  return {prepare(query){
    assert.match(query,/^\s*SELECT\b/i);
    return {bind(...args){return {all(){return {results:sql.prepare(query).all(...args)};}};}};
  }};
}

test('the archive rolls over at Paris midnight, including summer and winter',async t=>{
  for(const [today,tomorrow,midnight] of [
    ['2026-03-29','2026-03-30','2026-03-29T22:00:00Z'],
    ['2026-10-25','2026-10-26','2026-10-25T23:00:00Z']
  ]) {
    const db=fixture(t,[[today,bank[0]],[tomorrow,bank[1]],['2026-12-30',bank[2]]]);
    const now=Date.parse(midnight);
    assert.deepEqual(await pastChallenges(db,now-1),[]);
    assert.deepEqual(await pastChallenges(db,now),[{
      day:today,category:'Poésie',answer:bank[0].answer,prompt:mask(bank[0].answer),
      attribution:bank[0].attribution,source:bank[0].wiki
    }]);
  }
});

test('only the most recent eligible occurrence is shown, never an active answer or alias',async t=>{
  const db=fixture(t,[
    ['2026-11-15',{answer:bank[0].answer.toUpperCase().replaceAll('È','E'),aliases:[bank[1].answer]}],
    ['2026-11-14',bank[0]],['2026-11-13',bank[1]],
    ['2026-11-12',bank[2]],['2026-11-11',bank[2]],
    ['2026-11-10',{...bank[3],aliases:[bank[1].answer]}],
    ['2026-11-09','{'],['2026-11-08',bank.find(q=>q.category==='Cinéma')],
    ['2026-11-07',christmas[24]],['2026-11-06',{...bank[4],wiki:'javascript:alert(1)'}],
    ['2026-11-05',{...bank[0],answer:'Un texte inconnu'}],['2026-02-31',bank[5]],
    ['2025-11-15',bank[6]],['2025-11-14',bank[7]]
  ]);
  const result=await pastChallenges(db,Date.parse('2026-11-15T08:00:00Z'));
  assert.deepEqual(result.map(q=>q.day),['2026-11-12','2026-11-06','2025-11-15']);
  assert.ok(!result[1].source);
});

test('no challenge is created for the archive, including a preview without D1',async t=>{
  const now=Date.parse('2026-11-15T08:00:00Z');
  assert.deepEqual(await pastChallenges(undefined,now),[]);
  assert.deepEqual(await pastChallenges({prepare(){throw new Error('no such table');}},now),[]);
  assert.deepEqual(await pastChallenges(fixture(t,[['2026-11-14',bank[0]]]),now),[]);
  assert.deepEqual(await pastChallenges(fixture(t,[['2026-11-15','{'],['2026-11-14',bank[0]]]),now),[]);
  // The Advent calendar has a known answer before anyone opens the game.
  const db=fixture(t,[['2026-12-02',christmas[1]],['2026-12-01',christmas[0]],['2025-12-03',christmas[2]]]);
  const result=await pastChallenges(db,Date.parse('2026-12-03T08:00:00Z'));
  assert.deepEqual(result.map(q=>q.answer),[christmas[1].answer,christmas[0].answer]);
});
