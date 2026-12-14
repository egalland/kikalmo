import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

let source = ts.transpileModule(readFileSync('app/components/PersonalRecap.tsx', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ES2022, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
}).outputText;
for (const name of ['react/jsx-runtime', 'react', 'lucide-react']) {
  source = source.replaceAll(`'${name}'`, JSON.stringify(import.meta.resolve(name)))
    .replaceAll(`"${name}"`, JSON.stringify(import.meta.resolve(name)));
}
const { default: PersonalRecap } = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
const rounds = [
  { round: 3, prompt: 'PN D’ÉPCS', solution: 'Pain d’épices', solved: true, points: 2, elapsedMs: 2300 },
  { round: 4, prompt: 'CHCLT CHD', solution: 'Chocolat chaud', solved: true, points: 2, elapsedMs: 1250 },
  { round: 5, prompt: 'BRCH', solution: 'Brioche', solved: false, points: 0, elapsedMs: null },
];
const render = (list, mode = 'words', roundAction) =>
  renderToStaticMarkup(createElement(PersonalRecap, { recap: { rounds: list }, mode, roundAction }));

test('best round uses points then time and misses reveal both prompt and solution', () => {
  const html = render(rounds);
  assert.match(html, /<details class="personal-recap personal-recap-compact"><summary><span>2 mots trouvés sur 3/);
  assert.doesNotMatch(html, /<details[^>]* open/);
  assert.match(html, /Meilleur coup · manche 4/);
  assert.match(html, /Chocolat chaud/);
  assert.match(html, /2 points en 1,3 s/);
  assert.match(html, /<summary>1 mot à retrouver/);
  assert.match(html, /BRCH<\/span><strong>.*Brioche<\/strong>/);
  assert.doesNotMatch(html, /Pain d’épices/);
  assert.match(render([{ ...rounds[0], points: 3 }, rounds[1]]), /Meilleur coup · manche 3/);
});

test('history can act on every recorded round, including solved quiz questions', () => {
  const html = render(rounds, 'quiz', round => createElement('button', null, `Signaler la manche ${round}`));
  assert.match(html, /2 bonnes réponses sur 3/);
  assert.doesNotMatch(html, /personal-recap-compact/);
  assert.match(html, /<summary>1 question à revoir/);
  assert.match(html, /<summary>2 manches réussies/);
  for (const round of rounds) assert.equal(html.split(`Signaler la manche ${round.round}`).length, 2);
});

test('empty, all missed and legacy missing time do not invent a best time or phantom rounds', () => {
  assert.match(render([]), /Manches indisponibles/);
  assert.doesNotMatch(render([]), /sur 0|Meilleur coup/);
  assert.doesNotMatch(render([rounds[2]]), /Meilleur coup/);
  const perfect = render([{ ...rounds[0], elapsedMs: null }]);
  assert.match(perfect, /1 mot trouvé sur 1/);
  assert.doesNotMatch(perfect, / à retrouver|2 points en/);
});
