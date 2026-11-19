import type {Question} from './game';
// Daily-only long phrases. Published days are immutable in daily_challenges.
// Poems, classic quotations and traditional songs are public-domain texts.
export type DailyQuestion=Question&{dailyHint:string;category:string;attribution:string};
export const DAILY_QUESTIONS:DailyQuestion[]=[
  {
    "answer": "Demain, dès l’aube, à l’heure où blanchit la campagne, je partirai.",
    "theme": "daily",
    "category": "Poésie",
    "attribution": "Victor Hugo — Les Contemplations",
    "hint": "Un départ très matinal pour rejoindre un être aimé.",
    "dailyHint": "11 mots. Victor Hugo — Les Contemplations.",
    "wiki": "https://fr.wikisource.org/wiki/Les_Contemplations/Demain,_dès_l’aube"
  },
  {
    "answer": "C’est un trou de verdure où chante une rivière, accrochant follement aux herbes des haillons d’argent.",
    "theme": "daily",
    "category": "Poésie",
    "attribution": "Arthur Rimbaud — Le Dormeur du val",
    "hint": "Un paysage paisible au début d’un poème qui se termine tragiquement.",
    "dailyHint": "16 mots. Arthur Rimbaud — Le Dormeur du val.",
    "wiki": "https://fr.wikisource.org/wiki/Poésies_(Rimbaud)/éd._Vanier,_1895/Le_Dormeur_du_val"
  },
  {
    "answer": "Les sanglots longs des violons de l’automne blessent mon cœur d’une langueur monotone.",
    "theme": "daily",
    "category": "Poésie",
    "attribution": "Paul Verlaine — Chanson d’automne",
    "hint": "Des instruments à cordes évoquent la mélancolie d’une saison.",
    "dailyHint": "13 mots. Paul Verlaine — Chanson d’automne.",
    "wiki": "https://fr.wikisource.org/wiki/Poèmes_saturniens/Chanson_d’automne"
  },
  {
    "answer": "Le Poète est semblable au prince des nuées qui hante la tempête et se rit de l’archer.",
    "theme": "daily",
    "category": "Poésie",
    "attribution": "Charles Baudelaire — L’Albatros",
    "hint": "L’auteur compare l’artiste à un grand oiseau marin.",
    "dailyHint": "17 mots. Charles Baudelaire — L’Albatros.",
    "wiki": ""
  },
  {
    "answer": "Heureux qui, comme Ulysse, a fait un beau voyage, ou comme cestuy-là qui conquit la toison.",
    "theme": "daily",
    "category": "Poésie",
    "attribution": "Joachim du Bellay — Les Regrets",
    "hint": "Un voyageur de la mythologie ouvre ce sonnet nostalgique.",
    "dailyHint": "16 mots. Joachim du Bellay — Les Regrets.",
    "wiki": "",
    "aliases": [
      "Heureux qui comme Ulysse a fait un beau voyage ou comme celui-là qui conquit la toison"
    ]
  },
  {
    "answer": "Mignonne, allons voir si la rose qui ce matin avait déclose sa robe de pourpre au soleil.",
    "theme": "daily",
    "category": "Poésie",
    "attribution": "Pierre de Ronsard — Ode à Cassandre",
    "hint": "Une fleur devient une invitation à profiter de sa jeunesse.",
    "dailyHint": "17 mots. Pierre de Ronsard — Ode à Cassandre.",
    "wiki": ""
  },
  {
    "answer": "Ô temps ! suspends ton vol, et vous, heures propices ! Suspendez votre cours.",
    "theme": "daily",
    "category": "Poésie",
    "attribution": "Alphonse de Lamartine — Le Lac",
    "hint": "Le poète demande aux instants heureux de ne pas s’enfuir.",
    "dailyHint": "14 mots. Alphonse de Lamartine — Le Lac.",
    "wiki": ""
  },
  {
    "answer": "Sous le pont Mirabeau coule la Seine et nos amours faut-il qu’il m’en souvienne.",
    "theme": "daily",
    "category": "Poésie",
    "attribution": "Guillaume Apollinaire — Le Pont Mirabeau",
    "hint": "Un fleuve parisien emporte le souvenir d’un amour.",
    "dailyHint": "14 mots. Guillaume Apollinaire — Le Pont Mirabeau.",
    "wiki": "https://fr.wikisource.org/wiki/Alcools/Le_Pont_Mirabeau"
  },
  {
    "answer": "Rien ne sert de courir ; il faut partir à point.",
    "theme": "daily",
    "category": "Poésie",
    "attribution": "Jean de La Fontaine — Le Lièvre et la Tortue",
    "hint": "La morale d’une course remportée par le concurrent le plus lent.",
    "dailyHint": "11 mots. Jean de La Fontaine — Le Lièvre et la Tortue.",
    "wiki": ""
  },
  {
    "answer": "La raison du plus fort est toujours la meilleure : nous l’allons montrer tout à l’heure.",
    "theme": "daily",
    "category": "Poésie",
    "attribution": "Jean de La Fontaine — Le Loup et l’Agneau",
    "hint": "Une fable sur l’injustice et la puissance commence par sa morale.",
    "dailyHint": "16 mots. Jean de La Fontaine — Le Loup et l’Agneau.",
    "wiki": ""
  },
  {
    "answer": "Le bon sens est la chose du monde la mieux partagée.",
    "theme": "daily",
    "category": "Citation",
    "attribution": "René Descartes — Discours de la méthode",
    "hint": "Le philosophe ouvre son ouvrage en parlant de la raison de chacun.",
    "dailyHint": "11 mots. René Descartes — Discours de la méthode.",
    "wiki": "https://fr.wikisource.org/wiki/Discours_de_la_méthode_(éd._Cousin)/Première_partie"
  },
  {
    "answer": "Le cœur a ses raisons que la raison ne connaît point.",
    "theme": "daily",
    "category": "Citation",
    "attribution": "Blaise Pascal — Pensées",
    "hint": "La logique ne suffit pas à expliquer tous les sentiments.",
    "dailyHint": "11 mots. Blaise Pascal — Pensées.",
    "wiki": ""
  },
  {
    "answer": "Parce que c’était lui, parce que c’était moi.",
    "theme": "daily",
    "category": "Citation",
    "attribution": "Michel de Montaigne — Essais, De l’amitié",
    "hint": "Une réponse célèbre pour expliquer une amitié exceptionnelle.",
    "dailyHint": "8 mots. Michel de Montaigne — Essais, De l’amitié.",
    "wiki": ""
  },
  {
    "answer": "Science sans conscience n’est que ruine de l’âme.",
    "theme": "daily",
    "category": "Citation",
    "attribution": "François Rabelais — Pantagruel",
    "hint": "Le savoir doit aller de pair avec une responsabilité morale.",
    "dailyHint": "8 mots. François Rabelais — Pantagruel.",
    "wiki": ""
  },
  {
    "answer": "Sans la liberté de blâmer, il n’est point d’éloge flatteur.",
    "theme": "daily",
    "category": "Citation",
    "attribution": "Beaumarchais — Le Mariage de Figaro",
    "hint": "Un compliment n’a de valeur que si la critique est permise.",
    "dailyHint": "10 mots. Beaumarchais — Le Mariage de Figaro.",
    "wiki": "https://fr.wikisource.org/wiki/Le_Mariage_de_Figaro/Acte_V"
  },
  {
    "answer": "Cela est bien dit, répondit Candide, mais il faut cultiver notre jardin.",
    "theme": "daily",
    "category": "Citation",
    "attribution": "Voltaire — Candide",
    "hint": "La dernière réponse du héros invite à agir concrètement.",
    "dailyHint": "12 mots. Voltaire — Candide.",
    "wiki": ""
  },
  {
    "answer": "La beauté n’est que la promesse du bonheur.",
    "theme": "daily",
    "category": "Citation",
    "attribution": "Stendhal — De l’amour",
    "hint": "Une définition célèbre de ce qui nous attire.",
    "dailyHint": "8 mots. Stendhal — De l’amour.",
    "wiki": ""
  },
  {
    "answer": "Nous avons tous assez de force pour supporter les maux d’autrui.",
    "theme": "daily",
    "category": "Citation",
    "attribution": "François de La Rochefoucauld — Maximes",
    "hint": "Une remarque ironique sur notre courage face aux malheurs des autres.",
    "dailyHint": "11 mots. François de La Rochefoucauld — Maximes.",
    "wiki": ""
  },
  {
    "answer": "Il faut manger pour vivre, et non pas vivre pour manger.",
    "theme": "daily",
    "category": "Citation",
    "attribution": "Molière — L’Avare",
    "hint": "Une maxime de table reprise par un personnage très avare.",
    "dailyHint": "11 mots. Molière — L’Avare.",
    "wiki": ""
  },
  {
    "answer": "Aux âmes bien nées, la valeur n’attend point le nombre des années.",
    "theme": "daily",
    "category": "Citation",
    "attribution": "Pierre Corneille — Le Cid",
    "hint": "Un jeune héros défend son courage malgré son âge.",
    "dailyHint": "12 mots. Pierre Corneille — Le Cid.",
    "wiki": ""
  },
  {
    "answer": "Au clair de la lune, mon ami Pierrot, prête-moi ta plume pour écrire un mot.",
    "theme": "daily",
    "category": "Chanson",
    "attribution": "Traditionnel — Au clair de la lune",
    "hint": "On demande de quoi écrire à un ami dans la nuit.",
    "dailyHint": "15 mots. Traditionnel — Au clair de la lune.",
    "wiki": "https://fr.wikisource.org/wiki/Chansons_populaires_de_France_(1865)/Au_clair_de_la_lune"
  },
  {
    "answer": "À la claire fontaine, m’en allant promener, j’ai trouvé l’eau si belle que je m’y suis baigné.",
    "theme": "daily",
    "category": "Chanson",
    "attribution": "Traditionnel — À la claire fontaine",
    "hint": "Une promenade et une baignade ouvrent cette chanson ancienne.",
    "dailyHint": "17 mots. Traditionnel — À la claire fontaine.",
    "wiki": "https://fr.wikisource.org/wiki/Répertoire_national/Vol_1/Mélodie_Canadienne"
  },
  {
    "answer": "Frère Jacques, frère Jacques, dormez-vous ? Dormez-vous ? Sonnez les matines ! Sonnez les matines !",
    "theme": "daily",
    "category": "Chanson",
    "attribution": "Traditionnel — Frère Jacques",
    "hint": "Un religieux endormi doit sonner les cloches du matin.",
    "dailyHint": "16 mots. Traditionnel — Frère Jacques.",
    "wiki": ""
  },
  {
    "answer": "Sur le pont d’Avignon, on y danse, on y danse, sur le pont d’Avignon, on y danse tous en rond.",
    "theme": "daily",
    "category": "Chanson",
    "attribution": "Traditionnel — Sur le pont d’Avignon",
    "hint": "Une ronde sur un célèbre ouvrage au-dessus du Rhône.",
    "dailyHint": "20 mots. Traditionnel — Sur le pont d’Avignon.",
    "wiki": ""
  },
  {
    "answer": "Il pleut, il pleut, bergère, rentre tes blancs moutons.",
    "theme": "daily",
    "category": "Chanson",
    "attribution": "Fabre d’Églantine — Il pleut, il pleut, bergère",
    "hint": "Le mauvais temps oblige à mettre le troupeau à l’abri.",
    "dailyHint": "9 mots. Fabre d’Églantine — Il pleut, il pleut, bergère.",
    "wiki": ""
  },
  {
    "answer": "Cadet Rousselle a trois maisons qui n’ont ni poutres ni chevrons.",
    "theme": "daily",
    "category": "Chanson",
    "attribution": "Gaspard de Chenu — Cadet Rousselle",
    "hint": "Des logements à la construction étonnante ouvrent une chanson de 1792.",
    "dailyHint": "11 mots. Gaspard de Chenu — Cadet Rousselle.",
    "wiki": ""
  },
  {
    "answer": "Malbrough s’en va-t-en guerre, mironton, mironton, mirontaine, ne sait quand reviendra.",
    "theme": "daily",
    "category": "Chanson",
    "attribution": "Traditionnel — Malbrough s’en va-t-en guerre",
    "hint": "Un soldat part au combat sans connaître la date de son retour.",
    "dailyHint": "11 mots. Traditionnel — Malbrough s’en va-t-en guerre.",
    "wiki": "",
    "aliases": [
      "Marlborough s’en va-t-en guerre mironton mironton mirontaine ne sait quand reviendra"
    ]
  },
  {
    "answer": "Plaisir d’amour ne dure qu’un moment, chagrin d’amour dure toute la vie.",
    "theme": "daily",
    "category": "Chanson",
    "attribution": "Jean-Pierre Claris de Florian — Plaisir d’amour",
    "hint": "Une chanson du XVIIIe siècle oppose la joie amoureuse à la peine durable.",
    "dailyHint": "12 mots. Jean-Pierre Claris de Florian — Plaisir d’amour.",
    "wiki": "https://fr.wikisource.org/wiki/Plaisir_d’amour"
  },
  {
    "answer": "La vie, c’est comme une boîte de chocolats : on ne sait jamais sur quoi on va tomber.",
    "theme": "daily",
    "category": "Cinéma",
    "attribution": "Forrest Gump — Robert Zemeckis, 1994",
    "hint": "Le héros compare les surprises de l’existence à une friandise.",
    "dailyHint": "18 mots. Forrest Gump — Robert Zemeckis, 1994.",
    "wiki": "https://www.allocine.fr/article/fichearticle_gen_carticle=1000062566.html"
  },
  {
    "answer": "Atmosphère ! Atmosphère ! Est-ce que j’ai une gueule d’atmosphère ?",
    "theme": "daily",
    "category": "Cinéma",
    "attribution": "Arletty — Hôtel du Nord, Marcel Carné, 1938",
    "hint": "Une réplique parisienne célèbre au bord du canal Saint-Martin.",
    "dailyHint": "11 mots. Arletty — Hôtel du Nord, Marcel Carné, 1938.",
    "wiki": "https://www.marcel-carne.com/carne-et-la-presse/entretiens-de-marcel-carne/1994-entretien-avec-gerard-leclerc-plon/"
  },
  {
    "answer": "Ohana signifie famille. Famille signifie que personne ne doit être abandonné ni oublié.",
    "theme": "daily",
    "category": "Cinéma",
    "attribution": "Lilo et Stitch — Disney, 2002",
    "hint": "Une notion hawaïenne rappelle qu’on ne laisse personne derrière soi.",
    "dailyHint": "13 mots. Lilo et Stitch — Disney, 2002.",
    "wiki": "https://tonies.com/fr-fr/tonies/disney-lilo-stitch/lilo-et-stitch/",
    "aliases": [
      "Ohana veut dire famille famille veut dire que personne ne doit être abandonné ni oublié"
    ]
  },
  {
    "answer": "Un grand pouvoir implique de grandes responsabilités.",
    "theme": "daily",
    "category": "Cinéma",
    "attribution": "Spider-Man — Sam Raimi, 2002",
    "hint": "Le conseil de l’oncle d’un jeune super-héros tisseur de toiles.",
    "dailyHint": "7 mots. Spider-Man — Sam Raimi, 2002.",
    "wiki": "https://blog.fr.playstation.com/2018/09/13/les-sept-histoires-qui-ont-inspir-marvels-spider-man/"
  },
  {
    "answer": "Avoir les yeux plus gros que le ventre",
    "theme": "daily",
    "hint": "Se servir davantage de nourriture qu’on ne peut en manger.",
    "dailyHint": "Expression de 8 mots. Le premier mot commence par « A ».",
    "wiki": "",
    "category": "Expression ou proverbe",
    "attribution": "Expression française"
  },
  {
    "answer": "Vendre la peau de l'ours avant de l'avoir tué",
    "theme": "daily",
    "hint": "Se réjouir d’un succès encore incertain.",
    "dailyHint": "Expression de 9 mots. Le premier mot commence par « V ».",
    "wiki": "",
    "category": "Expression ou proverbe",
    "attribution": "Expression française"
  },
  {
    "answer": "Mettre tous ses œufs dans le même panier",
    "theme": "daily",
    "hint": "Concentrer tous ses espoirs sur une seule possibilité.",
    "dailyHint": "Expression de 8 mots. Le premier mot commence par « M ».",
    "wiki": "",
    "category": "Expression ou proverbe",
    "attribution": "Expression française"
  },
  {
    "answer": "Il n'y a pas de fumée sans feu",
    "theme": "daily",
    "hint": "Une rumeur peut avoir une cause réelle.",
    "dailyHint": "Expression de 8 mots. Le premier mot commence par « I ».",
    "wiki": "",
    "category": "Expression ou proverbe",
    "attribution": "Expression française"
  },
  {
    "answer": "Ne pas avoir sa langue dans sa poche",
    "theme": "daily",
    "hint": "Savoir répondre avec franchise et répartie.",
    "dailyHint": "Expression de 8 mots. Le premier mot commence par « N ».",
    "wiki": "",
    "category": "Expression ou proverbe",
    "attribution": "Expression française"
  },
  {
    "answer": "Il n’y a pas de quoi fouetter un chat",
    "theme": "daily",
    "hint": "Cela n’est pas si grave, il n'y a pas lieu de s’alarmer.",
    "dailyHint": "Expression de 9 mots. Le premier mot commence par « I ».",
    "wiki": "https://fr.wiktionary.org/wiki/il_n’y_a_pas_de_quoi_fouetter_un_chat",
    "category": "Expression ou proverbe",
    "attribution": "Expression française"
  },
  {
    "answer": "La vie n’est pas un long fleuve tranquille",
    "theme": "daily",
    "hint": "La vie n’est pas toujours une partie de plaisir.",
    "dailyHint": "Expression de 8 mots. Le premier mot commence par « L ».",
    "wiki": "https://fr.wiktionary.org/wiki/la_vie_n’est_pas_un_long_fleuve_tranquille",
    "category": "Expression ou proverbe",
    "attribution": "Expression française"
  },
  {
    "answer": "La parole est d’argent et le silence est d’or",
    "theme": "daily",
    "hint": "Mieux vaut parfois se taire plutôt que parler.",
    "dailyHint": "Expression de 9 mots. Le premier mot commence par « L ».",
    "wiki": "https://fr.wiktionary.org/wiki/la_parole_est_d’argent_et_le_silence_est_d’or",
    "category": "Expression ou proverbe",
    "attribution": "Expression française"
  },
  {
    "answer": "Fais ce que je dis, pas ce que je fais",
    "theme": "daily",
    "hint": "Se dit à une personne dont le comportement n’est pas conforme à ses conseils.",
    "dailyHint": "Expression de 10 mots. Le premier mot commence par « F ».",
    "wiki": "https://fr.wiktionary.org/wiki/fais_ce_que_je_dis,_pas_ce_que_je_fais",
    "category": "Expression ou proverbe",
    "attribution": "Expression française"
  }
];

