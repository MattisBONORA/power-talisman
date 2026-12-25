# Power Talisman

Un casse-tête à glissement : on déplace les jetons le long des traits, de case vide en case vide, pour retrouver le modèle.

**[▶ Jouer](https://mattisbonora.github.io/power-talisman/)**, sur téléphone, tablette ou ordinateur. Rien à installer.

## Dans le jeu

- **5 modèles de 10 niveaux**, qui se débloquent l'un après l'autre. Le dixième niveau de chaque modèle a une case monstre.
- **Mode infini**, ouvert après le modèle 5 : 132 épreuves aux formes géométriques, de plus en plus dures, puis des variantes.
- **Défi du jour** : un niveau différent chaque jour.
- **Atelier** : dessine ton plateau, mélange-le, vérifie qu'il est faisable et partage-le avec un code.
- **Trois étoiles par niveau** : finir, tenir l'objectif de coups, battre le chrono. Le chrono part au premier coup, et chaque indice ajoute 10 secondes.
- **Un maximum de coups conseillé** : 4 fois la meilleure solution connue du niveau. Le jeu prévient quand on l'atteint, et on peut continuer quand même.
- Des nouveautés qui comptent : sur les 40 niveaux des modèles 2 à 5, on n'a trouvé aucune solution sans le jeton d'échange dans 6 d'entre eux, et s'en passer fait perdre l'étoile des coups dans 30 autres.
- **Indices** à tout moment. Le jeu cherche aussi loin que le maximum du niveau à partir de la position, puis répond : trouvé, trouvé mais trop loin, ou pas trouvé. S'il vaut mieux revenir en arrière, il dit de combien de coups et le bouton Annuler le fait d'un appui.
- Reprise de la partie en cours, records de coups et de temps, musique douce.

## Commandes

| Action | Souris ou doigt | Clavier |
| --- | --- | --- |
| Déplacer un jeton | le toucher ou le glisser | Tab, puis les flèches |
| Annuler | bouton Annuler | U ou Ctrl+Z |
| Recommencer | bouton Recommencer | R |
| Indice | bouton Indice | I |

## Les fichiers

| Fichier | Rôle |
| --- | --- |
| `index.html`, `style.css` | la page et son habillage |
| `moteur.js` | les règles, le solveur et le mélange |
| `niveaux.js` | les 50 niveaux, les épreuves infinies et les défis du jour |
| `formes.js` | les formes géométriques et les codes de niveau |
| `dessins.js`, `plateau.js` | les jetons et le plateau |
| `intro.js` | le chargement animé avec le dragon |
| `jeu.js` | l'accueil, la partie, le chrono, le tutoriel et la sauvegarde |
| `atelier.js` | la création de niveaux et les codes |
| `son.js` | les bruitages et la musique |
| `compte.js`, `firestore.rules` | la connexion Google et la sauvegarde en ligne |

Pour changer une limite du jeu (3 coups du jeton blanc, 3 passages d'un pont), modifie `PT.REGLES` en haut de `moteur.js`. Les objectifs de coups et de temps et le maximum de coups se règlent juste en dessous, dans `PT.objectifs`.

## Activer la connexion Google

Tant que `CONFIG` est vide dans `compte.js`, le bouton de compte reste caché et la progression reste sur l'appareil. Pour l'activer :

1. Crée un projet sur [console.firebase.google.com](https://console.firebase.google.com/).
2. Dans Authentication, active le fournisseur Google et ajoute l'adresse du jeu (`mattisbonora.github.io`) aux domaines autorisés.
3. Dans Firestore, crée la base et colle les règles de `firestore.rules`.
4. Ajoute une application Web au projet et copie sa configuration dans `CONFIG`.

## Bon à savoir

Les codes courts, comme `TIGRE-482`, ne marchent que dans la version en ligne sur claude.ai. Partout ailleurs, le jeu donne un code complet, plus long.
