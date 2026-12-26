# Power Talisman

Un casse-tête à glissement : on déplace les jetons le long des traits, de case vide en case vide, pour retrouver le modèle.

**[▶ Jouer](https://mattisbonora.github.io/power-talisman/)**, sur téléphone, tablette ou ordinateur. Rien à installer.

## Dans le jeu

- **10 mondes de 10 niveaux**, qui se débloquent l'un après l'autre :
  - 1 à 5 : la pyramide, la lanterne, la grande roue, l'étoile et le grand sceau posent les règles (jeton d'échange, ponts, sens uniques, clé et cadenas) ;
  - 6, le palais : chaque fois qu'un jeton arrive sur un levier, toutes les portes changent, les fermées s'ouvrent et les ouvertes se ferment ;
  - 7, le cristal : le plateau est en 3D et on le fait tourner. Le même arrangement vu d'un autre côté compte aussi (un cube se tourne de 24 façons) ;
  - 8, les portails : on saute d'une case à sa jumelle ;
  - 9, le lac gelé : un jeton file tout droit jusqu'au premier obstacle, il faut donc poser des butoirs ;
  - 10, l'horloge : une roue fait avancer d'un cran tout un anneau de jetons.
- **Niveaux surprises**, très rares : le modèle s'affiche quelques secondes, puis il faut s'en souvenir.
- **Deux affichages au choix** dans les options : le plateau en plein écran, avec un bouton Modèle, ou le modèle toujours visible à côté. Toucher le modèle l'affiche en grand sur le plateau.
- **Sur téléphone, rien à retenir** : le modèle a la même forme que le plateau, avec de gros jetons, et ce qui est bien placé s'y efface.
- **Symboles du modèle**, une option : en bas à droite de chaque jeton mal placé, en petit, celui qui doit être là. Allumée au départ sur téléphone, éteinte sur ordinateur et tablette.
- **Montrer le chemin**, une autre option, éteinte au départ : toucher un jeton trace un trait jusqu'à sa place.
- **Mode infini**, ouvert après le monde 5 : des épreuves de plus en plus dures, puis des variantes. On peut passer une épreuve, et y revenir avec Annuler tant qu'on n'a pas joué la suivante. Il mélange les objets de tous les mondes déjà ouverts : au monde 9, on y croise les portes, la 3D, les portails et la glace, parfois ensemble.
- **Défi du jour** : chaque jour un nouveau niveau, le même pour tout le monde, quel que soit le monde atteint. Les objets jamais vus sont expliqués au début. Les trois meilleurs temps sont affichés, avec ta place (« Tu es 1 202e sur 3 001 »). On peut rejouer pour faire mieux.
- **Atelier**, ouvert après le monde 5 : dessine ton plateau avec tous les objets du jeu (ponts, sens uniques, clé, monstre, leviers et portes, portails, glace, roues, formes en 3D, modèle caché), mélange-le, vérifie qu'il est faisable et partage-le avec un code.
- **Classé en ligne** : le jeu te trouve un adversaire de ton niveau, vous recevez le même plateau et le premier qui finit gagne. On commence à 1 000 d'elo ; battre plus fort que soi rapporte plus. Bronze, puis argent à 1 100, or à 1 300, cristal à 1 500.
- **Versus entre amis** : tout le monde reçoit le même niveau, le plus rapide gagne, et on voit l'avancée des autres en direct. De 2 à 8 joueurs, trois difficultés.
- **Amis** : on choisit un nom de joueur, on ajoute ses amis avec le leur, on voit qui est en ligne et on les invite d'un appui. Le nom suit le compte Google si on en a un. Sans nom, un lien ou un code suffit toujours pour jouer entre amis.
- **Statistiques contre chaque ami** : parties gagnées et perdues, pourcentage, série en cours, record et dix dernières parties. Touche son nom dans la liste.
- **Une étoile par niveau**, de plus en plus belle : bronze (niveau fini), argent (objectif de temps ou de coups), or (les deux), cristal (la meilleure solution connue, dans le temps et sans indice). Le chrono part dès que le niveau s'affiche, et chaque indice ajoute 10 secondes.
- **Compte Google**, si on veut : la progression est alors sauvegardée en ligne et suit d'un appareil à l'autre. Sans compte, elle reste sur l'appareil.
- **Un maximum de coups conseillé** : 4 fois la meilleure solution connue du niveau. Le jeu prévient quand on l'atteint, et on peut continuer quand même.
- Des nouveautés qui comptent : sur les 40 niveaux des mondes 2 à 5, on n'a trouvé aucune solution sans le jeton d'échange dans 6 d'entre eux, et s'en passer fait rater l'objectif de coups dans 30 autres.
- **Indices** à tout moment. Le jeu cherche aussi loin que le maximum du niveau à partir de la position, puis répond : trouvé, trouvé mais trop loin, ou pas trouvé. S'il vaut mieux revenir en arrière, il dit de combien de coups et le bouton Annuler le fait d'un appui.
- **Deux joueurs sur le même ordinateur** : ajoute `?joueur=2` à l'adresse (ou touche le lien dans la fenêtre du compte). Cet onglet a sa propre sauvegarde et son propre compte Google.
- Reprise de la partie en cours, records de coups et de temps, musique douce.

