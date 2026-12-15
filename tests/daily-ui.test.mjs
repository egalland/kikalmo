import assert from 'node:assert/strict';
import ts from 'typescript';
import {readFileSync} from 'node:fs';
import {rankingURI} from './economy-modules.mjs';
const uri=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const compile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
const jsx=uri("export const jsx=(type,props)=>({type,props});export const jsxs=jsx;export const Fragment='fragment';");
let source=compile(readFileSync('app/components/DailyWord.tsx','utf8'))
 .replaceAll('"react/jsx-runtime"',JSON.stringify(jsx))
 .replace(/import \{[^}]+\} from 'react';/,"const useState=v=>globalThis.dailyHooks.state(v),useRef=v=>globalThis.dailyHooks.ref(v),useEffect=(fn,deps)=>globalThis.dailyHooks.effect(fn,deps);")
 .replace("'../../lib/daily-ranking'",JSON.stringify(rankingURI))
 .replace(/import \{[^}]+\} from '\.\/Currency';/,"const CurrencyAmount='currency',CurrencyIcon='currency-icon';")
 .replace(/import \{[^}]+\} from '\.\.\/\.\.\/lib\/themes';/,"const THEMES=[];")
 .replace(/import \{[^}]+\} from 'lucide-react';/, "const X='icon',Check='icon',Trophy='icon';")
 .replace("import ProfilePeek from './ProfilePeek';","const ProfilePeek='profile-link';")
 .replace("import Avatar from './Avatar';","const Avatar='avatar';")
 .replace("import useSiteKeyboard from '../hooks/useSiteKeyboard';","const useSiteKeyboard=()=>({custom:false,mobile:!!globalThis.dailyMobile});")
 .replace(/import MobileKeyboard[^;]+;/,"const MobileKeyboard='keyboard',physicalSiteKey=()=>{},applyKeyboardKey=()=>{};")
 .replace(/import GuessFeedback[^;]+;/,"const GuessFeedback='feedback';")
 .replace(/import \{\s*answerFeedback\s*\}[^;]+;/,"const answerFeedback=()=>({kind:'correct'});");
