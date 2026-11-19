import { createHash } from 'node:crypto';

// Each image was composed from original, unlabelled watercolour illustrations.
// The key names below are also the sounds used in the correction.
export const rebusDrawings = [
  'chat pot lait pain seau scie tronc rat thé roue dent dé verre cerf riz sel',
  'pas tas pluie chute tôt pie haie téléphone canne nid lit nez os aile mer pomme',
  'car table poire chou tonneau eau cor colle lampe fromage moule faucille poing mont touille mie',
  'corbeau jupe malle collebis mât toux note or corne cartes diamants casse osbis fumée camp vague',
  'thon pou pont dos sou son bol vent pluiebis tour quai mètre fort feuille mare jet',
  'brie cil cou coupe dame homme tir rond raie lunettes bas poids sol soir halo cache',
  'faux lotte ange robe tique disque bille bock doudou niche patte ail ardoise lin masque miel',
  'sang queue tête fer bond foie loi rire cape blanc fosse route chaud fée conte épice'
].map(row => row.split(' '));

const descriptions = {
  sang: 'une goutte rouge au bout d’un doigt', queue: 'l’appendice dressé à l’arrière d’un chat', tête: 'le haut d’un buste sculpté',
  fer: 'un appareil pour repasser le linge', bond: 'un athlète qui franchit une flaque en sautant', foie: 'un organe brun à plusieurs lobes',
  loi: 'une balance de justice posée sur un code', rire: 'un visage hilare', cape: 'un vêtement ample sans manches attaché au cou',
  chou: 'un légume rond aux feuilles vertes serrées', blanc: 'de la peinture blanche sur une palette grise',
  fosse: 'un grand trou creusé en terre', route: 'une chaussée sinueuse', fée: 'une petite magicienne ailée à la baguette étoilée',
  conte: 'un livre ouvert sur un dragon et un château', canne: 'un bâton de marche à poignée recourbée',
  chat: 'un félin domestique roux', pot: 'un récipient en terre cuite', lait: 'une carafe de boisson blanche',
  pain: 'une miche à la croûte dorée', seau: 'un récipient métallique à anse', scie: 'une lame de menuisier à dents',
  tronc: 'une section d’arbre abattu', rat: 'un rongeur gris à longue queue', thé: 'une tasse fumante avec un sachet',
  roue: 'un cercle en bois à rayons', dent: 'une molaire', dé: 'un cube à points', verre: 'un récipient transparent pour boire',
  cerf: 'un grand mammifère aux bois ramifiés', riz: 'un bol de grains blancs allongés', sel: 'des cristaux blancs sortant d’une salière',
  pas: 'des traces de chaussures', tas: 'un amas de sable', pluie: 'un nuage qui laisse tomber des gouttes',
  chute: 'un personnage qui perd l’équilibre', tôt: 'un réveil qui sonne au lever du soleil', pie: 'un oiseau noir et blanc à longue queue',
  haie: 'des arbustes taillés en ligne', nid: 'un abri de brindilles contenant des œufs', lit: 'un meuble pour dormir',
  nez: 'le milieu d’un visage avec ses narines', os: 'une pièce du squelette', aile: 'un membre d’oiseau couvert de plumes',
  mer: 'une grande étendue d’eau salée', pomme: 'un fruit rouge rond à pépins', car: 'un grand véhicule de tourisme',
  table: 'un meuble à plateau et quatre pieds', eau: 'des gouttes limpides', cor: 'un instrument de cuivre enroulé',
  colle: 'un flacon de liquide adhésif', moule: 'un coquillage noir entrouvert', mont: 'un sommet enneigé',
  touille: 'une main qui mélange la pâte', mie: 'l’intérieur tendre d’une miche', malle: 'un grand coffre de voyage',
  mât: 'le support vertical des voiles d’un bateau', toux: 'une personne qui tousse', note: 'un signe de musique',
  or: 'des lingots de métal précieux', corne: 'la pointe recourbée d’un bélier', cartes: 'des rectangles à jouer aux cœurs et carreaux',
  casse: 'un enfant avec un vase brisé', camp: 'une tente de bivouac', thon: 'un gros poisson de mer fuselé',
  pou: 'un petit parasite agrandi', pont: 'une construction en pierre au-dessus d’une rivière', dos: 'l’arrière du torse',
  sou: 'une pièce en cuivre', son: 'des ondes qui sortent d’un haut-parleur', bol: 'un récipient creux sans anse',
  vent: 'des feuilles emportées par une rafale', tour: 'une haute construction médiévale', quai: 'le bord aménagé d’un port',
  mètre: 'une règle pliante', fort: 'une enceinte fortifiée', feuille: 'une partie rousse d’érable tombée en automne',
  mare: 'une petite étendue d’eau avec des roseaux', brie: 'un morceau de fromage à croûte blanche', cil: 'un poil de paupière',
  cou: 'la partie du corps entre tête et épaules', dame: 'une femme en longue tenue de soirée', homme: 'un adulte barbu',
  tir: 'une flèche dans le centre d’une cible', rond: 'un disque bleu', raie: 'un poisson plat en forme de losange',
  bas: 'un long vêtement qui couvre la jambe', sol: 'la terre visible sous une pelouse', soir: 'le soleil couchant',
  halo: 'une auréole lumineuse', cache: 'un enfant dissimulé derrière un rideau', faux: 'un long outil agricole à lame recourbée',
  lotte: 'une baudroie à large tête aplatie', ange: 'un personnage ailé en robe', robe: 'un vêtement féminin sur un cintre',
  tique: 'un petit acarien accroché à une feuille', disque: 'un vinyle à étiquette vierge', bille: 'une petite sphère de jeu en verre',
  bock: 'une chope de bière', doudou: 'un lapin en tissu réconfortant', niche: 'une petite maison pour chien',
  patte: 'le dessous d’un membre de chat avec ses coussinets', ail: 'un bulbe avec une gousse détachée', lin: 'une plante à petites fleurs bleues'
};

