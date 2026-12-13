import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import ts from 'typescript';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
const moduleUrl=source=>'data:text/javascript;base64,'+Buffer.from(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText).toString('base64');
const arrangementUrl=moduleUrl(readFileSync('lib/quiz-arrangement.ts','utf8'));
const {reorderQuizCards,assignQuizCard}=await import(arrangementUrl);
const original=['PlayStation','Game Boy','Nintendo Switch','NES'];
let cards=reorderQuizCards(original,'NES',0);assert.deepEqual(cards,['NES','PlayStation','Game Boy','Nintendo Switch']);assert.deepEqual(original,['PlayStation','Game Boy','Nintendo Switch','NES']);
cards=reorderQuizCards(cards,'Nintendo Switch',1);assert.deepEqual(cards,['NES','Nintendo Switch','PlayStation','Game Boy']);assert.equal(new Set(cards).size,4);
assert.deepEqual(reorderQuizCards(cards,'unknown',1),cards);assert.deepEqual(reorderQuizCards(cards,'NES',9),cards);
let slots=assignQuizCard(['','',''],'Tokyo',2);slots=assignQuizCard(slots,'Paris',0);slots=assignQuizCard(slots,'Rome',1);assert.deepEqual(slots,['Paris','Rome','Tokyo']);
// A placed card swaps with another; replacing from the bank frees the old card.
slots=assignQuizCard(slots,'Paris',2);assert.deepEqual(slots,['Tokyo','Rome','Paris']);slots=assignQuizCard(slots,'Paris','bank');assert.deepEqual(slots,['Tokyo','Rome','']);slots=assignQuizCard(slots,'Paris',0);assert.deepEqual(slots,['Paris','Rome','']);assert.equal(slots.includes('Tokyo'),false);
assert.deepEqual(assignQuizCard(slots,'Rome',1),slots);assert.deepEqual(assignQuizCard(slots,'',1),slots);assert.deepEqual(assignQuizCard(slots,'Paris',-1),slots);
// Exercise the real bank of association and ordering questions, preserving the API format.
const bank=JSON.parse(readFileSync('lib/question-bank.json','utf8'));
for(const {quiz:q} of bank.filter(q=>['order','match'].includes(q.quiz?.type))){
 if(q.type==='order'){let proposed=[...q.items].sort();for(let i=0;i<q.items.length;i++)proposed=reorderQuizCards(proposed,q.items[i],i);assert.deepEqual(JSON.parse(JSON.stringify(proposed)),q.items);}
 else{let proposed=q.pairs.map(()=>'');q.pairs.forEach((pair,index)=>{proposed=assignQuizCard(proposed,pair[1],index);});assert.deepEqual(JSON.parse(JSON.stringify(proposed)),q.pairs.map(pair=>pair[1]));}
}
let component=readFileSync('app/components/QuizManipulation.tsx','utf8').replace("'../../lib/quiz-arrangement'",JSON.stringify(arrangementUrl));
// Resolve only imports of the component under test; no browser or DOM is needed for markup checks.
let js=ts.transpileModule(component,{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
for(const specifier of ['react/jsx-runtime','react'])js=js.replaceAll(JSON.stringify(specifier),JSON.stringify(import.meta.resolve(specifier))).replaceAll("'"+specifier+"'",JSON.stringify(import.meta.resolve(specifier)));
const {QuizOrder,QuizAssociations}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
const orderHtml=renderToStaticMarkup(createElement(QuizOrder,{items:original,locked:false,onAnswer:async()=>{}}));assert.match(orderHtml,/position 1 sur 4/);assert.match(orderHtml,/aria-label="Monter PlayStation" disabled=""|disabled="" aria-label="Monter PlayStation"/);assert.match(orderHtml,/aria-label="Descendre PlayStation"/);
const fiveLabels=['France','Italie','Japon','Portugal','Grèce'];
const fiveOptions=['Lisbonne','Athènes','Tokyo','Paris','Rome'];
const matchHtml=renderToStaticMarkup(createElement(QuizAssociations,{labels:fiveLabels,options:fiveOptions,locked:false,onAnswer:async()=>{}}));
assert.doesNotMatch(matchHtml,/<select/);
assert.match(matchHtml,/France : case vide/);
assert.match(matchHtml,/disabled=""[^>]*>Valider les associations/);
for(const label of [...fiveLabels,...fiveOptions]) assert.ok(matchHtml.includes(label));
const lockedHtml=renderToStaticMarkup(createElement(QuizOrder,{items:original,locked:true,onAnswer:async()=>{}}));assert.equal((lockedHtml.match(/disabled=""/g)||[]).length,13);
console.log('Passed: reorder both directions, slot swaps, replacement, removal, invalid targets, all real arrangement questions, accessible controls and submission locks.');

// Drive the mounted component handlers across renders, including a drop in the gap
// between rows. The answer callback receives the same JSON payload as the room API.
const hookSlots=[];
let hookIndex=0;
globalThis.testOrderHooks={
 useState(initial){
  const slot=hookIndex++;
  if(!(slot in hookSlots))hookSlots[slot]=typeof initial==='function'?initial():initial;
  return [hookSlots[slot],v=>{hookSlots[slot]=typeof v==='function'?v(hookSlots[slot]):v;}];
 },
 useRef(initial){const slot=hookIndex++;return hookSlots[slot]??={current:initial};},
 useEffect(){hookIndex++;},
};
try{
 const hooksUrl='data:text/javascript,'+encodeURIComponent('export const {useState,useRef,useEffect}=globalThis.testOrderHooks;');
 const testJs=js.replace(JSON.stringify(import.meta.resolve('react')),JSON.stringify(hooksUrl));
 const {QuizOrder:Order}=await import('data:text/javascript;base64,'+Buffer.from(testJs).toString('base64'));
 let tree,buttons,sent;
 const nodes=node=>Array.isArray(node)?node.flatMap(nodes):node?.props?[node,...nodes(node.props.children)]:[];
 const render=()=>{
  hookIndex=0;
  tree=Order({items:[...original],locked:false,onAnswer:async value=>{sent=JSON.parse(value);}});
  buttons=nodes(tree).filter(n=>n.type==='button').map(n=>n.props);
 };
 render();
 const list={children:original.map((_,i)=>({getBoundingClientRect:()=>({top:i*50,bottom:i*50+44})})),
  getBoundingClientRect:()=>({top:0,bottom:194,left:0,right:320})};
 tree.props.ref.current={ownerDocument:{elementFromPoint:()=>null},querySelector:()=>list};
 const card=item=>buttons.find(p=>p['aria-label']?.startsWith(item+', position'));
 const submit=()=>buttons.find(p=>p.children==='Valider cet ordre').onClick();
 const pointer=(y,id=1)=>({pointerType:'touch',pointerId:id,isPrimary:true,button:0,clientX:80,clientY:y,
  currentTarget:{setPointerCapture:()=>{}},preventDefault(){}});
 // Move NES from rank 4 to 2. A late cancel from a second contact must not abort it.
 card('NES').onPointerDown(pointer(174));
 card('NES').onPointerMove(pointer(97));
 card('NES').onPointerCancel(pointer(97,2));
 render(); // The timer and incoming snapshots re-render the board during a gesture.
 card('NES').onPointerUp(pointer(96));
 render(); submit();
 assert.deepEqual(sent,['PlayStation','NES','Game Boy','Nintendo Switch']);
 // A tap on the arrow works independently of the drag, immediately after release.
 buttons.find(p=>p['aria-label']==='Monter Nintendo Switch').onClick();
 render(); submit();
 assert.deepEqual(sent,['PlayStation','NES','Nintendo Switch','Game Boy']);
 // A deliberate new tap isn't lost to the previous drag's synthetic click.
 const tap=item=>{
  card(item).onPointerDown(pointer(30));
  card(item).onPointerUp(pointer(30));
  card(item).onClick({detail:1});
  render();
 };
 tap('Game Boy');tap('PlayStation');submit();
 assert.deepEqual(sent,['Game Boy','PlayStation','NES','Nintendo Switch']);
}finally{delete globalThis.testOrderHooks;}
console.log('Passed touch ordering: captured drag, row-gap hit, unrelated pointer cancellation, timer re-render, adjacent arrows, two-tap placement and submitted order.');

// A written answer belongs to the question card for every supported media type.
function componentUrl(file, deps, extraExports = '') {
 let output = ts.transpileModule(readFileSync(file,'utf8') + extraExports, {
  compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX},
 }).outputText;
 for(const [key,url] of Object.entries(deps)) output=output.replaceAll("'"+key+"'",JSON.stringify(url)).replaceAll(JSON.stringify(key),JSON.stringify(url));
 return 'data:text/javascript;base64,'+Buffer.from(output).toString('base64');
}
const reactImports = {'react/jsx-runtime':import.meta.resolve('react/jsx-runtime'),react:import.meta.resolve('react')};
const feedback = componentUrl('app/components/GuessFeedback.tsx', {...reactImports,'lucide-react':import.meta.resolve('lucide-react')});
const questionDeps = {
 ...reactImports,'./GuessFeedback':feedback,'./QuizManipulation':'data:text/javascript;base64,'+Buffer.from(js).toString('base64'),
 '../../lib/quiz-tunes.json':'data:text/javascript,export%20default%20%7B%7D',
 '../../lib/quiz-formats':moduleUrl(readFileSync('lib/quiz-formats.ts','utf8')),
};
const quizUrl = componentUrl('app/components/QuizQuestion.tsx',questionDeps);
const {default:QuizQuestion}=await import(quizUrl);
function renderQuestion(shape, props={}) {
 return renderToStaticMarkup(createElement(QuizQuestion,{
  question:{id:'sample',prompt:'À toi de jouer',...shape},roundKey:'sample',disabled:false,sending:false,sound:false,
  feedback:null,context:()=>null,onAnswer:async()=>{},...props,
 }));
}
for (const type of ['write','emoji','rebus','image','audio','estimate']) {
 const shape={type};
 if(type==='rebus'||type==='image') shape.image='/quiz/some-picture.webp';
 if(type==='audio') shape.audio='/quiz/sample.mp3';
 const markup=renderQuestion(shape);
 assert.equal((markup.match(/<input\b/g)||[]).length,1,type);
 assert.match(markup,/<input[^>]*id="quiz-answer"/,type);
 assert.match(markup,type==='estimate'?/inputMode="decimal"/i:/inputMode="text"/i,type);
 if(shape.image) assert.match(markup,/<img[^>]*src="\/quiz\/some-picture.webp"/);
 if(shape.audio) assert.match(markup,/<audio[^>]*src="\/quiz\/sample.mp3"/);
 assert.doesNotMatch(renderQuestion(shape,{reveal:true,answer:'Correction'}),/<input\b/);
}
const choices = renderQuestion({type:'qcm',audio:'/quiz/sample.mp3',options:['A','B','C','D']});
assert.doesNotMatch(choices,/<input\b/);
assert.equal((choices.match(/aria-pressed="false"/g)||[]).length,4);
assert.match(choices,/<audio\b/);
console.log('Passed question inputs: a single field on every written format, native decimal keyboard, no competing field for QCM, no active form in the correction.');

const poster = {type:'write',poster:true,image:'/quiz/posters/opaque-front.webp',imageAlt:'Deux personnages',
 revealImage:'/quiz/posters/opaque-back.webp',imageCredit:'Atelier du film',sources:['https://example.org/show-title']};
const before = renderQuestion(poster);
assert.match(before,/class="quiz-poster-art"/);assert.ok(before.includes(poster.image));
for (const clue of [poster.revealImage,poster.imageCredit,...poster.sources]) assert.ok(!before.includes(clue));
const unveiled = renderQuestion(poster,{reveal:true,answer:'Un film'});
assert.match(unveiled,/<figure class="quiz-poster-correction">/);
assert.ok(unveiled.includes('href="'+poster.revealImage+'"'));
assert.match(unveiled,/<figcaption>Atelier du film<\/figcaption>/);
assert.ok(unveiled.includes('src="'+poster.revealImage+'"'));assert.ok(!unveiled.includes(poster.image));
const missingOriginal=renderQuestion({...poster,revealImage:undefined},{reveal:true,answer:'Un film'});
assert.ok(missingOriginal.includes('src="'+poster.image+'"'));assert.ok(!missingOriginal.includes('Agrandir l’affiche originale'));
const normalImage=renderQuestion({type:'image',image:'/quiz/plain.webp'},{reveal:true,answer:'Réponse'});
assert.match(normalImage,/quiz-image correction-image/);assert.ok(!normalImage.includes('quiz-poster-correction'));
console.log('Passed poster rounds: only masked art while playing, original and attribution after reveal, fallback and ordinary image display.');

const sourceCard={type:'qcm',poster:true,posterCard:'opaque-824',posterPublisher:'Musée du cinéma',
 sources:['https://example.org/collection.pdf#page=8'],imageAlt:'Deux silhouettes surgissent du brouillard.',imageCredit:'Peinture de l’artiste',options:['Un','Deux','Trois','Quatre']};
const card=renderQuestion(sourceCard);
assert.ok(card.includes('href="/quiz/collections/opaque-824/source"'));
assert.ok(card.includes('src="/quiz/collections/opaque-824/apercu"'));
assert.match(card,/referrerPolicy="no-referrer"/i);
assert.ok(card.includes(sourceCard.posterPublisher));assert.ok(!card.includes(sourceCard.imageCredit));assert.ok(!card.includes(sourceCard.sources[0]));
assert.equal((card.match(/aria-pressed="false"/g)||[]).length,4);
const externalCorrection=renderQuestion(sourceCard,{reveal:true,answer:'Un'});
assert.ok(externalCorrection.includes(sourceCard.imageCredit));assert.ok(externalCorrection.includes(sourceCard.posterPublisher));
assert.ok(externalCorrection.includes('href="/quiz/collections/opaque-824/source"'));
assert.ok(externalCorrection.includes('class="quiz-collection-original" href="'+sourceCard.sources[0]+'"'));

// Trigger the actual image error callback, as when a publisher blocks external
// thumbnails. Players still receive the clue locally and can open the collection.
const fallbackHooks=moduleUrl(`
 export const useState=()=>[globalThis.cardPreviewFailed, state=>{globalThis.cardPreviewFailed=state;}];
 export const useRef=()=>({current:null}); export const useEffect=()=>{};
`);
const fallbackModule=componentUrl('app/components/QuizQuestion.tsx',{...questionDeps,react:fallbackHooks},'\nexport {CollectionPoster};');
const {CollectionPoster}=await import(fallbackModule);
try {
 const initialCard=CollectionPoster({q:sourceCard});
 const initialImage=initialCard.props.children[0].props.children[0];assert.equal(initialImage.type,'img');
 initialImage.props.onError();
 const offline=renderToStaticMarkup(CollectionPoster({q:sourceCard}));
 assert.ok(offline.includes(sourceCard.imageAlt));assert.ok(offline.includes('Aperçu indisponible'));
 assert.ok(offline.includes('href="/quiz/collections/opaque-824/source"'));assert.ok(!offline.includes('<img'));
} finally {delete globalThis.cardPreviewFailed;}
console.log('Passed playable external poster cards and accessible local fallback after an image error.');

const seasonal=JSON.parse(readFileSync('lib/christmas-illustrations.json','utf8')).Sapin;
for(const shape of [{type:'qcm',options:['A','B','C','D']},{type:'audio',tune:'tune'},poster]){
 const shown=renderQuestion(shape,{art:seasonal,reveal:true,answer:'Sapin'});
 assert.match(shown,/Wikipédia · source et crédits/);
 assert.ok(shown.includes(seasonal.url)&&shown.includes(seasonal.page));
 assert.equal((shown.match(/<img\b/g)||[]).length,1);
 const backup=renderQuestion(shape,{art:{url:seasonal.fallback},reveal:true,answer:'Sapin'});
 assert.ok(backup.includes(seasonal.fallback)&&!backup.includes(seasonal.page));
 if(!shape.tune)assert.ok(!renderQuestion(shape,{art:seasonal}).includes(seasonal.url));
}
