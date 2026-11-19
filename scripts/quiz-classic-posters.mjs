import {readFileSync} from 'node:fs';

const manifest = JSON.parse(readFileSync(new URL('../data/quiz-classic-poster-sources.json', import.meta.url), 'utf8'));
const cards = [
  {
    title:'La Ruée vers l’or',
    prompt:'Dans quel film Charlot cherche-t-il fortune dans le Klondike ?',
    imageAlt:'Un vagabond emmitouflé, assis dans une petite cabane en bois.',
    options:['La Ruée vers l’or', 'Les Lumières de la ville', 'La Croisière du Navigator', 'L’Opinion publique'],
    explain:'La cabane du prospecteur est au cœur de La Ruée vers l’or, réalisé par Charlie Chaplin.',
  },
  {
    title:'Le Kid', prompt:'Quel film de Chaplin montre ce duo ?',
    imageAlt:'Un homme serre un petit garçon contre lui.',
    aliases:['The Kid','Le Gosse'],
    explain:'Le Kid réunit Charlie Chaplin et Jackie Coogan dans le rôle de l’enfant recueilli par Charlot.',
  },
  {
    title:'La Passion de Jeanne d’Arc', prompt:'Quel film de Carl Theodor Dreyer reconnais-tu sur cette affiche ?',
    imageAlt:'Un visage tourné vers le ciel est entouré de flammes et de figures en retrait.',
    options:['La Passion de Jeanne d’Arc','Le Procès de Jeanne d’Arc','La Merveilleuse Vie de Jeanne d’Arc','Jeanne la Pucelle'],
    explain:'Renée Falconetti joue Jeanne dans le film muet de Dreyer, sorti en 1928. Cette affiche américaine date de 1929.',
  },
  {
    title:'Le Fantôme de l’Opéra', prompt:'Quel film avec Lon Chaney se déroule dans les coulisses du palais Garnier ?',
    imageAlt:'Une silhouette vêtue de rouge domine les toits et un dôme parisien.',
    aliases:['The Phantom of the Opera','Phantom of the Opera','Le Fantôme de l’Opéra de Paris'],
    explain:'Lon Chaney incarne le mystérieux occupant des souterrains de l’opéra de Paris dans le film de 1925.',
  },
  {
    title:'Monte là-dessus !', prompt:'Dans quelle comédie Harold Lloyd finit-il suspendu à une horloge ?',
    imageAlt:'Une foule se presse devant le comptoir d’un grand magasin.',
    options:['Monte là-dessus !','Vive le sport !','Le Mécano de la Générale','Les Fiancées en folie'],
    explain:'Dans Monte là-dessus ! (Safety Last!), Harold Lloyd travaille dans un grand magasin avant de gravir la façade.',
  },
  {
    title:'Le Cabinet du docteur Caligari', prompt:'Quel film expressionniste met en scène le somnambule Cesare ?',
    imageAlt:'Une silhouette sombre se penche sur un corps, au milieu de lignes brisées.',
    aliases:['Le Cabinet du Dr Caligari','Das Cabinet des Dr. Caligari','Caligari','Cabinet de Caligari','The Cabinet of Dr. Caligari'],
    explain:'Cette affiche de 1920 emploie les perspectives anguleuses du film de Robert Wiene.',
  },
  {
    title:'Notre-Dame de Paris', prompt:'Quel roman de Victor Hugo inspire le film où danse cette jeune bohémienne ?',
    imageAlt:'Une danseuse se cambre devant une foule, une petite chèvre à ses pieds.',
    options:['Notre-Dame de Paris','L’Homme qui rit','Les Misérables','Les Travailleurs de la mer'],
    explain:'Le film de 1923 adapte Notre-Dame de Paris. Lon Chaney y joue Quasimodo et Patsy Ruth Miller, Esmeralda.',
  },
  {
    title:'Le Monde perdu', prompt:'Quelle aventure de Conan Doyle suit des explorateurs sur un plateau peuplé de dinosaures ?',
    imageAlt:'La mâchoire ouverte d’un grand reptile surgit sur fond bleu.',
    aliases:['The Lost World','Lost World','Le Monde perdu de Conan Doyle'],
    explain:'Cette affiche est celle du Monde perdu de 1925, adaptation du roman d’Arthur Conan Doyle.',
  },
  {
    title:'Les Temps modernes', prompt:'En quelle année est sorti ce film où Charlot travaille à la chaîne ?',
    imageAlt:'Un ouvrier moustachu en salopette lève les bras près de machines.',
    answer:'1936', options:['1929','1931','1936','1940'],
    explain:'Les Temps modernes est sorti en 1936. Charlot tente de suivre la cadence d’une usine.',
  },
  {
    title:'La Nuit de tous les mystères', prompt:'Dans quel film Vincent Price invite-t-il cinq inconnus à passer la nuit dans une maison hantée ?',
    imageAlt:'Un grand squelette tient une corde au-dessus d’une femme suspendue et d’une maison sinistre.',
    options:['La Nuit de tous les mystères','La Maison du diable','Le Désosseur de cadavres','Le Masque de la mort rouge'],
    explain:'William Castle a réalisé La Nuit de tous les mystères (House on Haunted Hill). L’affiche est datée de 1958 et le film est sorti aux États-Unis en 1959.',
  },
  {
    title:'La Petite Boutique des horreurs', prompt:'Quel film de Roger Corman met en scène un apprenti fleuriste et une plante carnivore ?',
    imageAlt:'Une plante aux mâchoires ouvertes se penche sur un homme au chapeau dans une boutique.',
    aliases:['The Little Shop of Horrors','Little Shop of Horrors','La Petite Boutique des horreurs de Roger Corman'],
    explain:'Cette affiche est celle du film de Roger Corman sorti en 1960, qui a ensuite inspiré la comédie musicale.',
  },
  {
    title:'L’Attaque de la femme de 50 pieds', prompt:'Quel film de science-fiction montre cette géante au-dessus d’une autoroute ?',
    imageAlt:'Une femme gigantesque tient une voiture dans la main au-dessus d’un échangeur routier.',
    options:['L’Attaque de la femme de 50 pieds','L’Homme qui rétrécit','Le Fantastique Homme colosse','La Femme qui rétrécit'],
    explain:'Cette affiche de Reynold Brown annonce Attack of the 50 Foot Woman, sorti en 1958.',
  },
];

