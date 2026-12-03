# Noël 2026 — fresque de l’avent

La page `/avent` propose une grande fresque Kikalmo en laine : salon chaleureux,
cheminée, sapin illuminé et personnages en costumes de Noël. Les 24 numéros brodés sont répartis dans tout le décor : étagères, guirlandes,
cheminée, fenêtre, sapin et tapis. Ils ouvrent les cadeaux correspondants. Sur téléphone, la fresque se
parcourt horizontalement ; « Vue d’ensemble » et l’accès rapide aux 24 jours
restent disponibles. Les cadeaux et le décor fonctionnent sans WebGL. Les cases sont de vrais volets CSS 3D, découpés dans la zone exacte de
la fresque puis articulés sur le bord gauche. Le fond de la cavité reste éclairé
après l’ouverture. Three.js ajoute quelques particules dorées lorsque WebGL est
présent ; les ouvertures et le feu ne dépendent pas de WebGL. Respect de la réduction des animations et arrêt du rendu hors écran.

## Ouvertures et récompenses

- Déverrouillage du 1er au 24 décembre 2026, à minuit Europe/Paris.
- Rattrapage gratuit des cases passées jusqu’au 31 décembre inclus.
- Compte Kikalmo connecté obligatoire pour recevoir un cadeau.
- 24 récompenses définies côté serveur dans `lib/advent.ts`.
- Les cases 6, 12 et 18 offrent Biscuit de minuit, Lutin des rubans et Mésange des neiges. Les deux ultimes Allumeuse d’étoiles et Maître des paquets se trouvent dans les cases 21 et 24.
- Les 24 cases distribuent au total 575 pièces et 50 étoiles, hors compensation. Un costume déjà possédé rapporte 50 pièces supplémentaires.
- Ces costumes gratuits sont exclusifs au calendrier. Une fois obtenus, ils peuvent être équipés toute l’année dans le vestiaire.
- Le récapitulatif d’un cadeau récupéré se consulte en lecture seule, même après décembre. Le serveur relit les crédits et les objets enregistrés lors de l’ouverture.

`POST /api/advent` vérifie la session, l’origine et la date serveur. Un batch D1
atomique écrit les crédits et la marque d’ouverture dans `economy_ledger`.
Les IDs sont déterministes par année/jour/compte ; doubles clics, reconnexions
et répétitions ne créditent pas deux fois. Le compteur se recharge depuis le
serveur. Aucune migration n’est nécessaire. Les règles existantes d’export et
d’effacement du compte couvrent ces lignes de progression.

## Démo administrateur

Onglet **Noël · Démo** de `/admin` : choix du jour, avant/après saison,
24 cases immédiatement déverrouillées par défaut, ouvertures fictives, aperçu des cosmétiques,
portefeuille fictif et remise à zéro. Les états d’ouverture vivent uniquement
dans la mémoire du composant. Aucun appel au vrai endpoint d’attribution.
`GET /api/admin/advent-demo` est authentifié, privé, sans cache et ne lit ni
n’écrit la base de données. Il fournit aussi le programme des cadeaux et les
25 phrases de décembre.

## Mot du jour

Du 1er au 25 décembre, les nouveaux défis suivent une sélection fixe de titres
de chants, de films et de traditions de Noël. Les chansons modernes utilisent
leurs titres, pas leurs couplets ; aucun dialogue de film n’est reproduit.
Les défis déjà publiés restent immuables. La banque normale reprend le 26.
La comparaison et les indices suivent les règles habituelles du mot du jour.

## Illustration

Asset : `public/seasonal/advent-fresco-2026.webp`.
Génération intégrée ImageGen, références : `christmas-village.webp` et les
costumes approuvés `santabust.webp`, `gingerbreadbust.webp`, `reindeerbust.webp`.
Brief : panorama intérieur d’un chalet de Noël cocooning en crochet/feutre,
personnages Kikalmo autour d’un feu et d’un atelier de cadeaux, lumière chaude,
sapin, fenêtre enneigée, détails cousus ; bande inférieure libre pour les
paquets interactifs ; aucun texte ni numéro dessiné. Les numéros et interactions
sont ajoutés dans le code afin de rester accessibles et adaptables.

## Vérifications

Tests de déverrouillage parisien, clôture, concurrence, doublons de cosmétiques,
transaction interrompue, séparation des comptes, données publiques sans contenu
des cadeaux futurs, démo privée sans accès DB, et sélection saisonnière du mot
du jour. Contrôle navigateur de la fresque, des paquets et de la même surface de démo
avec attribution fictive de pièces, aperçu du costume offert et remise à zéro,
en mode sans WebGL.
Le navigateur de contrôle désactive WebGL : les effets Three.js ne sont pas
vérifiables visuellement dans cet environnement.

