import { createHash } from 'node:crypto';

// The renderer reads these same session identifiers. No artist recordings or external services are used.
const originals = [
  ['disco', 'À quelle fréquence la grosse caisse frappe-t-elle dans ce groove house ?', 'Sur chacun des quatre temps', ['Sur les temps 2 et 4', 'Une fois par mesure', 'Uniquement à contretemps'], 'Le son grave et court marque les quatre temps. La charleston ouverte répond entre les coups.'],
  ['trap', 'Quelle percussion accélère en rafales au-dessus de la basse ?', 'La charleston', ['La caisse claire', 'La grosse caisse', 'Le tom basse'], 'Les petits « ts » métalliques passent des croches aux roulements très serrés.'],
  ['breaks', 'À quel style fait penser ce break rapide sur une basse profonde ?', 'Drum and bass', ['Deep house', 'Trip-hop', 'Reggaeton'], 'La batterie cassée court à 174 BPM tandis que la basse tient des notes longues.'],
  ['dembow', 'Quel style reconnais-tu à ce balancement de grosse caisse et de caisse claire ?', 'Reggaeton', ['Techno', 'Jungle', 'Disco'], 'Le rythme dembow fait alterner deux accents de caisse claire asymétriques avec les pulsations graves.'],
  ['retro', 'Quel son porte le thème principal de cet extrait synthwave ?', 'Un synthé à oscillateurs désaccordés', ['Un piano électrique', 'Une basse pincée', 'Des cloches FM'], 'Deux oscillateurs légèrement désaccordés donnent au thème son épaisseur et son léger battement.'],
  ['garage', 'Comment sont espacées les petites percussions du motif ?', 'Elles alternent un intervalle long et un court', ['Elles accélèrent sans arrêt', 'Elles gardent des intervalles égaux', 'Elles ralentissent sans arrêt'], 'Une frappe sur deux est retardée, ce qui donne au motif son balancement shuffle.'],
  ['echo', 'Quel effet prolonge chaque note de ce synthé ?', 'Un écho', ['Un trémolo', 'Une distorsion', 'Un glissando'], 'Chaque attaque est suivie de répétitions espacées de la même durée, de moins en moins fortes.'],
  ['halftime', 'Sur quel temps tombe la caisse claire de ce beat à quatre temps ?', 'Le troisième', ['Le premier', 'Le deuxième', 'Le quatrième'], 'Compte les quatre pulsations de charleston. La caisse claire arrive une seule fois, sur la troisième.'],
  ['arp', 'Comment appelle-t-on cette façon de jouer les notes d’un accord successivement ?', 'Un arpège', ['Une pédale', 'Un glissando', 'Un trille'], 'Le synthé parcourt les différentes hauteurs de l’accord une par une.'],
  ['filter', 'Que devient le son de la nappe alors que les notes restent tenues ?', 'Il devient plus brillant', ['Il descend dans le grave', 'Il passe en trémolo', 'Il devient de plus en plus sourd'], 'Le filtre passe-bas s’ouvre progressivement et laisse entendre davantage d’harmoniques aiguës.'],
  ['tom', 'Dans quel sens évolue la hauteur des toms du dernier roulement ?', 'De l’aigu vers le grave', ['Du grave vers l’aigu', 'Elle reste identique', 'Elle monte puis redescend'], 'Les quatre frappes finales passent successivement d’un tom aigu à un tom basse.'],
  ['stop', 'Que se passe-t-il à la fin de la première mesure ?', 'Tout le groupe marque un silence', ['Le tempo double', 'La basse joue seule', 'La caisse claire joue seule'], 'La musique s’interrompt sur le dernier temps puis tout le groove repart ensemble.'],
  ['slide', 'Comment la basse passe-t-elle de sa première hauteur à la deuxième ?', 'Elle glisse entre les deux notes', ['Elle joue une gamme par paliers', 'Elle alterne très vite les deux notes', 'Elle répète la première note'], 'L’oscillateur de basse glisse continûment vers la note aiguë. Cet effet est un portamento.'],
  ['bell', 'Quel timbre métallique joue la petite mélodie de ce beat phonk ?', 'Une cloche de boîte à rythmes', ['Une nappe de cordes', 'Une flûte soufflée', 'Un piano électrique'], 'Il s’agit d’une imitation de cowbell électronique accordée, sèche et métallique.'],
  ['reverse', 'Quel effet de percussion annonce la reprise du beat ?', 'Une cymbale à l’envers', ['Un coup de caisse claire étouffé', 'Une descente de toms', 'Un roulement de grosse caisse'], 'Le souffle de cymbale enfle jusqu’à la reprise, au contraire de la décroissance d’une frappe normale.'],
  ['three', 'Combien de temps comptes-tu dans chaque mesure de cette valse électronique ?', 'Trois', ['Deux', 'Quatre', 'Cinq'], 'Après le premier temps grave, deux accords brefs dessinent le « un-deux-trois ».'],
  ['octave', 'Quel intervalle alterne la basse de cette boucle disco ?', 'Une octave', ['Une tierce', 'Une quinte', 'Un demi-ton'], 'La basse alterne la même note dans deux registres. La fréquence de la note aiguë est doublée.'],
  ['pad', 'Quel type de son occupe l’arrière-plan pendant toute la phrase ?', 'Une nappe de synthé', ['Une succession de pizzicatos', 'Un arpège de clochettes', 'Un accord de piano plaqué'], 'Les accords tenus, à l’attaque douce, forment la nappe continue sous les percussions.'],
  ['intro', 'Après combien de coups de grosse caisse la basse fait-elle son entrée ?', 'Quatre', ['Deux', 'Trois', 'Huit'], 'Les quatre premiers coups restent seuls. La note de basse entre exactement au début de la deuxième mesure.'],
  ['trem', 'Qu’est-ce qui oscille sur cette note tenue ?', 'Son volume', ['Sa hauteur', 'Sa position dans l’accord', 'La vitesse du morceau'], 'La hauteur reste fixe tandis que le son pulse régulièrement, par effet de trémolo.'],
  ['transpose', 'Que fait le synthé quand il reprend son motif ?', 'Il le rejoue plus aigu', ['Il le rejoue plus grave', 'Il inverse les notes', 'Il le joue deux fois plus vite'], 'La deuxième phrase garde le même rythme et les mêmes intervalles, mais commence cinq demi-tons plus haut.'],
  ['fade', 'Comment évolue l’ensemble du mix pendant l’extrait ?', 'Il s’efface progressivement', ['Il augmente progressivement', 'Seule la basse disparaît', 'Le tempo ralentit progressivement'], 'Le niveau de tous les instruments baisse ensemble, sans changement de tempo. C’est un fondu de sortie.'],
  ['double', 'Que fait le synthé dans la seconde moitié du passage ?', 'Il double le débit de ses notes', ['Il joue deux fois moins de notes', 'Il reste sur une seule note tenue', 'Il décale tout d’un temps'], 'Le synthé passe des croches aux doubles croches. La pulsation de batterie reste fixe.'],
  ['reply', 'Quel instrument répond à la première phrase de clavier ?', 'Un synthé grave', ['Le même clavier dans l’aigu', 'Une cymbale ouverte', 'Une série de toms'], 'La première phrase est jouée au piano électrique et sa réponse reprend le rythme dans le registre grave.'],
];

