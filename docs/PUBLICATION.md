# Préparation à la publication — 19 octobre 2026

## Implémenté
- Choix statistiques par défaut désactivées, refus aussi accessible que l’accord, retrait permanent.
- Cookie nécessaire seulement au premier acte de jeu ; lecture du défi sans identifiant nouveau.
- Identifiants de jeu 30 jours, visite 90 jours, choix 180 jours, administration 12 heures.
- Statistiques détaillées uniquement avec accord individuel. Compteurs globaux de parties sans identifiant personnel ; classement du jour nécessaire au jeu.
- Export JSON et effacement associés au navigateur, nettoyage des salons avec contrôle de concurrence.
- Rétention : défi 30 jours, détail statistique 90 jours, agrégats 395 jours, salons inactifs 24 h. Purge au trafic, pas de cron garanti sans trafic.
- Migration : suppression des anciens identifiants et événements de statistiques collectés sans choix ; compteurs agrégés conservés.
- Mot de passe administrateur secret et robuste ; limite de 5 tentatives par adresse pseudonymisée / fenêtre de 15 min. Aucun mot de passe dans Git.

## Avant lancement officiel : à compléter par l’éditeur
1. `lib/publication.ts` : contact public, cadre juridique, coordonnées légales, mentions de l’hébergeur. Les pages indiquent explicitement les éléments encore manquants.
2. Vérifier les contrats Sites / Cloudflare, sous-traitants, lieux de stockage, transferts, journaux techniques et cookies de la plateforme. Aucune affirmation de stockage exclusivement européen n’est faite.
3. Valider les bases légales et tenir le registre des traitements ; procédure de droits hors navigateur et de gestion des incidents.
4. Vérifier les licences et crédits individuels des images de Wikimedia et les contenus/marques ; la fiche source ne remplace pas automatiquement toutes les obligations d’attribution.
5. Définir une procédure de signalement/modération et revoir le service s’il vise les enfants ; analyser les nouvelles fonctions avant ajout (publicité, comptes, paiement, applications mobiles).
6. Vérifier les mécanismes de sauvegarde prestataires et leurs délais d’effacement ; le bouton n’efface que la base applicative active et le stockage local concerné.

Cette passe technique n’est pas une certification juridique RGPD. Sources : https://www.cnil.fr/fr/mesurer-la-frequentation-de-vos-sites-web-et-de-vos-applications et https://www.cnil.fr/fr/rgpd-exemples-de-mentions-dinformation

## Statistiques personnelles et synchronisation
- `/statistiques` : page publique, accès aux données du navigateur courant et du compte connecté seulement ; aucun identifiant propriétaire n’est accepté en paramètre.
- Connexion via ChatGPT Sites ; pas d’authentification e-mail autonome ni de fournisseur SMTP ajouté. Associer chaque navigateur après consentement pour collecter sur plusieurs appareils.
- Résumés personnels retenus 395 jours ; références de comptes sans activité expirées au même horizon lors d’une consultation. Les purges fonctionnent au trafic, sans garantie de purge sans requêtes.
- Archive JSON versionnée sans cookies, session d’authentification ou e-mail. Import borné à 3 Mo / 20 000 entrées, validation serveur, idempotence par identifiant d’événement ; import déclaré personnel non certifié, sans modification des classements ni des agrégats administrateur.
- Effacement personnel du compte inclut les détails statistiques liés ; les classements nécessaires au jeu et les agrégats non individuels sont conservés. Le consentement des autres appareils reste indépendant.
- Pour un hébergement différent, remplacer l’adaptateur d’identité de plateforme ; la sauvegarde JSON reste portable. La connexion multiplateforme doit être testée en session utilisateur réelle après publication ; les tests locaux simulent les en-têtes d’identité fiables du fournisseur.