L’accueil met en avant la fresque à partir du 30 novembre avec un compte à rebours
jusqu’à la prochaine ouverture à minuit, heure de Paris. L’encart reste visible
jusqu’au 31 décembre inclus. L’entrée de test est dans
**Admin → Noël · Démo**. Recommencer la démo remet les 24 cases disponibles,
sans créditer le compte et sans modifier les données des joueurs.

## Fenêtres physiques et ambiance vivante

Les cases pivotent pendant environ 1,45 seconde et restent ouvertes. Dans la
démo, toucher une case disponible lance directement la fausse ouverture. Le
compte réel n’est jamais crédité. Le détail fictif se consulte ensuite, sans
masquer l’animation. Sur la page publique, une réponse positive du serveur est
nécessaire avant que le volet ne s’ouvre ; une erreur ne donne pas une fausse
confirmation d’ouverture.

Le foyer utilise cinq sprites de flamme transparents dessinés en Canvas,
superposés en neuf couches. Hauteur, largeur, inclinaison et transparence varient
suivant des courbes continues déterministes, avec vitesses et déphasages propres
à chaque couche. Il n’y a pas de séquence GIF courte en boucle. S’ajoutent des
braises, une réflexion chaude, des halos lumineux, de la vapeur et de la neige
limitée aux fenêtres. Les effets sont plafonnés à environ 24 images/seconde et
s’arrêtent hors écran, en arrière-plan ou selon la préférence de réduction des
animations. Le bouton « Ambiance calme » coupe l’ambiance.

Les lots spéciaux de la fresque sont reportés à une prochaine modification ;
aucun nouveau lot ni nouveau cosmétique n’est créé par cette évolution.

Vérifications supplémentaires : continuité et bornes des mouvements, absence
de répétition de deux secondes, recalage exact des 24 fragments de fresque,
ouverture de deux fenêtres dans le navigateur sans modal automatique, contrôle
calme/animé, et fermeture des volets par la remise à zéro de la démo.

## Cadeau projeté et matière animée — 16 novembre

Après validation de l’ouverture, un paquet en mailles part de la position réelle de la case, rejoint le centre de l’écran, rebondit légèrement puis soulève son couvercle et son nœud tout seul. Huit palettes alternent selon le jour, de façon déterministe. La séquence dure 4,8 secondes avec la porte ; la préférence de réduction des mouvements affiche une version statique courte. Le mode démo partage le même composant et reste entièrement fictif. Aucun lot spécial n’a été ajouté.

Le feu utilise désormais la texture de la photographie originale : un masque irrégulier suit uniquement les flammes visibles, qui se déforment doucement à 12 poses par seconde selon des courbes indépendantes. Les flammes translucides artificielles et les particules WebGL ont été retirées. Les lumières locales, la neige derrière les vitres et la vapeur restent discrètes.

Le 25 décembre propose la réplique de Die Hard « Maintenant j’ai une mitraillette. Ho ho ho. », traduction de la réplique originale avec attribution et lien vers le scénario.

Vérification navigateur locale : projection depuis les cases 2 et 3, ouverture automatique du paquet et alternance vert/bleu ; les cases restent ouvertes après la séquence.

## Fresque organique et vrai contenu révélé — révision suivante du 16 novembre

Nouvelle génération, à partir des costumes existants `santa.webp`, `elf.webp` et `foxmage.webp` de la boutique. Direction : atelier de Noël miniature artisanal, charme du stop-motion britannique, architecture biscornue et arrondie, personnages violets expressifs en laine qui font des activités, références aux costumes de Noël, renne et pingouin. Le matériau reste intégralement laine/feutre/tricot ; aucune nouvelle variante de costume n’est ajoutée à la boutique.

Assets générés avec l’outil intégré, puis intégrés au projet :
- `public/seasonal/advent-fresco-organic-2026.webp`
- `public/seasonal/wool-gift-base.webp`
- `public/seasonal/wool-gift-lid.webp`

Le paquet est maintenant constitué de deux parties raster en laine assorties, générées séparées sur une planche transparente : boîte creuse et couvercle avec nœud. Le couvercle se soulève après une petite hésitation, puis s’écarte ; le contenu réel monte hors de la boîte. Les pièces et étoiles affichent leur icône et quantité exactes ; les cosmétiques montrent l’aperçu équipé et leur nom. Le contenu reste affiché jusqu’au bouton de fermeture, dans un dialogue natif qui conserve le focus clavier. Le mode démo affiche une mention explicite et utilise les récompenses fictives existantes. Le mode public utilise uniquement la réponse validée du serveur.

