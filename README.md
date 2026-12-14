# Kapla

**[Jouer dans le navigateur](https://pickywawa.github.io/kapla/)**

Un atelier de construction en 3D. Chaque planchette mesure 11,7 × 2,34 × 0,78 cm. Les pièces peuvent glisser, basculer et tomber. La hauteur affichée suit le point le plus haut de la construction.

## Ouvrir un modèle

Les constructions se chargent dans la galerie **Modèles** ou directement avec les liens suivants. Chaque pièce reste indépendante et modifiable.

| Construction | Pièces | Hauteur initiale |
| --- | ---: | ---: |
| [Notre-Dame de Paris](https://pickywawa.github.io/kapla/#notre-dame) | 992 | 67,86 cm |
| [Arènes romaines](https://pickywawa.github.io/kapla/#arenes) | 420 | 46,80 cm |
| [Pagode à quatre étages](https://pickywawa.github.io/kapla/#pagode) | 379 | 93,60 cm |
| [Tour torsadée](https://pickywawa.github.io/kapla/#spirale) | 288 | 24,96 cm |
| [Grand aqueduc](https://pickywawa.github.io/kapla/#aqueduc) | 274 | 35,88 cm |
| [Château à deux tours](https://pickywawa.github.io/kapla/#chateau) | 100 | 28,86 cm |

## Commandes

- Cliquez pour poser une pièce. Cliquez à nouveau au même endroit pour empiler.
- Utilisez les flèches et la molette pour orienter la pièce par pas de 15°. Maintenez Maj pour passer à 1°. La touche 0 remet la pièce à plat.
- Glissez sur le plateau pour tourner la caméra, avec le clic droit pour la décaler. Les boutons + et − règlent le zoom. F recentre la vue.
- Faites glisser un bord ou un coin pour redimensionner le plateau. Relâchez pour appliquer la modification.
- Sélectionnez **Retirer** pour enlever des pièces. M permet de déplacer une pièce. Échap réactive la pose.
- Ctrl + Z ou ⌘ + Z annule la dernière action, y compris le chargement d’un modèle. Ajoutez Maj pour la rétablir.

Les constructions restent dans la mémoire de l’onglet. Recharger la page recommence la partie. Le jeu ne fixe aucun plafond de pièces. Les performances dépendent de l’appareil et du nombre de pièces en mouvement.

## Exécution locale

Ouvrez directement [docs/index.html](docs/index.html) après téléchargement pour jouer hors connexion dans un navigateur compatible WebGL 2 et WebAssembly.

Pour modifier le jeu, utilisez Node.js 22 ou plus récent et npm.

```sh
npm ci
npm test
npm run build
```

Le fichier autonome est généré dans `dist/index.html`. La commande `npm run pages` régénère `docs/index.html`, publié par GitHub Pages depuis la branche `main`.

Le rendu utilise Three.js et la simulation physique Rapier 3D. Les modèles sont définis dans `models.js`. Les tests contrôlent les appuis, les intersections et la stabilité une fois les corps réveillés. Les licences des dépendances distribuées figurent dans le fichier HTML.

Projet indépendant, sans affiliation avec la marque KAPLA. Les monuments sont des interprétations stylisées en planchettes.
