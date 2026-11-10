import { readFileSync } from 'node:fs';

// Each of these prompts describes an audible event in its matching studio clip.
const earGames = {
  disco: ['Quelle danse évoque cette boucle de club ?', 'La house', 'Le tango', 'La valse', 'La bossa nova', 'La grosse caisse régulière et les contretemps métalliques donnent son mouvement à la house.'],
  trap: ['Quel son semble crépiter en rafales ?', 'Les petits coups de charleston', 'La basse', 'La grosse caisse', 'Un claquement de mains', 'Écoute les frappes métalliques et très courtes dans l’aigu.'],
  breaks: ['Quel style reconnais-tu dans ce beat rapide et saccadé ?', 'Drum and bass', 'Trip-hop', 'Reggaeton', 'Deep house', 'La batterie rapide et syncopée sur une basse tenue évoque la drum and bass.'],
  dembow: ['Quel style porte cette boucle de danse ?', 'Reggaeton', 'Disco', 'Valse', 'Drum and bass', 'La batterie reprend le balancement du dembow, caractéristique du reggaeton.'],
  retro: ['Quel instrument mène cette mélodie rétro ?', 'Un synthétiseur', 'Un piano acoustique', 'Une guitare sèche', 'Un saxophone', 'Le thème est joué par un synthétiseur au son ample et légèrement vibrant.'],
  garage: ['Comment dansent les petites percussions rapides ?', 'Elles sautillent par paires', 'Elles ralentissent sans arrêt', 'Elles finissent par un roulement continu', 'Elles se taisent dès le début', 'Les espacements alternent entre long et court, ce qui donne le balancement.'],
  echo: ['Que semble faire le son après chaque attaque ?', 'Rebondir comme un écho', 'Glisser vers le grave', 'Gronder sans interruption', 'S’arrêter net', 'On entend les répétitions se perdre au loin.'],
  halftime: ['Comment décrirais-tu le rythme de cet extrait ?', 'Un beat trap lourd et espacé', 'Une valse tournoyante', 'Une house à quatre grosses caisses égales', 'Une marche militaire', 'La caisse claire espacée laisse beaucoup de place aux graves et aux frappes aiguës.'],
  arp: ['Le clavier semble monter et descendre. Comment joue-t-il ?', 'Un son après l’autre', 'Tous les sons ensemble', 'Un seul son tenu', 'Un glissement continu', 'On entend distinctement les petites marches successives de la phrase.'],
  filter: ['Comment change la couleur du son tenu ?', 'Elle s’éclaircit progressivement', 'Elle devient de plus en plus sourde', 'Elle devient muette d’un coup', 'Elle descend en continu', 'Les aigus deviennent progressivement plus présents.'],
  tom: ['Vers où dégringolent les tambours de la fin ?', 'De l’aigu vers le grave', 'Du grave vers l’aigu', 'Ils restent au même niveau', 'Ils montent puis redescendent', 'Le dernier roulement parcourt les toms du plus aigu au plus grave.'],
  stop: ['Quelle surprise coupe le groove ?', 'Un silence de tout le groupe', 'Une voix parlée', 'Une sirène', 'Un départ deux fois plus rapide', 'Tous les instruments s’arrêtent ensemble un instant avant la reprise.'],
  slide: ['Comment se déplace le son grave ?', 'Il glisse comme une sirène', 'Il rebondit en écho', 'Il reste figé', 'Il éclate en petits claquements', 'La basse relie les hauteurs d’un seul mouvement.'],
  bell: ['Quel son mène ce beat phonk ?', 'Une cloche métallique', 'Une flûte', 'Une guitare acoustique', 'Une trompette', 'La petite cloche électronique accordée donne au motif sa couleur sèche et métallique.'],
  reverse: ['Quel bruit arrive juste avant que le rythme reparte ?', 'Un souffle qui enfle', 'Un moteur qui cale', 'Un sifflement qui descend', 'Un claquement sec et isolé', 'La cymbale retournée produit un souffle de plus en plus fort.'],
  three: ['Quelle danse reconnais-tu dans cette boucle ?', 'Une valse', 'Un tango', 'Une salsa', 'Un rock à quatre temps', 'L’accent grave suivi de deux appuis légers dessine la valse.'],
  octave: ['La basse fait des allers-retours entre…', 'Un son grave et un son aigu', 'Deux côtés du casque', 'Du bruit et un silence complet', 'Une voix et une batterie', 'La même note saute entre deux registres.'],
  pad: ['Quel son reste derrière la batterie ?', 'Une longue nappe de synthé', 'Des claquements de doigts', 'Une guitare acoustique grattée', 'Un solo de trompette', 'L’accord de synthétiseur reste suspendu derrière les frappes.'],
  intro: ['Quel élément arrive après les premiers battements sourds ?', 'Une basse', 'Une voix', 'Une flûte', 'Une cymbale seule', 'Après les coups de grosse caisse, la basse entre avec un son grave et soutenu.'],
  trem: ['Qu’est-ce qui change sur ce son tenu ?', 'Son volume monte et descend', 'Il devient de plus en plus aigu', 'Il finit par un coup de cymbale', 'Il passe du clavier à la guitare', 'Le son reste à la même hauteur mais son intensité pulse.'],
  transpose: ['Comment revient le petit refrain du synthé ?', 'Plus aigu', 'Plus grave', 'En sens inverse', 'Beaucoup plus lent', 'Le synthé rejoue le même dessin dans un registre plus aigu.'],
  fade: ['Comment finit ce passage ?', 'Tout le son s’efface en douceur', 'Tout devient brusquement plus fort', 'Un instrument part en solo', 'Le rythme ralentit jusqu’à l’arrêt', 'Le mix baisse progressivement, comme un morceau qui se termine en fondu.'],
  double: ['Que fait le synthé dans la deuxième moitié ?', 'Il enchaîne les sons plus vite', 'Il les espace davantage', 'Il tient un son continu', 'Il disparaît du mix', 'Le synthé joue deux fois plus de petites impulsions tandis que la batterie garde le tempo.'],
  reply: ['Qui répond à la première phrase du clavier ?', 'Un synthé grave', 'Une cymbale', 'Une flûte aiguë', 'Un roulement de tambours', 'Après le clavier électrique, une réponse plus grave reprend son rythme.'],
};
const extraAliases = {
  'audio-maman': ['ABC', 'Alphabet Song', 'La chanson de l’alphabet', 'Baa, Baa, Black Sheep', 'Brille, brille, petite étoile'],
  'audio-jacques': ['Brother John'], 'audio-birthday': ['Bon anniversaire'], 'audio-joy': ['Hymne à la joie', 'Ode to Joy'],
};

