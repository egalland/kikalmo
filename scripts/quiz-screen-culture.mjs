// Each entry asks about a specific scene, character relationship or playable mechanic.
// The reference title points to a source article already identified in the word catalogue.
const specificArticles = new Map([
  ['Jurassic Park', 'Jurassic_Park_(film)'], ['Severance', 'Severance_(série_télévisée)'],
  ['Black Mirror', 'Chute_libre_(Black_Mirror)'], ['The Wind Waker', 'The_Legend_of_Zelda:_The_Wind_Waker'],
  ['Pikmin', 'Pikmin_(jeu_vidéo)'],
]);
const cinema = [
  ['Ratatouille', 'Comment Rémy guide-t-il les gestes de Linguini pendant le service ?', 'En tirant ses cheveux', ['En sifflant des consignes', 'En tapant sur son épaule', 'En bougeant ses manches'], 'Caché sous la toque, Rémy tire sur les mèches de Linguini pour commander ses mouvements.'],
  ['Retour vers le futur', 'En 1955, quelle source d’énergie doit renvoyer Marty en 1985 ?', 'La foudre sur l’horloge', ['La batterie du lycée', 'Le réacteur d’une centrale', 'Une locomotive à vapeur'], 'Doc connaît à la minute près l’impact de la foudre sur l’horloge de Hill Valley.'],
  ['Jurassic Park', 'Que voit-on vibrer juste avant l’apparition du tyrannosaure devant les voitures ?', 'L’eau dans deux gobelets', ['Le rétroviseur extérieur', 'Les fils de la clôture', 'Le câble du téléphone'], 'Les pas de l’animal font apparaître des rides à la surface de l’eau.'],
  ['Interstellar', 'Pourquoi quelques heures sur la planète de Miller coûtent-elles des années ailleurs ?', 'La gravité du trou noir', ['La vitesse de son vent', 'La rotation des océans', 'La traversée du trou de ver'], 'La planète orbite très près de Gargantua. Le temps s’y écoule plus lentement que loin du trou noir.'],
  ['Le Parrain', 'Quelle cérémonie Coppola entrecoupe-t-il avec les règlements de comptes de Michael ?', 'Un baptême', ['Un mariage', 'Des funérailles', 'Une ordination'], 'Michael devient parrain à l’église pendant que ses hommes éliminent ses rivaux.'],
  ['Les Dents de la mer', 'Sur l’Orca, à quoi servent les tonneaux jaunes attachés aux harpons ?', 'À suivre le requin', ['À conserver les appâts', 'À délimiter une zone sûre', 'À mesurer la profondeur'], 'Les tonneaux remontent à la surface et signalent les déplacements du requin.'],
  ['Fenêtre sur cour', 'Pourquoi le photographe de Fenêtre sur cour reste-t-il chez lui ?', 'Il a une jambe plâtrée', ['Il est assigné à résidence', 'Il se cache d’un suspect', 'Il monte une planque policière'], 'Immobilisé dans son appartement, Jeff observe la vie des voisins depuis sa fenêtre.'],
  ['Shining', 'Dans Shining de Kubrick, comment Danny trompe-t-il son père dans le labyrinthe ?', 'Il marche à reculons dans ses traces', ['Il échange son manteau avec Jack', 'Il ferme une grille derrière lui', 'Il passe sous une haie avec une pelle'], 'Danny revient sur ses empreintes, puis quitte la piste. Jack perd sa trace dans la neige.'],
  ['Alien', 'À bord de quel vaisseau Ripley affronte-t-elle le xénomorphe dans Alien (1979) ?', 'Le Nostromo', ['Le Sulaco', 'Le Prometheus', 'Le Covenant'], 'Le Nostromo est le remorqueur spatial du premier Alien. Les autres noms apparaissent dans la même saga.'],
  ['Le Roi lion', 'Quel phénomène Scar provoque-t-il dans la gorge pour piéger Simba et Mufasa ?', 'Une ruée de gnous', ['Une chute de rochers', 'Une crue soudaine', 'Un incendie de broussailles'], 'Les hyènes affolent le troupeau. Mufasa descend dans la gorge pour sauver Simba.'],
  ['2001, l\'Odyssée de l\'espace', 'Chez Kubrick, quel objet lancé en l’air précède directement un engin spatial au montage ?', 'Un os', ['Une lance', 'Un éclat de silex', 'Une branche'], 'Le raccord de 2001 condense un immense saut dans le temps en rapprochant les deux silhouettes.'],
  ['Le Fabuleux Destin d’Amélie Poulain', 'Que collectionne Nino en fouillant sous les cabines photographiques ?', 'Des photos d’identité abandonnées', ['Des pièces de monnaie étrangères', 'Des négatifs de films amateurs', 'Des cartes postales anonymes'], 'Nino reconstitue les portraits déchirés et les range dans un album.'],
];
const series = [
  ['Breaking Bad', 'Quel ancien élève Walter White recrute-t-il pour écouler leur production ?', 'Jesse Pinkman', ['Gale Boetticher', 'Todd Alquist', 'Brandon Mayhew'], 'Walter reconnaît Jesse, son ancien élève, lors d’une opération de la DEA.'],
  ['Better Call Saul', 'Sous quel nom Saul Goodman exerce-t-il au début de Better Call Saul ?', 'Jimmy McGill', ['Howard Hamlin', 'Chuck McGill', 'Gene Takavic'], 'Il est encore Jimmy McGill lorsqu’il tente de bâtir sa clientèle à Albuquerque.'],
  ['Lost', 'Quel numéro identifie le vol qui s’écrase sur l’île de Lost ?', '815', ['316', '108', '481'], 'Le vol Oceanic 815 reliait Sydney à Los Angeles. Le numéro 316 correspond à un autre vol de la série.'],
  ['Stranger Things', 'Dans la première saison, avec quoi Joyce compose-t-elle un alphabet sur son mur ?', 'Des guirlandes électriques', ['Des miroirs de poche', 'Des postes de radio', 'Des écrans de télévision'], 'Les ampoules s’allument près des lettres peintes, permettant à Will de lui répondre.'],
  ['Severance', 'Chez Lumon, que sépare la procédure appelée « dissociation » ?', 'Les souvenirs du travail et du privé', ['Les souvenirs réels et inventés', 'Les souvenirs heureux et douloureux', 'Les souvenirs récents et anciens'], 'Les employés dissociés changent de mémoire accessible en franchissant la limite du service.'],
  ['Black Mirror', 'Dans l’épisode Chute libre, qu’est-ce qui conditionne le statut social de Lacie ?', 'Les notes données par les autres', ['Son nombre d’heures de sommeil', 'Le temps passé devant les écrans', 'Son classement dans un jeu'], 'Chaque interaction peut être notée. La moyenne de Lacie influe notamment sur son accès au logement.'],
  ['Doctor Who', 'À quoi ressemble de l’extérieur le TARDIS du Docteur ?', 'Une cabine de police bleue', ['Une cabine téléphonique rouge', 'Un kiosque à journaux vert', 'Une borne postale jaune'], 'Son dispositif de camouflage s’est bloqué sur la forme d’une ancienne cabine de police britannique.'],
  ['Dark', 'Dans Dark, quel intervalle en années sépare les époques reliées par les grottes de Winden ?', '33', ['23', '30', '36'], 'Le passage des grottes de Winden relie notamment 1953, 1986 et 2019 par intervalles de 33 ans.'],
  ['Les Simpson', 'Quel instrument Lisa emporte-t-elle généralement pour jouer du jazz ?', 'Un saxophone', ['Une trompette', 'Une clarinette', 'Un trombone'], 'Lisa joue du saxophone, notamment aux côtés de son idole Murphy Gencives Sanglantes.'],
  ['Kaamelott', 'Dans Kaamelott, qui accompagne le plus souvent Perceval dans ses jeux et ses missions ?', 'Karadoc', ['Bohort', 'Léodagan', 'Galessin'], 'Perceval et Karadoc forment un duo de chevaliers, aussi bien à la taverne qu’en mission.'],
  ['Friends', 'Dans Friends, quel métier Ross exerce-t-il au musée ?', 'Paléontologue', ['Archéologue', 'Géologue', 'Anthropologue'], 'Les fossiles et les dinosaures sont la spécialité de Ross Geller.'],
  ['The Mandalorian', 'De quel métal sont faits les lingots qui servent à reforger l’armure de Din Djarin ?', 'Le beskar', ['Le duracier', 'Le cortosis', 'Le phrik'], 'La Grande Armurière forge notamment une cuirasse pour Din Djarin à partir de ses lingots de beskar.'],
];
const characters = [
  ['Ellen Ripley', 'Dans Aliens, qui affronte la reine à bord d’un exosquelette de manutention ?', 'Ellen Ripley', ['Vasquez', 'Hicks', 'Bishop'], 'Ripley utilise le chargeur motorisé pour protéger Newt.'],
  ['Chewbacca', 'Qui partage le cockpit du Faucon Millenium avec Han Solo lorsqu’ils rencontrent Luke ?', 'Chewbacca', ['Lando Calrissian', 'Poe Dameron', 'Wedge Antilles'], 'Chewbacca est le copilote wookiee de Han à bord du Faucon.'],
  ['Lando Calrissian', 'Qui administre la Cité des Nuages à l’arrivée de Leia dans L’Empire contre-attaque ?', 'Lando Calrissian', ['Bail Organa', 'Wilhuff Tarkin', 'Jabba le Hutt'], 'Lando reçoit ses anciens amis dans la cité minière flottante de Bespin.'],
  ['Ahsoka Tano', 'Dans The Clone Wars, de quel Jedi Ahsoka Tano devient-elle la padawan ?', 'Anakin Skywalker', ['Obi-Wan Kenobi', 'Plo Koon', 'Mace Windu'], 'Yoda confie Ahsoka à Anakin au cours de la guerre des clones.'],
  ['Hermione Granger', 'Dans Le Prisonnier d’Azkaban, qui utilise un Retourneur de Temps pour suivre tous ses cours ?', 'Hermione Granger', ['Luna Lovegood', 'Ginny Weasley', 'Cho Chang'], 'McGonagall autorise Hermione à assister à des cours dont les horaires se chevauchent.'],
  ['Sirius Black', 'Quel proche de Harry peut se transformer à volonté en grand chien noir ?', 'Sirius Black', ['Remus Lupin', 'Severus Rogue', 'Rubeus Hagrid'], 'Sirius est un Animagus. Sa forme canine lui vaut le surnom de Patmol.'],
  ['Sam Gamegie', 'Quel compagnon porte Frodon sur son dos dans la dernière ascension du mont du Destin ?', 'Sam Gamegie', ['Meriadoc Brandebouc', 'Peregrin Touque', 'Aragorn'], 'Sam ne peut porter le fardeau de Frodon à sa place, mais peut encore porter son ami.'],
  ['Gimli', 'Dans la Communauté de l’Anneau, qui découvre le tombeau de son cousin Balin ?', 'Gimli', ['Legolas', 'Aragorn', 'Boromir'], 'Gimli apprend la fin de la colonie naine dans la chambre de Mazarbul, au cœur de la Moria.'],
  ['Indiana Jones', 'Quel héros enseigne l’archéologie entre deux expéditions ?', 'Indiana Jones', ['Benjamin Gates', 'Rick O’Connell', 'Nathan Drake'], 'Henry Jones Junior alterne cours à l’université et recherches sur le terrain.'],
  ['Jack Sparrow', 'Qu’indique la boussole de Jack Sparrow à son détenteur ?', 'Ce qu’il désire le plus', ['L’épave la plus proche', 'La route vers la terre ferme', 'Le dernier port visité'], 'L’aiguille indique la direction de ce que désire celui qui tient la boussole.'],
  ['Edward aux mains d\'argent', 'Qui a créé pour le cinéma le personnage d’Edward aux mains d’argent et réalisé son film ?', 'Tim Burton', ['Terry Gilliam', 'Guillermo del Toro', 'Jean-Pierre Jeunet'], 'Tim Burton a imaginé Edward, puis réalisé le film avec Johnny Depp dans le rôle-titre.'],
  ['Rick Deckard', 'Quel enquêteur traque des réplicants dans le Los Angeles de Blade Runner (1982) ?', 'Rick Deckard', ['John Anderton', 'James Cole', 'Alex Murphy'], 'Deckard est rappelé au service pour retrouver un groupe de réplicants échappés.'],
];
const videogames = [
  ['Super Mario Odyssey', 'Dans Super Mario Odyssey, comment Mario prend-il le contrôle d’un Goomba ?', 'Il lui lance Cappy', ['Il lui lance une boule de feu', 'Il effectue une attaque rodéo', 'Il mange un super champignon'], 'La casquette vivante Cappy permet de capturer certains ennemis, puis d’utiliser leurs capacités.'],
  ['Portal', 'Dans Portal, qu’advient-il de la vitesse de Chell lorsqu’elle traverse un portail ?', 'Elle conserve sa vitesse', ['Elle s’arrête à la sortie', 'Elle double sa vitesse', 'Elle perd la moitié de sa vitesse'], 'Une chute rapide peut devenir un long saut à la sortie d’un portail orienté différemment.'],
  ['Splatoon', 'En mode Guerre de territoire de Splatoon, qu’est-ce qui départage les équipes ?', 'La surface de sol encrée', ['Le nombre d’adversaires éliminés', 'Le nombre de munitions restantes', 'La hauteur des murs encrés'], 'Le résultat repose sur la proportion du sol couverte par la couleur de chaque équipe à la fin.'],
  ['Pikmin', 'Dans le premier Pikmin, quelle couleur peut transporter des objets sous l’eau ?', 'Bleue', ['Rouge', 'Jaune', 'Les trois couleurs'], 'Les Pikmin bleus respirent sous l’eau. Olimar en a besoin pour atteindre certaines pièces.'],
  ['Hades', 'Dans Hades, quel personnage tente de s’échapper des Enfers à chaque tentative ?', 'Zagreus', ['Thanatos', 'Hypnos', 'Achille'], 'Le fils d’Hadès revient à la Maison d’Hadès après chaque défaite.'],
  ['Outer Wilds', 'Dans Outer Wilds, qu’est-ce qui persiste d’une boucle à la suivante ?', 'Les connaissances du journal de bord', ['Le carburant consommé', 'La position du vaisseau', 'Les objets laissés sur le sol'], 'Le journal conserve les découvertes, ce qui permet de progresser sans transporter d’équipement entre deux boucles.'],
  ['Rocket League', 'Dans Rocket League, à quoi servent les pastilles lumineuses réparties sur le terrain ?', 'À recharger le turbo', ['À réparer les pneus', 'À doubler les points du prochain but', 'À rendre le ballon magnétique'], 'Passer sur un emplacement actif remplit tout ou partie de la réserve de boost.'],
  ['The Wind Waker', 'Dans The Wind Waker, avec quoi Link change-t-il la direction du vent ?', 'Une baguette de chef d’orchestre', ['Un ocarina', 'Une flûte de Pan', 'Une harpe'], 'Avec la baguette du vent, Link dirige une mélodie qui modifie le vent pour la navigation.'],
  ['Animal Crossing', 'Dans Animal Crossing, à qui confie-t-on généralement les fossiles pour les identifier ?', 'Thibou', ['Tom Nook', 'Kéké', 'Amiral'], 'Le conservateur du musée examine les fossiles. Le joueur peut ensuite les donner à la collection.'],
  ['Minecraft', 'Quel matériau forme le cadre habituel d’un portail vers le Nether ?', 'L’obsidienne', ['La pierre noire', 'La netherrack', 'La pierre de l’End'], 'Une fois le cadre en obsidienne terminé, on allume l’intérieur pour activer le passage.'],
  ['Celeste', 'Dans Celeste, quel mouvement donne à Madeline une brève impulsion en plein vol ?', 'Le dash', ['La glissade', 'Le saut en vrille', 'Le grappin'], 'Le dash peut être orienté, notamment en diagonale. Il sert à franchir des passages sans appui.'],
  ['Hollow Knight', 'Dans Hollow Knight, quelle ressource sert à la fois à se soigner et à lancer des sorts ?', 'L’Âme', ['Les géos', 'Les œufs rances', 'Le minerai pâle'], 'Les coups d’aiguillon remplissent la réserve d’Âme. Le chevalier peut ensuite la concentrer pour récupérer de la vie.'],
];

