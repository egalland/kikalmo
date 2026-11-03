# Formes de collection et costumes ultimes

Les traits des visages sous costume sont réduits à 80 % autour du centre facial. La peau remplit toujours l’ouverture et les oreilles restent masquées, sans tête flottante ni doublure sombre.

## Catalogue

| ID | Article | Prix |
| --- | --- | --- |
| 80 | Visage mochi | 160 pièces |
| 81 | Visage longiligne | 220 pièces |
| 82 | Visage poire généreuse | 280 pièces |
| 83 | Visage carré sculpté | 35 étoiles |
| 90 | Phénix solaire | 3 600 pièces |
| 91 | Dragon astral | 480 étoiles |
| 92 | Souverain des aurores | 650 étoiles |

Les formes utilisent le slot `premiumFace`, validé côté serveur comme les autres achats. Choisir une forme de base ou mélanger le visage retire la forme de collection. Les ultimes utilisent le slot costume existant, sont permanents et s’achètent uniquement avec les monnaies gagnées en jeu. L’achat n’équipe pas automatiquement l’article.

## Visuels et effets

Créations réalisées avec Imagegen intégré à partir du buste Père Noël comme référence de format et de texture. Assets finaux : `public/puppets/costumes/phoenix.webp`, `astral.webp`, `aurora.webp`. Les ouvertures alpha sont mesurées par le packager et conservent le personnage et ses expressions réels.

Prompt commun : « Create ONE new ultimate prestige wool costume asset for a cozy muppet avatar game. Reference image is only for short BUST FORMAT and crafted wool texture; do NOT copy Christmas details. Front symmetrical view, highly detailed premium miniature yarn and felt craftsmanship, rich material contrast, dramatic but soft studio light. Entire silhouette fits in a square with 6% clear margin, big hood/head and SHORT torso hem, NO legs or feet, no long arms. Enclosed EMPTY truly TRANSPARENT OVAL FACE OPENING centered x50% y43%, width30% height30% of canvas; thick hood surrounds opening. NO face, eyes, mannequin, text, background or disconnected particles. Outside silhouette and inside face opening must have true alpha transparency. »

Variantes : Phénix à plumes écarlates et or, ailes sculptées et cabochon ambre ; Dragon astral indigo, cornes dorées, cristaux violets, écailles turquoise et broderies argent ; Souverain des aurores à couronne de cristal menthe/argent, manteau bleu profond et col ivoire.

Les signatures SVG/CSS restent directement sur les costumes : reflets dorés et respiration du Phénix, reflets violets et balancement du Dragon, reflets nacrés et drapé souple du Souverain. Les éclats et le balayage de lumière sont masqués par l’alpha du costume, en excluant son ouverture de visage et l’extérieur. Aucun halo, orbite, particule ou décor extérieur. La tenue et le visage se déplacent ensemble pour garder leur ajustement. Les brillances s’intensifient à la victoire. Les catalogues restent fixes ; l’aperçu sélectionné et les avatars en jeu sont animés. Les préférences de mouvement réduit désactivent ces animations. Aucun moteur WebGL, canvas ou minuteur supplémentaire.
