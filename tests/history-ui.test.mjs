import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import { renderToStaticMarkup as markup } from 'react-dom/server';
import ts from 'typescript';

const require = createRequire(import.meta.url);

// Drive the page's event handlers and effects with deterministic API responses.
function harness() {
  let slots = [], cursor = 0;
  const effects = [];
  const hooks = {
    useState(value) {
      const i = cursor++;
      if (!(i in slots)) slots[i] = value;
      return [slots[i], next => { slots[i] = typeof next === 'function' ? next(slots[i]) : next; }];
    },
    useEffect(run, dependencies) {
      const i = cursor++;
      if (slots[i]?.every((value, j) => Object.is(value, dependencies[j]))) return;
      slots[i] = dependencies;
      effects.push(run);
    },
    useCallback(run, dependencies) {
      const i = cursor++;
      if (!slots[i]?.dependencies.every((value, j) => Object.is(value, dependencies[j]))) {
        slots[i] = { run, dependencies };
      }
      return slots[i].run;
    },
    useRef(value) { return slots[cursor++] ??= { current: value }; },
    useId() { return 'test-' + cursor++; },
  };
  return {
    hooks,
    render(component, props) { cursor = 0; return component(props); },
    reset() { slots = []; cursor = 0; effects.length = 0; },
    async flush() { effects.splice(0).forEach(run => run()); await new Promise(resolve => setImmediate(resolve)); },
  };
}

