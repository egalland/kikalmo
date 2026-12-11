import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

const require = createRequire(import.meta.url);
const cosmeticExports={};
new Function('exports',ts.transpileModule(readFileSync('lib/cosmetics.ts','utf8'),{
 compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},
}).outputText)(cosmeticExports);
const path = 'app/components/NotificationInbox.tsx';
const source = ts.transpileModule(readFileSync(path, 'utf8'), {
  fileName: path,
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
}).outputText;

function elements(node) {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (!node || !node.props) return [];
  if (node.props.item && typeof node.type === 'function') return elements(node.type(node.props));
  return [node, ...elements(node.props.children)];
}

function mount(responses, onBack) {
  let cursor = 0;
  const slots = [], effects = [], calls = [], events = [];
  const hooks = {
    useState(initial) {
      const i = cursor++;
      if (!(i in slots)) slots[i] = initial;
      return [slots[i], value => { slots[i] = typeof value === 'function' ? value(slots[i]) : value; }];
    },
    useRef(initial) { return slots[cursor++] ??= {current:initial}; },
    useCallback(fn) { return slots[cursor++] ??= fn; },
    useEffect(fn, deps) {
      const i = cursor++;
      if (!slots[i] || !deps.every((value, j) => value === slots[i][j])) effects.push(fn);
      slots[i] = deps;
    },
  };
  const imports = {
    react: hooks,
    './AccountProvider': {useAccount: () => ({ready:true, scope:'test-player'})},
    './Currency': {CurrencyIcon: () => null},
    '../../lib/player-badges': {BADGES:[{id:'cinema',title:'Salle obscure',levels:[10,30,75,150]},{id:'habitue',title:'Habitué des salons',levels:[5,25,100,250,500]}],TIERS:['Bronze','Argent','Or','Platine','Diamant']},
    '../../lib/cosmetics': cosmeticExports,
    '../notifications/notifications.css': {},
  };
  const listeners = {addEventListener() {}, removeEventListener() {}};
  const browser = {...listeners, setInterval() {}, clearInterval() {}, dispatchEvent(event) { events.push(event.type); }};
  const fetch = async (url, options = {}) => {
    calls.push({url, method:options.method ?? 'GET', body:options.body && JSON.parse(options.body)});
    const result = responses.shift();
    assert.ok(result, 'Unexpected request to ' + url);
    return result;
  };
  const exports = {};
  new Function('require', 'exports', 'fetch', 'document', 'window', source)(
    name => imports[name] ?? require(name), exports, fetch, {...listeners, hidden:false}, browser,
  );
  const inbox = exports.default({onBack});
  const render = () => { cursor = 0; return inbox.type(inbox.props); };
  return {
    calls, events, html: () => renderToStaticMarkup(render()),
    async flush() {
      effects.splice(0).forEach(run => run());
      await new Promise(resolve => setImmediate(resolve));
      assert.ok(calls.length);
    },
    click(label) {
      const button = elements(render()).find(el => el.type === 'button' && (
        el.props['aria-label'] === label || renderToStaticMarkup(el).includes(label)
      ));
      assert.ok(button && !button.props.disabled, 'Enabled button expected: ' + label);
      button.props.onClick();
    },
  };
}

const createdAt = Date.UTC(2026,10,20,4,30);
const invite = {id:'friend:ABCD:5', kind:'friend_request', code:'ABCD', name:'Camille', createdAt:5, read:false};
const first = {id:'reward:2026-11-18', kind:'daily_reward', day:'2026-11-18', stars:1, createdAt, read:true};
const second = {id:'reward:2026-11-19', kind:'daily_reward', day:'2026-11-19', stars:5, createdAt, read:false};
const view = 'test-session-view';
const feed = items => Response.json({view, items, unreadCount:items.filter(item => !item.read).length});
const posts = ui => ui.calls.filter(call => call.method === 'POST');

