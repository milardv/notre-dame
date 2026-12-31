# Suivi

## Fait
- Cathédrale à l'échelle 1, quartier, Seine, quatre lumières, 16 noisettes, 9 départs, menu, tactile, sons de synthèse.
- Image : textures, normales et rugosité calculées ; ciel HDR ; occlusion cuite (`ciel.bin`) et de contact ; ombres à pénombre variable (`ombres.ts`) ; reflet plan de la Seine, rayons, halo, flou de mouvement, étalonnage (`effets.ts`) ; lumière à travers feuilles, oreilles et poils ; particules (`monde/particules.ts`).
- Fluidité : tri par exemplaire (`instances.ts`), trois niveaux de qualité, résolution puis qualité abaissées si une image dépasse 24 ms.
- Traceur (`src/ado/`) : corps et physique (`corps.ts`), gestes (`anim.ts`, `gestes.bin`), modèle (`modele.ts`), tissu (`drap.ts`).
  - Passements choisis selon vitesse, hauteur et angle : kong, vitesse, paresseux, assis ; passe-muraille avec appel avant le contact, saut de bras pieds puis mains, réception de précision, roulade, chute et relevé, saltos, roue, saut de mains.
  - Grimpe : chaque main cherche une corniche, une arête, sinon le joint de pierre le plus proche (assises de 40 cm) ; les doigts se referment, le bassin pivote, une main se secoue au repos. Niche fermée : `issue()` cherche un passage de proche en proche.
  - Vêtements amples : douze pans sur ressorts, freinés par l'air, déplacés dans le shader.

## Vérifié
- Traceur : 260 000 pas au hasard sans position invalide, 0,1 ms par pas ; onze ascensions sur onze passent les surplombs ; même coût d'image que l'écureuil (environ 21 ms en 1280 × 720, qualité 1, sur batterie).
- 10 h de course simulée : aucune position invalide ; 28 passages par une fente du décor, tous rattrapés par le filet de `corps.ts` (retour quelques mètres plus tôt). 16 noisettes atteintes en partant à quelques mètres.
- Iris Xe sur batterie, 1600 × 900 : environ 22 à 28 ms (qualité 2), 18 à 25 ms (1), 15 à 22 ms (0).
- Souris : la vue suit le geste dès la première image, sans dérive ; le suivi automatique est un réglage (actif au doigt seulement).

## Reste
- Trouver les dernières fentes, surtout près des croisillons.
- Écouter les sons, essayer sur un vrai téléphone, mesurer sur secteur.
- Simplifications : statues et chimères stylisées, vitraux génériques, crochets de corniche ronds.
- Traceur : le rétablissement sur corniche et le passage sous les gros surplombs restent à peaufiner à l'œil.

## Outils
- `tools/gestes.mjs` : refait `gestes.bin` à partir des captures CMU en BVH placées dans `raw/mocap/`.
- `tools/ao.ts k 8` en huit parts puis `fusion 8` : à refaire si la géométrie change.
- `tools/shot.mjs script.js` : captures pilotées par `window.G` (URL `?dev&pas`). `lieu=`, `moment=`, `tactile` dans l'URL.
