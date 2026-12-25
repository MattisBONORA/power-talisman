# Power Talisman

Un casse-tête à glissement : on déplace les jetons le long des traits, de case vide en case vide, pour retrouver le modèle.

**[▶ Jouer](https://mattisbonora.github.io/power-talisman/)**, sur téléphone, tablette ou ordinateur. Rien à installer.

## Dans le jeu

- **5 modèles de 10 niveaux**, qui se débloquent l'un après l'autre. Le dixième niveau de chaque modèle a une case monstre.
- **Mode infini**, ouvert après le modèle 5 : 132 épreuves aux formes géométriques, de plus en plus dures, puis des variantes.
- **Défi du jour** : un niveau différent chaque jour.
- **Atelier** : dessine ton plateau, mélange-le, vérifie qu'il est faisable et partage-le avec un code.
- Indices, étoiles, reprise de la partie en cours et musique douce.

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
| `jeu.js` | l'accueil, la partie, le tutoriel et la sauvegarde |
| `atelier.js` | la création de niveaux et les codes |
| `son.js` | les bruitages et la musique |

Pour changer une limite du jeu (3 coups du jeton blanc, 3 passages d'un pont), modifie `PT.REGLES` en haut de `moteur.js`.

## Bon à savoir

Les codes courts, comme `TIGRE-482`, ne marchent que dans la version en ligne sur claude.ai. Partout ailleurs, le jeu donne un code complet, plus long.
