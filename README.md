# Power Talisman

Un casse-tête à glissement : on déplace les jetons le long des traits, de case vide en case vide, pour retrouver le modèle.

**[▶ Jouer](https://mattisbonora.github.io/power-talisman/)**, sur téléphone, tablette ou ordinateur. Rien à installer.

## Dans le jeu

- **5 modèles de 10 niveaux**, qui se débloquent l'un après l'autre. Le dixième niveau de chaque modèle a une case monstre.
- **Mode infini**, ouvert après le modèle 5 : 132 épreuves aux formes géométriques, de plus en plus dures, puis des variantes.
- **Défi du jour** : un niveau différent chaque jour.
- **Atelier** : dessine ton plateau, mélange-le, vérifie qu'il est faisable et partage-le avec un code.
- **Versus entre amis** : tout le monde reçoit le même niveau, le plus rapide gagne. On crée une partie, on envoie le lien ou le code, et on voit l'avancée des autres en direct. De 2 à 8 joueurs, trois difficultés, sans compte.
- **Une étoile par niveau**, de plus en plus belle : bronze (niveau fini), argent (objectif de temps ou de coups), or (les deux), cristal (la meilleure solution connue, dans le temps et sans indice). Le chrono part dès que le niveau s'affiche, et chaque indice ajoute 10 secondes.
- **Compte Google**, si on veut : la progression est alors sauvegardée en ligne et suit d'un appareil à l'autre. Sans compte, elle reste sur l'appareil.
- **Un maximum de coups conseillé** : 4 fois la meilleure solution connue du niveau. Le jeu prévient quand on l'atteint, et on peut continuer quand même.
- Des nouveautés qui comptent : sur les 40 niveaux des modèles 2 à 5, on n'a trouvé aucune solution sans le jeton d'échange dans 6 d'entre eux, et s'en passer fait rater l'objectif de coups dans 30 autres.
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
| `compte.js` | la connexion Google et la sauvegarde en ligne |
| `versus.js` | les parties entre amis |
| `firestore.rules` | qui a le droit de lire et d'écrire quoi dans la base en ligne |

Pour changer une limite du jeu (3 coups du jeton blanc, 3 passages d'un pont), modifie `PT.REGLES` en haut de `moteur.js`. Les objectifs de coups et de temps et le maximum de coups se règlent juste en dessous, dans `PT.objectifs`.

## La partie en ligne

Le compte Google et le versus utilisent un projet [Firebase](https://console.firebase.google.com/) en formule gratuite : Authentication (Google et Anonyme) et une base Firestore à Paris. La clé visible dans `compte.js` est publique par nature : elle dit seulement à quel projet parler. Ce sont les règles de `firestore.rules` qui protègent les données. Si tu les modifies, recopie-les dans la console, onglet Règles, puis publie.

Pour ta propre copie du jeu, crée ton projet avec ces mêmes services, ajoute l'adresse du jeu aux domaines autorisés et remplace `CONFIG` dans `compte.js`. Avec `CONFIG` à `null`, le jeu marche sans compte ni versus.

## Bon à savoir

Les codes courts, comme `TIGRE-482`, ne marchent que dans la version en ligne sur claude.ai. Partout ailleurs, le jeu donne un code complet, plus long. À l'inverse, le versus et le compte Google ne marchent que sur le lien de jeu ci-dessus.
