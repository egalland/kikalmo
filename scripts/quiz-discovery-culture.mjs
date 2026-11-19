import {createHash} from 'node:crypto';

const nasa = suffix => 'https://science.nasa.gov/'+suffix+'/';
const unesco = id => 'https://whc.unesco.org/en/list/'+id+'/';
const zoo = name => 'https://animals.sandiegozoo.org/animals/'+name;
const met = id => 'https://www.metmuseum.org/art/collection/search/'+id;

// Each tuple names the thing a player can actually distinguish, three adjacent alternatives,
// a post-round explanation and the institution or collection documenting the answer.
const cards = {
  science: [
    ['Quelle lune de Jupiter est couverte de volcans actifs ?', 'Io', ['Europe','Ganymède','Callisto'], 'Io est déformée par les forces de marée, ce qui entretient son activité volcanique.',nasa('jupiter/jupiter-moons/io')],
    ['Sur quelle lune de Saturne trouve-t-on des lacs de méthane liquide ?', 'Titan', ['Encelade','Rhéa','Japet'], 'Sur Titan, le méthane et l’éthane peuvent rester liquides à la surface.',nasa('saturn/moons/titan')],
    ['Quelle lune de Saturne projette des jets de glace depuis son pôle Sud ?', 'Encelade', ['Titan','Mimas','Japet'], 'Ces jets s’échappent de fractures dans la croûte de glace d’Encelade.',nasa('saturn/moons/enceladus')],
    ['Quel satellite de Jupiter, plus grand que Mercure, possède son propre champ magnétique ?', 'Ganymède', ['Europe','Callisto','Io'], 'Ganymède est le plus grand satellite du Système solaire.',nasa('jupiter/jupiter-moons/ganymede')],
    ['Quelle planète tourne si lentement que sa rotation dure plus longtemps que son année ?', 'Vénus', ['Mercure','Mars','Jupiter'], 'Vénus tourne sur elle-même en environ 243 jours terrestres et autour du Soleil en 225 jours.',nasa('venus/venus-facts')],
    ['Quelle planète compte Phobos et Déimos parmi ses satellites ?', 'Mars', ['Jupiter','Saturne','Neptune'], 'Phobos et Déimos sont les deux petites lunes de Mars.',nasa('mars/moons')],
    ['Quelle planète boucle une année en seulement 88 jours terrestres ?', 'Mercure', ['Vénus','Mars','Jupiter'], 'Son orbite, la plus proche du Soleil, est aussi celle que l’on parcourt le plus rapidement.',nasa('mercury/facts')],
    ['Quelle géante a un axe incliné d’environ 98°, comme si elle roulait sur son orbite ?', 'Uranus', ['Neptune','Saturne','Jupiter'], 'Les pôles d’Uranus pointent presque dans le plan de son orbite.',nasa('uranus/facts')],
    ['Sur quelle planète trouverait-on le volcan Olympus Mons ?', 'Mars', ['Vénus','Mercure','Terre'], 'Olympus Mons est un volcan bouclier géant de Mars.',nasa('mars/facts')],
    ['Quelle grande lune orbite autour de Neptune en sens inverse de la rotation de la planète ?', 'Triton', ['Titan','Ganymède','Phobos'], 'Cette orbite rétrograde est l’un des indices qui suggèrent que Triton a été capturé.',nasa('neptune/moons/triton')],
  ],
  world: [
    ['Dans quel pays peut-on traverser le Sîq pour atteindre les façades de Pétra ?', 'Jordanie', ['Égypte','Liban','Syrie'], 'Le Sîq est le défilé qui mène au cœur de l’ancienne cité nabatéenne.',unesco(326)],
    ['Près de quelle ville cambodgienne se trouvent les temples d’Angkor ?', 'Siem Reap', ['Phnom Penh','Battambang','Kampot'], 'Le parc archéologique d’Angkor se situe dans la province de Siem Reap.',unesco(668)],
    ['Quelle cité inca domine la vallée de l’Urubamba depuis une crête des Andes ?', 'Machu Picchu', ['Chan Chan','Tiwanaku','Caral'], 'Machu Picchu occupe une crête du Pérou au-dessus de la vallée.',unesco(274)],
    ['Dans quelle ville indienne le Taj Mahal se dresse-t-il près de la Yamuna ?', 'Agra', ['Jaipur','Delhi','Lucknow'], 'Le mausolée de marbre blanc a été édifié à Agra sous les Moghols.',unesco(252)],
    ['Quelle ville d’Ouzbékistan est célèbre pour les trois médersas du Régistan ?', 'Samarcande', ['Boukhara','Khiva','Tachkent'], 'Les trois médersas encadrent le Régistan au centre historique de Samarcande.',unesco(603)],
    ['Dans quel pays se trouvent Tombouctou et sa mosquée de Djingareyber ?', 'Mali', ['Niger','Mauritanie','Sénégal'], 'Tombouctou fut un centre intellectuel et commercial du Sahara au Mali.',unesco(119)],
    ['Quel volcan a enseveli Pompéi et Herculanum en 79 de notre ère ?', 'Vésuve', ['Etna','Stromboli','Vulcano'], 'Les produits de l’éruption du Vésuve ont recouvert ces cités de Campanie.',unesco(829)],
    ['Dans quelle ville italienne les habitations troglodytes portent-elles le nom de Sassi ?', 'Matera', ['Sienne','Ravenne','Ferrare'], 'Les quartiers des Sassi s’étagent dans la roche de Matera, en Basilicate.',unesco(670)],
    ['Dans quel massif des Alpes italiennes s’élèvent les Tre Cime di Lavaredo ?', 'Dolomites', ['Alpes cottiennes','Alpes maritimes','Alpes grées'], 'Les trois aiguilles des Tre Cime font partie des Dolomites.',unesco(1237)],
    ['Quel glacier suisse s’écoule depuis le secteur de la Jungfrau et du Konkordiaplatz ?', 'Glacier d’Aletsch', ['Glacier du Rhône','Glacier de l’Aar inférieur','Glacier de Morteratsch'], 'Le grand glacier d’Aletsch naît de la réunion de plusieurs glaciers dans les Alpes bernoises.',unesco(1037)],
    ['Quelle cité romaine recevait l’eau acheminée par le pont du Gard ?', 'Nîmes', ['Arles','Avignon','Orange'], 'Le pont permettait à l’aqueduc de Nîmes de franchir le Gardon.',unesco(344)],
  ],
  animals: [
    ['Quel mammifère des forêts du Congo ressemble à une girafe aux pattes zébrées ?', 'Okapi', ['Bongo','Koudou','Nyala'], 'Les pattes rayées de l’okapi contrastent avec son corps brun. Il appartient à la famille des girafes.',zoo('okapi')],
    ['Quel amphibien du Mexique garde normalement ses branchies externes à l’âge adulte ?', 'Axolotl', ['Crapaud buffle','Salamandre tachetée','Rainette verte'], 'L’axolotl conserve les branchies plumeuses visibles de chaque côté de sa tête.',zoo('axolotl')],
    ['Quel petit mammifère du Kalahari monte la garde debout pendant que son groupe fouille le sol ?', 'Suricate', ['Fennec','Ratel','Oryctérope'], 'Le guetteur suricate scrute les environs et avertit la colonie en cas de danger.',zoo('meerkat')],
    ['Quel grand lézard vit notamment sur l’île de Rinca, dans l’archipel indonésien ?', 'Dragon de Komodo', ['Varan du Nil','Iguane marin','Monstre de Gila'], 'Rinca fait partie des îles où vit le dragon de Komodo à l’état sauvage.',zoo('komodo-dragon')],
    ['Quel oiseau nocturne de Nouvelle-Zélande porte ses narines près de la pointe du bec ?', 'Kiwi', ['Kakapo','Émeu','Casoar'], 'Le kiwi sonde le sol avec son long bec et s’aide notamment de son odorat.',zoo('kiwi')],
    ['Quel mammifère pond des œufs et détecte ses proies dans l’eau avec son bec ?', 'Ornithorynque', ['Échidné','Desman','Loutre'], 'Le bec de l’ornithorynque perçoit les signaux électriques émis par ses proies.',zoo('platypus')],
    ['Quel rongeur souterrain vit en colonies avec une reine reproductrice ?', 'Rat-taupe nu', ['Chien de prairie','Gerbille de Mongolie','Marmotte alpine'], 'La reproduction est concentrée autour d’une femelle dans la colonie du rat-taupe nu.',zoo('naked-mole-rat')],
    ['Quel mammifère sud-américain ouvre les termitières de ses griffes et se nourrit sans dents ?', 'Tamanoir', ['Tatou à neuf bandes','Coati roux','Pécari à collier'], 'Le grand fourmilier, ou tamanoir, capture les insectes à l’aide de sa longue langue.',zoo('giant-anteater')],
    ['Quel félin porte deux lignes noires reliant les yeux à la bouche, comme des larmes ?', 'Guépard', ['Léopard','Jaguar','Serval'], 'Ces traits sombres, associés aux taches pleines du pelage, aident à reconnaître le guépard.',zoo('cheetah')],
  ],
  myths: [
    ['Quelle Néréide est la mère d’Achille et lui apporte une armure forgée par Héphaïstos ?', 'Thétis', ['Amphitrite','Galatée','Psamathée'], 'Thétis obtient pour son fils une nouvelle armure après la mort de Patrocle.',met(256164)],
    ['Quel héros s’enfuit avec la tête de Méduse après l’avoir décapitée ?', 'Persée', ['Thésée','Jason','Bellérophon'], 'Persée emporte la tête de la Gorgone tandis que Pégase naît de son corps.',met(247488)],
    ['Quelle princesse donne à Thésée le fil qui le ramènera hors du labyrinthe ?', 'Ariane', ['Phèdre','Médée','Cassandre'], 'Fille de Minos, Ariane permet à Thésée de retrouver son chemin après le combat contre le Minotaure.',met(245585)],
    ['Quel musicien perd Eurydice en se retournant sur le chemin du retour des Enfers ?', 'Orphée', ['Amphion','Arion','Marsyas'], 'Orphée devait marcher devant Eurydice sans se retourner avant la fin du trajet.',met(19296)],
    ['Quel dieu nordique traverse le ciel sur un char tiré par deux boucs ?', 'Thor', ['Odin','Freyr','Heimdall'], 'Les deux boucs tirent le char de Thor, dieu du tonnerre.', 'https://collection.nationalmuseum.se/en/collection/item/26782/'],
    ['Quel Titan est enchaîné et livré à un aigle après avoir donné le feu aux hommes ?', 'Prométhée', ['Atlas','Cronos','Épiméthée'], 'L’aigle revient dévorer le foie de Prométhée dans son supplice.', 'https://resources.metmuseum.org/resources/metpublications/pdf/Etruscan_Art_in_The_Metropolitan_Museum.pdf'],
    ['Quel fils d’Hélios perd le contrôle du char du Soleil ?', 'Phaéton', ['Icare','Persée','Bellérophon'], 'Phaéton obtient de son père le droit de conduire le char, mais ne parvient pas à le maîtriser.', 'https://resources.metmuseum.org/resources/metpublications/pdf/Man_and_the_Horse_an_illustrated_history_of_equestrian_apparel.pdf'],
    ['Quel géant à un seul œil enferme Ulysse et ses compagnons dans sa grotte ?', 'Polyphème', ['Atlas','Antée','Typhon'], 'Dans l’Odyssée, Ulysse aveugle le Cyclope puis échappe à sa surveillance.', 'https://www.metmuseum.org/ko/perspectives/discovering-homer-odyssey'],
    ['Quel chasseur est transformé en cerf après avoir surpris Diane au bain ?', 'Actéon', ['Orion','Adonis','Méléagre'], 'Dans les Métamorphoses d’Ovide, les chiens d’Actéon ne reconnaissent plus leur maître.', 'https://www.nationalgallery.org.uk/paintings/titian-the-death-of-actaeon'],
    ['Quel héros athénien tue le Minotaure après avoir rejoint les jeunes envoyés en Crète ?', 'Thésée', ['Persée','Cadmos','Héraclès'], 'Thésée se mêle aux jeunes victimes envoyées par Athènes et affronte le monstre.',met(251112)],
  ],
};

