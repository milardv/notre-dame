# Suivi

## Fait
- Cathédrale à l'échelle 1, quartier, Seine, quatre lumières, 16 noisettes, 9 départs, menu, tactile, sons de synthèse.
- Image : textures, normales et rugosité calculées ; ciel HDR ; occlusion cuite (`ciel.bin`) et de contact ; ombres à pénombre variable (`ombres.ts`) ; reflet plan de la Seine, rayons, halo, flou de mouvement, étalonnage (`effets.ts`) ; lumière à travers feuilles, oreilles et poils ; particules (`monde/particules.ts`).
- Fluidité : tri par exemplaire (`instances.ts`), trois niveaux de qualité, résolution puis qualité abaissées si une image dépasse 24 ms.
- Traceur (`src/ado/`) : corps et physique (`corps.ts`), gestes (`anim.ts`, `gestes.bin`), modèle (`modele.ts`), tissu (`drap.ts`).
  - Le traceur prend son appel avant le muret. La hauteur, l’angle, la profondeur et la vitesse déterminent le passement (`parcours.ts`). Les mains se posent sur la pierre et les jambes passent en décalé. Sur les terrasses de la nef, le traceur saisit la main courante, pivote puis descend de l’autre côté.
  - Le passe-muraille frontal enchaîne une poussée du pied et deux prises décalées. En course latérale, les semelles en charge restent ancrées à la façade.
  - En grimpe normale, le traceur avance à 0,50 m/s et déplace un membre à la fois. Les contacts sur corniches, meneaux et joints sont fixés dans le monde (`appuis.ts`). Le bassin se déplace avec la jambe chargée et se recale avant la résolution des bras et des jambes. Le sprint autorise deux appuis. Les bonds recalculent les prises à la réception.
  - Vêtements amples : douze pans sur ressorts, freinés par l'air, déplacés dans le shader.

## Vérifié
- Grimpe du traceur, 31 décembre 2026. Sur mur plan, 21 scénarios à 30, 60 et 120 images/s. Les sept parcours en jeu atteignent 18 m sans retour de sécurité. Sur les reliefs, 902 des 37 132 mesures de poignets et chevilles en appui s’écartent encore de plus de 3,5 cm de la cible, hors bonds et course murale.
- Parkour du traceur, 31 décembre 2026. Les 30 franchissements et les 6 courses murales sur géométrie de référence passent à 30, 60 et 120 images/s. Le contrôle aléatoire en jeu a parcouru 90 000 pas, dont 552 commandes de figure, sans pose invalide ni retour de sécurité.
- 10 h de course simulée : aucune position invalide ; 28 passages par une fente du décor, tous rattrapés par le filet de `corps.ts` (retour quelques mètres plus tôt). 16 noisettes atteintes en partant à quelques mètres.
- Iris Xe sur batterie, 1600 × 900 : environ 22 à 28 ms (qualité 2), 18 à 25 ms (1), 15 à 22 ms (0).
- Souris : la vue suit le geste dès la première image, sans dérive ; le suivi automatique est un réglage (actif au doigt seulement).

## Reste
- Trouver les dernières fentes, surtout près des croisillons.
- Écouter les sons, essayer sur un vrai téléphone, mesurer sur secteur.
- Simplifications : statues et chimères stylisées, vitraux génériques, crochets de corniche ronds.
- Certains appuis du traceur restent imprécis sur les reliefs sculptés et sous les gros surplombs.

## Outils
- `node tools/parkour.mjs` (Node 24) vérifie les appels, les contacts, le dégagement des membres, les réceptions et la course latérale.
- `node tools/grimpe.mjs` vérifie les appuis sur mur plan. Avec Vite lancé, `node tools/shot.mjs tools/parcours-grimpe.mjs 640 480 'http://127.0.0.1:5201/?dev&pas&ado'` teste sept ascensions dans Chrome.
- `tools/gestes.mjs` : refait `gestes.bin` à partir des captures CMU en BVH placées dans `raw/mocap/`.
- `tools/ao.ts k 8` en huit parts puis `fusion 8` : à refaire si la géométrie change.
- `tools/shot.mjs script.js` : captures pilotées par `window.G` (URL `?dev&pas`). `lieu=`, `moment=`, `tactile` dans l'URL.
