import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {test} from 'node:test';
import ts from 'typescript';
import {BADGE_COSTUMES} from '../lib/cosmetics.ts';
import {DEFAULT_AVATAR} from '../lib/profile.ts';

const editorURL = new URL('../app/components/ProfileEditor.tsx', import.meta.url);
const requireFromEditor = createRequire(editorURL);
const {outputText} = ts.transpileModule(readFileSync(editorURL, 'utf8'), {
  compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX},
});
const loadEditor = new Function('require', 'exports', 'requestAnimationFrame', outputText);

function nodes(element) {
  if (Array.isArray(element)) return element.flatMap(nodes);
  return element?.props ? [element, ...nodes(element.props.children)] : [];
}

function text(element) {
  if (Array.isArray(element)) return element.map(text).join('');
  if (typeof element === 'boolean') return '';
  return element?.props ? text(element.props.children) : String(element ?? '');
}

function wardrobe({avatar = DEFAULT_AVATAR, owned = [], ...props} = {}) {
  const values = [];
  let cursor = 0;
  let elements;
  let saved;
  const hooks = {
    useState(initial) {
      const index = cursor++;
      if (!(index in values)) values[index] = typeof initial === 'function' ? initial() : initial;
      return [values[index], update => {
        values[index] = typeof update === 'function' ? update(values[index]) : update;
      }];
    },
    useRef(initial) {
      const index = cursor++;
      return values[index] ??= {current: initial};
    },
    useEffect() {},
  };
  const stubs = {
    react: hooks,
    './Avatar': {default: 'avatar'},
    './CosmeticShop': {default: 'shop'},
    './OutfitFavorites': {default: 'favorites'},
    './Currency': {CurrencyAmount: 'currency'},
  };
  const exports = {};
  loadEditor(id => stubs[id] ?? requireFromEditor(id.startsWith('../../lib/') ? id + '.ts' : id), exports, fn => fn());
  function render() {
    cursor = 0;
    elements = nodes(exports.default({
      initial: {version: 1, name: 'Mes Mailles', avatar},
      inRoom: false,
      accountRevision: 7,
      onSave: async (profile, revision) => { saved = {profile, revision}; },
      ...props,
    }));
  }
  function find(predicate, message) {
    const node = elements.find(predicate);
    assert.ok(node, message);
    return node;
  }
  function button(label) {
    return find(node => node.type === 'button' && (node.props['aria-label'] === label || text(node).trim() === label), label);
  }
  function click(label) {
    const node = button(label);
    assert.ok(!node.props.disabled, label);
    node.props.onClick();
    render();
  }
  function input(node, value) {
    node.props.onChange({currentTarget: {value}, target: {value}});
    render();
  }
  function select(label, value) {
    input(find(node => node.type === 'select' && node.props['aria-label'] === label, label), value);
  }
  function wallet(owned, catalogue) {
    find(node => node.type === 'shop', 'Boutique').props.onWallet({room: 100, daily: 10, owned, catalogue});
    render();
  }
  function cards() {
    return elements.filter(node => node.type === 'button' && node.props['aria-label']?.includes(' : '));
  }
  function card(name) {
    const node = cards().find(node => node.props['aria-label'].startsWith(name + ' :'));
    assert.ok(node, name);
    return node;
  }
  function preview() {
    return find(node => node.type === 'avatar' && node.props.label, 'Personnage en cabine').props.value;
  }
  function search(query) {
    input(find(node => node.type === 'input' && node.props.type === 'search', 'Recherche'), query);
  }
  async function save() {
    await find(node => node.type === 'form', 'Enregistrement').props.onSubmit({preventDefault() {}});
    render();
    return saved;
  }
  render();
  if (!props.quickStart) wallet(owned);
  return {find, button, click, input, select, wallet, cards, card, preview, search, save, render,
    allText: () => text(elements[0]),
    has: predicate => elements.some(predicate),
  };
}

