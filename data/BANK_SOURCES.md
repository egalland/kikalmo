# Banque de réponses — Sans voyelles

## Objectif

La banque contient désormais 6 000 réponses : exactement 500 dans chacun des douze salons thématiques, plus le salon généraliste qui les mélange toutes. Les 4 382 entrées déjà publiées restent strictement identiques et dans le même ordre pour préserver les parties déjà lancées. Les ajouts sont placés à la fin de la banque.

## Sélection des quatre banques d’origine

Les candidats proviennent des articles francophones de Wikipédia : modèles d’infobox cinéma, biographie, sport, musique et géographie ; catégories de noms vernaculaires d’animaux ; complément éditorial de noms courants d’animaux. Les premières recherches sont ordonnées par nombre de liens entrants. La notoriété des nouvelles réponses combine leur rang de liens entrants (65 %) et les consultations disponibles de la fiche française sur les 60 derniers jours (35 %, échelle logarithmique), via `prop=pageviews` et `pvipdays=60` de l’API MediaWiki. Une revue éditoriale favorise les noms courants d’animaux et les lieux familiers et retire notamment les courts-métrages anecdotiques et les articles hors thème. Des seuils de consultations connues éliminent les fiches très peu lues (2 000 pour les films, 3 000 pour les personnes et lieux, 500 pour les animaux ; noms courants d’animaux exceptés). Les lieux sans chiffre ne sont retenus que parmi une sélection éditoriale de noms familiers. Les consultations non retournées par l’API restent explicitement inconnues dans l’audit ; elles ne sont pas comptées comme zéro. Pour la sélection seulement, elles prennent une valeur neutre.

Ce classement sert de **proxy de notoriété dans le vivier de candidats**, pas de classement exhaustif des 500 sujets les plus populaires au monde. Il dépend du public francophone, de l’actualité, des catégories et des modèles utilisés. Les termes sans consonne affichable, doublons, homonymies et noms inadaptés au thème sont écartés.

Les chiffres disponibles, les scores de sélection et la période effective sont enregistrés dans `bank-selection.json`. Les réponses, variantes acceptées et références d’illustrations sont dans `../lib/question-bank.json`.

## Sources et illustrations

