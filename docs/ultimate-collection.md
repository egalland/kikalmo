# Formes de collection et costumes ultimes

Les traits du visage restent personnalisables sous le costume. La peau remplit son ouverture et les oreilles sont masquées. Les formes utilisent le slot `premiumFace`, validé côté serveur comme les autres achats. Choisir une forme de base ou mélanger le visage retire la forme de collection.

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
| 165 | Morgath, le Roi des Cendres | 3 000 pièces |
| 233 | Allumeuse d’étoiles | Calendrier de l’Avent |
| 234 | Maître des paquets | Calendrier de l’Avent |

Les ultimes utilisent le slot costume existant, sont permanents et gardent les règles d’accès du catalogue. Un achat n’équipe pas automatiquement l’article.

## Animations du 4 décembre 2026

Le costume et le masque du visage utilisent la même illustration fixe. Le cadrage reste identique pendant le chargement, au repos, en aperçu et pendant les réactions. Les yeux et la bouche restent expressifs. La combinaison de Rune avec le masque 96 conserve son dessin intégré et ses propres repères.

Les quinze planches transparentes de `public/puppets/ultimate-sprites/` contiennent chacune seize cases. Le Phénix utilise deux rangées de plumes avec un léger décalage entre les battements. Les articulations restent fixes. Les autres planches animent le dragon, la chouette, le renardeau, le coucou, la méduse, les cartes brodées, l’étoile et le paquet. Une planche commune fournit les petits accessoires en laine.

Les positions des bijoux et les trajectoires se trouvent dans `lib/ultimate-sprites.ts`. La hauteur de référence est de 1 024 unités. Chaque portrait utilise une graine et plusieurs horloges indépendantes pour les gestes, les objets secondaires et les reflets. Le mouvement se calcule à partir du temps écoulé à chaque rafraîchissement. Les planches sont chargées à la demande. Le mode de réduction des animations affiche l’illustration fixe.

## Morgath, le Roi des Cendres

Ses quatre planches ajoutent 64 sprites pour le dragon, le souffle, les flammes et les particules de laine. Le dragon et son souffle partagent le même repère au museau. Les éruptions, les volutes de cendre et les battements suivent des rythmes distincts. Les reflets de lave suivent les coutures de la cape. Le personnage conserve sa taille et le centre du visage reste fixe.

Les trajectoires sont calculées dans `lib/morgath.ts`. L’animation de Morgath peut atteindre 60 images par seconde lorsque le portrait est visible. Le mode de réduction des animations conserve le costume seul.

## Vérifications

Exécuter `node --test tests/ultimate-surface.test.mjs tests/ultimate-timing.test.mjs` depuis la racine. Les tests vérifient les marges et silhouettes des sprites, les deux plans des ailes, les visages et les masques, les deux cadrages, les pixels réellement affichés et la variation des mouvements dans le temps. Les dessins et mesures des anciennes poses complètes restent archivés dans `art/ultimate-sprites-2026-11-16/`.
