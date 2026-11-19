# Les nouvelles mailles de Kikalmo

État : visuels validés par Emmanuel avec « Validé » le16 novembre2026. Les73 articles sont intégrés dans le catalogue, avec leurs emplacements indépendants et les trois nouveaux ultimes animés.

## Contenu

45 costumes (dont3 ultimes) et28 accessoires indépendants :14 coiffes et14 broches ou compagnons. Les noms de personnages et de franchises ne sont pas utilisés comme noms d’articles.

La galerie autonome `Kikalmo-nouvelles-collections.html` contient les73 créations, les aperçus portés, les trois masques existants, les expressions et les animations des ultimes. Elle fonctionne sans réseau et sans achat.

| Collection | Costumes | Accessoires indépendants |
| --- | --- | --- |
| Les voyageurs du firmament | Chevalier du firmament · Seigneur de l’éclipse · Ferrailleur des lunes | Diadème orbital · Drone de poche |
| Les dunes d’épice | Oracle de l’épice · Navigateur des sables · Sentinelle du désert | Voile des traversées · Boussole d’épice |
| Les corsaires des marées | Capitaine des récifs · Corsaire fantôme · Oracle des marées | Tricorne des marées · Perroquet des récifs |
| Les maîtres des rouages | Horloger des nuages · Baron des rouages · Pilote du zéphyr | Lunettes d’horloger · Cœur mécanique |
| Les gardiens du Nil | Oracle du Nil · Gardien des tombeaux · Souverain du soleil | Coiffe solaire · Scarabée d’ambre |
| Les serments du Nord | Pèlerin des corbeaux · Gardienne des runes · Jarl des glaces | Couronne runique · Corbeau messager |
| Les esprits des lanternes | Esprit des lanternes · Renard des brumes · Samouraï des pétales | Masque kitsune relevé · Lanterne des esprits |
| Les fantômes du réseau | Messager du réseau · Chasseur de néons · Fantôme numérique | Visière du réseau · Module holographique |
| Les nuits du cinéma | Comte de velours · Créature du laboratoire · Loup de pleine lune | Haut-de-forme funèbre · Chauve-souris familière |
| Les contes des profondeurs | Monarque des coraux · Méduse céleste · Gardien des épaves | Diadème de corail · Méduse de poche |
| Le pavillon des songes | Concierge du grand hôtel · Hôte du pavillon rouge · Voyageur des rêves | Calot du grand hôtel · Broche pavillon rouge |
| La fête foraine de minuit | Monsieur Loyal · Marionnettiste nocturne · Arlequin lunaire | Couronne de l’Arlequin · Cartes des songes |
| Les ruelles de chrome | Rônin du bitume · Mercenaire chromé · Idole des fréquences | Optiques de mercenaire · Drone des ruelles |
| Au-delà du voile | Archiviste de l’indicible · Adepte des profondeurs · Veilleur d’outre-monde | Couronne de l’indicible · Grimoire murmureur |

Les trois ultimes supplémentaires sont L’Horloger éternel, Le Monarque des abysses et L’Arlequin des songes. Les réactions utilisent les expressions `found`, `first` et `victory` du jeu. Les tentacules et les petits masques sont des fragments du sprite original animés dans le SVG ; les images ne sont pas redessinées. Le mode sans animation et la préférence de mouvement réduit sont respectés.

## Vérification

Les résultats sont enregistrés dans `validation.json` :1350 combinaisons de formes et poses,135 ajustements de masques,151 rendus complets et73 achats testés côté serveur avec propriété et débit unique. Les contrôles de types et le build de la version candidate passent. La galerie a été contrôlée dans le navigateur :73 articles,0 image manquante, filtres, accessoires portés, expressions, animations actives et arrêt des animations.

Le voile du haut-de-forme funèbre passe derrière la tête ; le test protège la zone des yeux, du nez et de la bouche en tenant compte de l’alpha doux de la laine. Les contacts des coiffes sont enregistrés dans chaque métadonnée.

## Sources et préparation

Les WebP finaux sont dans `assets/costumes/` et `assets/accessories/`. Chaque `metadata/ID.json` conserve les dimensions, les limites alpha, l’empreinte SHA-256 et le nom de la source ImageGen. Les prompts sont dans `briefs.json`, avec les corrections particulières dans les métadonnées concernées. Tous les dessins ont été générés avec l’outil intégré.

Les étapes de préparation depuis la racine du dépôt :

```sh
node drafts/expansion-2026-11-15/calibrate-fits.mjs
node drafts/expansion-2026-11-15/prepare-candidate.mjs
node drafts/expansion-2026-11-15/verify-candidate.mjs
node drafts/expansion-2026-11-15/build-preview.mjs
```

La candidate locale est isolée sous `.sites-runtime/expansion-candidate`. Cette candidate a servi à valider les visuels avant leur intégration ; les46 costumes précédents restent disponibles. La galerie statique peut être servie par le prévisualiseur géré indépendamment de la connexion locale du serveur de jeu.

## Intégration après accord explicite

Ouvrir d’abord le dépôt avec le workflow Sites, puis, après accord d’Emmanuel sur les visuels :

```sh
node drafts/expansion-2026-11-15/prepare-candidate.mjs --target . --approved-by-emmanuel
```

Cette étape ajoute les73 articles, les nouveaux assets, les catégories, les emplacements indépendants et les effets. La garde empêche une intégration accidentelle ou la réutilisation d’un ID. Relancer les vérifications et le build, puis sauvegarder et publier avec le workflow Sites sur le projet existant. Conserver son audience.

L’aperçu, les sources et les scripts sont conservés dans le dépôt ; aucune copie du projet n’est nécessaire ailleurs.