test('la cabine conserve les droits de la collection, les dates saisonnières et les critères des badges', t => {
  const now = t.mock.method(Date, 'now', () => Date.parse('2026-11-02T12:00:00+01:00'));
  const ui = wardrobe({owned: [11, 39]});
  assert.equal(ui.cards().length, 1, 'Seul le costume possédé est proposé à l’ouverture.');
  ui.select('Possession', 'all');
  const allCount = ui.cards().length;
  assert.ok(allCount > 50);
  const santa = () => ui.card('Père Noël en cachemire');
  assert.equal(santa().props.disabled, true);
  assert.match(text(santa()), /15 novembre/);
  const before = ui.preview();
  santa().props.onClick();
  ui.render();
  assert.deepEqual(ui.preview(), before);
  assert.equal(ui.find(n => n.type === 'shop').props.visible, false);

  ui.select('Possession', 'owned');
  assert.equal(ui.cards().length, 1);
  assert.ok(ui.cards().every(n => !n.props.disabled));
  ui.select('Possession', 'unowned');
  assert.equal(ui.cards().length, allCount - 1);
  assert.ok(ui.cards().every(n => n.props.className.includes('locked')));

  const rewards = BADGE_COSTUMES.filter(costume => costume.badge !== 'oeuf-365');
  assert.equal(rewards.length, 9);
  for (const reward of rewards) {
    const node = ui.card(reward.name);
    assert.equal(node.props.disabled, true);
    assert.doesNotMatch(text(node), /Hors saison|Boutique|Code cadeau/);
  }
  for (const [name, goal] of [
    ['Le Peinard des salons', '500 parties de Kikalmo terminées'],
    ['Le Pisteur de voyelles', '2\u202f000 bonnes réponses dans Kikalmo'],
    ['Le Triomphateur', '50 premières places au Mot du jour'],
    ['Père Noël impérial', '23 paliers de Noël'],
  ]) {
    const node = ui.card(name);
    assert.ok(node.props['aria-label'].includes('Diamant · ' + goal));
    assert.ok(text(node).includes(goal));
  }

  ui.select('Possession', 'all');
  now.mock.mockImplementation(() => Date.parse('2027-01-20T12:00:00+01:00'));
  ui.render();
  assert.equal(santa().props.disabled, true);
  assert.match(text(santa()), /Hors saison/);
  ui.wallet([39, 234, 245]);
  for (const [name, id] of [
    ['Maître des paquets', 234], ['Le Peinard des salons', 245], ['Citrouille des veillées', 39],
  ]) {
    ui.click(name + ' : équiper');
    assert.equal(ui.preview().costume, id);
  }
  ui.wallet([]);
  ui.select('Catégorie', 'costume');
  ui.select('Possession', 'owned');
  assert.equal(ui.cards().length, 0);
  assert.match(ui.allText(), /Aucun article possédé/);

  ui.select('Possession', 'all');
  ui.wallet([], {90: {price: 1, currency: 'room', mode: 'coupon', message: 'À gagner au tournoi.'}});
  assert.equal(ui.card('Phénix solaire').props.disabled, true);
  assert.match(text(ui.card('Phénix solaire')), /À gagner au tournoi/);
  ui.wallet([90]);
  ui.click('Phénix solaire : équiper');
  assert.equal(ui.preview().costume, 90);
});

test('la recherche traverse les familles et respecte la possession, les accents et la casse', () => {
  const ui = wardrobe({owned: [1, 39]});
  ui.click('Visage');
  ui.search('BERET');
  assert.deepEqual(ui.cards().map(n => n.props['aria-label']), ['Béret framboise : équiper']);
  ui.select('Possession', 'all');
  assert.equal(ui.cards().length, 2);
  assert.ok(ui.card('Béret océan'));
  ui.click('Béret framboise : équiper');
  assert.equal(ui.preview().headwear, 1);
  ui.select('Possession', 'unowned');
  const node = ui.card('Béret océan');
  node.props.onClick();
  ui.render();
  const shop = ui.find(n => n.type === 'shop');
  assert.equal(shop.props.focusId, 2);
  assert.equal(shop.props.visible, true);
  assert.equal(shop.props.avatar.headwear, 1, 'L’ouverture de la boutique ne modifie pas la tenue.');
  shop.props.onCharacter();
  ui.render();
  ui.search('zxq-introuvable');
  assert.equal(ui.cards().length, 0);
  ui.search('');
  assert.equal(ui.button('Visage').props['aria-pressed'], true);
});

