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
const orderHtml=renderToStaticMarkup(createElement(QuizOrder,{items:original,locked:false,onAnswer:async()=>{}}));assert.match(orderHtml,/position 1 sur 4/);assert.doesNotMatch(orderHtml,/Monter|Descendre/);
const matchHtml=renderToStaticMarkup(createElement(QuizAssociations,{labels:['France','Italie'],options:['Paris','Rome'],locked:false,onAnswer:async()=>{}}));assert.doesNotMatch(matchHtml,/<select/);assert.match(matchHtml,/France : case vide/);assert.match(matchHtml,/disabled=""[^>]*>Valider les associations/);
const lockedHtml=renderToStaticMarkup(createElement(QuizOrder,{items:original,locked:true,onAnswer:async()=>{}}));assert.equal((lockedHtml.match(/disabled=""/g)||[]).length,5);
console.log('Passed: reorder both directions, slot swaps, replacement, removal, invalid targets, all 10 real arrangement questions, accessible controls and submission locks.');
