# L'Écureuil de Notre-Dame

Exploration de l'extérieur de Notre-Dame de Paris dans la peau d'un écureuil roux ou d'un adolescent qui fait du parkour, en vue subjective ou à la troisième personne. Three.js, Vite, TypeScript.

[Jouer en ligne](https://milardv.github.io/notre-dame/) · [Jouer avec le traceur](https://milardv.github.io/notre-dame/?ado)

À l'ouverture, le jeu vérifie la dernière version publiée sur GitHub Pages. Pendant une partie, la mise à jour est proposée dans le menu Pause. La charger relance le jeu et conserve les réglages et les noisettes.

    npm install
    npm run dev        # http://127.0.0.1:5201
    npm run build && npm run preview   # http://127.0.0.1:5202

ZQSD courir et grimper, souris regarder, Espace sauter (maintenu : planer), Maj sprinter, Ctrl avancer doucement, V changer de vue, molette reculer, T changer la lumière, R revenir au parvis, Échap menu. Avec le traceur : F figure (ou Espace en l'air), X lâcher prise, C changer de personnage. Au doigt : pouce gauche pour courir, pouce droit pour regarder.

Sources : plan © les contributeurs d'OpenStreetMap (ODbL), hauteurs LiDAR HD de l'IGN (licence ouverte), captures de mouvement de la base CMU (mocap.cs.cmu.edu, créée avec un financement NSF EIA-0196217 ; conversion BVH de B. Hahne), photos Wikimedia Commons consultées comme références. Toute la géométrie et toutes les textures sont calculées.