const discographies = {
  daft:'https://www.daftpunk.com/randomaccessmemories/',
  angele:'https://universalmusic.fr/artistes/32179836296',
  stromae:'https://www.universalmusic.ca/2022/03/04/stromae-releases-highly-anticipated-third-studio-album-multitude-today/',
  justice:'https://justice-church.myshopify.com/pages/album/hyperdrama',
  billie:'https://store.billieeilish.com/products/hit-me-hard-and-soft-digital-album',
};
const discographyQuestions = [
  ['lucky', 'daft', 'Qui joue la guitare funk sur « Get Lucky » de Daft Punk ?', 'Nile Rodgers', ['Mark Ronson', 'Prince', 'Lenny Kravitz'], 'Le guitariste de Chic accompagne la voix de Pharrell Williams.'],
  ['instant', 'daft', 'Quel chanteur de rock prête sa voix à « Instant Crush » ?', 'Julian Casablancas', ['Damon Albarn', 'Alex Turner', 'Brandon Flowers'], 'Le chanteur des Strokes est invité sur ce morceau de Daft Punk.'],
  ['ram', 'daft', 'En quelle année Daft Punk a-t-il sorti Random Access Memories ?', '2013', ['2010', '2015', '2017'], 'L’album est paru en mai 2013, peu après le single « Get Lucky ».'],
  ['fever', 'angele', 'Avec quelle chanteuse Angèle interprète-t-elle « Fever » ?', 'Dua Lipa', ['Rita Ora', 'Clara Luciani', 'Zara Larsson'], 'Les deux chanteuses alternent anglais et français sur ce duo de 2020.'],
  ['oubli', 'angele', 'Quel rappeur belge chante avec Angèle sur « Tout oublier » ?', 'Roméo Elvis', ['Damso', 'Hamza', 'Caballero'], 'Roméo Elvis et sa sœur Angèle ont enregistré ce duo pour Brol.'],
  ['brol', 'angele', 'En quelle année est sorti Brol, le premier album d’Angèle ?', '2018', ['2015', '2016', '2020'], 'Brol est sorti en octobre 2018.'],
  ['journal', 'stromae', 'Quel titre Stromae a-t-il chanté au journal de 20 heures de TF1 en 2022 ?', 'L’Enfer', ['Santé', 'Formidable', 'Fils de joie'], 'Il a répondu en chanson à la dernière question de l’entretien avec « L’Enfer ».'],
  ['multitude', 'stromae', 'Quel titre de Stromae porte un toast aux travailleurs de l’ombre ?', 'Santé', ['Carmen', 'Mon amour', 'Tous les mêmes'], '« Santé », paru avant Multitude, célèbre celles et ceux qui travaillent pendant que d’autres font la fête.'],
  ['neverender', 'justice', 'Avec quel projet australien Justice a-t-il enregistré « Neverender » ?', 'Tame Impala', ['Empire of the Sun', 'RÜFÜS DU SOL', 'The Avalanches'], 'Justice invite Tame Impala sur « Neverender » et sur « One Night/All Night ».'],
  ['hyperdrama', 'justice', 'Sur quel album de Justice trouve-t-on « Generator » et « Neverender » ?', 'Hyperdrama', ['Woman', 'Cross', 'Audio, Video, Disco.'], 'Les deux titres figurent sur Hyperdrama, le quatrième album studio du duo.'],
  ['birds', 'billie', 'Sur quel disque de Billie Eilish trouve-t-on « Birds of a Feather » ?', 'Hit Me Hard and Soft', ['Happier Than Ever', 'Don’t Smile at Me', 'When We All Fall Asleep, Where Do We Go?'], '« Birds of a Feather » occupe la quatrième place sur la liste des titres du disque.'],
  ['chihiro', 'billie', 'Quel morceau de Billie Eilish suit « Lunch » et précède « Birds of a Feather » ?', 'Chihiro', ['Wildflower', 'Blue', 'The Diner'], '« Chihiro » est le troisième titre de Hit Me Hard and Soft.'],
];