// Sounds are juxtaposed in normal French pronunciation. Short warm-ups alternate
// with three- and four-picture compositions in the shared general pool.
const puzzles = {
  objects: [
    ['Chapeau', 'chat pot'], ['Chalet', 'chat lait'], ['Pinceau', 'pain seau'], ['Poulie', 'pou lit'],
    ['Cerceau', 'cerf seau'], ['Télé', 'thé lait'], ['Châssis', 'chat scie'], ['Cartable', 'car table'],
    ['Rideau', 'riz dos'], ['Râteau', 'rat tôt'], ['Couteau', 'cou tôt'], ['Parapluie', 'pas rat pluie'],
    ['Parasol', 'pas rat sol'], ['Parachute', 'pas rat chute'], ['Paravent', 'pas rat vent'],
    ['Chapiteau', 'chat pie tôt'], ['Tourniquet', 'tour nid quai'], ['Bilboquet', 'bille bock quai'],
    ['Passoire', 'pas soir'], ['Bâton', 'bas thon'], ['Bateau', 'bas tôt'], ['Roulotte', 'roue lotte'],
    ['Toupie', 'toux pie'], ['Robot', 'robe eau'],
    ['Canot', 'canne eau'], ['Carton', 'car thon'], ['Tapis', 'tas pie'], ['Échafaud', 'haie chat faux']
  ],
  food: [
    ['Citron', 'scie tronc'], ['Ratatouille', 'rat tas touille'], ['Échalote', 'haie chat lotte'],
    ['Potiron', 'pot tir rond'], ['Cardamome', 'car dame homme'], ['Poulet', 'pou lait'],
    ['Pommeau', 'pomme eau']
  ],
  science: [
    ['Densité', 'dent scie thé'], ['Épidémie', 'haie pie dé mie'], ['Robotique', 'robe eau tique'],
    ['Photon', 'faux thon'], ['Paramètre', 'pas rat mètre'], ['Parabole', 'pas rat bol'],
    ['Fossile', 'faux cil'], ['Poumon', 'pou mont']
  ],
  expressions: [
    ['Tout à coup', 'toux tas cou'], ['Sans détour', 'sang dé tour', ['sans détours']],
    ['Sans queue ni tête', 'sang queue nid tête'], ['Sans foi ni loi', 'sang foie nid loi'],
    ['Faire faux bond', 'fer faux bond'], ['Rire sous cape', 'rire sou cape'],
    ['Faire chou blanc', 'fer chou blanc'], ['Faire fausse route', 'fer fosse route'],
    ['Tout compte fait', 'toux conte fée']
  ],
  people: [
    ['Descartes', 'dé cartes', ['René Descartes']], ['Picasso', 'pie casse eau', ['Pablo Picasso']],
    ['Vermeer', 'verre mer', ['Johannes Vermeer']], ['Rousseau', 'roue seau', ['Jean-Jacques Rousseau']]
  ],
  world: [
    ['Paris', 'pas riz'], ['Lima', 'lit mât'],
    ['Colorado', 'colle eau rat dos'], ['Bilbao', 'bille bas eau'], ['Vercors', 'verre cor']
  ],
  myths: [
    ['Licorne', 'lit corne'], ['Minotaure', 'mie note or'], ['Héra', 'haie rat'], ['Hélios', 'haie lit os']
  ],
  animals: [
    ['Hérisson', 'haie riz son'], ['Colibri', 'colle lit brie'], ['Toucan', 'toux camp'],
    ['Souris', 'sou riz'], ['Raton', 'rat thon'], ['Cachalot', 'cache halo'],
    ['Tourteau', 'tour tôt'], ['Corail', 'cor ail']
  ],
  characters: [['Rondoudou', 'rond doudou']],
  music: [['Disco', 'disque eau'], ['Cornet', 'cor nez']],
  cinema: [['Cinéma', 'scie nez mât'], ['Photo', 'faux tôt', ['photographie']]]
};

