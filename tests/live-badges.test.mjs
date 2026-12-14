import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire,stripTypeScriptTypes} from 'node:module';
import {renderToStaticMarkup as render} from 'react-dom/server';
import ts from 'typescript';
const source=stripTypeScriptTypes(readFileSync('lib/player-badges.ts','utf8'));
const badges=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const {liveMatch,includeLive,roomStats,badgeProgress,answerBadgeId}=badges;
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
   const tree=exports.default({room:'general',theme:'cinema',round:1,game:'current',showProgress:true,solved:false,podium:false,...props});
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
 assert.equal(ui.draw(solved),'');
 await ui.reply(1,[{id:'cinema',value:10,tier:1}]);
 assert.match(ui.draw(solved),/Cinéma.*\+1.*10 \/ 10.*Bronze atteint/);
 assert.equal(ui.requests.length,2);
 assert.equal(ui.draw({round:4,showProgress:false}),'');
 assert.equal(ui.draw({game:'next'}),'');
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
