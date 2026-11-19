// Each row is a short, specifically worded association. The subject's article
// supplies the correction link when these are used on a five-pair board.
export const relationSets = {
  cinema: [
    ['Relie le film à son personnage.', 'Retour vers le futur|Marty McFly\nJurassic Park|Alan Grant\nLe Roi lion|Simba\nInterstellar|Cooper\nMatrix|Neo\nRatatouille|Rémy\nLe Parrain|Vito Corleone\nBlade Runner|Rick Deckard\nLe Cinquième Élément|Leeloo\nRocky|Rocky Balboa\nLa La Land|Mia Dolan\nGladiator|Maximus'],
  ],
  people: [
    ['Relie la personnalité à sa réalisation.', 'Albert Einstein|Relativité générale\nMarie Curie|Découverte du radium\nLéonard de Vinci|La Joconde\nVictor Hugo|Les Misérables\nCharlie Chaplin|Les Temps modernes\nFreddie Mercury|Bohemian Rhapsody\nJules Verne|Michel Strogoff\nDavid Bowie|Space Oddity\nRidley Scott|Blade Runner\nSteven Spielberg|Les Dents de la mer\nFrida Kahlo|Les Deux Fridas\nMichael Jackson|Thriller'],
  ],
  world: [
    ['Relie le pays à sa capitale.', 'Italie|Rome\nPortugal|Lisbonne\nGrèce|Athènes\nCanada|Ottawa\nAllemagne|Berlin\nAustralie|Canberra\nBrésil|Brasilia\nNorvège|Oslo\nSuède|Stockholm\nFinlande|Helsinki\nJapon|Tokyo\nArgentine|Buenos Aires\nPérou|Lima\nIrlande|Dublin\nKenya|Nairobi\nSénégal|Dakar'],
  ],
  animals: [
    ['Relie l’animal à son signe distinctif.', 'Ornithorynque|Bec plat et ponte d’œufs\nPangolin|Écailles de kératine\nFlamant rose|Bec filtrant coudé\nKangourou|Poche marsupiale\nGirafe|Cou très allongé\nPieuvre|Huit bras à ventouses\nPapillon|Ailes couvertes d’écailles\nRhinocéros|Corne sur le museau\nHérisson|Dos hérissé de piquants\nÉcureuil|Queue en panache\nCaméléon|Yeux mobiles indépendants\nCrocodile|Museau allongé et denté'],
  ],
  videogames: [
    ['Relie le jeu à sa première console.', 'Super Mario Odyssey|Nintendo Switch\nSuper Mario Galaxy|Wii\nSuper Mario Sunshine|GameCube\nSuper Mario World|Super Nintendo\nSuper Mario 64|Nintendo 64\nSuper Mario Bros.|NES\nThe Wind Waker|GameCube\nOcarina of Time|Nintendo 64\nSkyward Sword|Wii\nSuper Mario Land|Game Boy\nSonic the Hedgehog 2|Mega Drive'],
  ],
  series: [
    ['Relie le personnage à sa série.', 'Breaking Bad|Walter White\nBetter Call Saul|Kim Wexler\nGame of Thrones|Arya Stark\nThe Last of Us|Ellie Williams\nLost|John Locke\nStranger Things|Eleven\nSeverance|Mark Scout\nWestworld|Dolores Abernathy\nThe X-Files|Dana Scully\nThe Mandalorian|Din Djarin\nLes Simpson|Homer Simpson\nDark|Jonas Kahnwald\nFringe|Olivia Dunham', true],
  ],
  food: [
    ['Relie la spécialité à son ingrédient caractéristique.', 'Tartiflette|Reblochon\nAligot|Tome fraîche\nChoucroute|Chou fermenté\nPissaladière|Anchois\nCassoulet|Haricots blancs\nSocca|Farine de pois chiches\nBrandade de morue|Morue salée\nCroziflette|Pâtes carrées\nQuiche lorraine|Lardons\nHoumous|Pois chiches\nGuacamole|Avocat\nTapenade|Olives'],
  ],
  music: [
    ['Relie le titre à son interprète.', 'Stromae|Papaoutai\nAngèle|Balance ton quoi\nClara Luciani|La Grenade\nJuliette Armanet|Le Dernier Jour du disco\nZaz|Je veux\nVianney|Beau-papa\nCalogero|En apesanteur\nMylène Farmer|Désenchantée\nAlizée|Moi… Lolita\nAmel Bent|Ma philosophie\nCéline Dion|Pour que tu m’aimes encore\nNolwenn Leroy|Cassé', true],
    ['Relie l’œuvre à son compositeur.', 'Antonio Vivaldi|Les Quatre Saisons\nWolfgang Amadeus Mozart|La Flûte enchantée\nLudwig van Beethoven|La Lettre à Élise\nMaurice Ravel|Boléro\nGeorges Bizet|Carmen\nCamille Saint-Saëns|Le Carnaval des animaux\nClaude Debussy|La Mer\nFrédéric Chopin|Minute Waltz', true],
  ],
  characters: [
    ['Relie le personnage à son univers.', 'Dark Vador|Star Wars\nGandalf|Le Seigneur des anneaux\nHermione Granger|Harry Potter\nBatman|Gotham City\nTintin|Le Lotus bleu\nAstérix|Le village gaulois\nPikachu|Pokémon\nTotoro|Mon voisin Totoro\nSonic|Green Hill Zone\nMario|Le Royaume Champignon\nKatniss Everdeen|Hunger Games\nLara Croft|Tomb Raider'],
  ],
  expressions: [
    ['Relie l’expression à son sens.', 'Poser un lapin|Manquer un rendez-vous\nDonner sa langue au chat|Renoncer à deviner\nAvoir le cafard|Se sentir triste\nTomber dans les pommes|S’évanouir\nPrendre la mouche|Se vexer\nRaconter des salades|Inventer des mensonges\nCasser les pieds|Agacer\nAvoir un poil dans la main|Être paresseux\nMettre la main à la pâte|Participer au travail\nJeter l’éponge|Abandonner\nTourner autour du pot|Éviter le sujet\nAvoir le cœur sur la main|Être généreux'],
  ],
  objects: [
    ['Relie l’instrument à ce qu’il mesure.', 'Thermomètre|Température\nBaromètre|Pression atmosphérique\nHygromètre|Humidité de l’air\nAnémomètre|Vitesse du vent\nPluviomètre|Hauteur de pluie\nAmpèremètre|Intensité électrique\nVoltmètre|Tension électrique\nChronomètre|Durée\nDynamomètre|Force\nAltimètre|Altitude\nLuxmètre|Éclairement\nSonomètre|Niveau sonore'],
  ],
  myths: [
    ['Relie la divinité grecque à son domaine.', 'Zeus|La foudre\nHéra|Le mariage\nPoséidon|La mer\nHadès|Les Enfers\nDéméter|Les moissons\nAthéna|La sagesse\nArtémis|La chasse\nArès|La guerre\nAphrodite|L’amour\nHéphaïstos|La forge\nDionysos|Le vin\nHypnos|Le sommeil\nHestia|Le foyer'],
  ],
  science: [
    ['Relie l’élément à son symbole.', 'Or|Au\nArgent|Ag\nFer|Fe\nCuivre|Cu\nÉtain|Sn\nPlomb|Pb\nSodium|Na\nPotassium|K\nMercure|Hg\nTungstène|W\nSoufre|S\nSilicium|Si\nAzote|N\nCarbone|C\nHélium|He\nCalcium|Ca\nChlore|Cl\nPhosphore|P\nMagnésium|Mg\nNickel|Ni\nZinc|Zn\nBrome|Br'],
    ['Relie la grandeur à son unité.', 'Force|Newton\nÉnergie|Joule\nPuissance|Watt\nPression|Pascal\nFréquence|Hertz\nCapacité électrique|Farad\nRésistance électrique|Ohm\nCharge électrique|Coulomb\nTension électrique|Volt\nInductance|Henry\nConductance électrique|Siemens\nFlux magnétique|Weber'],
  ],
};