- [API MediaWiki — consultations d’articles](https://www.mediawiki.org/wiki/Extension:PageViewInfo/API)
- [API MediaWiki — recherche](https://www.mediawiki.org/wiki/API:Search)
- [API MediaWiki — catégories](https://www.mediawiki.org/wiki/API:Categorymembers)
- [API MediaWiki — images des pages](https://www.mediawiki.org/wiki/Extension:PageImages/API)
- [Wikimedia — définition d’une consultation](https://doc.wikimedia.org/generated-data-platform/aqs/analytics-api/concepts/page-views.html)

Les descriptions courtes issues de Wikidata servent de légendes. Les images sont des références distantes vers les fichiers indiqués par les articles. Les droits et crédits de chaque image restent accessibles sur sa fiche source. Les affiches disponibles sur l’article anglais peuvent servir de secours aux fiches françaises sans image. Les fichiers image ne sont pas copiés dans le dépôt.

Les métadonnées d’image sont résolues lors de la préparation de la banque ; le jeu conserve une recherche de secours et un état sans image si les services distants sont indisponibles. Aucune collecte de popularité n’est exécutée pendant les parties.


## Ajout éditorial du 16 octobre 2026

| Salon | Réponses |
| --- | ---: |
| Jeux vidéo | 240 |
| Séries et dessins animés | 292 |
| Cuisine et gourmandises | 253 |
| Musique | 321 |
| Personnages cultes | 353 |
| Expressions françaises | 236 |
| Objets du quotidien | 292 |
| Mythes et légendes | 395 |

Ces réponses constituent une sélection éditoriale, sans classement de popularité. Les groupes et indices sont maintenus dans `additional-answers.txt` ; `scripts/expand-bank.mjs` les ajoute à la suite de la banque existante et met à jour les compteurs publics. Les graphies alternatives explicitement indiquées dans la sélection sont acceptées. Les termes sans consonne ou sans voyelle et les doublons normalisés par salon sont écartés. Le script est idempotent pour une banque déjà enrichie.

Références de consultation pour les familles de termes :

- [Séries de jeux vidéo](https://fr.wikipedia.org/wiki/Liste_de_s%C3%A9ries_de_jeux_vid%C3%A9o)
- [Expressions en français](https://fr.wiktionary.org/wiki/Annexe:Expressions_en_fran%C3%A7ais)
- [Créatures légendaires](https://fr.wikipedia.org/wiki/Liste_de_cr%C3%A9atures_l%C3%A9gendaires)
- [Divinités mythologiques](https://fr.wikipedia.org/wiki/Liste_des_divinit%C3%A9s_mythologiques)

Les nouveaux indices sont des formulations éditoriales courtes. Les références d’article des ajouts servent à rechercher une illustration disponible à la révélation ; elles ne constituent pas un audit exhaustif des illustrations. Une illustration absente affiche un état sans image. Les expressions restent volontairement sans illustration afin de ne pas leur associer une image générique trompeuse.

Les tests vérifient le minimum de 200 réponses distinctes par salon, les compteurs affichés, la compatibilité des 2 000 entrées initiales, la validité des chaînes du jeu et l’isolation des nouveaux salons en base de données.

## Refonte des indices — 16 octobre 2026

Les indices de manche sont désormais séparés de la banque des réponses : `lib/question-clues.json` contient une entrée pour chacune des 4 382 réponses, indexée par catégorie et réponse normalisée. La banque et l’ordre des questions restent identiques, y compris pour les parties en cours.

- `data/clue-overrides.txt` : rédaction éditoriale des sens figurés des 236 expressions, indices de personnages, recettes, usages d’objets, intrigues et corrections d’homonymes. Les sections désignent la catégorie ; la dernière correction d’une même clé prévaut.
- `data/clue-introductions.json` : instantané des introductions françaises obtenues auprès de l’API Wikipédia le 16 octobre 2026, avec normalisations et redirections. Les textes de Wikipédia relèvent de CC BY-SA 4.0 ; les historiques des articles identifient leurs auteurs.
- `scripts/build-clues.py` : construit les formulations courtes depuis la rédaction éditoriale et cet instantané ; rejette les homonymies, les extraits hors catégorie et les indices contenant la réponse ou un alias. Les formulations éditoriales priment sur les textes extraits. Aucun appel externe n’est nécessaire pendant une manche.
- `data/clue-sources.json` : provenance de chaque formulation, lien vers la page source et attribution. `lib/question-clue-sources.json` ne contient que les liens nécessaires à l’affichage des crédits.

Les détails de lieu, d’usage, d’ingrédients, d’intrigue ou d’apparence sont privilégiés. Les descriptions sont limitées à 190 caractères. Aucune formulation n’est répétée plus de deux fois au sein d’un même salon. Les joueurs voient toujours l’indice uniquement lorsqu’il reste dix secondes ; la réponse et le lien source, dont le titre pourrait trahir la solution, ne sont envoyés qu’à la révélation. Les crédits Wikipédia et CC BY-SA apparaissent alors sous le texte concerné.

Les tests parcourent toute la banque, vérifient la couverture, la longueur, les doublons, l’absence de réponse et d’alias, des exemples sémantiques représentatifs, ainsi que le seuil de dix secondes et la non-divulgation des liens sources. Les introductions externes ont été reformulées et filtrées automatiquement, avec des corrections éditoriales ; elles ne constituent pas une vérification humaine indépendante de chaque fait.

## Extension à 500 réponses par thème — 18 octobre 2026

1 618 réponses ont été ajoutées sans modifier les 4 382 précédentes : jeux vidéo
260, séries 208, cuisine 247, musique 179, personnages 147, expressions 264,
objets 208 et mythes 105. Les quatre autres thèmes étaient déjà à 500.

`expansion-500.json` conserve la sélection finale, les indices, les liens
individuels et la provenance. Elle mélange 467 formulations éditoriales,
1 011 adaptations d'introductions Wikipédia et 140 définitions du Wiktionnaire.
Les formulations éditoriales retenues sont aussi conservées dans
`expansion-500-editorial.txt`. Les fiches encyclopédiques ont été recherchées
par famille d'infobox ; les expressions proviennent de l'annexe et des entrées
individuelles du Wiktionnaire. Les pistes de recherche ont ensuite été filtrées
pour retirer les doublons, homonymies évidentes, titres non jouables, indices
incomplets et formulations révélant la réponse. Ce n'est pas un classement
universel de popularité ni un audit humain indépendant de chaque fait.

Sources de découverte :
- https://fr.wikipedia.org/w/api.php
- https://fr.wiktionary.org/wiki/Annexe:Expressions_en_français

Les sources externes sont réutilisées sous CC BY-SA 4.0. Le lien individuel
vers chaque article et son historique est disponible à la révélation ; le
crédit distingue désormais Wikipédia du Wiktionnaire. Aucun lien de source
n'est envoyé pendant la phase de devinette. Les introductions ne sont pas
chargées pendant les parties. Les expressions restent sans illustration ;
les autres titres utilisent la recherche d'image habituelle avec état sans
image lorsque aucune illustration n'est disponible.

Reconstruction : `node scripts/expand-bank.mjs` ajoute la sélection sans
réordonner les entrées, met à jour les compteurs et les indices, et peut être
relancé sans duplication. `python3 scripts/build-clues.py` tient également
compte de la sélection éditée, ce qui préserve la couverture complète lors
d'une reconstruction des indices.

Les tests exigent désormais exactement 500 réponses par thème, vérifient
les 6 000 indices et les compteurs publics, et figent aussi le contenu et
l'ordre des 4 382 questions de la version précédente.

## Extension à 1 000 réponses par thème — 24 octobre 2026

6 000 entrées supplémentaires portent les douze thèmes à 1 000 réponses chacun ; le généraliste rassemble les 12 000 réponses. La sélection finale, les indices et les liens individuels figurent dans `expansion-1000.json`. Les 6 000 entrées précédentes restent intactes, dans le même ordre, pour préserver les indices de questions des parties en cours.

Les ajouts proviennent des descriptions françaises Wikidata proposées par l’API Wikipédia (CC0), d’introductions Wikipédia reformulées et de définitions du Wiktionnaire adaptées (CC BY-SA 4.0). Les filtres écartent les homonymies, titres de listes, concepts hors thème, réponses sans voyelles/consonnes, noms scientifiques animaux en italique et indices révélant la réponse complète. Au maximum deux indices identiques sont conservés par thème. Les formulations alternatives regroupées partagent une réponse acceptée. La sélection structurelle et les contrôles éditoriaux ne constituent pas une vérification humaine indépendante de chacun des 6 000 faits. Les références et crédits restent accessibles à la révélation ; aucun appel externe n’est nécessaire pendant le jeu.

Le mot du jour utilise une réserve serveur séparée de 100 expressions : les 48 précédentes et 52 nouvelles formulations longues relues. `daily-expansion-100.json` conserve les sources et variantes de ces ajouts ; celles-ci sont réservées au quotidien, hors des nouveaux ajouts des salons. Les indices se débloquent toujours après 3 et 6 erreurs, puis une voyelle après 9. La source d’une nouvelle définition apparaît après résolution.

Chaque salon conserve en privé les indices des 100 dernières questions et évite également leurs réponses normalisées lors du tirage suivant. Cette mémoire survit au retour à vide du salon. Le quotidien évite toutes les expressions présentes dans ses 100 derniers défis ; à épuisement il reprend la moins récemment utilisée. Un défi déjà enregistré pour une date ne change pas. Le contenu anonyme des défis est conservé 366 jours pour cette rotation ; la rétention des participations personnelles reste inchangée.

Reconstruction idempotente : `node scripts/expand-bank-1000.mjs` et `node scripts/expand-daily-bank.mjs`. Le constructeur d’indices `scripts/build-clues.py` intègre aussi cette nouvelle sélection.

## Sélection grand public — 27 octobre 2026

Le tirage des nouvelles parties utilise désormais une sélection éditoriale de **1 430 références familières**, réparties dans les douze salons. Il ne s’agit pas d’un classement mesuré de popularité. La liste relue est conservée dans `accessible-answers.txt` et les indices correspondants dans `accessible-selection.json`. Les espèces confidentielles, personnages secondaires et références très spécialisées restent dans la banque historique mais ne sont plus tirés.

Les 12 000 anciennes entrées gardent leur position et leur contenu : les parties commencées, leurs images et leurs réponses ne changent pas. Si un petit salon a épuisé ses mots accessibles, la rotation libère les exclusions les plus anciennes plutôt que de réintroduire les références difficiles ; les dix mots d’une partie restent distincts.

Le mot du jour utilise 100 expressions familières avec des indices explicites, générées depuis cette sélection et les définitions déjà vérifiées. Les défis déjà publiés restent stockés tels quels en base ; la sélection s’applique aux prochains défis.

Reproduction : `node scripts/curate-accessible-bank.mjs`, puis `node scripts/curate-daily-bank.mjs`. Les compteurs de la banque historique et de la sélection active sont distingués dans `lib/bank-info.ts`.
