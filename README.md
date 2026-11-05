# Kikalmo

Jeu de mots sans voyelles avec salons multijoueurs, avatars en feutre et défi quotidien.

## Manches et guidage des mots composés

Chaque manche dure 25 secondes. L’indice est transmis par le serveur après 10 secondes de recherche, avec 15 secondes restantes. Les points décroissent de 1 000 à 100 sur la durée de la manche ; une manche de l’ancienne version déjà commencée conserve son échéance et son barème.

Les petits mots de liaison restent visibles dès le départ dans l’ensemble de la banque et dans le mot du jour : `CLLR À CF` (Cuillère à café), `MSS AU CHCLT` (Mousse au chocolat), `TRT AUX PMMS` (Tarte aux pommes). Ils sont affichés plus petits dans les salons. Le traitement porte sur les mots entiers, conserve apostrophes et traits d’union, et ne révèle pas une liaison à l’intérieur d’un autre mot. Un mot composé seulement de voyelles conserve un point par lettre (`Eau` → `···`). Le troisième indice quotidien révèle une voyelle d’un mot encore masqué.

La vérification `tests/word-guides.test.mjs` parcourt les 12 000 questions et contrôle les séparateurs, les mots entièrement vocaliques, les exemples composés, l’indice, les dernières secondes et la compatibilité des manches en cours. Les données et les indices historiques gardent leurs positions dans la banque.

## Joueurs du salon sur mobile

Une ligne compacte affiche les avatars, les premiers pseudos, le nombre de joueurs et votre score, y compris pendant la saisie au clavier natif. Un appui ouvre la liste complète avec le classement, les scores et les joueurs ayant trouvé la réponse ; elle suit les arrivées, départs et mises à jour de la partie. La réponse en cours reste conservée à la fermeture. Le panneau utilise un dialogue natif et sa liste défile sur les petits écrans.

## Amis et navigation commune

Le menu burger est disponible sur PC et mobile, dans le jeu, la boutique et les statistiques. Les salons y sont triés par fréquentation. Le salon le plus actif est signalé dans le lobby ; les cartes et le menu affichent les avatars des amis présents.

Le panneau d’amis fournit un code public aléatoire lié au navigateur. Les demandes doivent être acceptées avant de partager la présence ou le salon. Retrait, annulation, refus, blocage et visibilité de présence sont disponibles. Les identifiants de session restent côté serveur ; le code ami n’est pas un moyen de connexion. La position est vérifiée côté serveur au clic sur Rejoindre et expire après 12 secondes sans présence de jeu. Le bouton rejoint le salon via le parcours habituel, avec son contrôle de capacité et la conservation du score lors d’un retour dans le même salon.

La liste d’amis est fonctionnelle et indépendante du consentement statistique. L’export et l’effacement des données incluent le profil ami et les relations. Migration : `0008_acoustic_professor_monster.sql`.

## Catalogue et accessoires de base

La boutique affiche tous les articles disponibles par défaut, avec les deux monnaies cochées. Les cases de monnaie sont indépendantes et se combinent avec les rayons ; un état vide explique de recocher une monnaie si les deux sont désactivées. Prix, disponibilité du bouton d’achat et navigation entre articles utilisent la monnaie propre à chaque article. Halloween conserve sa vitrine et son filtre dédié.

Les accessoires de base sont rendus à échelle uniforme : lunettes, lunettes de soleil, fleur, moustache et foulard conservent leurs proportions. Les joues sont espacées et atténuées ; le foulard passe sous le menton, lunettes et moustache derrière le nez, et la fleur devant la coiffure. Validation sur 108 assemblages et contrôle des pixels du nez.

## Identité textile Kikalmo

Le logo cousu et les marionnettes servent de référence aux composants du site. Monnaie de salon : pièce ronde en feutre doré, bord cousu et K brodé ; monnaie quotidienne : étoile de laine violette. Les boutons, onglets, cartes, fenêtres, champs et menus partagent une texture de feutre, des coutures, un relief discret et des états cohérents. Les zones de texte et de réponse gardent des fonds sobres ; le menu mobile et les interactions existantes sont conservés.

Les identifiants serveur `room` / `daily`, les tarifs, les soldes et les gains restent identiques. Seuls les noms affichés et les représentations visuelles changent. Images produites avec l’outil ImageGen intégré, assorties au logo existant : `public/branding/textile/` ; [prompts des matières et de l’étoile](docs/textile-prompts.json), [prompt de la pièce cousue](docs/currency-coin-prompt.json) ; packaging reproductible : `node scripts/package-textile.mjs <manifest.json>`.