test('les vignettes montrent le trait choisi et le miroir garde la tenue entière', () => {
  const avatar = {...DEFAULT_AVATAR, costume: 93, headwear: 11, adornment: 15, fabric: 48, premiumHair: 34};
  const ui = wardrobe({avatar, owned: [93, 11, 15, 48, 34]});
  assert.equal(ui.find(n => n.props.role === 'dialog').props.tabIndex, -1);
  ui.click('Visage');
  ui.select('Catégorie', 'eyes');
  ui.select('Possession', 'all');
  const lagon = nodes(ui.card('Regards lagon')).find(n => n.type === 'avatar');
  assert.deepEqual(lagon.props.value, {...avatar, premiumEyes: 36});
  assert.equal(lagon.props.effectsMotion, true);
  assert.equal(lagon.props.animated, false);
  const sleepy = ui.find(n => n.type === 'button' && n.props.title === 'Endormis');
  assert.equal(nodes(sleepy).find(n => n.type === 'avatar').props.value.costume, 93);
  assert.deepEqual(ui.preview(), avatar);
  ui.select('Catégorie', 'hair');
  const curl = ui.find(n => n.type === 'button' && n.props.title === 'Mèche rousse');
  const hairPreview = nodes(curl).find(n => n.type === 'avatar').props.value;
  assert.equal(hairPreview.costume, undefined);
  assert.equal(hairPreview.headwear, undefined);
  assert.deepEqual(ui.preview(), avatar);
  ui.click('Favoris');
  assert.ok(ui.has(n => n.type === 'favorites'));
  assert.ok(!ui.has(n => n.type === 'select' && n.props['aria-label'] === 'Possession'));
  ui.click('Matières');
  ui.click('Lavande');
  assert.equal(ui.button('Lavande').props['aria-pressed'], true);
  ui.input(ui.find(n => n.props.type === 'color'), '#217d75');
  assert.equal(ui.preview().color, '#217d75');
  assert.equal(ui.preview().costume, 93);
});

test('le défilé en cabine essaye les costumes possédés et enregistre le pseudo choisi', async () => {
  const ui = wardrobe({owned: [11, 39, 245]});
  ui.click('Modifier le pseudo de Mes Mailles');
  ui.input(ui.find(n => n.props.autoComplete === 'nickname'), 'La Marmotte');
  ui.click('Valider le pseudo');
  const visited = [];
  for (let i = 0; i < 3; i++) {
    ui.click('Costume suivant');
    visited.push(ui.preview().costume);
  }
  assert.deepEqual(new Set(visited), new Set([39, 245, undefined]));
  ui.click('Costume précédent');
  assert.equal(ui.preview().costume, visited[1]);
  ui.click('Mélanger les traits');
  assert.equal(ui.preview().costume, visited[1]);
  assert.ok(ui.button('Modifier le pseudo de La Marmotte'));
  const saved = await ui.save();
  assert.equal(saved.profile.name, 'La Marmotte');
  assert.deepEqual(saved.profile.avatar, ui.preview());
  assert.equal(saved.revision, 7);
});

test('un joueur qui personnalise son profil avant la partie peut revenir sur ses choix', () => {
  let cancelled = 0;
  const ui = wardrobe({initial: null, accountRevision: undefined, quickStart: true, quiz: true, onCancel: () => { cancelled++; }});
  ui.input(ui.find(n => n.props.autoComplete === 'nickname'), 'Mousse');
  ui.click('Personnaliser');
  ui.wallet([]);
  assert.equal(ui.cards().length, 0);
  assert.ok(ui.button('Pull sauge'), 'Les vêtements de base sont disponibles dès le premier essai.');
  assert.equal(ui.find(n => n.props['aria-label'] === 'Catégorie').props.value, 'outfit');
  assert.equal(ui.find(n => n.props['aria-label'] === 'Possession').props.value, 'owned');
  ui.click('Pull sauge');
  assert.equal(ui.preview().outfit, 1);
  assert.equal(ui.preview().costume, undefined);
  assert.equal(ui.find(n => n.props.title === 'Pull sauge').props['aria-pressed'], true);
  ui.click('Tenues');
  ui.wallet([39]);
  ui.click('Citrouille des veillées : équiper');
  assert.equal(ui.preview().costume, 39);
  assert.ok(ui.button('Modifier le pseudo de Mousse'));
  ui.click('Annuler les modifications');
  assert.equal(cancelled, 1);
});


