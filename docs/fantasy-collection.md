# Magie et Terres anciennes

Vingt aperçus validés par Emmanuel le 15 novembre 2026, avec demande explicite de les intégrer et de revoir l’ajustement des visages et masques avec les équipements.

Les images approuvées sont optimisées sans changement de dessin en WebP à canal alpha. Les sources PNG restent intactes. Les empreintes SHA-256 des sources, les dimensions du sprite, les limites visibles et la fenêtre de visage mesurée sont enregistrées dans `lib/costume-assets.json`.

## Magie

| ID | Nom | Asset de production | Source PNG approuvée |
| --- | --- | --- | --- |
| 100 | Apprenti écarlate | `public/puppets/costumes/scarletapprentice.webp` | `exec-172756a3-4fe6-4e0a-ad4c-555c4c0a8623.png` |
| 101 | Maître des potions | `public/puppets/costumes/potionmaster.webp` | `exec-f10d9fe2-3637-4a81-981c-f5e52f726edb.png` |
| 102 | Gardien des créatures | `public/puppets/costumes/creaturekeeper.webp` | `exec-36275685-02d4-4765-9678-011988dc9852.png` |
| 103 | Archimage des étoiles | `public/puppets/costumes/stararchmage.webp` | `exec-354428e5-29d8-4f7a-8930-d0016d72c880.png` |
| 104 | Enchanteresse d’émeraude | `public/puppets/costumes/emeraldwitch.webp` | `exec-b8f831df-2bdb-4a38-a4c0-8cdd9d74ef03.png` |
| 105 | Duchesse des maléfices | `public/puppets/costumes/hexduchess.webp` | `exec-93c6f2e7-a588-45a3-b19b-2c0e28502586.png` |
| 106 | Champion des airs | `public/puppets/costumes/skychampion.webp` | `exec-9d527899-e54e-435a-8bd0-6b69be549b7f.png` |
| 107 | Élève des brumes | `public/puppets/costumes/miststudent.webp` | `exec-275ee2d2-b5f9-441c-8331-524bfb9b4ff4.png` |
| 108 | Messager des neiges | `public/puppets/costumes/snowmessenger.webp` | `exec-23a65af1-e174-49c2-8b75-de9eb7b471cf.png` |
| 109 | Spectre des ombres | `public/puppets/costumes/shadowspectre.webp` | `exec-7123af6d-eeed-4a3d-b2a8-f7d1623c4892.png` |

## Terres anciennes

| ID | Nom | Asset de production | Source PNG approuvée |
| --- | --- | --- | --- |
| 110 | Rôdeur des brumes | `public/puppets/costumes/mistranger.webp` | `exec-615747c3-2964-4f9a-a21f-8cee9ed28b3f.png` |
| 111 | Pèlerin gris | `public/puppets/costumes/greypilgrim.webp` | `exec-79d2f965-c4a4-469a-8924-291f3a9b1e60.png` |
| 112 | Seigneur des feuilles | `public/puppets/costumes/leaflord.webp` | `exec-19845320-66f1-4fc5-bd8e-8c14de4bf4c6.png` |
| 113 | Roi sous la montagne | `public/puppets/costumes/mountainking.webp` | `exec-6b26e160-b03d-4bdd-b9fc-63c31a53207a.png` |
| 114 | Voyageur de la Comté | `public/puppets/costumes/shiretraveller.webp` | `exec-45430562-671d-4e70-8b8f-b2f121b0a0b7.png` |
| 115 | Cavalier des plaines | `public/puppets/costumes/plainrider.webp` | `exec-781b9a42-8abc-44e9-aefb-ac4131e682b6.png` |
| 116 | Gardien de la cité blanche | `public/puppets/costumes/whitecityguard.webp` | `exec-4a7cc276-b120-458f-81fd-9212a6391fef.png` |
| 117 | Dame de l’aurore | `public/puppets/costumes/auroralady.webp` | `exec-2a6fbf18-ff25-4d5a-a05b-d382c26e3a07.png` |
| 118 | Ombre du crépuscule | `public/puppets/costumes/twilightshade.webp` | `exec-3a814c21-3bbe-43c6-9d12-aaad3ebb066c.png` |
| 119 | Souverain de braise | `public/puppets/costumes/embersovereign.webp` | `exec-b3bc53f4-0ff8-4d88-af83-f8373573bff1.png` |

## Préparation des assets

Production par `scripts/package-costumes.mjs <manifest.json> --append`, avec conservation des entrées antérieures. La mesure utilise la composante transparente fermée qui contient le centre du visage : chaque masque de costume conserve une véritable ouverture alpha entourée de tissu. Les dimensions sont réduites uniformément à 1 024 pixels au maximum, sans étirement.

Le rendu et le placement utilisent les réglages communs de Kikalmo ; cette collection garde les visages personnalisables et n’intègre aucun visage peint dans les nouveaux sprites.

## Compatibilité avec les équipements

Les 46 costumes disposent maintenant de réglages `layout` mesurés sur leur ouverture alpha réelle : traits du visage, lunettes et chacun des trois masques validés. `node scripts/calibrate-costume-fits.mjs` reproduit ces mesures sans modifier les images.

La couverture de peau et le placement des traits sont calculés séparément. Les yeux, le nez, la bouche et les lunettes restent dans l’ouverture, même avec une forme de visage de collection. Les masques conservent leurs proportions et les chapeaux sont ajustés au crâne sans étirer leur dessin. Le cadrage tient compte de la taille réelle des équipements.

La combinaison Rune / Dark Army conserve son sprite intégré précédemment approuvé. Les fichiers des masques Anonymous, Fsociety et Dark Army restent inchangés.

Les contrôles comprennent 1 380 combinaisons de costumes, formes et poses pour les traits du visage, les trois masques sur les 46 costumes, les contacts des chapeaux avec le crâne et le cadrage des silhouettes. Les vingt articles utilisent les mêmes règles d’achat, de propriété et d’équipement que le reste du catalogue permanent.
