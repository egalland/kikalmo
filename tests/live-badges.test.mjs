import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
const source=stripTypeScriptTypes(readFileSync('lib/player-badges.ts','utf8'));
const {liveMatch,includeLive,roomStats,badgeProgress}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
for(const room of ['general','quiz-general']){
 test(room+' awards the tenth solve before the podium, once',()=>{
  const past={room,game:'old',rank:2,outcomes:Array.from({length:9},(_,i)=>(i+2)+':1').join(',')};
  const state={game:'now',matchRounds:{me:{1:{points:500}},other:{1:{points:0}}}};
  assert.equal(liveMatch(room,state,'other',123),undefined);
  const live=liveMatch(room,state,'me',123);
  const rows=includeLive([past],live);
  const stats=roomStats(rows).get(room);
  assert.equal(stats.correct,10);
  assert.equal(stats.streak,10);
  assert.equal(stats.games,1);
  assert.equal(badgeProgress({[room]:stats.correct}).find(b=>b.id===room).tier,1);
  const archived=[past,{...live,rank:1}];
  assert.equal(includeLive(archived,live).length,2);
  assert.equal(roomStats(archived).get(room).games,2);
 });
}
test('missed and skipped rounds break a streak',()=>{
 const live=liveMatch('general',{game:'g',matchRounds:{me:{1:{points:1},2:{points:0},3:{points:1},5:{points:1}}}},'me',1);
 assert.equal(roomStats([live]).get('general').streak,1);
});