Quand on lance le jeu sur son propre ordinateur (`localhost`), tous les mondes et tous les modes sont ouverts, sans rien changer à la sauvegarde.

## Commandes

| Action | Souris ou doigt | Clavier |
| --- | --- | --- |
| Déplacer un jeton | le toucher ou le glisser | Tab, puis les flèches |
| Annuler | bouton Annuler | U ou Ctrl+Z |
| Recommencer | bouton Recommencer | R |
| Indice | bouton Indice | I |
| Passer une épreuve de l'infini | bouton Passer (Annuler ramène à l'épreuve passée) | P |
| Voir le modèle | bouton Modèle, ou la miniature | M |
| Tourner un plateau en 3D | tirer le fond | les flèches |
| Tourner une roue | la toucher | Tab, puis Entrée |

## Les fichiers

| Fichier | Rôle |
| --- | --- |
| `index.html`, `style.css` | la page et son habillage |
| `moteur.js` | les règles, le solveur et le mélange |
| `niveaux.js` | les mondes 1 à 5, les épreuves infinies et les défis du jour |
| `mondes.js` | les mondes 6 à 10, et les épreuves de l'infini qui reprennent leurs objets |
| `formes.js` | les formes géométriques et les codes de niveau |
| `dessins.js`, `plateau.js` | les jetons et le plateau |
| `intro.js` | le chargement animé avec le dragon |
| `jeu.js` | l'accueil, la partie, le chrono, le tutoriel et la sauvegarde |
| `atelier.js` | la création de niveaux et les codes |
| `son.js` | les bruitages et la musique |
| `compte.js` | la connexion Google et la sauvegarde en ligne |
| `amis.js` | le nom de joueur, la liste d'amis, qui est en ligne et les invitations |
| `bilans.js` | les statistiques contre chaque joueur et le classement du défi du jour |
| `versus.js` | les parties entre amis |
| `classe.js` | le classé en ligne : recherche d'un adversaire, match et elo |
| `firestore.rules` | qui a le droit de lire et d'écrire quoi dans la base en ligne |

Pour changer une limite du jeu (3 coups du jeton blanc, 3 passages d'un pont), modifie `PT.REGLES` en haut de `moteur.js`. Les objectifs de coups et de temps et le maximum de coups se règlent juste en dessous, dans `PT.objectifs`.

## La partie en ligne

Le compte Google, les amis, le versus, le classé et le classement du jour utilisent un projet [Firebase](https://console.firebase.google.com/) en formule gratuite : Authentication (Google et Anonyme) et une base Firestore à Paris. La clé visible dans `compte.js` est publique par nature : elle dit seulement à quel projet parler. Ce sont les règles de `firestore.rules` qui protègent les données. Si tu les modifies, recopie-les dans la console, onglet Règles, puis publie.

Pour ta propre copie du jeu, crée ton projet avec ces mêmes services, ajoute l'adresse du jeu aux domaines autorisés et remplace `CONFIG` dans `compte.js`. Avec `CONFIG` à `null`, le jeu marche sans compte, ni versus, ni classement.

Il n'y a pas de serveur qui arbitre : ce sont les règles de la base qui vérifient qu'un elo ne bouge qu'à la fin d'un vrai match, du nombre de points exact, et qu'un temps du jour est plausible. Cela arrête la triche simple, pas quelqu'un de très déterminé.

## Bon à savoir

Ce qu'un ami voit de toi : ton nom de joueur, si tu es en ligne ou en versus, et le bilan de vos parties. Ce que tous les joueurs voient : ton nom et ton elo si tu joues en classé, ton nom et ton temps si tu réussis le défi du jour avec un nom. « Effacer mon nom » supprime tout cela.

Les codes courts, comme `TIGRE-482`, ne marchent que dans la version en ligne sur claude.ai. Partout ailleurs, le jeu donne un code complet, plus long. À l'inverse, le versus, le classement et le compte Google ne marchent que sur le lien de jeu ci-dessus.