## Mobile et tarifs de saison

Sur mobile et tablette, le menu regroupe personnage, statistiques, son et règles. La boutique garde un raccourci visible. Sur la page boutique, le choix de rayon passe par une liste déroulante ; monnaies et actions d’achat restent faciles à toucher.

Tarifs Halloween : costumes à 18 / 24 pièces de salon ou 8 éclats ; autres articles à 2–6 pièces ou 1–3 éclats. Total de la collection quotidienne : 16 éclats, soit 16 participations ordinaires sans podium. Le costume quotidien demande 8 participations ; les podiums accélèrent cette progression. Les anciennes dépenses Halloween sont ajustées automatiquement par un crédit de la différence, une seule fois par achat, dans la monnaie d’origine.

## La petite mercerie et Halloween 2026

Bouton **Boutique** visible dans l’en-tête, page dédiée `/boutique`, ambiance mercerie avec vitrine saisonnière, articles mis en avant et navigation précédent/suivant. L’atelier conserve l’équipement du personnage ; acheter ou examiner ne l’équipe jamais automatiquement.

11 pièces Halloween : trois costumes en feutre, chapeaux de sorcière, broches citrouille, nœud chauve-souris, lucioles et deux mailles à motifs. Fermeture des achats le **10 novembre 2026 à 00 h, heure de Paris** ; les pièces déjà achetées restent utilisables. Le compte à rebours est dynamique, avec contrôle d’expiration dans l’API et la requête d’achat. Les motifs suivent le masque du visage sélectionné. [Prompts ImageGen](docs/halloween-prompts.json) · [Intégration et règles](docs/costume-assets.md).

## Collection et superpositions

Six emplacements indépendants : couvre-chef, broche/effet, costume, coiffure de collection, regard de collection et maille à motifs. Les anciens profils migrent automatiquement leur unique cosmétique vers son emplacement. Les cheveux et accessoires du visage restent sous les casques ; broches et effets passent devant les tenues. Les chapeaux sont ajustés à la largeur du visage et conservent les mèches sous leur bord. Les cartes verrouillées ouvrent le bon article dans la boutique. Un achat ne modifie jamais le personnage équipé.

## Accessoires textiles et formes de visage

Les 24 accessoires de la boutique sont rendus en feutre texturé à partir de 12 assets ImageGen. Dans les costumes, la peau respecte le contour du visage choisi, avec une doublure sombre autour. [Prompts des accessoires](docs/accessory-prompts.json) · [Détails et contrôles](docs/costume-assets.md).

## Tenues fantaisie

Huit casques et combinaisons en laine et feutre : cosmonaute, scaphandrier, dragon, robot, chevalier, axolotl, champignon et pilote. Les visages gardent leurs expressions animées. [Assets, prompts et intégration](docs/costume-assets.md).

## Progression et boutique

- 49 articles, dont 11 pièces Halloween en série éphémère. **Boutique** sert aux achats et aux aperçus ; **Mon personnage** sert à équiper la collection. Les éléments de base restent gratuits.
- Premier à répondre correctement dans une manche : 1 pièce de salon. Accessoires à partir de 2 pièces ; costumes de 80 à 250 pièces de salon ou de 40 à 120 éclats. Les achats antérieurs restent acquis sans supplément.
- Monnaie quotidienne indépendante : 5 / 3 / 2 éclats au podium final ; 1 éclat aux autres participants ayant envoyé au moins une proposition, même sans résoudre le défi. Une simple ouverture ne rapporte rien.
- Classement quotidien : moins d’essais, puis heure de résolution, puis identifiant stable en cas d’égalité. Les gains sont calculés sur les journées closes, à la requête suivante après minuit à Paris, et chaque gain n’est crédité qu’une fois.
- Banque dédiée de 48 expressions/proverbes, indices après 3 et 6 erreurs et une voyelle après 9. Le défi déjà commencé le jour de la mise à jour reste identique.
- Pièces et achats conservés dans D1 et liés au cookie du navigateur, séparés des statistiques facultatives. Export et effacement depuis le panneau de confidentialité. Les deux monnaies ne sont pas convertibles ; les cosmétiques ne modifient pas les scores.
- Achats atomiques au tarif serveur ; contrôle de propriété côté serveur avant affichage en salon et au classement. Les crédits de manche font partie du même batch que la mise à jour du salon et sont protégés contre les nouvelles tentatives simultanées.

Validation : `node --test tests/*.test.mjs` et `node node_modules/typescript/bin/tsc --noEmit`. Migration ajoutée : `0007_boring_jack_murdock.sql` (table de progression uniquement ; les anciennes migrations restent inchangées).