// Upgrade in place: room decks persist numeric indices across a publication.
export function musicListeningEdition(bank) {
  const tunes = JSON.parse(readFileSync(new URL('../data/quiz-blindtest-tunes.json', import.meta.url), 'utf8'));
  const edits = new Map();
  const slots = bank.filter(({quiz:q}) => q?.category === 'music' && q.id.startsWith('bank1000-')
    && q.type === 'qcm' && !q.audio && !q.image && !q.src && q.family?.startsWith('fact:'))
    .sort((a,b) => a.quiz.id.localeCompare(b.quiz.id));
  for (const row of bank) {
    const q = row.quiz;
    if (!q?.audio || q.category !== 'music') continue;
    if (q.family?.startsWith('studio:')) {
      const [prompt, answer, a, b, c, explain] = earGames[q.family.slice(7)];
      edits.set(q.id,{...q,prompt,answer,aliases:[],options:[answer,a,b,c],explain,audioRole:'ear'});
    } else if (q.id.startsWith('audio-')) {
      edits.set(q.id,{...q,prompt:'Quel air reconnais-tu ?',audioRole:'title',
        aliases:[...new Set([...(q.aliases || []),...(extraAliases[q.id] || [])])]});
    }
  }
  for (const [index, tune] of tunes.entries()) {
    const family = 'blindtest:'+tune.key;
    const slot = bank.find(row => row.quiz?.family===family) ?? slots.shift();
    if (!slot) throw Error('No music slot for '+family);
    const multipleChoice = index % 3 !== 2;
    edits.set(slot.quiz.id,{id:slot.quiz.id,category:'music',family,type:multipleChoice?'qcm':'write',prompt:'Quel air reconnais-tu ?',answer:tune.title,
      aliases:tune.aliases||[],...(multipleChoice?{options:[tune.title,...tune.distractors]}:{}),audio:tune.audio,
      audioLabel:'Écouter l’extrait',audioRole:'title',explain:tune.explanation});
  }
  return bank.map(row=>{
    const q = edits.get(row.quiz?.id);
    return q ? {theme:row.theme, wiki:'', hint:'', answer:q.answer, aliases:q.aliases||[], quiz:q} : row;
  });
}
