# Mot du jour : phrases et compétition

Publication : 3 novembre 2026. Aucun changement de schéma nécessaire : les débuts et fins sont déjà stockés dans daily_players.

## Départ et reprise

Le salon d’accueil consulte le classement sans démarrer le chrono et sans recevoir la phrase masquée. La première ouverture avec un personnage envoie `join` : INSERT OR IGNORE enregistre le départ serveur, puis la phrase est envoyée. Le navigateur calcule seulement l’affichage à partir de l’heure serveur. Fermer, actualiser, rouvrir ou changer d’appareil avec le même compte ne réinitialise pas le départ. Une réponse exige un départ existant. Le serveur ignore toute durée ou tout score transmis par le client.

Pas de compte à rebours ni d’élimination. La bonne réponse fige la fin. À minuit à Paris, une nouvelle compétition commence. Les requêtes d’un ancien jour sont refusées ; le client recharge la journée courante.

## Classement et étoiles

Score = plafond du temps écoulé en secondes + 60 × (nombre d’essais − 1). Plus petit = meilleur. Une réponse correcte fait partie des essais ; chaque essai raté ajoute une minute au score, sans retirer du temps de jeu. Exemple : 2 minutes en 2 essais = 180 ; 3 minutes en 1 essai = 180. À score égal, le nombre d’essais, puis l’heure de réussite, puis un ordre stable déterminent le classement.

La même expression SQL ordonne le classement public, les résultats administratifs et les récompenses à minuit (5 / 3 / 2 / 1 étoiles). Les journées avant le 3 novembre gardent l’ancien ordre essais / heure de réussite ; les récompenses déjà attribuées restent idempotentes.

## Phrases

41 questions dédiées au défi quotidien : poésie, citations, chansons anciennes, cinéma et expressions longues. Les jours déjà publiés ne sont jamais remplacés. La nouvelle banque est utilisée au prochain jour encore non réservé. Les sources et attributions sont dévoilées après réussite ; un indice d’auteur ou d’œuvre apparaît après 6 erreurs. Les accents et la ponctuation sont normalisés, avec la tolérance existante aux petites fautes. Les phrases et paroles classiques relèvent du domaine public ; les quatre extraits de films sont brefs. Aucun texte de chanson moderne n’a été ajouté.

## Validation

- daily.test.mjs : API réelle sur SQLite, stabilité du puzzle, départ immuable, absence, reprises, doubles envois, indices, gel à la réussite, champs temporels clients ignorés, dépassement dans les deux sens (rapidité / précision), égalités, récompenses identiques au classement et idempotence.
- daily-ui.test.mjs : accueil sans départ ni aperçu, ouverture automatique, progression, fermeture, reprise incluant l’absence, arrêt après réussite.
- economy/account/admin-stats/player-stats/mobile-keyboard : non-régression des comptes, anciens prix et récompenses, statistiques et saisie.

## Vérification du changement de jour

Le client programme le prochain minuit de Paris (y compris changements d’heure), rafraîchit au retour au premier plan et efface brouillon, requête en attente et pagination. Le défi précédent se ferme : le chrono de la nouvelle journée attend l’ouverture volontaire. Une réponse réseau de la veille ne peut plus restaurer l’ancien écran. Les temps finaux affichés sont arrondis comme le score.
