# Référencement de Kikalmo

Le référencement utilise l’URL publique actuelle. Aucun domaine non configuré n’est déclaré.

## Lors du passage au domaine définitif

1. Connecter le domaine et vérifier HTTPS ainsi que les routes `/`, `/regles-du-jeu`, `/boutique`, `/robots.txt` et `/sitemap.xml`.
2. Modifier uniquement `SITE_ORIGIN` dans `lib/seo.ts`, puis reconstruire et publier. Cette valeur alimente les URL canoniques, le sitemap, les aperçus sociaux et les données structurées.
3. Rediriger les anciennes URL vers leur équivalent sur le nouveau domaine si l’hébergement le permet.
4. Vérifier la propriété du domaine dans Google Search Console et Bing Webmaster Tools, puis soumettre `/sitemap.xml`.
5. Examiner les pages explorées, les erreurs et les requêtes réelles après indexation. Aucune position ni citation IA n’est garantie.

## Choix appliqués

- Présentation visible du jeu dans le salon d’accueil, avec lien HTML vers les règles.
- Règles et réponses fréquentes rendues côté serveur, disponibles sans interaction et sans JavaScript.
- Titres, descriptions, URL canoniques et aperçus Open Graph/Twitter propres aux pages publiques.
- Données structurées `VideoGame` sur la page de règles, décrivant uniquement les fonctionnalités présentes.
- Sitemap limité aux cinq pages publiques stables ; aucune session, invitation, donnée de joueur ou clé n’y figure.
- Compte, administration et statistiques avec `noindex` ; API exclue de l’exploration. `robots.txt` n’est pas une mesure de contrôle d’accès.
- OAI-SearchBot autorisé pour la recherche ChatGPT. Les politiques d’accès réseau et de l’hébergeur s’appliquent également. La politique de GPTBot n’est pas modifiée.
- Pas de faux avis, de notes inventées ou de multiplication de pages thématiques sans contenu propre.

## Références

- https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics
- https://developers.google.com/search/docs/appearance/ai-features
- https://developers.openai.com/api/docs/bots
