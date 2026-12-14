import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BADGES,QUIZ_BADGES,ROOM_BADGES,TIERS,badgeProgress,badgeReward} from '../lib/player-badges.ts';
import {QUIZ_THEMES} from '../lib/themes.ts';

test('un écusson par salon de quiz, distinct des salons de mots',()=>{
 assert.deepEqual(QUIZ_BADGES.map(b=>b.id),QUIZ_THEMES.map(theme=>theme.id));
 assert.equal(new Set(BADGES.map(b=>b.id)).size,BADGES.length);
 for(const {id} of QUIZ_BADGES){
  const value=id.startsWith('quiz-general')?600:300;
  const earned=badgeProgress({[id]:value}).filter(b=>b.tier);
  assert.deepEqual(earned,[{id,tier:5,value}]);
 }
});

test('Diamant s’ajoute aux quatre paliers sans changer les crédits existants',()=>{
 assert.deepEqual(TIERS,['Bronze','Argent','Or','Platine','Diamant']);
 for(const badge of BADGES){
  const rewards=badge.levels.map((_,i)=>badgeReward(badge,i+1).amount);
  if(badge.category==='Événements'&&!['noel','quiz-noel','collection-noel','vestiaire-noel'].includes(badge.id)){
   assert.deepEqual(rewards,badge.id==='avent'?[15,35,70,120]:[25]);
   continue;
  }
  if(badge.id==='oeuf-365'||badge.id==='collection-noel'||badge.id==='collection-ecussons') continue;
  assert.equal(badge.levels.length,5);
  const last=badge.levels[4];
  const tier=value=>badgeProgress({[badge.id]:value}).find(row=>row.id===badge.id).tier;
  assert.equal(tier(last-1),4);
  assert.equal(tier(last),5);
  assert.deepEqual(rewards,badge.category!=='Mot du jour'?[20,50,100,200,400]:[5,10,20,40,80]);
 }
});

test('Les anciens doublons du Mot du jour ne contribuent plus à la collection, les paliers acquis restent débloqués',()=>{
 assert.deepEqual(BADGES.filter(b=>b.category==='Mot du jour').map(b=>b.id),
  ['rendez-vous','chaque-jour','podium','premiere-marche','oeuf-365']);
 const history=new Map([['saisons-des-mots',1],['sans-manquer',3],['semaines',2]]);
 const collection=()=>badgeProgress({'rendez-vous':150,'chaque-jour':60},history).find(b=>b.id==='collection-ecussons');
 assert.deepEqual(collection(),{id:'collection-ecussons',value:2,tier:0});
 history.set('collection-ecussons',1);
 assert.deepEqual(collection(),{id:'collection-ecussons',value:3,tier:1});
});

test('Tour des salons exige cinq bonnes réponses dans chacun des treize salons',()=>{
 const values=Object.fromEntries(ROOM_BADGES.map(room=>[room.id,500]));
 const tour=(salons,cinema)=>badgeProgress({...values,salons,cinema}).find(b=>b.id==='salons');
 assert.equal(tour(12,0).tier,3);
 assert.deepEqual(tour(13,4),{id:'salons',value:64,tier:4});
 assert.deepEqual(tour(13,5),{id:'salons',value:65,tier:5});
});

test('l’œuf fait l’objet d’un seul palier au 365e mot du jour',()=>{
 const badge=BADGES.find(item=>item.id==='oeuf-365');
 const progress=total=>badgeProgress({'oeuf-365':total}).find(item=>item.id===badge.id);
 assert.equal(progress(364).tier,0);
 assert.equal(progress(365).tier,1);
 assert.equal(progress(730).tier,1);
 assert.deepEqual(badgeReward(badge,1),{currency:'daily',amount:80});
 assert.equal(badgeReward(badge,2).amount,0);
});