export const rebusEntries = Object.entries(puzzles).flatMap(([category, entries]) =>
  entries.map(([answer, sounds, aliases = []]) => {
    const parts = sounds.split(' ');
    const assetId = createHash('sha256').update('kikalmo-rb2/' + sounds).digest('hex').slice(0, 16);
    const captions = parts.map(key => {
      if (!descriptions[key]) throw new Error('Description de dessin manquante : ' + key);
      return descriptions[key];
    });
    return { category, answer, aliases, sounds, image: '/quiz/rebus/' + assetId + '.webp',
      imageAlt: 'De gauche à droite, ' + captions.join(', puis ') + '.',
      explain: parts.join(' + ') + ' → ' + answer + '.' };
  })
);

export function rebusEdition(bank) {
  const result = [...bank];
  for (const category of Object.keys(puzzles)) {
    const wanted = rebusEntries.filter(item => item.category === category);
    const slots = bank.map((row, index) => ({ row, index })).filter(({ row }) => row.quiz?.category === category);
    const legacy = slots.filter(({ row }) => row.quiz.type === 'rebus');
    const extras = slots.filter(({ row: { quiz } }) => quiz.id.startsWith('bank1000-') && quiz.type === 'qcm' &&
      !quiz.image && !quiz.audio && !quiz.src).reverse();
    if (legacy.length > wanted.length || legacy.length + extras.length < wanted.length) {
      throw new Error('Nombre de cases de rébus incompatible pour ' + category);
    }
    const held = new Map();
    const used = new Set();
    // Preserve any previously installed image, then the old rebus with the same
    // solution. Fill the remaining legacy slots before allocating new ones.
    for (const item of wanted) {
      const existing = legacy.find(({ row, index }) => !used.has(index) &&
        (row.quiz.image === item.image || row.quiz.answer.toLocaleLowerCase('fr') === item.answer.toLocaleLowerCase('fr')));
      if (existing) { held.set(item.image, existing); used.add(existing.index); }
    }
    const free = [...legacy.filter(({ index }) => !used.has(index)), ...extras];
    for (const item of wanted) {
      const { row, index } = held.get(item.image) || free.shift();
      result[index] = { answer: item.answer, theme: row.theme, wiki: '', hint: '', aliases: item.aliases,
        quiz: { id: row.quiz.id, family: 'image-rebus-' + item.image.split('/').at(-1).split('.')[0],
          type: 'rebus', category, prompt: category === 'expressions' ? 'Quelle expression forment ces images ?' : 'Quel mot forment ces images ?', answer: item.answer, aliases: item.aliases,
          image: item.image, imageAlt: item.imageAlt, explain: item.explain } };
    }
  }
  return result;
}