const {default:Daily,dailyShareText}=await import(uri(source));
const share=dailyShareText({day:'2026-12-15',elapsedMs:10700,rank:4,tries:3,answer:'secret',name:'private',guesses:['spoiler']});
assert.match(share,/🟧🟧🟩/);assert.match(share,/00:11 · 3 essais · N° 4/);
assert.match(share,/https:\/\/kikalmo.fr\/mot-du-jour/);assert.doesNotMatch(share,/secret|private|spoiler/);
const saved={fetch:globalThis.fetch,now:Date.now,setInterval:globalThis.setInterval,clearInterval:globalThis.clearInterval,setTimeout:globalThis.setTimeout,clearTimeout:globalThis.clearTimeout,document:globalThis.document,requestAnimationFrame:globalThis.requestAnimationFrame};
const values=[],deps=[],cleanups=[],effects=[],timers=new Map(),timeouts=new Map(),requests=[];let cursor=0,timerId=0,tree,now=Date.parse('2026-11-03T10:00:00Z'),started=null,solved=null,tries=0,day='2026-11-03';
let publicPodium=[];
const snapshot=()=>({day,page:1,total:Math.max(publicPodium.length,solved?1:0),champion:null,podium:publicPodium,theme:'daily',category:'Poésie',masked:started?'DMN DS L B':undefined,serverNow:now,startedAt:started,solvedAt:solved,elapsedMs:started?(solved??now)-started:0,score:solved?Math.ceil((solved-started)/1000):null,hints:[],tries,errors:0,solved:!!solved,answer:solved?'Demain dès l’aube':undefined,rank:solved?1:undefined,guesses:solved?[{text:'Demain dès l’aube',result:'correct'}]:[],leaders:[]});
const flatten=n=>Array.isArray(n)?n.flatMap(flatten):n&&typeof n==='object'?[n,...flatten(n.props?.children)]:[];
const text=n=>Array.isArray(n)?n.map(text).join(''):n&&typeof n==='object'?text(n.props?.children):String(n??'');
const launch=()=>nodes().find(n=>n.type==='a'&&n.props.href==='/mot-du-jour'&&text(n).includes('Mot du jour'));
const clickLaunch=()=>launch().props.onClick({button:0,preventDefault(){}});
const nodes=()=>flatten(tree),button=needle=>nodes().find(n=>n.type==='button'&&text(n).includes(needle));
try{
 Date.now=()=>now;globalThis.document={hidden:false,addEventListener(){},removeEventListener(){},querySelector(){return null;}};globalThis.requestAnimationFrame=fn=>fn();
 globalThis.setInterval=(fn,ms)=>{const id=++timerId;timers.set(id,{fn,ms});return id;};globalThis.clearInterval=id=>timers.delete(id);
 globalThis.setTimeout=(fn,ms)=>{const id=++timerId;timeouts.set(id,{fn,ms});return id;};globalThis.clearTimeout=id=>timeouts.delete(id);
 globalThis.fetch=async(url,opts)=>{if(opts){const body=JSON.parse(opts.body);requests.push(body);if(body.action==='join')started??=now;else{tries++;solved=now;}}return Response.json(snapshot());};
 globalThis.dailyHooks={state(initial){const i=cursor++;if(!(i in values))values[i]=initial;return[values[i],v=>values[i]=typeof v==='function'?v(values[i]):v];},ref(initial){const i=cursor++;return values[i]??=({current:initial});},effect(fn,next){const i=cursor++;if(!deps[i]||next.some((v,k)=>v!==deps[i][k])){deps[i]=next;effects.push(()=>{cleanups[i]?.();cleanups[i]=fn();});}}};
 const props={profile:{version:1,name:'Test',avatar:{}},onProfile(){}};
 const render=()=>{cursor=0;tree=Daily(props);};
 const settle=async()=>{for(let i=0;i<4;i++){render();while(effects.length)effects.shift()();await new Promise(setImmediate);}render();};
 await settle();assert.equal(requests.length,0,'Loading the lobby does not start the clock');assert.ok(!nodes().some(n=>n.props?.className==='daily-masked'));assert.ok(!text(tree).includes('Poésie'));assert.equal(nodes().filter(n=>n.type?.name==='DailyPodium').length,1);assert.equal(nodes().find(n=>n.type?.name==='DailyPodium').props.compact,true);
 const renderPodium=()=>{const podium=flatten(nodes().find(n=>n.type==='dialog')).find(n=>n.type?.name==='DailyPodium');return podium.type(podium.props);};
 const emptyPodium=nodes().find(n=>n.type?.name==='DailyPodium');
 assert.equal(flatten(emptyPodium.type(emptyPodium.props)).filter(n=>n.type==='li'&&n.props['data-empty']).length,3);
 publicPodium=[
  {rank:1,name:'Première joueuse',profileId:'public-id',avatar:{},tries:1,elapsedMs:12300},
  {rank:2,name:'Deuxième joueur',avatar:{},tries:2,elapsedMs:14300},
 ];
 timers.forEach(t=>{if(t.ms===30000)t.fn();});await settle();
 const homePodium=nodes().find(n=>n.type?.name==='DailyPodium'&&n.props.compact);
 assert.equal(homePodium.props.inline,true);
 assert.ok(!nodes().some(n=>n.type==='dialog'&&flatten(n).includes(homePodium)));
 assert.ok(!nodes().some(n=>n.props?.['aria-label']==='Podium du Mot du jour'));
 assert.equal(flatten(homePodium.type(homePodium.props)).find(n=>n.type==='profile-link').props.query,'?id=public-id');
 assert.equal(requests.length,0);
 globalThis.dailyMobile=true;await settle();
 const podiumDialog=nodes().find(n=>n.type==='dialog'&&n.props['aria-labelledby']==='daily-podium-title');
 const mobilePodium=nodes().find(n=>n.type?.name==='DailyPodium');
 assert.ok(flatten(podiumDialog).includes(mobilePodium)&&!mobilePodium.props.inline,'Mobile keeps the podium on request');
 assert.ok(text(mobilePodium.type(mobilePodium.props)).includes('Première joueuse'));
 let shown=false;
 podiumDialog.props.ref.current={showModal(){shown=true;}};
 nodes().find(n=>n.type==='button'&&n.props['aria-label']==='Podium du Mot du jour').props.onClick();
 assert.ok(shown);
 delete globalThis.dailyMobile;await settle();
 const homeEntries=flatten(homePodium.type(homePodium.props)).filter(n=>n.type==='li');
 assert.equal(homeEntries.length,3);
 assert.ok(text(homeEntries[0]).includes('Première joueuse'));
 assert.ok(text(homeEntries[2]).includes('Place libre'));
 assert.equal(requests.length,0,'The lobby podium does not start the clock');
 clickLaunch();await settle();
 assert.equal(requests.length,1);
 assert.equal(requests[0].action,'join');
 assert.ok(nodes().some(n=>n.type==='dialog'&&n.props['aria-labelledby']==='daily-dialog-title'));
 assert.ok(text(tree).includes('Chrono en cours'));
 assert.ok(text(tree).includes('DMN DS L B'));
 assert.ok(text(tree).includes('00:00'));
 assert.equal(renderPodium().props['aria-label'],'Top 3 du mot du jour');
 const podiumEntries=flatten(renderPodium()).filter(n=>n.type==='li'&&n.props['data-rank']);
 assert.deepEqual(podiumEntries.map(n=>n.props['data-rank']),[1,2,3]);
 assert.deepEqual(podiumEntries.map(n=>flatten(n).find(c=>c.type==='currency')?.props.amount),[5,3,undefined]);
 assert.deepEqual(podiumEntries.map(n=>flatten(n).some(c=>c.type==='avatar')),[true,true,false]);
 assert.ok(text(podiumEntries[0]).includes('00:13'));
 assert.ok(text(podiumEntries[2]).includes('Place libre'));
 publicPodium=[];
 const firstStart=started;now+=15000;timers.forEach(t=>{if(t.ms===1000)t.fn();});render();assert.ok(text(tree).includes('00:15'));
 nodes().find(n=>n.type==='button'&&n.props['aria-label']==='Fermer le défi').props.onClick();await settle();assert.ok(![...timers.values()].some(t=>t.ms===1000),'No display timer runs while closed');
 now+=120000;clickLaunch();await settle();assert.equal(started,firstStart);assert.ok(text(tree).includes('02:15'),'Reopening includes the entire absence');assert.equal(requests.filter(r=>r.action==='join').length,2);
 const ordinaryFetch=globalThis.fetch;let firstAttempt;
 globalThis.fetch=async(url,opts)=>{
  if(opts&&JSON.parse(opts.body).action==='answer'&&!firstAttempt){firstAttempt=JSON.parse(opts.body);throw Error('Connexion perdue');}
  return ordinaryFetch(url,opts);
 };
 nodes().find(n=>n.type==='input'&&n.props.id==='daily-answer').props.onChange({target:{value:'Demain dès l’aube'}});render();nodes().find(n=>n.type==='form'&&n.props.className==='daily-form').props.onSubmit({preventDefault(){}});await settle();
 assert.ok(button('Réessayer'));button('Réessayer').props.onClick();await settle();
 assert.equal(requests.at(-1).requestId,firstAttempt.requestId,'Retry uses the original answer id');
 assert.ok(text(tree).includes('Temps final'));assert.equal(launch().props['aria-label'],'Mot du jour · voir mon résultat');assert.ok(text(tree).includes('score 135'));assert.ok(![...timers.values()].some(t=>t.ms===1000),'A solved clock stops rendering updates');
 const answerRequest=requests.find(r=>r.action==='answer');assert.equal(answerRequest.startedAt,undefined);assert.equal(answerRequest.elapsedMs,undefined);assert.equal(answerRequest.score,undefined);assert.ok(answerRequest.requestId);
 now+=600000;render();assert.ok(text(tree).includes('02:15'),'The final duration stays frozen');
 const joins=requests.filter(r=>r.action==='join').length;values[2]='Une ancienne proposition';day='2026-11-04';started=solved=null;tries=0;now=Date.parse('2026-11-03T23:00:00.100Z');
 assert.equal(timeouts.size,1,'One next-day wakeup is scheduled even after solving');for(const t of [...timeouts.values()])t.fn();await settle();
 assert.equal(values[2],'','A new day clears the previous draft');assert.equal(values[5],1,'Ranking returns to the first page');assert.ok(launch(),'Midnight closes the previous challenge so the next timer starts on deliberate opening');assert.equal(requests.filter(r=>r.action==='join').length,joins);clickLaunch();await settle();assert.equal(requests.filter(r=>r.action==='join').length,joins+1);assert.equal(nodes().find(n=>n.type==='input'&&n.props.id==='daily-answer').props.value,'');
 const normalFetch=globalThis.fetch;let releaseOld;
 globalThis.fetch=async(url,opts)=>{if(opts&&JSON.parse(opts.body).action==='answer'){const old={...snapshot(),solved:true,solvedAt:now,answer:'Ancienne solution',tries:1};return new Promise(resolve=>{releaseOld=()=>resolve(Response.json(old));});}return normalFetch(url,opts);};
 nodes().find(n=>n.type==='input'&&n.props.id==='daily-answer').props.onChange({target:{value:'Ancienne réponse en vol'}});render();nodes().find(n=>n.type==='form'&&n.props.className==='daily-form').props.onSubmit({preventDefault(){}});await settle();
 day='2026-11-05';started=solved=null;tries=0;now=Date.parse('2026-11-04T23:00:00.100Z');for(const t of [...timeouts.values()])t.fn();await settle();releaseOld();await settle();assert.equal(values[0].day,'2026-11-05','A late previous-day POST cannot restore the old challenge');assert.ok(!text(tree).includes('Ancienne solution'));
 console.log('Passed daily UI: lobby does not start/reveal, opening joins, clock ticks, closed display timer stops, reopening includes absence, answer carries no client timing, solved time freezes.');
}finally{cleanups.forEach(fn=>fn?.());globalThis.fetch=saved.fetch;Date.now=saved.now;globalThis.setInterval=saved.setInterval;globalThis.clearInterval=saved.clearInterval;globalThis.setTimeout=saved.setTimeout;globalThis.clearTimeout=saved.clearTimeout;globalThis.document=saved.document;globalThis.requestAnimationFrame=saved.requestAnimationFrame;delete globalThis.dailyHooks;delete globalThis.dailyMobile;}
