import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {test} from 'node:test';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import ts from 'typescript';
import * as origins from '../lib/profile-transfer.ts';

const require = createRequire(import.meta.url);
const source = ts.transpileModule(readFileSync('app/components/LegacyProfileNotice.tsx','utf8'), {
  compilerOptions: {module:ts.ModuleKind.CommonJS, jsx:ts.JsxEmit.ReactJSX, target:ts.ScriptTarget.ES2022},
}).outputText;

function render(origin) {
  const exports = {};
  const imports = name => {
    if (name === '../../lib/profile-transfer') return origins;
    if (name === 'react' && origin) return {useSyncExternalStore: (_, read) => read()};
    return require(name);
  };
  new Function('require','exports','window',source)(imports,exports,origin ? {location:{origin}} : undefined);
  return renderToStaticMarkup(createElement(exports.default));
}

test('only the original lobby offers a direct, same-tab link to profile recovery', () => {
  const html = render('https://kikalmo.emmanuel-galland117.chatgpt.site');
  assert.match(html,/Récupérer mon profil/);
  assert.match(html,/sans saisir de clé/);
  assert.match(html,/<a href="https:\/\/kikalmo\.fr\/transfert">/);
  assert.doesNotMatch(html,/target=|KK1_/);
});

test('the shared server render, new domain and previews do not show the old-address notice', () => {
  for (const origin of [undefined,'https://kikalmo.fr','https://www.kikalmo.fr','http://localhost:3000']) {
    assert.equal(render(origin),'');
  }
});
