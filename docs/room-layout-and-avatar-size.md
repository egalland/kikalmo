# Salons : contenu fluide et taille des personnages

## Zones centrales

`room-layout.css` est chargé après les styles historiques. Le mot, l’indice, la révélation et le podium utilisent leur hauteur naturelle. Le vote est un bloc compact à deux colonnes avec texte revenant à la ligne. Aucune de ces zones n’utilise de défilement interne, de hauteur maximale ou de texte tronqué.

Le panneau central peut agrandir la page si la fenêtre est trop courte ; le contenu reste accessible. Les listes de joueurs et l’historique des messages gardent leur défilement utile. Sur mobile, le clavier garde sa disposition et les panneaux se répartissent sur une page fluide plutôt que d’imposer un indice défilable. Le zoom de l’image de réponse reste disponible.

## Cadrage des avatars

L’ancien rendu utilisait trois cadrages différents : personnage de base, personnage avec accessoires, costume, puis une marge supplémentaire pour les costumes ultimes. Les marges transparentes changeaient donc la taille réellement affichée.

Le script `scripts/measure-avatar-framing.mjs` mesure l’alpha réel des pièces, séparant torse, tête, coiffure, accessoires et éléments boutique. Les 414 rectangles représentent environ 10 Ko dans `lib/avatar-framing.json`. Le navigateur combine ces rectangles, applique les formes de visage et détermine un cadrage uniforme avec une marge commune. Aucun décodage d’image ni canevas supplémentaire n’est nécessaire dans le navigateur.

Tous les composants Avatar utilisent ce cadrage. Les costumes ultimes ont le même cadrage et la même hauteur visible que les autres costumes ; les effets restent attachés au vêtement. Le mode standard reste disponible pour comparer les assets à leurs coordonnées natives dans les outils de contrôle.

Après ajout ou modification d’une pièce de personnage, régénérer les mesures avec `node scripts/measure-avatar-framing.mjs`.

## Validation

Le test `avatar-sizing.test.mjs` compare 59 variantes (formes, coiffures, casques, visages premium, tous les costumes et combinaisons). À 180 px, les silhouettes mesurent 159 à 160 px ; aucun contour n’est coupé. Vérification supplémentaire des trois poses sur huit variantes : hauteur comprise entre 159 et 162 px, sans débordement. Les textures et illustrations restent inchangées.

L’aperçu local de l’environnement était inaccessible ; les vérifications visuelles utilisent le site publié. Les mesures de silhouettes sont contrôlées sur les rendus SVG rasterisés et les styles du salon dans le navigateur.
