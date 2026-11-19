import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';

const cards=JSON.parse(readFileSync('data/quiz-ghana-poster-sources.json','utf8'));
assert.ok(cards.length);
assert.equal(new Set(cards.map(card=>card.key)).size,cards.length);
const input=readFileSync('app/quiz/collections/[key]/[target]/route.ts','utf8').replace(
  "import sources from '../../../../../data/quiz-ghana-poster-sources.json';", 'const sources='+JSON.stringify(cards)+';');
const js=ts.transpileModule(input,{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText;
const {GET}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
const request=new Request('https://example.org/quiz/collections/test/source?url=https://wrong.example');
const route=(key,target)=>GET(request,{params:Promise.resolve({key,target})});
for (const card of cards) {
  assert.ok(card.key && card.publisher, 'Each image must display its publisher');
  for(const [target,address] of [['apercu',card.imageUrl],['source',card.href]]){
    const result=await route(card.key,target);
    assert.equal(result.status,302);
    assert.equal(result.headers.get('location'),new URL(address).href);
    assert.equal(result.headers.get('referrer-policy'),'no-referrer');
    assert.equal(await result.text(),'');
  }
}
for(const [key,target] of [['unknown','source'],[cards[0].key,'unlisted'],['https://wrong.example','apercu']]){
  const result=await route(key,target);assert.equal(result.status,404);assert.equal(result.headers.get('location'),null);
}
console.log('Collection cards redirect only to their recorded first-party image or page.');
