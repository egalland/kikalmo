# Noël 2026 — fresque de l’avent

La page `/avent` propose une grande fresque Kikalmo en laine : salon chaleureux,
cheminée, sapin illuminé et personnages en costumes de Noël. Les 24 numéros brodés sont répartis dans tout le décor : étagères, guirlandes,
cheminée, fenêtre, sapin et tapis. Ils ouvrent les cadeaux correspondants. Sur téléphone, la fresque se
parcourt horizontalement ; « Vue d’ensemble » et l’accès rapide aux 24 jours
restent disponibles. Les cadeaux et le décor fonctionnent sans WebGL. Three.js
ajoute une très légère profondeur et des particules dorées lorsque WebGL est
présent. Respect de la réduction des animations et arrêt du rendu hors écran.

## Ouvertures et récompenses

- Déverrouillage du 1er au 24 décembre 2026, à minuit Europe/Paris.
- Rattrapage gratuit des cases passées jusqu’au 31 décembre inclus.
- Compte Kikalmo connecté obligatoire pour recevoir un cadeau.
- 24 récompenses définies côté serveur dans `lib/advent.ts`.
- 6 décembre : Flocon de feutre (66) ; 12 : Bonnet de givre (63) ;
  18 : Biscuit de pain d’épices (54) ; 24 : Casse-noisette royal (57),
  avec 10 pièces et 3 étoiles supplémentaires.
- Les autres cases offrent 3 ou 5 pièces, ou 2 étoiles.
- Un cosmétique déjà possédé est remplacé par 12 pièces.
- Les éléments de collection existants sont offerts, aucune nouvelle variante
  de skin n’est introduite et aucune tenue n’est équipée automatiquement.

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

Le lien public sur l’accueil est masqué avant le 1er décembre et après le
31 décembre (heure de Paris). Avant décembre, l’entrée de test est dans
**Admin → Noël · Démo**. Recommencer la démo remet les 24 cases disponibles,
sans créditer le compte et sans modifier les données des joueurs.
