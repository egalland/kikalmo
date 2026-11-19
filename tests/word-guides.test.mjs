import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';

const source=readFileSync('lib/game.ts','utf8')
 .replace("import questionBank from './question-catalogue';",'const questionBank='+readFileSync('lib/question-bank.json','utf8')+';')
 .replace("import questionClues from './question-clues.json';",'const questionClues='+readFileSync('lib/question-clues.json','utf8')+';')
 .replace("import clueSources from './question-clue-sources.json';",'const clueSources='+readFileSync('lib/question-clue-sources.json','utf8')+';');
const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText;
const {mask,QUESTIONS,ACCESSIBLE_QUESTION_INDEXES,fresh,advance,view,submit}=await import('data:text/javascript;base64,'+Buffer.from(compiled).toString('base64'));

for(const [answer,expected] of [
 ['Cuillère à café','CLLR À CF'],
 ['Mousse au chocolat','MSS AU CHCLT'],
 ['Tarte aux pommes','TRT AUX PMMS'],
 ['Pomme de terre','PMM DE TRR'],
 ['Bœuf bourguignon','BF BRGGNN'],
 ['Œuf à la coque','F À LA CQ'],
 ['L’huile d’olive','L’HL D’LV'],
 ['Arc-en-ciel','RC-EN-CL'],
 ['Eau-de-vie','···-DE-V'],
 ['Oie','···'],
 ['Ouïe','····'],
 ['Final Fantasy VII','FNL FNTS VII'],
 ['Star Wars II','STR WRS II'],
 ['Aujourd’hui','JRD’H'],
 ['Pauline','PLN'],
 ['Il a plu','L · PL'],
 ['  Mousse\t au\n chocolat  ','MSS AU CHCLT'],
])assert.equal(mask(answer),expected,answer);

// Every existing answer keeps every word, apostrophe, hyphen and punctuation mark.
// Test all 12,000 entries, including the legacy pool kept for ongoing games.
let guided=0,accessibleGuided=0;
const allowed=new Set(ACCESSIBLE_QUESTION_INDEXES);
const wordEntries=[...QUESTIONS.entries()].filter(([,entry])=>!entry.quiz);
for(const [index,q] of wordEntries){
 const masked=mask(q.answer);
 assert.equal(masked.split(/\s+/).length,q.answer.trim().split(/\s+/).length,q.answer);
 assert.equal(masked.match(/[\p{L}]+|·+/gu)?.length,q.answer.match(/[\p{L}\p{M}]+/gu)?.length,'Missing word in '+q.answer);
 const punctuation=s=>s.replace(/[\p{L}\p{M}·\s]/gu,'');
 assert.equal(punctuation(masked),punctuation(q.answer),'Lost separator in '+q.answer);
 const connectors=q.answer.match(/\b(?:au|aux|de|du|des|le|la|les|un|une|en|et|ou|dans|sur|sous|par|pour|avec|sans|chez|entre|vers)\b|à/giu)||[];
 if(connectors.length){guided++;if(allowed.has(index))accessibleGuided++;}
}

const now=100000,index=QUESTIONS.findIndex(q=>q.theme==='food'&&q.answer==='Mousse au chocolat');
const player=id=>({id,name:id,score:0,seen:now,solved:false,gain:0,tries:0});
function running(){const s=fresh();s.game='guided-round';s.phase='guess';s.round=1;s.deck=[index];s.started=now;s.deadline=now+25000;s.players=[player('alice'),player('bob')];return s;}
let state=running();
let visible=view(state,'alice',now);
assert.equal(visible.question.masked,'MSS AU CHCLT');assert.deepEqual(visible.question.guides,[1]);assert.equal(visible.question.words,3);
assert.equal(visible.question.answer,undefined);assert.equal(visible.deck,undefined);assert.equal(visible.started,undefined);
assert.equal(view(state,'alice',now+9999).question.clue,undefined);
for(const offset of [10000,14999,24999])assert.ok(view(state,'alice',now+offset).question.clue,'Hint must stay available at '+offset+'ms');
assert.equal(state.deadline-(now+10000),15000);
assert.equal(submit(state,'alice','mousse au chocolat',now+24000),'correct');assert.equal(state.players[0].gain,136,'Late correct answers still earn scaled points');
state.players.forEach(p=>p.seen=now+24999);state=advance(state,now+24999);assert.equal(state.phase,'guess');
state.players.forEach(p=>p.seen=now+25000);state=advance(state,now+25000);assert.equal(state.phase,'reveal');assert.equal(view(state,'bob',now+25000).question.answer,'Mousse au chocolat');
state=running();assert.equal(submit(state,'alice','Mousse au chocolat',now),'correct');assert.equal(state.players[0].gain,1000);
state=running();assert.equal(submit(state,'alice','Mousse au chocolat',now+12500),'correct');assert.equal(state.players[0].gain,550);
// Previously started 20-second rounds keep their existing scoring scale.
state=running();state.deadline=now+20000;assert.equal(submit(state,'alice','Mousse au chocolat',now+10000),'correct');assert.equal(state.players[0].gain,550);
// Daily vowel hints must reveal a hidden vowel, skipping the already-visible article.
assert.equal(mask('La nuit',true),'LA NUT');assert.equal(mask('Eau de vie',true),'E DE V');
console.log(`Passed: ${wordEntries.length} complete answer masks, ${guided} guided entries (${accessibleGuided} in current draws), compound fixtures, vowel-only words, punctuation, safe snapshots, hint at 10s, 25s timeout, late scoring and legacy rounds.`);