// Weak historical descriptions sometimes have been rewritten earlier in this edition.
// Retain priority for the original problem slots when they are still factual QCM.
const priority = {
  world: ['e8900d1684647511','be6fb6ce069a8cae','12bb65bc2f553b50','bea34dd445b6b928','58c18f71c51fe600','0e4fcc6a80867ab3','d325a8a69eb26e6c','89a1c70fff3111da','b787c66aca889916','814409ee734259c3'],
  myths: ['15f9086582c770cb','a9cdbe521d96e306','34f7a23a1fe07bf2','d82a05a450126985','93b9fd3e626c6041','db6d43946a36a654','89fa8f864cfe3518','d3d910056a183481','88e3d36ee38475b8','77603d1d2036e7b9'],
  science:['d53a66c418b28c09','9110bbfd860cadd0','fddc33ddbb30348d','e66c3abbdc753970','53377e7a8a43b42b','b39f48b2b2cb7c6d','1a50563962c71ede','5c2c8fa9e512df3a'],
  animals:['340dadd4b9194452','c2afb3f44e78e157','4bae67cbe57554bd','f18e8c0518157774','e90198aa1d20f88e','59bd217c7480797c'],
};
function weakness(quiz) {
  const index = priority[quiz.category].indexOf(quiz.id.slice(-16));
  if (index !== -1) return 1000-index;
  const text=quiz.explain || quiz.prompt;
  if (/^(?:[^—]+ — )?(?:Espèce d’oiseaux de la famille|Une? (?:massif des Alpes|Néréide)|Divinité de la mythologie|Commune française située dans le département)/iu.test(text)) return 150;
  return 100/(1+text.length);
}