// Christmas: titles and familiar traditions; no copyrighted song verses or film dialogue.
export const CHRISTMAS_QUESTIONS:DailyQuestion[]=[
  {
    "answer": "Mon beau sapin",
    "theme": "daily",
    "category": "Chant de Noël",
    "attribution": "Titre de chanson",
    "hint": "Un arbre toujours vert est célébré dans ce chant traditionnel.",
    "dailyHint": "Le titre du chant commence par « Mon ».",
    "wiki": "https://fr.wikipedia.org/wiki/Mon_beau_sapin"
  },
  {
    "answer": "Maman, j’ai raté l’avion !",
    "theme": "daily",
    "category": "Film de Noël",
    "attribution": "Titre de film",
    "hint": "Kevin se retrouve seul à la maison face à deux cambrioleurs.",
    "dailyHint": "Le premier film de la saga avec Macaulay Culkin.",
    "wiki": "https://fr.wikipedia.org/wiki/Maman,_j’ai_raté_l’avion_!"
  },
  {
    "answer": "Décorer le sapin de Noël en famille",
    "theme": "daily",
    "category": "Tradition de Noël",
    "attribution": "Tradition de Noël",
    "hint": "Des boules, des guirlandes et une étoile transforment un arbre.",
    "dailyHint": "Une activité familiale avant les fêtes.",
    "wiki": "https://fr.wikipedia.org/wiki/Sapin_de_Noël"
  },
  {
    "answer": "Vive le vent",
    "theme": "daily",
    "category": "Chant de Noël",
    "attribution": "Titre de chanson",
    "hint": "Ce chant français évoque le vent d’hiver et les grands sapins verts.",
    "dailyHint": "Le titre français de Jingle Bells.",
    "wiki": "https://fr.wikipedia.org/wiki/Vive_le_vent"
  },
  {
    "answer": "Le Pôle express",
    "theme": "daily",
    "category": "Film de Noël",
    "attribution": "Titre de film",
    "hint": "Un train magique conduit des enfants jusqu’au village du Père Noël.",
    "dailyHint": "Un film d’animation de Robert Zemeckis avec Tom Hanks.",
    "wiki": "https://fr.wikipedia.org/wiki/Le_Pôle_express"
  },
  {
    "answer": "Accrocher une couronne de Noël à sa porte",
    "theme": "daily",
    "category": "Tradition de Noël",
    "attribution": "Tradition de Noël",
    "hint": "Un cercle de branches décorées accueille les visiteurs.",
    "dailyHint": "Cette décoration se fixe à l’entrée de la maison.",
    "wiki": "https://fr.wikipedia.org/wiki/Couronne_de_l’Avent"
  },
  {
    "answer": "Petit Papa Noël",
    "theme": "daily",
    "category": "Chant de Noël",
    "attribution": "Titre de chanson",
    "hint": "Tino Rossi interprète ce célèbre appel au distributeur de cadeaux.",
    "dailyHint": "Trois mots : un adjectif, un nom de parent et la fête.",
    "wiki": "https://fr.wikipedia.org/wiki/Petit_Papa_Noël"
  },
  {
    "answer": "Le Grinch",
    "theme": "daily",
    "category": "Film de Noël",
    "attribution": "Titre de film",
    "hint": "Une créature verte déteste les fêtes des habitants de Chouville.",
    "dailyHint": "Jim Carrey a incarné ce personnage au cinéma.",
    "wiki": "https://fr.wikipedia.org/wiki/Le_Grinch_(film,_2000)"
  },
  {
    "answer": "Ouvrir une case du calendrier de l’avent",
    "theme": "daily",
    "category": "Tradition de Noël",
    "attribution": "Tradition de Noël",
    "hint": "Une petite surprise quotidienne aide à patienter en décembre.",
    "dailyHint": "On soulève une fenêtre numérotée chaque matin.",
    "wiki": "https://fr.wikipedia.org/wiki/Calendrier_de_l’Avent"
  },
  {
    "answer": "Il est né le divin enfant",
    "theme": "daily",
    "category": "Chant de Noël",
    "attribution": "Titre de chanson",
    "hint": "Un chant traditionnel annonce une naissance et invite à jouer des instruments.",
    "dailyHint": "Le titre contient les mots « divin enfant ».",
    "wiki": "https://fr.wikipedia.org/wiki/Il_est_né_le_divin_Enfant"
  },
  {
    "answer": "L’Étrange Noël de monsieur Jack",
    "theme": "daily",
    "category": "Film de Noël",
    "attribution": "Titre de film",
    "hint": "Le roi des citrouilles découvre une fête pleine de cadeaux.",
    "dailyHint": "Jack Skellington quitte Halloween Town.",
    "wiki": "https://fr.wikipedia.org/wiki/L’Étrange_Noël_de_monsieur_Jack"
  },
  {
    "answer": "Préparer des biscuits de Noël à la cannelle",
    "theme": "daily",
    "category": "Tradition de Noël",
    "attribution": "Tradition de Noël",
    "hint": "La cuisine sent les épices et la pâte prend des formes d’étoiles.",
    "dailyHint": "On prépare de petits gâteaux parfumés avant de les enfourner.",
    "wiki": "https://fr.wikipedia.org/wiki/Biscuit_de_Noël"
  },
  {
    "answer": "Douce nuit, sainte nuit",
    "theme": "daily",
    "category": "Chant de Noël",
    "attribution": "Titre de chanson",
    "hint": "Un chant autrichien très calme évoque une nuit paisible.",
    "dailyHint": "Deux fois le mot « nuit » dans le titre.",
    "wiki": "https://fr.wikipedia.org/wiki/Douce_nuit,_sainte_nuit"
  },
  {
    "answer": "Le Père Noël est une ordure",
    "theme": "daily",
    "category": "Film de Noël",
    "attribution": "Titre de film",
    "hint": "Une permanence téléphonique parisienne vit une soirée catastrophique.",
    "dailyHint": "Une comédie française avec la troupe du Splendid.",
    "wiki": "https://fr.wikipedia.org/wiki/Le_Père_Noël_est_une_ordure"
  },
  {
    "answer": "Installer la crèche au pied du sapin",
    "theme": "daily",
    "category": "Tradition de Noël",
    "attribution": "Tradition de Noël",
    "hint": "Des santons entourent une petite étable dans le salon.",
    "dailyHint": "Cette scène représente la Nativité.",
    "wiki": "https://fr.wikipedia.org/wiki/Crèche_de_Noël"
  },
  {
    "answer": "Les anges dans nos campagnes",
    "theme": "daily",
    "category": "Chant de Noël",
    "attribution": "Titre de chanson",
    "hint": "Des messagers célestes sont entendus dans les champs.",
    "dailyHint": "Le refrain de ce chant traditionnel commence par « Gloria ».",
    "wiki": "https://fr.wikipedia.org/wiki/Les_Anges_dans_nos_campagnes"
  },
  {
    "answer": "Klaus",
    "theme": "daily",
    "category": "Film de Noël",
    "attribution": "Titre de film",
    "hint": "Un facteur et un fabricant de jouets se rencontrent dans une ville du Grand Nord.",
    "dailyHint": "Un film d’animation de Sergio Pablos sorti en 2019.",
    "wiki": "https://fr.wikipedia.org/wiki/Klaus_(film)"
  },
  {
    "answer": "Boire un chocolat chaud au coin du feu",
    "theme": "daily",
    "category": "Tradition de Noël",
    "attribution": "Tradition de Noël",
    "hint": "Une tasse fumante et une cheminée rendent la soirée plus douce.",
    "dailyHint": "Une boisson au cacao et un endroit bien chaud.",
    "wiki": "https://fr.wikipedia.org/wiki/Chocolat_chaud"
  },
  {
    "answer": "We Wish You a Merry Christmas",
    "theme": "daily",
    "category": "Chant de Noël",
    "attribution": "Titre de chanson",
    "hint": "Ce chant anglais présente des vœux de Noël et de bonne année.",
    "dailyHint": "Le titre anglais commence par « We Wish You ».",
    "wiki": "https://fr.wikipedia.org/wiki/We_Wish_You_a_Merry_Christmas"
  },
  {
    "answer": "La Course au jouet",
    "theme": "daily",
    "category": "Film de Noël",
    "attribution": "Titre de film",
    "hint": "Un père cherche désespérément une figurine de Turbo Man.",
    "dailyHint": "Une comédie avec Arnold Schwarzenegger.",
    "wiki": "https://fr.wikipedia.org/wiki/La_Course_au_jouet"
  },
  {
    "answer": "Suspendre les chaussettes de Noël à la cheminée",
    "theme": "daily",
    "category": "Tradition de Noël",
    "attribution": "Tradition de Noël",
    "hint": "Des bas décoratifs attendent de petites surprises près du foyer.",
    "dailyHint": "On les accroche plutôt que de les enfiler.",
    "wiki": "https://fr.wikipedia.org/wiki/Chaussette_de_Noël"
  },
  {
    "answer": "All I Want for Christmas Is You",
    "theme": "daily",
    "category": "Chant de Noël",
    "attribution": "Titre de chanson",
    "hint": "Le célèbre tube de Noël de Mariah Carey.",
    "dailyHint": "Un titre anglais : la personne aimée compte davantage que les cadeaux.",
    "wiki": "https://fr.wikipedia.org/wiki/All_I_Want_for_Christmas_Is_You"
  },
  {
    "answer": "Le Drôle de Noël de Scrooge",
    "theme": "daily",
    "category": "Film de Noël",
    "attribution": "Titre de film",
    "hint": "Trois esprits rendent visite à un vieil avare pour lui faire changer de vie.",
    "dailyHint": "Une adaptation animée de Dickens avec Jim Carrey.",
    "wiki": "https://fr.wikipedia.org/wiki/Le_Drôle_de_Noël_de_Scrooge"
  },
  {
    "answer": "Partager la bûche de Noël après le réveillon",
    "theme": "daily",
    "category": "Tradition de Noël",
    "attribution": "Tradition de Noël",
    "hint": "Un dessert en forme de morceau de bois termine le repas de fête.",
    "dailyHint": "Le verbe signifie manger ensemble ; le dessert est une bûche.",
    "wiki": "https://fr.wikipedia.org/wiki/Bûche_de_Noël"
  },
  {
    "answer": "Maintenant j’ai une mitraillette. Ho ho ho.",
    "aliases": ["Maintenant j'ai une mitraillette ho ho ho", "Now I have a machine gun ho ho ho"],
    "theme": "daily",
    "category": "Film de Noël",
    "attribution": "Die Hard · Piège de cristal (1988), traduction de la réplique originale",
    "hint": "Dans Die Hard, John McClane laisse ce message avec un bonnet de Père Noël.",
    "dailyHint": "Le message commence par Maintenant j’ai une… et finit par le rire du Père Noël.",
    "wiki": "https://assets.scriptslug.com/live/pdf/scripts/die-hard-1988.pdf"
  }
];
export function christmasQuestion(day:string){return /^\d{4}-12-(?:0[1-9]|1\d|2[0-5])$/.test(day)?CHRISTMAS_QUESTIONS[Number(day.slice(-2))-1]:undefined;}
