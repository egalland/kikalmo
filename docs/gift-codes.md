# Codes cadeaux et catalogue administrable

L’entrée « Un code cadeau ? » est placée en haut de la boutique, également accessible depuis Mon personnage. Une session de compte Kikalmo est requise ; les invités sont dirigés vers Mon compte. Le code est insensible à la casse, utilisable une fois par compte, indépendamment du navigateur, et ne change pas le personnage équipé.

Dans Administration, les onglets « Prix & skins » et « Codes cadeaux » complètent les statistiques.

- Prix & skins : prix entier de 0 à 1 000 000, pièces ou étoiles, vente en boutique ou obtention uniquement par code. Le mode code exige un texte public de 400 caractères maximum décrivant l’obtention. Le prix par défaut reste celui du catalogue tant qu’aucun réglage n’a été enregistré.
- Codes cadeaux : nom, code personnalisé ou généré aléatoirement, récompenses en pièces et/ou étoiles et/ou plusieurs cosmétiques, limite globale positive ou illimitée. Compteur des utilisations réussies, activation/désactivation et changement de limite. Une limite ne peut pas être abaissée sous le compteur déjà consommé. Les récompenses restent fixes après création ; créer un nouveau code pour changer un cadeau.
- Les cosmétiques exclusifs restent visibles et verrouillés dans la personnalisation, avec le message de l’administrateur. La boutique présente également ce message ; aucun achat par pièces/étoiles n’est possible. Une attribution par code peut donner un cosmétique saisonnier et la propriété est conservée hors saison.

## Garanties serveur

La contrainte primaire `(coupon, account)` utilise l’identifiant persistant du compte, jamais son cookie d’appareil. Une transaction D1 unique réserve l’utilisation sous la limite globale, incrémente le compteur et crédite toutes les récompenses. Une erreur annule l’ensemble. Les skins offerts apparaissent au portefeuille comme attributions à coût nul, et ne peuvent ensuite être rachetés et facturés par erreur.

Les prix et les modes d’obtention sont relus côté serveur. Les écritures administratives et les utilisations vérifient l’origine et la session. Douze tentatives de codes par compte sur dix minutes. Aucun code de test n’est créé en production.

Migration additive `0012_furry_triton.sql` : réglages de catalogue, cartes, utilisations et limitation des tentatives. Aucun changement des anciens achats, soldes ou comptes. Tests SQLite réels : appels concurrents à une carte limitée, limites illimitées, double utilisation sur deux appareils du même compte, rollback, possession des cadeaux, prix administrateur, refus d’achat des exclusivités, autorisation et validation.
