import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire,stripTypeScriptTypes} from 'node:module';
import {renderToStaticMarkup as render} from 'react-dom/server';
import ts from 'typescript';
const source=stripTypeScriptTypes(readFileSync('lib/player-badges.ts','utf8'));
const badges=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const {liveMatch,includeLive,roomStats,badgeProgress,answerBadgeId}=badges;
const mixedRooms=['general','quiz-general','quiz-general-qcm','quiz-general-rebus'];
for(const room of mixedRooms){
 test(room+' débloque le Bronze à la vingtième bonne réponse en direct, une seule fois',()=>{
  const solved=Array.from({length:10},(_,i)=>(i+1)+':1');
  const past=[
   {room,game:'first',rank:2,outcomes:solved.slice(1).join(',')},
   {room,game:'second',rank:1,outcomes:solved.join(',')},
  ];
  const state={game:'now',matchRounds:{me:{1:{points:500}},other:{1:{points:0}}}};
  assert.equal(liveMatch(room,state,'other',123),undefined);
  const live=liveMatch(room,state,'me',123);
  const rows=includeLive(past,live);
  const stats=roomStats(rows).get(room);
  assert.equal(stats.correct,20);
  assert.equal(stats.streak,20);
  assert.equal(stats.games,2);
  assert.equal(badgeProgress({[room]:stats.correct}).find(b=>b.id===room).tier,1);
  const archived=[...past,{...live,rank:1}];
  const final=roomStats(includeLive(archived,live)).get(room);
  assert.equal(final.games,3);
  assert.equal(final.correct,20);
 });
}

test('Les jauges des salons généraux, thématiques et de Noël appliquent leurs propres paliers',()=>{
 for(const {id} of [...badges.ROOM_BADGES,...badges.QUIZ_BADGES,...badges.CHRISTMAS_BADGES]){
  const levels=mixedRooms.includes(id)?[20,60,150,300,600]
   :['noel','quiz-noel'].includes(id)?[5,15,35,65,100]:[10,30,75,150,300];
  const at=value=>badgeProgress({[id]:value}).find(b=>b.id===id);
  for(const [index,target] of levels.entries()){
   const before=at(target-1),reached=at(target);
   assert.equal(before.tier,index,id);
   assert.equal(badges.roomBadgeMeter(before).target,target,id);
   assert.equal(reached.tier,index+1,id);
   assert.equal(badges.roomBadgeMeter(reached,true).reached,true,id);
  }
 }
});

test('missed and skipped rounds break a streak',()=>{
 const live=liveMatch('general',{game:'g',matchRounds:{me:{1:{points:1},2:{points:0},3:{points:1},5:{points:1}}}},'me',1);
 assert.equal(roomStats([live]).get('general').streak,1);
});

test('Le thème de la réponse suit les mêmes règles que le compteur du profil',()=>{
 assert.equal(answerBadgeId('general','cinema'),'cinema');
 assert.equal(answerBadgeId('general','quiz-cinema'),'general');
 assert.equal(answerBadgeId('general','inconnu'),'general');
 assert.equal(answerBadgeId('quiz-general-rebus','quiz-general'),'quiz-general-rebus');
 assert.equal(answerBadgeId('quiz-general-qcm','quiz-noel'),'quiz-noel');
 assert.equal(answerBadgeId('quiz-animals','quiz-music'),'quiz-animals');
});

// Render the real client with a controlled network and independent hook state per test.
function gameClient(){
 const require=createRequire(import.meta.url);
 const slots=[],requests=[],effects=[];
 let cursor=0;
 const hooks={
  useState(initial){
   const i=cursor++;
   if(!(i in slots))slots[i]=initial;
   return [slots[i],v=>{slots[i]=typeof v==='function'?v(slots[i]):v;}];
  },
  useRef(value){return slots[cursor++]??={current:value};},
  useEffect(effect,deps){
   const i=cursor++;
   if(slots[i]?.every((v,k)=>Object.is(v,deps[k])))return;
   slots[i]=deps;
   effects.push(effect);
  },
 };
 const services={'../../lib/player-badges':badges,'../../lib/themes':require('../lib/themes.ts'),react:hooks};
 const filename='app/components/LiveBadges.tsx';
 const {outputText}=ts.transpileModule(readFileSync(filename,'utf8'),{fileName:filename,compilerOptions:{
  module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022,
 }});
 const exports={};
 const fetch=(_url,{body})=>new Promise(resolve=>requests.push({...JSON.parse(body),resolve}));
 new Function('exports','require','fetch',outputText)(exports,name=>services[name]??require(name),fetch);
 return {
  requests,
  async reply(i,badges){
   const {round,resolve}=requests[i];
   resolve(Response.json({awards:[],view:null,progress:{round,badges}}));
   await new Promise(resolve=>setImmediate(resolve));
  },
  draw(props){
   cursor=0;
   const tree=exports.default({room:'general',theme:'cinema',round:1,game:'current',showProgress:true,solved:false,podium:false,answered:true,...props});
   effects.splice(0).forEach(effect=>effect());
   return render(tree);
  },
 };
}