function load(path, modules, fetch, windowOverrides = {}) {
  const source = ts.transpileModule(readFileSync(path, 'utf8'), {
    fileName: path,
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const exports = {};
  const imports = name => name.endsWith('.css') ? {} : (modules[name] ?? require(name));
  new Function('require', 'exports', 'fetch', 'document', 'requestAnimationFrame', 'window', source)(
    imports, exports, fetch, { body: {} }, () => {}, { setTimeout, clearTimeout, ...windowOverrides },
  );
  return exports;
}

function elements(node) {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (!node || typeof node !== 'object') return [];
  return [node, ...elements(node.props?.children)];
}

const fixture = (room, game, rank) => ({
  room, game, rank, score: 4, endedAt: Date.UTC(2026, 10, 20, 20),
  recap: { rounds: [
    { round: 2, prompt: 'LP', solution: 'Loup', solved: true, points: 4, elapsedMs: 2150 },
    { round: 5, prompt: 'QG', solution: 'Quartier général', solved: false, points: 0, elapsedMs: null },
  ] },
});

test('history retries failed requests, shows empty results and opens word and quiz reports', async () => {
  const words = fixture('animals', 'words-match', 2), quiz = fixture('quiz-animals', 'quiz-match', 1);
  const pages = [
    { ok: false },
    Response.json({ page: 1, pages: 1, total: 0, matches: [] }),
    Response.json({ page: 1, pages: 1, total: 2, matches: [words, quiz] }),
  ];
  const requests = [], reports = [];
  async function api(url, options) {
    if (url === '/api/reports') {
      reports.push(JSON.parse(options.body));
      return Response.json({});
    }
    requests.push(url);
    return pages.shift();
  }
  const page = harness(), report = harness();
  const ReportControl = load('app/components/ReportControl.tsx', {
    react: report.hooks, 'react-dom': { createPortal: child => child },
    '../../lib/reporting': load('lib/reporting.ts', {}, api),
  }, api).default;
  const history = load('app/statistiques/History.tsx', {
    react: page.hooks, 'next/link': { default: 'a' }, '../../lib/themes': load('lib/themes.ts', {}, api),
    '../components/AccountProvider': { useAccount: () => ({ ready: true, scope: 'my-account' }) },
    '../components/PersonalRecap': load('app/components/PersonalRecap.tsx', {}, api),
    '../components/ReportControl': { default: ReportControl },
  }, api).default;

  const historyList = elements(history({lobby:'/quiz'})).find(el => el.key === 'my-account');
  const list = () => historyList.type(historyList.props);
  assert.match(markup(page.render(list)), /Chargement des parties/);
  await page.flush();
  const error = page.render(list);
  assert.match(markup(error), /role="alert"/);
  elements(error).find(el => el.type === 'button' && el.props.children === 'Réessayer').props.onClick();
  page.render(list);
  await page.flush();
  assert.match(markup(page.render(list)), /Aucune partie pour le moment/);
  assert.match(markup(page.render(list)), /href="\/quiz"/);

  page.reset();
  page.render(list);
  await page.flush();
  const entries = elements(page.render(list)).filter(el => el.props?.match);
  assert.deepEqual(requests, Array(3).fill('/api/history?page=1'));
  assert.equal(entries.length, 2);
  pages.push(
    Response.json({page:1,pages:2,total:12,matches:[quiz]}),
    Response.json({page:2,pages:2,total:12,matches:[quiz]}),
    Response.json({page:1,pages:1,total:1,matches:[words]}),
  );
  for (const [label, expected] of [['QUIZKALMO','1&mode=quiz'],['Suivant','2&mode=quiz'],['Kikalmo','1&mode=words']]) {
    const button = elements(page.render(list)).find(el => el.type === 'button' && el.props.children === label);
    button.props.onClick();
    page.render(list);
    await page.flush();
    assert.equal(requests.at(-1), '/api/history?page=' + expected);
    const matches = elements(page.render(list)).filter(el => el.props?.match);
    assert.deepEqual(matches.map(el=>el.props.match.game), [expected.endsWith('quiz') ? quiz.game : words.game]);
  }
  for (const [index, entry] of entries.entries()) {
    const { match } = entry.props;
    page.reset();
    const closed = page.render(entry.type, entry.props);
    const summary = markup(closed);
    assert.match(summary, /<strong>Animaux<\/strong>/);
    assert.match(summary, index === 0 ? /Kikalmo · / : /QUIZKALMO · /);
    assert.match(summary, index === 0 ? /2ᵉ place/ : /1ʳᵉ place/);
    assert.match(summary, /4 pts/);
    assert.doesNotMatch(summary, /meilleur coup|personal-recap/);
    closed.props.onToggle({ currentTarget: { open: true } });
    const expanded = page.render(entry.type, entry.props);
    const recap = elements(expanded).find(el => el.props?.roundAction);
    assert.match(markup(recap), index === 0 ? /1 mot à retrouver/ : /1 question à revoir/);
    assert.match(markup(recap), /Signaler la question de la manche 2/);
    assert.match(markup(recap), /Signaler la question de la manche 5/);
    const round = index === 0 ? 2 : 5;
    const control = recap.props.roundAction(round);
    report.reset();
    const trigger = report.render(control.type, control.props);
    elements(trigger).find(el => el.props?.['aria-haspopup'] === 'dialog').props.onClick();
    const open = report.render(control.type, control.props);
    assert.match(markup(open), new RegExp('Signaler la manche ' + round));
    await elements(open).find(el => el.type === 'form').props.onSubmit({ preventDefault() {} });
    assert.match(markup(report.render(control.type, control.props)), /Signalement envoyé/);
    assert.deepEqual(reports.at(-1), {
      kind: 'question', room: match.room, game: match.game, round, reason: 'error', detail: '', history: true,
    });
  }
});

test('live question reports keep their original subject and draft through reveal, later rounds and restart', async () => {
  const page = readFileSync('app/GameHome.tsx','utf8');
  const arenaHeader = page.slice(page.indexOf('<div className="arena-top">'),page.indexOf('<CountdownBar clock='));
  assert.match(arenaHeader, /<ReportControl compact room=\{room\}/, 'The same live control stays in the room header across phases');
  assert.doesNotMatch(arenaHeader, /<ReportControl[^>]*\bkey=/);

  const ui = harness(), sent = [];
  let offline = true;
  async function api(url, options) {
    assert.equal(url, '/api/reports');
    sent.push(JSON.parse(options.body));
    if (offline) throw new TypeError('offline');
    return Response.json({sent:true});
  }
  const Control = load('app/components/ReportControl.tsx', {
    react:ui.hooks, 'react-dom':{createPortal: child=>child},
    '../../lib/reporting':load('lib/reporting.ts',{},api),
  }, api).default;
  const first = {room:'quiz-noel', game:'winter', round:1, target:{name:'Question',text:'Question originale ?'}};
  const next = {...first,round:2,target:{name:'Question',text:'Autre question ?'}};
  const restart = {...next,game:'second match',round:0,showTrigger:false,target:undefined};
  const render = props=>ui.render(Control, props);
  const el = (node,type)=>elements(node).find(el=>el.type===type);
  const trigger = node=>elements(node).find(el=>el.props?.['aria-haspopup']==='dialog');
  trigger(render(first)).props.onClick();
  const open=render(first);
  el(open,'select').props.onChange({target:{value:'variant'}});
  el(open,'textarea').props.onChange({target:{value:'Ma précision'}});
  for (const props of [{...first,target:{name:'Solution',text:'Réponse révélée'}},next,restart]) {
    const modal=el(render(props),'dialog');
    assert.match(markup(modal), /Question originale/);
    assert.doesNotMatch(markup(modal), /Réponse révélée|Autre question/);
    assert.equal(el(modal,'select').props.value,'variant');
    assert.equal(el(modal,'textarea').props.value,'Ma précision');
  }

  await el(render(restart),'form').props.onSubmit({preventDefault(){}});
  assert.equal(el(render(restart),'textarea').props.value,'Ma précision','Retry preserves the draft');
  offline=false;
  await el(render(restart),'form').props.onSubmit({preventDefault(){}});
  assert.deepEqual(sent[0],{kind:'question',room:'quiz-noel',game:'winter',round:1,reason:'variant',detail:'Ma précision'});
  assert.deepEqual(sent[1],sent[0]);
  assert.equal(el(render(restart),'dialog'),undefined);
  assert.equal(trigger(render(next)).props['aria-disabled'],false, 'A later question was not reported');
  trigger(render(next)).props.onClick();
  const reopened=render(next);
  assert.match(markup(el(reopened,'dialog')),/Autre question/);
  assert.equal(el(reopened,'textarea').props.value,'');
  elements(reopened).find(node=>node.props?.children==='Annuler').props.onClick();
  assert.equal(el(render(next),'dialog'),undefined);
  assert.equal(sent.length,2,'Cancelling never submits a report');
});


test('Les statistiques par période suivent le mode du profil et restent repliées au départ', async () => {
  const panel = harness(), view = harness(), requests = [];
  const { summarize } = load('lib/player-stats.ts', {});
  async function api(url) {
    requests.push(url);
    const query = new URL(url, 'https://test.local').searchParams;
    const day = query.get('to');
    return Response.json({ allowed:true, ...summarize({
      events: [{ day, room:'quiz-animals', kind:'match_score', at:1, value:300, source:'live' }],
      sessions: [],
      daily: [{ id:'attempt', day, tries:3, solved_at:1 }],
    }, query.get('from'), day, query.get('mode')) });
  }
  const hooks = { ...view.hooks };
  const stats = load('app/statistiques/PlayerStats.tsx', {
    react:hooks,
    '../../lib/themes':load('lib/themes.ts', {}),
    '../components/AccountProvider':{ useAccount:() => ({ready:true, scope:'user'}) },
    '../components/PrivacyControls':{ usePrivacySettings:() => ({choice:'yes'}) },
  }, api, {setTimeout:run=>run()}).default;
  Object.assign(hooks, panel.hooks);
  const closed = panel.render(stats, { initialMode:'quiz' });
  assert.match(markup(closed), /Par période/);
  assert.doesNotMatch(markup(closed), /Record|Exporter|Chargement/);
  assert.equal(requests.length, 0);
  closed.props.onToggle({currentTarget:{open:true}});
  const inner = elements(panel.render(stats, {initialMode:'quiz'})).find(el => el.key === 'user');
  Object.assign(hooks, view.hooks);
  const display = (mode='quiz')=>view.render(inner.type,{initialMode:mode});
  display();
  await view.flush();
  assert.match(requests.at(-1), /mode=quiz$/);
  const quiz = display();
  const rendered = markup(quiz);
  assert.match(rendered, /Record de la période/);
  assert.match(rendered, /300 pts/);
  assert.doesNotMatch(rendered, /Mots trouvés|<h1|ps-kpi/);
  assert.match(rendered, /<details class="ps-fold"><summary>Bilan des parties/);
  const aggregate = elements(quiz).find(el=>el.props?.type === 'checkbox');
  aggregate.props.onChange({target:{checked:true}});
  display();
  await view.flush();
  assert.match(requests.at(-1), /mode=all$/);
  assert.match(markup(display()), /Mot du jour/);
  display('daily');
  await view.flush();
  const daily = markup(display('daily'));
  assert.match(daily, /Mots trouvés/);
  assert.doesNotMatch(daily, /Record de la période|Résultats par salon/);
  const period = elements(display('daily')).find(el=>el.type === 'select');
  period.props.onChange({target:{value:'custom'}});
  const from = elements(display('daily')).find(el=>el.props?.type === 'date');
  const count = requests.length;
  from.props.onChange({target:{value:''}});
  display('daily');
  await view.flush();
  assert.equal(requests.length,count);
  assert.match(markup(display('daily')), /Choisis une période valide/);
});

test('Le signalement cible le joueur choisi depuis son profil ou le salon, sans envoyer de message',async()=>{
  const ui=harness(),sent=[];
  const api=async(url,options)=>{
    assert.equal(url,'/api/reports');
    sent.push(JSON.parse(options.body));
    return Response.json({sent:true});
  };
  const Control=load('app/components/ReportControl.tsx',{
    react:ui.hooks,'react-dom':{createPortal:child=>child},
    '../../lib/reporting':load('lib/reporting.ts',{},api),
  },api).default;
  const props=[
    {room:'',player:{name:'Myrtille',id:'a'.repeat(32)}},
    {room:'quiz-noel',player:{name:'Nina',id:'b'.repeat(8)}},
  ];
  for(const initial of props){
    const render=(subject=initial)=>ui.render(Control,subject);
    const button=elements(render()).find(node=>node.props['aria-haspopup']==='dialog');
    assert.equal(button.props['aria-label'],'Signaler '+initial.player.name);
    assert.equal(button.props['aria-disabled'],false);
    button.props.onClick();
    const modal=elements(render()).find(node=>node.type==='dialog');
    assert.match(markup(modal),/Pseudo inapproprié/);
    const select=elements(modal).find(node=>node.type==='select');
    assert.equal(select.props.value,'name');
    select.props.onChange({target:{value:'harassment'}});
    elements(modal).find(node=>node.type==='textarea').props.onChange({target:{value:'Mes précisions'}});
    const changed={...initial,player:{name:'Autre',id:'c'.repeat(8)}};
    await elements(render(changed)).find(node=>node.type==='form').props.onSubmit({preventDefault(){}});
    assert.deepEqual(sent.at(-1),{kind:'player',room:initial.room,player:initial.player.id,reason:'harassment',detail:'Mes précisions'});
    assert.equal(elements(render()).find(node=>node.type==='button').props['aria-disabled'],true);
    assert.equal(elements(render(changed)).find(node=>node.type==='button').props['aria-disabled'],false);
  }
});

test('Le bouton ami partage les demandes entre le profil et les salons',async()=>{
  const ui=harness(),actions=[];
  const {FriendAction}=load('app/components/RoomFriendButton.tsx',{react:ui.hooks,'./ReportControl':{}});
  const contact={name:'Nina',code:'B'.repeat(16),playerKey:'a'.repeat(8),slug:'c'.repeat(32)};
  const data={me:null,friends:[],outgoing:[],incoming:[],blocked:[]};
  const controller={ready:true,busy:false,data,action:async(...a)=>{actions.push(a);return {};}};
  for(const room of ['', 'cinema','quiz-music']){
    const player={id:room?contact.playerKey:contact.slug,name:contact.name};
    const render=patch=>ui.render(FriendAction,{player,room,controller:{...controller,data:{...data,...patch}}});
    actions.length=0;
    await render().props.onClick();
    assert.deepEqual(actions,[['register'],room?['request-room',{target:player.id,room}]:['request-profile',{target:contact.slug}]]);
    assert.match(markup(render({outgoing:[contact]})),/Demande envoyée/);
    assert.doesNotMatch(markup(render({friends:[contact]})),/Ajouter/);
    await render({incoming:[contact]}).props.onClick();
    assert.deepEqual(actions.at(-1),['accept',{code:contact.code}]);
    if(room)assert.equal(render({blocked:[contact]}),null);
  }
});