Les 24 ouvertures sont désormais des découpes de formes variables, positionnées sur les objets de l’illustration : boules rondes, étoiles, chaussettes, cloche, lune, sac, paquet, biscuit et champignon. Le même contour masque le recto, le verso et la cavité ; le recto échantillonne le décor exactement au même endroit. Les fenêtres pivotent puis restent ouvertes. Les numéros gardent les mêmes identifiants de jour et la progression est préservée.

Feu, vapeur et neige ont été recalés sur la nouvelle image. Les lots spéciaux restent différés. La phrase Die Hard du 25 décembre est conservée.

Validation : vérification navigateur des pièces/étoiles et d’un cosmétique, fermeture de l’aperçu puis retour à la fresque ; tests calendrier, droits et absence de crédits réels en démo ; tests des 24 contours et de leurs coordonnées.

## Ajustements du 17 novembre — contours fidèles, couleurs et générosité

Les 24 contours sont maintenant tracés séparément en pixels sur l’image source 1672×941, puis normalisés. Les ronds sont de vraies ellipses adaptées à chaque boule ; étoiles, chaussettes, cloche, lune, coussin, sac, biscuit et champignon suivent leurs silhouettes propres. La largeur minimale visuelle de 44 px déformait auparavant les petites découpes sur mobile : elle est supprimée pour le volet, avec une zone de clic transparente agrandie. Certains volets s’ouvrent vers la droite, afin de moins recouvrir les objets voisins. Le sac suit aussi l’occlusion par le paquet turquoise devant lui.

`public/seasonal/advent-fresco-colors-2026.webp` est une retouche par génération d’image, limitée aux couleurs de peau des personnages : lutin pistache, renard mage turquoise, Père Noël violet, renne corail, pingouin jaune doré. Le décor et les costumes existants sont conservés. L’image du décor, les rectos des volets et les zones animées utilisent désormais la même constante `FRESCO_ART`.

Les 16 points lumineux ont chacun une phase et un cycle lent différents (11,7 à 21,15 s). Le halo de la lune varie sur 23,7 s. Les deux panaches de vapeur déjà présents dans l’image se déforment délicatement ; des filaments très transparents se dissipent sur environ 14 à 21 s. Les effets se suspendent hors écran et en arrière-plan, respectent la réduction des mouvements et restent désactivables via « Ambiance calme ».

Nouveaux montants : jours classiques à 15 ou 25 pièces ; journées étoiles à 5 étoiles ; jours 6, 12 et 18 avec 30 pièces + 5 étoiles + le cosmétique prévu ; le 24 avec 100 pièces + 15 étoiles + le cosmétique prévu. Total du calendrier : 470 pièces, 50 étoiles et 4 cosmétiques. Un cosmétique déjà possédé devient 50 pièces supplémentaires. Les crédits restent atomiques et attribués une seule fois ; la démo ne touche pas au portefeuille réel.

Vérifications : comparaison visuelle des 24 contours superposés à la source ; ouverture d’une étoile et affichage de 15 pièces en démo ; lot du 24 avec 100 pièces, 15 étoiles et visuel du cosmétique ; bouton Ambiance calme ; tests des nouvelles sommes, de l’échange des doublons et de l’absence de clignotement rapide.

## Déballage physique et finition des trappes — 17 novembre

Les poches ouvertes ont une doublure de feutrine opaque, une bordure cousue qui suit le contour exact de l’objet et une petite marque « ✓ jour ». Le grand symbole étoile lumineux est retiré. Le recto illustré se replie en un bord fin près de la charnière ; le verso utilise aussi la matière illustrée au lieu des rayures brunes. Le mouvement d’ouverture dure environ 1,55 s et conserve les découpes recalées.

Le cadeau dispose désormais de sa propre feuille de styles `app/components/wool-gift.css`. La séquence sépare explicitement la boîte arrière, le contenu, le rebord avant et le couvercle. Le couvercle se soulève puis vient se poser sur le côté. Les pièces, étoiles et cosmétiques validés par le serveur émergent du creux de la boîte avec des départs décalés et des trajectoires propres. Le rebord avant les masque à leur départ ; ils deviennent visibles progressivement en s’élevant. Les groupes monétaires utilisent les vrais jetons en laine et les quantités exactes. Les cosmétiques utilisent leur aperçu équipé et leur nom.

Le récapitulatif conserve sa disposition et son contenu, mais apparaît seulement après 6,2 s d’animation. Il reste affiché jusqu’à la fermeture. La préférence de réduction des mouvements passe directement au récapitulatif. Le mode démo suit la même séquence avec la mention explicite d’absence de cadeau réel. Aucun montant ni règle de crédit n’a changé dans cette révision.

Vérification navigateur : sortie des trois familles de récompenses du lot du 24, visibilité du couvercle posé à côté, transition vers le récapitulatif de 100 pièces, 15 étoiles et cosmétique, fermeture et nouvelle apparence de la poche en étoile. La route locale de vérification est retirée de la publication.

