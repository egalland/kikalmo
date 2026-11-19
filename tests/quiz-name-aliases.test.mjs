import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';

const bank = JSON.parse(readFileSync('lib/question-bank.json', 'utf8'));
// Exercise the same submit/view path used in a live room, with the actual
// catalogue records for these names and the identically titled film.
const names = new Set(['Hermione Granger','Lara Croft','Indiana Jones','Leia Organa',
  'Frodon Sacquet','Bilbo Sacquet','Anakin Skywalker','Forrest Gump','Vincent van Gogh','Johnny Depp','Sherlock Holmes']);
const rows = bank.filter(row => row.quiz && names.has(row.answer));
const source = readFileSync('lib/game.ts','utf8')
  .replace("import questionBank from './question-catalogue';", 'const questionBank = '+JSON.stringify(rows)+';')
  .replace("import questionClues from './question-clues.json';", 'const questionClues = {};')
  .replace("import clueSources from './question-clue-sources.json';", 'const clueSources = {};');
const js = ts.transpileModule(source, {compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText;
const {QUESTIONS,submit,view,fresh} = await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
function check(row, answer, correct) {
  const index = QUESTIONS.findIndex(entry => entry.quiz.id===row.quiz.id);
  const state = {...fresh(),game:'name-replay',phase:'guess',round:1,deck:[index],started:1000,deadline:21000,
    players:[{id:'viewer',name:'Test',score:0,seen:1000,solved:false,gain:0,tries:0}]};
  const prompt = view(state,'viewer',1000).question.quiz;
  assert.equal(prompt.aliases,undefined,'Accepted variants stay server-side');
  assert.equal(submit(state,'viewer',answer,2500)==='correct',correct,row.quiz.id+' : '+answer);
  assert.equal(state.players[0].score>0,correct);
}
const witch = rows.filter(row=>row.answer==='Hermione Granger'&&row.quiz.type==='write');
assert.ok(witch.some(row=>row.quiz.image)&&witch.some(row=>!row.quiz.image),'Image and text identity prompts exist');
for(const row of witch) {
  for (const name of ['granger',' HERMIONE ','Hermione Granger']) check(row,name,true);
  for (const wrong of ['Gran','Emma Watson','Ron Granger','Harry Potter']) check(row,wrong,false);
}
for (const [category, name, accepted, rejected] of [
  ['characters','Lara Croft','Croft','Tomb Raider'],
  ['characters','Indiana Jones','Jones','Harrison Ford'],
  ['characters','Leia Organa','Organa','Carrie Fisher'],
  ['characters','Sherlock Holmes','Holmes','Watson'],
  ['characters','Frodon Sacquet','Frodon','Sacquet'],
  ['characters','Bilbo Sacquet','Bilbo','Sacquet'],
  ['characters','Anakin Skywalker','Anakin','Skywalker'],
  ['people','Vincent van Gogh','Van Gogh','Vincent'],
  ['cinema','Johnny Depp','Depp','Jack Sparrow'],
  ['cinema','Forrest Gump','Forrest Gump','Gump']
]) {
  const q=rows.find(row=>row.quiz.category===category&&row.quiz.type==='write'&&row.answer===name);
  assert.ok(q,name);check(q,accepted,true);check(q,rejected,false);
}
console.log('Verified named characters and people, private surname acceptance, full titles and ambiguous family names.');
