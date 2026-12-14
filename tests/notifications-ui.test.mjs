import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

const require = createRequire(import.meta.url);
function loadCatalog(file){
  const exports={};
  new Function('exports',ts.transpileModule(readFileSync(file,'utf8'),{
    compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},
  }).outputText)(exports);
  return exports;
}
const cosmetics=loadCatalog('lib/cosmetics.ts'),badges=loadCatalog('lib/player-badges.ts');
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
    '../../lib/player-badges': badges,
    '../../lib/cosmetics': cosmetics,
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

test('diamond costumes appear on the actual award even when it came from the former platinum tier', async () => {
  for(const [badgeId,costumeId,name] of [['habitue',245,'Le Peinard des salons'],['chasseur',246,'Le Pisteur de voyelles'],['premiere-marche',247,'Le Triomphateur']])for(const unlockTier of [4,5]){
    const rewards=[4,5].map(tier=>({id:'badge:'+badgeId+':'+tier,kind:'badge_reward',badgeId,tier,currency:'room',amount:20,createdAt,read:false,costumeIds:tier===unlockTier?[costumeId]:[]}));
    const ui=mount([feed(rewards)]);
    ui.html();await ui.flush();
    const cards=ui.html().split('<li class="notification-card').slice(1);
    assert.equal(cards.length,2);
    for (const [index,card] of cards.entries()){
      assert.ok(card.includes(badges.BADGES.find(b=>b.id===badgeId).title+' · '+badges.TIERS[rewards[index].tier-1]));
      assert.ok(card.includes('href="/profil#ecussons"'));
      if(rewards[index].tier===unlockTier){
        assert.ok(card.includes('Costume débloqué · '+name));
        assert.match(card,/href="\/profil\?vue=vestiaire"/);
      }else assert.doesNotMatch(card,/Costume débloqué|vue=vestiaire/);
    }
  }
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
  assert.match(ui.html(), /href="\/notifications#reglages" aria-label="Réglages des notifications"/);
  assert.equal(ui.html().match(/notification-card is-unread/g)?.length, all.length);
  assert.doesNotMatch(ui.html(), /notification-more/);
  ui.click('Tout marquer comme lu');
  await ui.flush();
  assert.deepEqual(posts(ui)[0].body.ids, all.map(item => item.id));
  assert.doesNotMatch(ui.html(), /notification-card is-unread/);
  ui.click('Retour au menu');
  assert.equal(returned, true);
});
