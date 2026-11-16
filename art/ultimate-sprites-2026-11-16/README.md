# Ultimes : poses complètes

Révision des animations demandée par Emmanuel le 16 novembre 2026 : les découpes transformées des anciens effets créaient des trous rectangulaires visibles. Les identités, noms et équipements approuvés sont conservés ; chaque mouvement est désormais une pose entière.

| ID | Clé | Version |
| --- | --- | --- |
| 90 | phoenix | Phénix solaire |
| 91 | astral | Dragon astral |
| 92 | aurora | Souverain des aurores |
| 93 | foxmage | Rune |
| 93 + 96 | foxmageoni | Rune / Dark Army approuvé |
| 162 | eternalclockmaker | L’Horloger éternel |
| 163 | abyssmonarch | Le Monarque des abysses |
| 164 | dreamharlequin | L’Arlequin des songes |

Chaque version possède deux atlas (`idle`, `reaction`) de huit poses complètes. Les seize atlas représentent 128 poses à fond et ouverture de visage transparents, sauf le visage intégré de Rune / Dark Army. Les sources ont été générées avec ImageGen intégré par édition des références approuvées. Les corrections de fond, d’ouverture et de marge ont aussi été réalisées avec ImageGen.

- `briefs.json` : références, briefs complets et contraintes communes.
- `metadata/` : géométrie, empreintes des sources, prompts et corrections de chaque atlas.
- `atlases/` : sorties normalisées, identiques aux atlas installés dans `public/puppets/ultimate-sprites/`.
- `package-atlas.mjs` : extraction des cellules entières et enregistrement uniforme autour du visage, sans retouche artistique ni déplacement de fragments.
- `install-atlases.mjs` : installation des atlas, cadrage commun et calcul de l’ajustement des traits/lunettes/masques sur toutes les poses.
- `render-preview.mjs` : aperçu autonome du rendu réel et images temporaires pour le GIF.
- `apercu-ultimes-sprites.html` et `.gif` : planches animées des huit versions internes.

Lancer les scripts depuis la racine du dépôt. `render-preview.mjs` crée aussi temporairement `public/__sprite-review.html` pour le contrôle navigateur : le supprimer avant un build de publication. Les images intermédiaires du GIF restent dans `.sites-runtime/`.

Le test `tests/ultimate-surface.test.mjs` vérifie les poses, la transparence aux traits et aux masques, les limites du cadrage, la sélection d’image et le retour au repos. Les fichiers de costume approuvés et les assets des masques restent inchangés.
