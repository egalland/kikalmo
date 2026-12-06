# Noël : format buste et cases uniformes

Les huit costumes de Noël d’origine conservent leurs identifiants 50 à 57 et adoptent le format buste des costumes d’automne : grande capuche, ouverture du visage, épaules et torse court, sans jambes. Les fichiers en `public/puppets/costumes/*bust.webp` utilisent des adresses distinctes pour renouveler le cache. Les anciens fichiers restent disponibles pour les clients ayant encore chargé une ancienne version du site.

## Création des visuels

Les visuels sont des modifications Imagegen intégrées, avec deux références par image : le costume Noël original et la citrouille d’automne pour les proportions.

Prompt commun : « Rework the Christmas costume into the SAME BUST FORMAT as the autumn pumpkin reference: oversized hood/head, shoulders and very short rounded torso ending at chest/waist. No legs, feet, boots, full body, long arms or hands. Preserve the costume identity, colors, wool and felt textures. Match the pumpkin head-to-short-torso ratio. Large enclosed transparent oval face hole at about 43% of canvas height, around 32% wide and 30% tall. Transparent outside and inside the face hole, front view, complete rounded bust hem, no face, eyes, skin or mannequin, no text. »

Variantes : Père Noël rouge avec barbe blanche et ceinture ; lutin vert/rouge à clochettes ; renne brun à bois et nez rouge ; bonhomme de neige à haut-de-forme et écharpe tartan ; pain d’épices à glaçage ; sapin vert avec étoile et boules ; pingouin noir/crème à écharpe bleue ; casse-noisette bordeaux/bleu/or.

Le Grognon de Noël (166) reprend le buste du Père Noël en cachemire comme référence ImageGen. La capuche en laine vert pomme, le bonnet rouge, la hotte et le cœur brodé encadrent une ouverture transparente. Les placements du visage, des lunettes et des trois masques sont calibrés à partir de cette ouverture.

## Interface

`app/avatar-catalog.css` définit un même format de case et d’aperçu pour les traits de base, les cosmétiques de collection et la boutique. Deux colonnes sur mobile, grille adaptée à la largeur sur ordinateur, libellés lisibles sur plusieurs lignes et zone réservée aux prix/états/achats. Les filtres de possession, les verrouillages et les dates des collections restent appliqués.