test('only the unlocking badge tier announces the costume and links to the wardrobe', async () => {
  const reward={id:'badge:habitue:4',kind:'badge_reward',badgeId:'habitue',tier:4,currency:'room',amount:20,createdAt,read:false};
  const ui=mount([feed([reward,{...reward,id:'badge:habitue:5',tier:5}])]);
  ui.html();await ui.flush();
  const cards=ui.html().split('<li class="notification-card').slice(1);
  assert.match(cards[0],/Costume débloqué · Le Peinard des salons/);
  assert.match(cards[0],/href="\/\?character"/);
  assert.doesNotMatch(cards[1],/Costume débloqué|Voir mon vestiaire/);
});

test('grouped settlement displays each reward day and amount, and reading does not resolve an invitation', async () => {
  const items = [second, first, invite];
  const ui = mount([feed(items), feed(items.map(item => ({...item, read:true}))), Response.json({}), feed([first, {...second, read:true}])]);
  assert.match(ui.html(), /Chargement des notifications/);
  await ui.flush();
  const text = ui.html();
  assert.match(text, /\+1 étoile de laine.*?dateTime="2026-11-18">18 novembre 2026/i);
  assert.match(text, /\+5 étoiles de laine.*?dateTime="2026-11-19">19 novembre 2026/i);
  assert.equal(ui.calls.length, 1, 'opening the feed must not mark any entry read');
  ui.click('Tout marquer comme lu');
  await ui.flush();
  assert.deepEqual(posts(ui)[0], {url:'/api/notifications',method:'POST',body:{action:'read',ids:[second.id,invite.id],view}});
  assert.doesNotMatch(ui.html(), /Tout marquer comme lu|Non lue/);
  ui.click('Accepter la demande de Camille');
  await ui.flush();
  assert.deepEqual(posts(ui)[1], {url:'/api/friends', method:'POST', body:{action:'accept', code:invite.code, requestedAt:invite.createdAt}});
  assert.match(ui.html(), /Demande de Camille acceptée/);
  assert.doesNotMatch(ui.html(), /Accepter la demande de Camille/);
  assert.ok(ui.events.includes('kikalmo-notifications-changed'));
});

test('a stale invitation refreshes with the current invitation before the player can decline again', async () => {
  const newer = {...invite,createdAt:6,id:'friend:ABCD:6'};
  const message = 'Cette demande a changé.';
  const ui = mount([feed([invite]), Response.json({error:message},{status:409}), feed([newer]), Response.json({}), feed([])]);
  ui.html(); await ui.flush();
  ui.click('Refuser la demande de Camille'); await ui.flush();
  assert.match(ui.html(), /role="alert"[^>]*>Cette demande a changé/);
  assert.deepEqual(posts(ui)[0].body, {action:'decline',code:invite.code,requestedAt:5});
  ui.click('Refuser la demande de Camille'); await ui.flush();
  assert.deepEqual(posts(ui)[1].body, {action:'decline',code:invite.code,requestedAt:6});
  assert.match(ui.html(), /Aucune notification pour le moment/);
});

test('a failed initial load can be retried without changing any reads', async () => {
  const ui = mount([Response.json({}, {status:503}),feed([])]);
  ui.html(); await ui.flush();
  assert.match(ui.html(), /role="alert"/);
  ui.click('Réessayer'); await ui.flush();
  assert.match(ui.html(), /Aucune notification pour le moment/);
  assert.equal(posts(ui).length, 0);
});


test('dropdown scrolls through the entire inbox and can mark every entry read', async () => {
  const all = Array.from({length: 24}, (_, index) => ({...second, id: 'reward:' + index}));
  let returned = false;
  const ui = mount([feed(all), feed(all.map(item => ({...item, read:true})))], () => { returned = true; });
  assert.match(ui.html(), /Chargement des notifications/);
  await ui.flush();
  assert.match(ui.html(), /class="notification-scroll"/);
  assert.equal(ui.html().match(/notification-card is-unread/g)?.length, all.length);
  assert.doesNotMatch(ui.html(), /Afficher les notifications suivantes/);
  ui.click('Tout marquer comme lu');
  await ui.flush();
  assert.deepEqual(posts(ui)[0].body.ids, all.map(item => item.id));
  assert.doesNotMatch(ui.html(), /notification-card is-unread/);
  ui.click('Retour au menu');
  assert.equal(returned, true);
});
