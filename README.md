# Kapla

**[Jouer dans le navigateur](https://pickywawa.github.io/kapla/)**

Un atelier de construction en 3D. Chaque planchette mesure 11,7 × 2,34 × 0,78 cm. Les pièces peuvent glisser, basculer et tomber. La hauteur affichée suit le point le plus haut de la construction.

## Ouvrir un modèle

Les constructions se chargent dans la galerie **Modèles** ou directement avec les liens suivants. Chaque pièce reste indépendante et modifiable.

| Construction | Pièces | Hauteur initiale |
| --- | ---: | ---: |
| [Colisée de Rome](https://pickywawa.github.io/kapla/#colisee) | 3 632 | 58,50 cm |
| [Notre-Dame de Paris](https://pickywawa.github.io/kapla/#notre-dame) | 992 | 67,86 cm |
| [Arènes romaines](https://pickywawa.github.io/kapla/#arenes) | 420 | 46,80 cm |
| [Tour Eiffel](https://pickywawa.github.io/kapla/#tour-eiffel) | 419 | 159,12 cm |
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

Les constructions non publiées restent dans la mémoire de l’onglet. Recharger la page recommence la partie. Le jeu ne fixe aucun plafond de pièces. Les performances dépendent de l’appareil et du nombre de pièces en mouvement.

## Galerie communautaire

**Publier** crée une copie publique du plateau. Vérifiez la miniature, le nom et le pseudo facultatif avant de confirmer. Toute personne peut ouvrir une publication et construire à partir de cette copie.

- **Populaires** classe les constructions par nombre de cœurs décroissant. En cas d’égalité, les nouvelles publications de la communauté passent en premier.
- **Nouveautés** présente les publications des joueurs, de la plus récente à la plus ancienne.
- **Officiels** regroupe les huit modèles intégrés au jeu.
- **Mes modèles** permet de retirer une publication et les votes associés.

La première publication ou le premier vote crée une session anonyme Supabase. Un profil peut ajouter un cœur par modèle et revenir sur son vote. La gestion des publications dépend de cette session sur ce navigateur et ce site. Effacer les données du site fait perdre cet accès. Les votes ne constituent pas une vérification d’identité. Le pseudo est public et non vérifié.

Les fonctions communautaires nécessitent Internet. Le partage accepte des plateaux jusqu’à 100 m par dimension et 5 000 pièces par modèle. Chaque profil peut publier dix fois par heure. Le jeu local reste accessible sans connexion.

## Exécution locale

Ouvrez directement [docs/index.html](docs/index.html) après téléchargement pour jouer hors connexion dans un navigateur compatible WebGL 2 et WebAssembly.

Pour modifier le jeu, utilisez Node.js 22 ou plus récent et npm.

```sh
npm ci
npm test
npm run build
```

Le fichier autonome est généré dans `dist/index.html`. La commande `npm run pages` régénère `docs/index.html`, publié par GitHub Pages depuis la branche `main`.

Pour héberger une galerie indépendante, utilisez un nouveau projet Supabase avec la connexion anonyme activée. Appliquez les migrations SQL de `supabase/migrations/` dans l’ordre chronologique, puis renseignez l’URL et la clé publiable de ce projet dans `public-config.js` avant la compilation. Les tables se trouvent dans le schéma privé `kapla`. Le jeu appelle uniquement les fonctions de lecture, de publication, de vote et de retrait. Ne placez aucune clé secrète ou administrative dans les fichiers du jeu.

Le rendu utilise Three.js et la simulation physique Rapier 3D. La physique s’exécute dans un Web Worker quand le navigateur le permet. Pendant les effondrements, le jeu réduit temporairement les détails de rendu et adapte le calcul des contacts. Les modèles sont définis dans `models.js`. Les tests contrôlent les appuis, les intersections et la stabilité une fois les corps réveillés. Les licences des dépendances distribuées figurent dans le fichier HTML.

Projet indépendant, sans affiliation avec la marque KAPLA. Les monuments sont des interprétations stylisées en planchettes.