---

# vinext-starter

A clean full-stack starter running on [vinext](https://github.com/cloudflare/vinext), with optional Cloudflare D1 and Drizzle support.

## Prerequisites

- Node.js `>=22.13.0`
- Portable: Windows, macOS, or Linux; no Bash required
- Managed Linux: managed Linux runtime with Bash, `flock`, `curl`, `sha256sum`, and GNU `timeout`
- Git is required only for publishing

## Sites Lifecycle

The Sites initializer copies the shared starter and selects managed-linux only when `SITES_MANAGED_LINUX_CONTAINER=1`; otherwise it selects portable. It saves the selection only in ignored `.sites-runtime/execution-profile.json`. Both profiles copy/configure first, then use the plugin's separate `install-dependencies.mjs` step to measure installation independently. Edit source under `app/` and follow the Sites skill for installation, preview, builds, and publishing.

Run `node <plugin-root>/scripts/configure-execution-profile.mjs` only when the profile is unknown for the current checkout and environment. Profile changes do not alter tracked source or require reinstalling otherwise-valid dependencies; restart an existing preview to use the new selection. Do not commit or upload `.sites-runtime/`.

This starter does not use `wrangler.jsonc`.

`install:ci` runs `npm ci` once against the shared lockfile, disables parent-workspace discovery, and includes required dev/optional dependencies despite production/omit settings. Sharp defaults to prebuilt binaries unless explicitly configured otherwise. Do not overlap installers.

- **Portable:** Preserve host HOME, npm cache, registry, proxy, temporary paths, retry/concurrency settings, and lifecycle-script policy. Use `--prefer-offline --no-audit --no-fund`.
- **Managed Linux:** Use the existing project-local HOME/cache/tmp setup and Linux install lock, tarball preflight, and timeout. Restore the image-seeded npm cache only when its lockfile hash matches; retain network fallback. Builds keep their existing timeout. These helpers are not invoked by the portable profile.

`scripts/sites-env.mjs` preserves the caller's HOME, npm cache, proxy, XDG, and temporary-directory configuration while defaulting Wrangler and Miniflare state to the checkout. If npm reports an unwritable cache, select a writable path with `npm_config_cache` for that install. The `dev` and `start` scripts also keep Wrangler logs inside the checkout. Generated `.sites-runtime/` and `.wrangler/` directories are disposable and ignored by Git.

On portable, `npm run dev` uses `vinext dev` with HMR, starting at port 5173. Vinext records the running server in ignored `.vinext/` state, rejects an ordinary duplicate launch, and recovers stale state after a stopped process; exactly simultaneous starts can race. Pass `--port <port>` or `--hostname <host>` after `npm run dev --` when needed; keep portable previews on loopback.

For browser QA on managed Linux, use `sites-preview start`. The project's dev script runs Vite and accepts the supervisor's `--host 0.0.0.0 --port 4173 --strictPort` arguments. The internal browser uses `http://terminal.local:4173/`; it is not a user-facing URL. The supervisor owns the preview lifecycle. The ignored local profile survives the supervisor's cleared process environment.

The portable profile simulates ChatGPT sign-in only for loopback development requests. Visit `/signin-with-chatgpt?return_to=/` to sign in as `local_seedy` (`seedy@sites.test`, display name `Seedy`) and `/signout-with-chatgpt?return_to=/` to sign out. The development cookie preserves that identity across server restarts. Mock auth is disabled in the managed-linux profile and is not included in production builds; hosted authentication remains dispatch-owned.

The Worker uses `vinext/server/fetch-handler`, including Vinext's config-aware image handling. After building, `npm start` runs that Worker locally through Wrangler on `127.0.0.1`, sharing `.wrangler/state` with dev preview and local D1 migrations; it does not deploy the site or simulate sign-in. Use the URL printed by the server. Pass `npm start -- --port <port>` to select a different built-preview port.

Local previews use Miniflare's placeholder `Request.cf` metadata without a network lookup. Set `CLOUDFLARE_CF_FETCH_ENABLED=true` to opt into fetching preview metadata; this setting does not change hosted request metadata.

Local tool usage metrics are disabled by default. Set `WRANGLER_SEND_METRICS=true` to opt in.

## Included Shape

- edit site code under `app/`
- `app/chatgpt-auth.ts` provides optional dispatch-owned ChatGPT sign-in helpers
- `.openai/hosting.json` declares optional Sites D1 and R2 bindings
- `vite.config.ts` simulates declared bindings for local development
- `db/index.ts` reads the D1 binding from the Cloudflare Worker environment
- `db/schema.ts` starts intentionally empty
- `@cloudflare/workers-types` provides Worker types; `cloudflare-env.d.ts` declares optional `DB`/`BUCKET` bindings—update these declarations if binding names change
- `examples/d1/` contains an optional D1 example surface
- `drizzle.config.ts` supports local migration generation when needed

## Workspace Auth Headers

Signed-in visitors receive both `oai-authenticated-user-id` and `oai-authenticated-user-email`. Private Sites require every visitor to sign in; public Sites may also have anonymous visitors, for whom neither header is present.

The user ID is stable for the same user on the same Site and different across Sites. Use it as the durable user key; use email and name for display or contact purposes.

SIWC-authenticated workspace sites may also receive `oai-authenticated-user-full-name` when the user's SIWC profile has a non-empty `name` claim. The full-name value is percent-encoded UTF-8 and is accompanied by `oai-authenticated-user-full-name-encoding: percent-encoded-utf-8`.

Treat the full name as optional and fall back to email when it is absent:

```tsx
import { headers } from "next/headers";

export default async function Home() {
  const requestHeaders = await headers();
  const userId = requestHeaders.get("oai-authenticated-user-id");
  const email = requestHeaders.get("oai-authenticated-user-email");
  const encodedFullName = requestHeaders.get("oai-authenticated-user-full-name");
  const fullName =
    encodedFullName &&
    requestHeaders.get("oai-authenticated-user-full-name-encoding") ===
      "percent-encoded-utf-8"
      ? decodeURIComponent(encodedFullName)
      : null;

  const displayName = fullName ?? email;
  // ...
}
```

## Optional Dispatch-Owned ChatGPT Sign-In

Import the ready-to-use helpers from `app/chatgpt-auth.ts` when the site needs optional or required ChatGPT sign-in:

- Use `getChatGPTUser()` for optional signed-in UI.
- Use the returned `userId` as the stable user key for user-owned records; do not use email as a durable identifier.
- Use `requireChatGPTUser(returnTo)` for server-rendered pages that should send anonymous visitors through Sign in with ChatGPT.
- In a Server Component, start sign-in with `<a href={chatGPTSignInPath(returnTo)} target="_top">`. The auth helper module is server-only; do not import it into a Client Component.
- Do not use `fetch`, XHR, a client-side router, or a framework link that can prefetch the sign-in route. SIWC must start as a top-level navigation.
- Never request the AuthAPI authorization endpoint directly. The dispatch-owned `/signin-with-chatgpt` route must start the SIWC flow.
- Use `chatGPTSignOutPath(returnTo)` for browser sign-out links or actions.
- Pass a same-origin relative `returnTo` path for the destination after sign-in or sign-out. The helper validates and safely encodes it.
- Mark protected pages with `export const dynamic = "force-dynamic"` because they depend on per-request identity headers.

Dispatch owns `/signin-with-chatgpt`, `/signout-with-chatgpt`, `/callback`, the OAuth cookies, and identity header injection. Do not implement app routes for those reserved paths. Routes that do not import and call the helper remain anonymous-compatible.

SIWC establishes identity only; it does not prove workspace membership. Use the Sites hosting platform's access policy controls for workspace-wide restrictions, or enforce explicit server-side membership or allowlist checks.

Use SIWC for account pages, user-specific dashboards, saved records, and write actions tied to the current ChatGPT user. Leave public content anonymous.

## Local D1 migrations

For a D1-backed local preview, generate SQL with `npm run db:generate`. Build once through the Sites skill's build entrypoint (or `npm run build` for standalone use) to generate `dist/server/wrangler.json`, rebuilding if bindings change. From the project root, apply each pending migration in order:

```sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_example.sql
```

Replace the filename with the pending migration and `DB` with your D1 binding name if different. Use `.wrangler/state`, not `.wrangler/state/v3`; Wrangler adds the versioned directories. Do not replay migrations already applied locally. This updates only the preview database; publishing applies production migrations separately.

## Diagnostic Commands

- `npm run install:ci`: perform the one locked dependency install
- `npm run dev`: start the Vite/Vinext development server
- `npm run build`: build the deployable Sites artifact
- `npm run start`: preview the built Worker locally with D1/R2 support
- `npm run db:generate`: generate Drizzle migrations after schema changes

When using the Sites plugin, follow its skill instructions for installation, builds, and publishing. These npm commands remain available for standalone use.

The portable build runs Vinext directly without a host `timeout` command. The managed-linux build uses `scripts/build-verified.sh` and its existing `SITES_BUILD_TIMEOUT` setting.

## Learn More

- [vinext Documentation](https://github.com/cloudflare/vinext)
- [Drizzle D1 Guide](https://orm.drizzle.team/docs/get-started/d1-new)

### Pièces et prix

Une partie terminée avec une proposition dans au moins cinq manches rapporte trois pièces. En multijoueur, trouver en premier rapporte une pièce supplémentaire par manche. En solo, chaque groupe de trois mots trouvés rapporte une pièce, dans la limite de trois par partie. Les crédits sont atomiques avec la sauvegarde du salon et uniques par partie, joueur et seuil ; les reconnexions ne remettent pas la progression à zéro. Les étoiles restent inchangées.

Accessoires : 8–40 pièces ; coiffures et regards : 45–75 ; costumes Halloween : 60–80 ; costumes permanents : 180–550. Les achats acquis restent équipables et aucun solde existant n’est débité par la hausse des prix. Le remboursement historique Halloween conserve ses anciens montants.

### Discussion du salon et messagerie privée

La discussion du salon reste dans le fil du jeu : pendant la recherche, seuls les joueurs qui ont trouvé peuvent échanger, puis les messages deviennent visibles à tous à la révélation.

L’onglet Messages en bas de l’écran ouvre des conversations privées entre amis acceptés, dans le jeu, à l’accueil et dans la boutique. Les messages persistent 90 jours ; historique paginé, non-lus et accusés de lecture utilisent une API séparée. Un identifiant d’envoi unique évite les doublons lors des réessais. Les appels de messagerie vérifient l’amitié et le blocage côté serveur ; les écritures revérifient ces conditions atomiquement.

Le bouton Ajouter est masqué pour les personnes déjà amies ou bloquées. Les options d’un joueur permettent d’ouvrir un message privé ou de bloquer. Le panneau de messagerie et Mes amis donnent accès à la liste des personnes bloquées et au déblocage. Débloquer ne rétablit pas l’amitié. L’export et l’effacement couvrent aussi les échanges privés.

### Documentation du projet

[Dossier, cahier des charges et mode opératoire](docs/projet/README.md), avec un PDF de 24 pages dans la direction artistique textile du site et des sources éditables.

## Entrée rapide et progression — 4 novembre 2026

L’accueil privilégie Jouer maintenant : le salon occupé le plus fréquenté avec une place libre, sinon le généraliste. Un nouvel invité choisit seulement son pseudo et peut mélanger son personnage avant de jouer ; l’atelier complet reste facultatif. Le mot du jour suit les salons. Les salons vides ont un état compact.

Les boutons du menu, Code cadeau, les actions principales, fermetures et contrôles d’aperçu partagent une cible de 44 px. Les signalements précisent « Trop obscur », « Indice peu utile » et « Autre réponse possible ». La sélection éditoriale accessible existante est conservée.

Prix permanents : costumes 25–28 à 60/100/160/240 pièces, 29–32 à 15/25/35/45 étoiles ; ultimes 90 à 900 pièces, 91–92 à 90/120 étoiles. Le portefeuille crédite une seule fois l’excédent réellement payé sur ces achats, dans la monnaie d’origine. Les cadeaux n’ouvrent aucun crédit et les objets acquis restent possédés. Une barre montre la progression vers l’article consulté.

## Accueil élargi et priorité au quotidien — 4 novembre 2026

Le module Mot du jour retrouve la première place. Le bandeau promotionnel, l’exemple Bonjour, Jouer maintenant et le lien Choisir un thème ont été retirés. La navigation passe directement par des cartes dont le thème est le titre principal et l’action Entrer explicite. Les parties actives sont séparées, sans encart vide quand aucun joueur n’est connecté.

Sur PC, accueil et en-tête utilisent jusqu’à 1 800 px, avec des marges latérales réduites et une grille adaptative. Code cadeau devient une action secondaire à côté de Boutique dans le menu et près du titre de la boutique ; le formulaire apparaît seulement dans sa fenêtre dédiée.

## Clavier natif mobile

Le clavier du téléphone remplace le clavier Kikalmo, y compris pour les anciens navigateurs ayant mémorisé le clavier du site. Le champ reste éditable pendant les requêtes et conserve le focus ; les réponses serveur ne remplacent pas un nouveau brouillon commencé pendant l’envoi. Un appui sur la zone du mot réactive la saisie. Le cadre du salon suit VisualViewport pour garder le champ au-dessus du clavier système.