test('le vestiaire intégré au profil laisse la page accessible et conserve la tenue au retour de la boutique', async () => {
  let cancelled=0;
  const ui=wardrobe({inline:true,owned:[39,34],onCancel:()=>cancelled++});
  assert.ok(!ui.has(n=>n.props.role==='dialog'||n.props['aria-modal']));
  assert.ok(ui.button('Ma tenue'));
  ui.click('Boutique');
  const shop=ui.find(n=>n.type==='shop'&&n.props.visible);
  shop.props.onCharacter(34);
  ui.render();
  assert.equal(ui.preview().premiumHair,34);
  assert.equal(ui.find(n=>n.props['aria-label']==='Catégorie').props.value,'hair');
  ui.click('Annuler');
  assert.equal(cancelled,1);
});

test('l’essayage depuis la boutique affiche directement la bonne catégorie', async () => {
  const ui=wardrobe({owned:[34],initialItem:34});
  assert.equal(ui.preview().premiumHair,34);
  assert.equal(ui.find(n=>n.props['aria-label']==='Catégorie').props.value,'hair');
  assert.equal((await ui.save()).profile.avatar.premiumHair,34);
});

test('les flèches du miroir suivent les yeux, y compris les modèles débloqués, sans changer de costume', async () => {
 for (const inline of [false,true]) {
  const avatar={...DEFAULT_AVATAR,costume:39};
  const ui=wardrobe({inline,avatar,owned:[39,36]});
  ui.click('Visage');
  ui.select('Catégorie','eyes');
  ui.click('Suivant · Yeux');
  assert.deepEqual(ui.preview(),{...avatar,eyes:1});
  assert.equal(text(ui.find(n=>n.props.className==='cabine-look')),'Malicieux');
  ui.click('Précédent · Yeux');
  ui.select('Possession','all');
  ui.click('Précédent · Yeux');
  assert.deepEqual(ui.preview(),{...avatar,premiumEyes:36});
  ui.click('Suivant · Yeux');
  assert.deepEqual(ui.preview(),avatar);
  ui.select('Catégorie','nose');
  ui.click('Suivant · Nez');
  assert.deepEqual((await ui.save()).profile.avatar,{...avatar,nose:2});
 }
});

test('la cabine conserve les filtres et ne parcourt que les pièces équipables',()=>{
 const ui=wardrobe({owned:[39,1]});
 ui.select('Catégorie','headwear');
 ui.click('Suivant · Chapeaux et casques');
 assert.equal(ui.preview().headwear,1);
 ui.click('Suivant · Chapeaux et casques');
 assert.equal(ui.preview().headwear,undefined);
 ui.click('Matières');
 ui.click('Suivant · Couleurs');
 assert.equal(ui.preview().color,'#ff8eb2');
 ui.select('Possession','unowned');
 assert.ok(ui.button('Suivant · Couleurs').props.disabled);
 ui.select('Possession','owned');
 ui.search('yeux');
 assert.ok(ui.button('Suivant · Couleurs').props.disabled);
 ui.search('');
 ui.click('Favoris');
 assert.ok(ui.button('Suivant · Favoris').props.disabled);
});

test('sans costume, les flèches font défiler les vêtements de base',()=>{
 const ui=wardrobe();
 ui.click('Suivant · Vêtements');
 assert.deepEqual(ui.preview(),{...DEFAULT_AVATAR,outfit:1});
 ui.click('Précédent · Vêtements');
 assert.deepEqual(ui.preview(),DEFAULT_AVATAR);
});