export function classicPostersEdition(bank) {
  const edited = bank.slice();
  const slots = [];
  const installed = new Map();
  bank.forEach(({quiz:q},index) => {
    if (q?.category !== 'cinema') return;
    if (q.family?.startsWith('classic-poster:')) installed.set(q.family, index);
    else if (q.id.startsWith('bank1000-') && ['write','qcm'].includes(q.type) &&
      !q.image && !q.audio && !q.revealImage && !q.src && !q.visual && !q.tune) slots.push(index);
  });
  for (const card of cards) {
    const source = manifest.find(s => s.title===card.title);
    if (!source) throw Error('Missing licensed source for '+card.title);
    const family = 'classic-poster:'+source.image.split('/').pop().split('.')[0];
    const slot = installed.get(family) ?? slots.pop();
    if (slot === undefined) throw Error('Not enough non-media cinema questions');
    const original = bank[slot];
    const quiz = {
      id:original.quiz.id, category:'cinema', family, poster:true, type:card.options?'qcm':'write',
      prompt:card.prompt, answer:card.answer || card.title, aliases:card.aliases || [],
      ...(card.options ? {options:card.options} : {}), image:source.image, imageAlt:card.imageAlt,
      revealImage:source.revealImage, imageCredit:source.credit+' · '+source.posterYear+' · '+source.rights,
      sources:[source.filePage,...source.additionalSources], explain:card.explain,
    };
    edited[slot]={...original, answer:quiz.answer, aliases:quiz.aliases, wiki:'', hint:'', quiz};
  }
  return edited;
}