export const musicClipKeys = [...originals.map(row => row[0]), 'jacques', 'clair', 'maman', 'joy', 'jingle', 'birthday'];
export function musicAsset(key) {
  const tag = createHash('sha256').update('kikalmo-mix-01:' + key).digest('hex').slice(0, 12);
  return '/quiz/music/' + tag + '.mp3';
}
const arrangements = {
  jacques: 'un groove nu-disco',
  clair: 'une production lo-fi',
  maman: 'un arrangement future garage',
  joy: 'une production synthwave',
  jingle: 'une rythmique drum and bass',
  birthday: 'un arrangement de pop électronique à trois temps',
};

export function musicEdition(bank) {
  const chosen = new Set();
  const byFamily = new Map(bank.filter(x => x.quiz?.family).map(x => [x.quiz.family, x]));
  const eligible = bank.filter(({quiz:q}) => q?.category === 'music' && q.id.startsWith('bank1000-') &&
    ['qcm','write'].includes(q.type) && !q.audio && !q.image && !q.src && !q.visual && !q.family?.startsWith('discography:'))
    .sort((a,b) => a.quiz.id.localeCompare(b.quiz.id));
  const editions = new Map();
  function place(record, question) {
    if (!record || chosen.has(record.quiz.id)) throw new Error('Invalid music edition slot');
    chosen.add(record.quiz.id);
    const newRecord = {theme:record.theme, wiki:'', hint:'', answer:question.answer, quiz:question};
    if(question.aliases?.length) newRecord.aliases = question.aliases;
    editions.set(record.quiz.id,newRecord);
  }
  for (const [key, prompt, answer, distractors, explain] of originals) {
    const family = 'studio:' + key;
    const slot = byFamily.get(family) ?? eligible.shift();
    if(!slot) throw new Error('Insufficient music category slots');
    const options = [...distractors];
    options.splice(parseInt(musicAsset(key).split('/').pop().slice(0,2),16) % 4, 0, answer);
    place(slot, {id:slot.quiz.id, category:'music', family, type:'qcm', prompt, answer, options, explain,
      audio:musicAsset(key), audioLabel:'Écouter l’extrait'});
  }
  for (const [key, source, prompt, answer, distractors, explain] of discographyQuestions) {
    const family = 'discography:' + key;
    const slot = byFamily.get(family) ?? eligible.shift();
    if(!slot) throw new Error('Insufficient music category slots');
    const options = [...distractors];
    options.splice(createHash('sha256').update(family).digest()[0] % 4, 0, answer);
    place(slot, {id:slot.quiz.id, category:'music', family, type:'qcm', prompt, answer,
      options, explain, sources:[discographies[source]]});
  }
  for (const [key, style] of Object.entries(arrangements)) {
    const slot = bank.find(x => x.quiz?.id === 'audio-'+key);
    if(!slot) throw new Error('Missing legacy music slot '+key);
    const {id, family, aliases, answer} = slot.quiz;
    place(slot, {id, family, aliases, answer, category:'music', type:'write', prompt:'Quelle mélodie reconnais-tu dans cet arrangement ?',
      explain:'« '+answer+' », rejouée sur '+style+'.', audio:musicAsset(key), audioLabel:'Écouter l’extrait'});
  }
  return bank.map(x=>editions.get(x.quiz?.id) ?? x);
}
