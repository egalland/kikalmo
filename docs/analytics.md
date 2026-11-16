# Statistiques Kikalmo à la demande

Aucun panneau admin ni endpoint public de statistiques. Les données sont conservées dans la base D1 du Site et accessibles uniquement avec les outils autorisés du propriétaire. Demandes possibles : « Les stats Kikalmo de cette semaine », « Compare les salons sur 30 jours », « Quels mots sont trop difficiles ? ».

## Lecture et rapport

1. Appeler Sites `read_database_overview` pour le projet `appgprj_6ad05f1df98081918610be46548fd65f`.
2. Lire les tables exactes renvoyées avec `read_database_table_rows`. Continuer uniquement avec `model_projection.next_offset`, jusqu'à null. Vérifier les omissions/troncatures : ne jamais présenter un export incomplet comme exhaustif. Si les bornes du connecteur sont atteintes, utiliser l'export du visualiseur de base Sites.
3. Réunir les lignes dans un JSON dont les clés sont les noms de tables (`analytics_commits`, `analytics_daily`, `analytics_player_days`, `analytics_players`, `analytics_sessions`).
4. Exécuter `node scripts/analytics-report.mjs export.json 2026-10-17 2026-10-31` (dates inclusives ; salon facultatif en dernier argument). Les uniques hebdomadaires/mensuels sont des unions d'identifiants sur la période, jamais une somme des uniques quotidiens.
5. Fournir une synthèse adaptée à la demande, sans publier les identifiants pseudonymes. Pour les joueurs présents maintenant : lire `rooms`, filtrer les `seen` datant de moins de 12 secondes et dédupliquer les identifiants entre salons.

## Définitions et couverture

- Une **manche** correspond à un mot présenté. Une **partie/match** commence au compte à rebours et finit au podium après dix manches. Quand le dernier joueur quitte le salon, la partie et son chrono sont conservés en pause pendant 10 secondes. Un retour dans ce délai reprend le même match ; au-delà, il est considéré comme abandonné s’il n’avait pas atteint le podium, y compris avant le premier mot. La clôture est matérialisée à la prochaine mutation du salon. Une pause ne crée ni nouvelle manche ni nouveau match. Les durées de résolution excluent cette pause ; la durée de match reste une durée écoulée. Une manche interrompue est distincte d'une manche terminée sans réponse.
- Matchs/manches démarrés, terminés, abandonnés ; manches trouvées/non trouvées ; participations à chaque match/manche, joueurs au début et à la fin ; scores, points, victoires, premiers à trouver, séries de manches réussies.
- Réponses acceptées, incorrectes et proches ; temps individuels et du premier joueur ; avant/après l'indice (10 secondes), par mot et catégorie. Moyennes, médianes et records viennent des événements, pas d'une moyenne de moyennes. Une requête répétée après validation n'est pas une nouvelle réponse.
- Joueurs uniques par jour/période, nouveaux/retours selon la première activité observée, retour le lendemain. Le cookie existant d'un an identifie un navigateur ; suppression du cookie ou autre appareil = autre profil statistique. Aucun compte ne permet de reconnaître une même personne entre appareils.
- Sessions par présence continue dans un salon, dernière activité et temps actif cumulé. Rafraîchir/rejoindre sans expiration ne crée pas une nouvelle session. Après 12 secondes sans requête, une présence expire. Les transitions d'expiration sont finalisées à la prochaine mutation du salon ; sans nouvelle visite, lire `last_seen` pour reconnaître une session inactive. La durée comptabilise les intervalles de requêtes inférieurs à 12 secondes ; elle exclut les longues absences. Les durées filtrées sont celles des sessions commencées dans la période, pas une ventilation exacte à minuit.
- Fréquentation par jour/heure de Paris, pic simultané observé et occupation des salons. Échantillon de présence au moins chaque minute active et au changement de jour, plus les entrées. Pic calculé sur les présences valides de tous les salons aux événements ; occupation moyenne = moyenne des échantillons, pas moyenne pondérée par le temps. Une très brève variation sans événement peut ne pas apparaître.
- Messages de chat acceptés (sans texte enregistré), émotes par type, entrées via URL de salon. L'URL ne distingue pas un vrai partage d'un favori ; les reconnexions actives ne sont pas des invitations nouvelles.
- Déconnexions par expiration, départs explicites, échecs API/CAS quand la base reste accessible ; latence serveur échantillonnée incluant la sauvegarde du jeu (sans réseau client ni écriture de mesure). Les logs Workers complètent les pannes pour lesquelles D1 ne répond pas.
- Images indisponibles : une observation par question/jour effectivement demandée, y compris les réponses volontairement sans image. Ce n'est pas un nombre de requêtes ni un comptage d'images cassées dans le navigateur.
- Aucun historique ancien reconstitué. Un match déjà en cours à l'activation peut avoir une fin sans début observé : ne pas déduire les « en cours » par simple soustraction. Indiquer la date de première mesure dans les rapports.

## Fiabilité et données

Le changement de salle et toutes ses mesures métier appartiennent à un même `D1.batch` atomique. Chaque écriture est conditionnée à la révision CAS **et** à un nonce serveur unique : un concurrent perdant ne peut pas compter un événement ou créer une session. Les déclencheurs SQL entretiennent les totaux quotidiens ; les événements détaillés permettent les distributions et regroupements.

