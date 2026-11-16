# Formes de collection et costumes ultimes

Les traits du visage restent personnalisables sous le costume. La peau remplit son ouverture ; les oreilles sont masquées. Les formes utilisent le slot `premiumFace`, validé côté serveur comme les autres achats. Choisir une forme de base ou mélanger le visage retire la forme de collection.

## Catalogue

| ID | Article | Prix |
| --- | --- | --- |
| 80 | Visage mochi | 160 pièces |
| 81 | Visage longiligne | 220 pièces |
| 82 | Visage poire généreuse | 280 pièces |
| 83 | Visage carré sculpté | 35 étoiles |
| 90 | Phénix solaire | 900 pièces |
| 91 | Dragon astral | 90 étoiles |
| 92 | Souverain des aurores | 120 étoiles |
| 93 | Rune, renard mage malicieux | Personnel |
| 162 | L’Horloger éternel | 1 200 pièces |
| 163 | Le Monarque des abysses | 1 400 pièces |
| 164 | L’Arlequin des songes | 1 500 pièces |

Les ultimes utilisent le slot costume existant, sont permanents et gardent les règles d’accès du catalogue. Un achat n’équipe pas automatiquement l’article. Cette révision ne change ni les prix, ni les articles, ni les règles d’achat.

## Animations du 16 novembre 2026

Les sept ultimes utilisent des poses complètes dessinées à partir des costumes approuvés. Une huitième version interne conserve la combinaison Rune / Dark Army validée ; les deux équipements restent indépendants.

Chaque version contient huit images de repos et huit images de réaction, soit seize atlas WebP et 128 poses. Un atlas de 1 536 × 768 pixels contient quatre colonnes et deux lignes de cellules de 384 × 384 pixels. Chaque cellule représente le costume entier : aucun tentacule, masque ou pan du vêtement n’est découpé puis déplacé séparément. Les anciennes déformations CSS, portes rectangulaires et brillances ajoutées par-dessus ont été retirées.

`lib/ultimate-sprites.json` contient le placement des atlas et un cadrage commun aux deux boucles. `UltimateSprite.tsx` affiche une cellule entière ; la même cellule sert au masque alpha du visage. Le centre du visage reste fixe, et l’ajustement des traits, lunettes et masques est calculé sur l’intersection des ouvertures de toutes les poses. Les couleurs, formes du visage et expressions continuent d’utiliser le personnage réel. Rune / Dark Army conserve son visage intégré.

Le repos tourne à huit images par seconde. Une réaction à un mot trouvé joue une fois à dix images par seconde, garde brièvement sa dernière pose, puis revient au repos. Sur le podium, la célébration peut se rejouer après cinq secondes. Les cartes visibles en boutique affichent aussi le repos animé.

L’horloge partagée des avatars pilote les images. Les animations s’arrêtent hors écran et lorsque l’onglet est masqué ; la préférence de mouvement réduit fige la première image. Les usages explicitement statiques gardent les fichiers d’origine et leur cadrage approuvé.

## Sources et vérification

Les fichiers d’origine, les trois masques et la combinaison Rune / Dark Army approuvée restent intacts. Les nouveaux dessins ont été produits avec ImageGen intégré en utilisant ces références. Les briefs, mesures et empreintes des sources sont conservés dans `art/ultimate-sprites-2026-11-16/`.

`tests/ultimate-surface.test.mjs` contrôle les 128 poses, 3 360 combinaisons de formes de visage, 336 placements de masques, le cadrage des rendus, le retour au repos et l’absence des anciens morceaux animés. L’aperçu HTML et le GIF du même dossier utilisent le moteur de rendu du jeu.