function weakClue(question) {
  const prompt = question.prompt;
  if (/\((?:film|jeu vidéo|série télévisée|personnage)(?:,\s*\d{4})?\)/i.test(question.answer)) return 3;
  if (/^(?:À quel pays|Dans quel pays|De quel pays|De quel type|Quel genre)/i.test(prompt)) return 2;
  return /correspond à cette description|[?]\s*(?:Film|Série|Personnage|Jeu vidéo)\s+/i.test(prompt) ? 1 : 0;
}

export function screenCultureEdition(bank) {
  const editions = new Map();
  const availableSources = new Map(bank.filter(row => !row.quiz).map(row => [row.theme + ':' + row.answer, row.wiki]));
  for (const [category, questions] of Object.entries({cinema, series, characters, videogames})) {
    const eligible = bank.map(row => row.quiz).filter(q => q?.category === category && q.id.startsWith('bank1000-') &&
      ['qcm','write'].includes(q.type) && !q.audio && !q.image && !q.src && !q.tune && !q.visual && !q.family?.startsWith('screen:'))
      .sort((a,b) => weakClue(b) - weakClue(a) || a.id.localeCompare(b.id));
    questions.forEach(([work, prompt, answer, distractors, explain], index) => {
      const article = availableSources.get(category + ':' + work);
      if (!article) throw new Error('Missing source article for ' + category + ': ' + work);
      const family = 'screen:' + category + ':' + work;
      const slot = bank.find(row => row.quiz?.family === family)?.quiz ?? eligible.shift();
      if (!slot) throw new Error('Insufficient screen culture slots in ' + category);
      const options = [...distractors];
      options.splice(index % 4, 0, answer);
      const sources = ['https://fr.wikipedia.org/wiki/' + encodeURIComponent((specificArticles.get(work) ?? article).replaceAll(' ', '_'))];
      editions.set(slot.id, {id:slot.id, category, family, type:'qcm', prompt, answer, options, explain, sources});
    });
  }
  return bank.map(row => {
    const quiz = editions.get(row.quiz?.id);
    return quiz ? {theme:row.theme, wiki:'', hint:'', answer:quiz.answer, quiz} : row;
  });
}
