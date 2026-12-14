import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {runInNewContext} from 'node:vm';
import * as jsx from 'react/jsx-runtime';
import ts from 'typescript';

const compile = fileName => ts.transpileModule(readFileSync(fileName, 'utf8'), {
  fileName, compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX},
}).outputText;
const colors = {};
runInNewContext(compile('lib/color-mode.ts'), {exports: colors});
const ui = compile('app/components/ColorMode.tsx');
const {colorModeBoot, colorModeKey} = colors;

// Run the actual pre-paint script and provider against the same device, without a DOM.
function device({dark = false, saved = null, blocked = false} = {}) {
  const media = Object.assign(new EventTarget(), {matches: dark});
  const matchMedia = query => {
    assert.equal(query, '(prefers-color-scheme: dark)');
    return media;
  };
  const window = Object.assign(new EventTarget(), {matchMedia});
  const dataset = {};
  const data = new Map([[colorModeKey, saved]]);
  const localStorage = blocked ? undefined : {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key),
  };
  const env = {window, matchMedia, localStorage, document: {documentElement: {dataset}}};
  runInNewContext(colorModeBoot, env);
  const initial = dataset.theme;

  const state = [], deps = [], effects = [];
  let cursor, context;
  const react = {
    createContext: () => ({Provider: 'provider'}),
    useContext: () => context,
    useState(value) {
      const i = cursor++;
      if (!(i in state)) state[i] = value;
      return [state[i], next => {state[i] = next;}];
    },
    useEffect(fn, next) {
      const i = cursor++;
      if (!deps[i] || next.some((v, k) => v !== deps[i][k])) effects.push(fn);
      deps[i] = next;
    },
  };
  const modules = {react, 'react/jsx-runtime': jsx, 'lucide-react': {}, '../../lib/color-mode': colors};
  const components = {};
  runInNewContext(ui, {...env, exports: components, require: name => modules[name]});
  const render = () => {
    cursor = 0;
    context = components.ColorModeProvider({}).props.value;
    for (const effect of effects.splice(0)) effect();
  };
  render();
  render(); // Apply the stored choice and OS preference read on mount.
  const toggle = () => components.ColorModeSwitch().props;
  const choices = () => components.ColorModeSettings().props.children[1].props.children;
  return {
    initial,
    get saved() { return data.get(colorModeKey); },
    check(mode, theme) {
      assert.equal(context.mode, mode);
      assert.equal(dataset.theme, theme);
      assert.equal(choices().find(b => b.props['aria-pressed']).key, mode);
      assert.equal(toggle().role, 'switch');
      assert.equal(toggle()['aria-checked'], theme === 'dark');
    },
    system(dark) { media.matches = dark; media.dispatchEvent(new Event('change')); render(); },
    otherTab(value) {
      data.set(colorModeKey, value);
      window.dispatchEvent(Object.assign(new Event('storage'), {key: colorModeKey}));
      render();
    },
    switch() { toggle().onClick({stopPropagation() {}}); render(); },
    settings(mode) {
      choices().find(button => button.key === mode).props.onClick();
      render();
    },
  };
}

test('first paint and hydration agree for manual, system and invalid choices', () => {
  for (const dark of [true, false]) {
    for (const saved of ['light', 'dark', null, 'invalid']) {
      const mode = ['light', 'dark'].includes(saved) ? saved : 'system';
      const theme = mode === 'system' ? (dark ? 'dark' : 'light') : mode;
      const d = device({dark, saved});
      assert.equal(d.initial, theme);
      d.check(mode, theme);
    }
  }
});

test('the switch overrides either OS setting until System is selected again', () => {
  const d = device();
  d.system(true);
  d.check('system', 'dark');
  d.switch();
  d.check('light', 'light');
  assert.equal(d.saved, 'light');
  device({dark: true, saved: d.saved}).check('light', 'light');
  d.system(false);
  d.check('light', 'light');
  d.switch();
  d.check('dark', 'dark');
  assert.equal(d.saved, 'dark');
  device({dark: false, saved: d.saved}).check('dark', 'dark');
  d.system(true);
  d.system(false);
  d.check('dark', 'dark');
  d.settings('system');
  assert.equal(d.saved, undefined);
  d.check('system', 'light');
  d.system(true);
  d.check('system', 'dark');
  d.otherTab('light');
  d.check('light', 'light');
  d.otherTab(null);
  d.check('system', 'dark');
});

test('blocked storage keeps the in-page choice and system fallback usable', () => {
  const d = device({dark: true, blocked: true});
  assert.equal(d.initial, 'dark');
  d.switch();
  d.check('light', 'light');
  d.system(false);
  d.system(true);
  d.check('light', 'light');
  d.settings('system');
  d.check('system', 'dark');
});