Les identifiants analytiques sont des SHA-256 de l'identifiant aléatoire existant ; aucun pseudo, avatar, texte de chat, proposition incorrecte, IP ou user-agent n'est copié dans ces tables. Les mots du jeu sont des données du catalogue. Ne pas exposer les tables dans une route publique. Pas de suppression automatique de l'historique ; prévoir une politique de conservation si le volume augmente.

Les noms de métriques restent stables dans le code. Ne pas confondre `round_started` (mots affichés), `round_participation` (expositions individuelles) et `guess_correct` (joueurs ayant trouvé). `analytics_daily.total` est une somme de valeurs, `count` un nombre de mesures, `maximum` un maximum. `presence` et `hour_XX` sont des échantillons, les uniques viennent de `analytics_player_days`.

## Mot du jour

Lire aussi `daily_challenges` et `daily_players` et inclure `daily_players` dans l’export fourni au script. `dailyWord` fournit participants (profils ayant ouvert le défi), joueurs ayant réellement essayé, réussites, essais, erreurs, réponses proches, réussites au premier essai, moyenne/médiane/meilleur nombre d’essais des réussites, indices débloqués et distribution des heures de résolution. Les regroupements quotidiens et les navigateurs uniques sur la période sont distincts.

Une journée change à minuit à Paris, été/hiver inclus. Le même mot est figé en base pour tous les joueurs. Chaque joueur/jour conserve pseudo, avatar, progression, date de première ouverture, dernière action, chaque proposition et son horodatage, puis l’heure de résolution. Ces données métier servent au classement public ; seuls le pseudo, l’avatar, les essais et l’heure de résolution des gagnants sont exposés aux autres visiteurs. Ne pas inclure les identifiants ni les propositions privées dans un bilan. Les données ne se mélangent pas aux manches et matchs de dix manches. Pas de temps actif ni de chrono déduit de la durée entre deux actions. Un défi non résolu reste « en cours » jusqu’à minuit et ne constitue pas encore un abandon. Les indices sont automatiques après 3/6/9 erreurs ; le nombre débloqué est déduit des erreurs.

Classement : nombre d’essais croissant, puis `solved_at` croissant (premier à trouver dans la journée). Si l’horodatage est identique à la milliseconde, l’identifiant interne stabilise l’ordre sans être exposé. Un succès ne peut plus être rejoué pour améliorer son score. Les requêtes répétées portent une clé d’idempotence ; les mutations concurrentes utilisent une révision atomique. Le navigateur conserve la même identité que les salons ; autre appareil ou suppression des cookies = autre participation. Historique des jours précédents conservé.

## Administration intégrée

Le lien discret « Administration » dans le footer ouvre `/admin`. L'identifiant est
`admin` ; le mot de passe est configuré dans le secret runtime
`KIKALMO_ADMIN_PASSWORD`. Le serveur signe les sessions de 12 heures avec
`KIKALMO_ADMIN_SESSION_SECRET` (ne jamais committer ce secret). Le cookie est
HttpOnly, Secure, SameSite=Strict et limité à `/api/admin`.

Routes protégées : `/api/admin/stats?from=YYYY-MM-DD&to=YYYY-MM-DD` et
`/api/admin/export?from=YYYY-MM-DD&to=YYYY-MM-DD`. Sans cookie signé valide, elles
renvoient 401. Les dates sont inclusives en heure de Paris, avec gestion de
l'heure d'été/hiver. Les uniques sont dédupliqués sur la période et ne sont pas
la somme des uniques quotidiens. Le temps actif est rattaché au début de session.

La page propose les périodes rapides, les dates personnalisées, un regroupement
jour/semaine/mois, les courbes, les salons et le mot du jour. Les regroupements
semaine/mois additionnent les uniques quotidiens et l'indiquent. Le classement
est un aperçu borné aux 200 premières réussites de la période (dates récentes
puis essais puis heure). Les totaux du mot du jour couvrent toutes les lignes.

Les PDF sont créés côté serveur avec les données réelles, logo original,
graphiques vectoriels, détail des salons, classement et résumé de chaque date.
« PDF de la période » exporte la dernière période chargée ; « PDF total » relit
l'historique complet jusqu'à aujourd'hui. Aucun service externe n'est requis.

Le suivi des visites débute avec cette version, via `/api/visits` à l'ouverture
du jeu. `site_visitor_days` conserve un identifiant de navigateur haché, une date,
des horodatages et un compteur d'ouvertures ; aucune IP ni user-agent n'est
stocké. Les visites passées ne sont pas reconstituées. Visiteurs, joueurs et
participants au mot du jour sont distincts et ne doivent pas être additionnés.

Validation : `node tests/admin-stats.test.mjs` couvre authentification, cookies,
expiration, origine, accès refusé JSON/PDF, dates invalides, changements d'heure,
déduplication multi-jours, durée de session, export PDF, vide et visites.

### Propositions quotidiennes dans l’administration

Chaque journée passée propose « Réponses des joueurs » sous la réponse du défi.
Le chargement est volontaire, via `/api/admin/daily-answers?day=YYYY-MM-DD&page=1`,
avec session admin obligatoire, sans cache et sans identifiant interne de joueur.
L’historique reprend `daily_players.state.guesses` : pseudo, numéro d’essai,
texte exact, verdict et heure de Paris. La pagination couvre tous les essais,
50 par page, y compris ceux des joueurs n’ayant pas trouvé. Le jour courant
reste fermé. La conservation existante reste de 30 jours ; les données déjà
supprimées ne sont pas reconstituées.