test('La collection de Noël compte les écussons distincts et ne remplit pas le Tour des salons',()=>{
 const get=(values,id)=>badgeProgress(values).find(item=>item.id===id);
 const values={noel:100,'quiz-noel':65,avent:24,salons:12};
 assert.equal(get(values,'collection-noel').tier,3);
 assert.equal(get({noel:100,'quiz-noel':4,avent:0},'collection-noel').value,1);
 assert.equal(get({noel:4,'quiz-noel':4,avent:0},'collection-noel').tier,0);
 assert.equal(get(values,'noel').tier,5);
 assert.equal(get(values,'quiz-noel').tier,4);
 assert.equal(get(values,'salons').value,12);
});

test('Quatre écussons de Noël dès le Bronze donnent le Diamant, trois donnent l’Or',()=>{
 const id='collection-noel',badge=BADGES.find(b=>b.id===id);
 const sources={noel:5,'quiz-noel':5,avent:1,'vestiaire-noel':1};
 const collection=(values,credited)=>badgeProgress(values,credited).find(b=>b.id===id);
 for(const source of Object.keys(sources)){
  assert.deepEqual(collection({...sources,[source]:0}),{id,value:3,tier:3});
 }
 const diamond={id,value:4,tier:5};
 assert.deepEqual(collection(sources),diamond);
 assert.deepEqual(badgeReward(badge,5),{currency:'room',amount:400});
 // Les anciens reçus restent valables même si les parties sources ont expiré.
 assert.deepEqual(collection({},new Map([[id,4]])),diamond);
 assert.deepEqual(collection({},new Map([[id,5]])),diamond);
});

test('La collection globale inclut les écussons de Noël et se compte dès le Bronze',()=>{
 const values={noel:100,'quiz-noel':100,avent:24,'vestiaire-noel':9};
 const entries=badgeProgress(values);
 assert.deepEqual(entries.find(b=>b.id==='collection-noel'),{id:'collection-noel',value:4,tier:5});
 assert.deepEqual(entries.find(b=>b.id==='collection-ecussons'),{id:'collection-ecussons',value:6,tier:1});
 const credited=new Map([['vestiaire-noel',3],['collection-ecussons',1],['alpha',1]]);
 const restored=badgeProgress({noel:5,'quiz-noel':5},credited);
 assert.deepEqual(restored.find(b=>b.id==='collection-noel'),{id:'collection-noel',value:3,tier:3});
 assert.deepEqual(restored.find(b=>b.id==='collection-ecussons'),{id:'collection-ecussons',value:6,tier:1});
 assert.deepEqual(badgeProgress({habitue:5,'collection-ecussons':999}).find(b=>b.id==='collection-ecussons'),{id:'collection-ecussons',value:1,tier:0});
});

test('Collectionneur suit le total du profil sans provoquer son propre déblocage',()=>{
 const pool=BADGES.filter(b=>!['Événements','Collection'].includes(b.category));
 for(const [others,expectedTier] of [[0,0],[4,0],[5,1],[8,1],[9,2],[18,2],[19,3],[28,3],[29,4],[38,4],[39,5],[40,5]]){
  const values=Object.fromEntries(pool.slice(0,others).map(b=>[b.id,b.levels[0]]));
  const all=badgeProgress(values);
  const collection=all.find(b=>b.id==='collection-ecussons');
  assert.equal(collection.tier,expectedTier);
  const distinct=others+Number(expectedTier>0);
  assert.equal(all.filter(b=>b.tier>0).length,distinct);
  assert.equal(collection.value,distinct+Number(expectedTier===5));
  const history=new Map(all.map(b=>[b.id,b.tier]));
  assert.deepEqual(badgeProgress(values,history),all);
 }
});

test('QUIZKALMO conserve les salons et leurs identifiants de récompense',()=>{
 const category=BADGES.filter(b=>b.category==='QUIZKALMO');
 assert.deepEqual(category.map(b=>b.id),['quiz','sans-faute',...QUIZ_THEMES.map(room=>room.id)]);
 assert.ok(QUIZ_BADGES.every(b=>b.title.startsWith('QUIZKALMO · ')));
});