test('Une seule lecture pour les erreurs, puis actualisation à la bonne réponse sans attendre de récompense',async()=>{
 const ui=gameClient();
 assert.equal(ui.draw({showProgress:false}),'');
 assert.equal(ui.requests.length,0);
 ui.draw({});
 await ui.reply(0,[{id:'cinema',value:9,tier:0},{id:'noel',value:2,tier:0}]);
 assert.match(ui.draw({}),/Cinéma.*9 \/ 10.*Vers Bronze/);
 const missed=ui.draw({round:2,theme:'noel'});
 assert.match(missed,/Noël.*2 \/ 5/);
 assert.doesNotMatch(missed,/\+1/);
 assert.equal(ui.requests.length,1);
 const solved={round:3,solved:true};
 assert.doesNotMatch(ui.draw(solved),/\+1 XP/);
 await ui.reply(1,[{id:'cinema',value:10,tier:1}]);
 assert.match(ui.draw(solved),/Cinéma.*\+1.*10 \/ 10.*Bronze atteint/);
 assert.equal(ui.requests.length,2);
 assert.equal(ui.draw({round:4,showProgress:false}),'');
 assert.doesNotMatch(ui.draw({game:'next',answered:false}),/progressbar|\+1 XP/);
});

test('Les retours tardifs et le dernier palier ne provoquent pas de faux gains',async()=>{
 const ui=gameClient();
 ui.draw({solved:true});
 const latest={round:2,solved:true};
 ui.draw(latest);
 await ui.reply(1,[{id:'cinema',value:301,tier:5}]);
 await ui.reply(0,[{id:'cinema',value:300,tier:5}]);
 const html=ui.draw(latest);
 assert.match(html,/Diamant/);
 assert.doesNotMatch(html,/\+1|301 \/ 300|atteint/);
 assert.equal(ui.draw({...latest,showProgress:false}),'');
});

test('Deux jauges stables dès la question, puis un seul +1 XP par écusson après confirmation',async()=>{
 const ui=gameClient();
 const initialProgress=[{id:'general',value:59,tier:1},{id:'cinema',value:9,tier:0},{id:'music',value:2,tier:0}];
 const question={initialProgress,answered:false};
 const first=ui.draw(question);
 assert.match(first,/Généraliste.*59 \/ 60.*Vers Argent.*Cinéma.*9 \/ 10.*Vers Bronze/);
 assert.equal(first.match(/role="progressbar"/g)?.length,2);
 assert.doesNotMatch(first,/\+1 XP/);
 assert.equal(ui.requests.length,0);
 const solved={...question,solved:true,answered:true};
 assert.equal(ui.draw(solved),first);
 assert.equal(ui.requests.length,1);
 await ui.reply(0,[{id:'general',value:60,tier:2},{id:'cinema',value:10,tier:1},{id:'music',value:2,tier:0}]);
 const after=ui.draw(solved);
 assert.equal(after.match(/\+1 XP/g)?.length,2);
 assert.equal(after.match(/data-gain="true"/g)?.length,2);
 assert.match(after,/Généraliste.*60 \/ 60.*Argent atteint.*Cinéma.*10 \/ 10.*Bronze atteint/);
 assert.equal(ui.draw(solved),after);
 const next=ui.draw({...question,round:2,theme:'music'});
 assert.match(next,/Généraliste.*60 \/ 150.*Vers Or.*Musique.*2 \/ 10/);
 assert.doesNotMatch(next,/Cinéma|\+1 XP/);
 assert.equal(ui.draw({...question,round:2,theme:'music',answered:true}),next);
 assert.equal(ui.requests.length,1);
});

for(const room of ['quiz-general','quiz-general-qcm','quiz-general-rebus']){
 test(room+' affiche uniquement le salon et le thème de la manche',async()=>{
  const ui=gameClient();
  const question={room,theme:'quiz-noel',solved:true};
  ui.draw(question);
  await ui.reply(0,[{id:room,value:4,tier:0},{id:'quiz-noel',value:5,tier:1},{id:'quiz-cinema',value:9,tier:0}]);
  const html=ui.draw(question);
  assert.match(html,/Général.*4 \/ 20.*Noël.*5 \/ 5.*Bronze atteint/);
  assert.equal(html.match(/\+1 XP/g)?.length,2);
  assert.doesNotMatch(html,/Cinéma/);
  const generic=ui.draw({...question,round:2,solved:false,theme:'quiz-general'});
  assert.equal(generic.match(/role="progressbar"/g)?.length,1);
  assert.doesNotMatch(generic,/Noël|\+1 XP/);
  assert.equal(ui.requests.length,1);
 });
}

test('Un salon dédié, un seul gain. Les succès restent vérifiés même hors affichage des jauges.',async()=>{
 const ui=gameClient();
 const question={room:'cinema',theme:'cinema',solved:true};
 ui.draw(question);
 await ui.reply(0,[{id:'cinema',value:300,tier:5}]);
 const html=ui.draw(question);
 assert.equal(html.match(/\+1 XP/g)?.length,1);
 assert.match(html,/300 \/ 300.*Diamant atteint/);
 assert.doesNotMatch(html,/Généraliste/);
 assert.equal(ui.draw({...question,showProgress:false,round:2}),'');
 assert.equal(ui.requests.length,2);
 assert.equal(ui.requests[1].round,undefined);
});