export function discoveryCultureEdition(bank) {
  const changes = new Map();
  for (const [category,questions] of Object.entries(cards)) {
    const categoryRows = bank.filter(x => x.quiz?.category===category);
    const existing = new Map(categoryRows.map(x=>[x.quiz.family,x]));
    const eligible = categoryRows.filter(({quiz:q})=>q.type==='qcm' && q.id.startsWith('bank1000-') &&
      !q.family?.startsWith('discovery:') && !q.audio && !q.image && !q.src && !q.tune)
      .sort((a,b)=>weakness(b.quiz)-weakness(a.quiz)||a.quiz.id.localeCompare(b.quiz.id));
    for (const [prompt,answer,other,explain,source] of questions) {
      const fingerprint = createHash('sha256').update(prompt).digest();
      const family = 'discovery:'+category+':'+fingerprint.toString('hex').slice(0,12);
      const slot = existing.get(family) ?? eligible.shift();
      if (!slot) throw Error('Insufficient factual slots in '+category);
      const options = [...other]; options.splice(fingerprint[0]%4,0,answer);
      changes.set(slot.quiz.id,{theme:slot.theme,answer,wiki:'',hint:'',quiz:{
        id:slot.quiz.id,category,family,prompt,answer,type:'qcm',options,explain,sources:[source]
      }});
    }
  }
  return bank.map(row=>changes.get(row.quiz?.id) ?? row);
}