## Lisibilité de l’animation de la fresque — 17 novembre

Le mouvement de la texture du feu et des deux panaches de vapeur est amplifié ; les filaments de vapeur sont plus lisibles et les halos des lumières et de la lune varient davantage en taille et en intensité. Les cycles lents restent inchangés, sans clignotement rapide. Le rendu utilise désormais la résolution native 1672×941 pour conserver la texture et rendre les mouvements locaux plus nets.

Correction de la réduction système des mouvements : le bouton affiche maintenant « Ambiance calme » si la préférence système bloque l’animation au chargement. Une activation volontaire autorise l’ambiance animée, y compris dans ce cas ; l’arrêt manuel reste prioritaire. Un changement de la préférence système vers la réduction remet l’ambiance au calme. L’animation du cadeau conserve son comportement de réduction indépendant.

Vérification navigateur du composant réel en page de contrôle isolée des API : phases successives du feu et de la vapeur, arrêt puis reprise. Cette vérification isolée a évité une erreur réseau du Worker de prévisualisation ; la page et le bundle de contrôle sont retirés avant compilation/publication. Les découpes, le déballage et les récompenses restent inchangés.

## Animation native CSS/SVG après signalement mobile — 17 novembre

Le rendu ambiant Canvas est remplacé par des couches HTML/SVG animées en CSS : textures du feu et de la vapeur enregistrées sur la même image source, halos des lanternes et du sapin, halo de lune, panaches SVG et flocons dans les carreaux de la fenêtre. Aucun contexte Canvas, aucune lecture de pixels, aucun requestAnimationFrame ni IntersectionObserver ne conditionne désormais le démarrage du dessin animé. Les couches sont présentes dès le rendu serveur ; les CSS portent les mouvements.

Les mouvements se suspendent lors du passage en arrière-plan ou de la pause volontaire. La réduction des mouvements reste respectée par défaut ; une activation explicite autorise uniquement ces couches du décor. Les règles CSS locales ont une priorité suffisante pour ne pas rester bloquées par la règle globale `animation:none!important` lorsque cette activation a été demandée. Le bouton décrit maintenant l’action : « Animer la fresque » ou « Mettre en pause ».

Diagnostic de la version publiée précédente : la commande répondait dans le navigateur de contrôle, et les journaux ne révélaient pas d’erreur liée au rendu du calendrier. Le blocage spécifique du téléphone n’a donc pas été reproduit sur cet appareil de contrôle ; le remplacement retire les dépendances du moteur précédent au lieu de supposer un nouveau réglage de téléphone.

Vérification directe des animations CSS dans la page : `scene-light-breathe` est en état running, avec opacité mesurée à 0,171 puis 0,559 et échelle passée de 0,861 à 1,095 ; `scene-steam-rise` est également running avec déplacement et opacité actifs. Les lots, découpes, trappes et animation du paquet ne changent pas.


## Éclairage complet de la fresque

34 sources sont désormais enregistrées sur les coordonnées du dessin dans `lib/fresco-lights.ts` : lanternes, deux bougies, sept lumières du sapin, étoiles, douze fenêtres des quatre maisonnettes, braises et reflets dorés. Les flammes des bougies utilisent deux petites zones photographiques alignées sur l’image. Les variations lentes sont déphasées ; fenêtres, flammes et reflets ont des mouvements distincts. La lune, la vapeur et les reflets chauds du foyer complètent l’ambiance. Pause et réduction système des mouvements restent respectées, avec activation explicite possible.


## Matières et ouvertures — 17 novembre

La fresque `advent-fresco-wool-2026.webp` est une retouche de matière par génération : objets et structure deviennent davantage tricotés, feutrés et cousus, en conservant la composition et les personnages. Le résultat fait 1671×941 et reste enregistré dans le repère nominal 1672×941 (écart horizontal inférieur à un pixel). Les deux images générées ont été intégrées avec le générateur natif ; l’ancienne version reste disponible. La texture `advent-knit-lining.webp` est un gros plan de maille crème généré, teinté par six doublures.

Les découpes suivent toujours les silhouettes des 24 accessoires, avec des petits angles assouplis, une ganse à trois passages et un revers tricoté. Les rabats ouverts gardent une épaisseur visible au lieu d’un dos photographique.

Quatre gestes déterministes alternent sur les jours : levée, balancement, entrebâillement, déploiement progressif. Les trajectoires des objets et le décalage de leur sortie varient avec le geste ; de petits fils de laine accompagnent le couvercle. Pièces, étoiles et cosmétique sortent derrière le rebord avant. Toutes les récompenses se stabilisent avant le récapitulatif à 6,2 s ; la réduction des mouvements conserve le récapitulatif immédiat. Récompenses et attribution serveur inchangées, démonstration fictive conservée.
