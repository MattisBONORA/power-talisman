/* Power Talisman — Jade, la gardienne des talismans : ce qu'elle dit et sa bulle. Son portrait est dans jade.js. */
(PT => {
  /* ---------- ce qu'elle dit : une ou deux phrases, la règle complète est sur la fiche du niveau ---------- */
  PT.MOTS = {
    bonjour: ['Bonjour ! Je suis Jade, la gardienne des talismans.', 'Douze animaux t\'attendent, chacun dans son monde. Remets leurs jetons à leur place, et tu iras jusqu\'au palais du dragon.', 'Je te préviendrai à chaque nouveauté. Touche mon portrait quand tu veux savoir ce qu\'il y a à débloquer.'],
    retrouve: ['Bonjour ! Je suis Jade, la gardienne des talismans. Tu as déjà fait un beau chemin.', 'À partir de maintenant, je te préviens à chaque nouveauté. Touche mon portrait quand tu veux savoir ce qu\'il y a à débloquer.'],
    mondes: ['', 'Voici les collines, chez le mouton. L\'air est doux, mais les ponts sont fragiles.', 'Voici le verger du cochon. Ici, chacun garde son enclos.', 'Nous voilà sur la lune, chez le lapin. On y saute très haut !', 'Voici la citadelle du chien. Beaucoup de portes, et peu de clés.', 'Voici l\'aurore, chez le coq. Ici, un jeton peut cacher deux animaux.', 'Voici la steppe du cheval. Fais tourner les roues, et suis les flèches.', 'Voici les rizières du bœuf. Personne n\'est plus fort que lui.', 'Voici la jungle du singe. Ici, on avance souvent à deux.', 'Voici le désert du serpent. Certains animaux ne se supportent plus.', 'Voici le sommet du tigre. Attention, ça glisse !', 'Le palais du dragon ! C\'est la fin de la route, et le plus dur des douze mondes.', 'Tu as tout mis en cristal, et le paradis s\'ouvre. La chimère t\'y attend, avec les niveaux les plus durs du jeu.'],
    objets: {
      noir: 'Un jeton noir est posé sur le plateau. Il ne bouge pas : il faut passer autour.',
      blanc: `Le jeton blanc se fatigue vite : il n'a que ${PT.REGLES.blanc} déplacements. Garde-les pour le bon moment.`,
      monstre: 'Voici le niveau monstre, le plus dur du grenier. La case monstre est une place en plus, autant de fois que tu veux : tu en auras besoin !',
      rds: 'La roue de secours est une case en plus, mais elle ne sert qu\'une fois. Choisis bien ton moment.',
      pont: `Ce pont est fragile : ${PT.REGLES.pont} passages, et il tombe. Choisis bien qui traverse.`,
      enclos: 'Une case entourée d\'une barrière appartient à un seul animal. Les autres restent dehors.',
      rouge: 'Sur un trait rouge, seul le jeton noir peut glisser. Pour une fois, c\'est lui qui bouge !',
      echange: 'Le jeton d\'échange peut prendre la place d\'un voisin, une seule fois. De quoi sortir d\'un mauvais pas.',
      saut: 'Le lapin sait sauter par-dessus un jeton voisin. Il peut le faire aussi souvent qu\'il veut.',
      portail: 'Deux portails de la même couleur communiquent. On entre dans l\'un, on sort par l\'autre.',
      verrou: 'Un animal porte la clé. Lui seul peut ouvrir la porte, mais une fois ouverte, tout le monde passe.',
      porte: 'Pose un jeton sur le levier, et toutes les portes changent : les fermées s\'ouvrent, les ouvertes se ferment.',
      trouvee: 'Cette fois, la clé attend sur une case. Le premier animal qui s\'arrête dessus la garde : choisis bien lequel.',
      faces: 'Ce jeton cache deux animaux, et il se retourne à chaque pas. Il doit arriver du bon côté.',
      passage: 'Ici, seuls les jetons en couleur comptent. Les pierres grises peuvent finir n\'importe où.',
      roue: 'Touche une roue, et tous les jetons de son anneau avancent d\'un cran. Même le jeton noir !',
      sens: 'Sur ces traits, on ne passe que dans le sens des flèches. Réfléchis avant d\'y aller.',
      fleche: 'Voici une roue de secours avec un sens : on y entre et on en sort en suivant les flèches.',
      pousse: 'Le bœuf est si fort qu\'il pousse son voisin d\'une case. Même le jeton noir !',
      plaque: 'Cette plaque ne reconnaît qu\'un seul animal. Tant qu\'il reste dessus, les grilles sont ouvertes.',
      cordon: 'Deux animaux sont attachés par un cordon. Quand l\'un avance, l\'autre le suit.',
      jumeaux: 'Les jumeaux font le même pas en même temps, si la voie est libre.',
      rivaux: 'Deux rivaux ne se supportent pas. Ils ne doivent jamais se retrouver sur deux cases reliées.',
      photo: 'Ils veulent tous être sur la photo ! Fais-les entrer un par un et place-les comme sur le modèle. Mais attention à la sortie : le premier entré doit sortir le premier.',
      volume: 'Le plateau est en volume, maintenant. Tire le fond avec le doigt pour le faire tourner.',
      traces: 'Le tigre ne revient jamais sur ses pas. Prévois tout son chemin avant de le bouger.',
      glace: 'Sur la glace, un jeton ne s\'arrête pas : il file tout droit jusqu\'au prochain obstacle.',
      vol: 'Le dragon peut s\'envoler vers n\'importe quelle case vide. Une seule fois par niveau : garde ce vol pour le bon moment.'
    },
    formes: 'Le triangle, c\'est fini pour l\'instant ! Jusqu\'au niveau 24, les plateaux prennent d\'autres formes. Les règles, elles, ne changent pas.',
    crane: 'Tu vois cette tête de mort ? Elle marque un niveau dur. Prends ton temps : tu peux jouer autant de coups que tu veux, ils ne comptent que pour les étoiles.',
    memo: 'Une case violette ! Le modèle s\'affiche quelques secondes, puis il se cache. Regarde bien.',
    retour: 'On retourne aux bases, avec la pyramide du début. Mais celle-ci est bien plus dure !',
    bonus: 'Un nouveau bonus ! Le premier est offert : il t\'attend sur la fiche du niveau.',
    defi: 'Le défi du jour est ouvert ! Un niveau par jour, le même pour tout le monde. Il est sur l\'écran d\'accueil.',
    versus: 'Le versus est ouvert ! Joue contre tes amis, ou contre quelqu\'un en ligne. Il est sur l\'écran d\'accueil.',
    ronde: 'Chaque jour, un animal t\'apporte un cadeau, et un indice : qui a volé un talisman ? Trouve le voleur, et tu gagneras des bonus. Il y a aussi trois petites quêtes ! C\'est sur l\'écran d\'accueil, en bas à droite.',
    radeau: 'Tu te souviens du radeau, la nuit de la course ? C\'est la chimère qui l\'a construit, en secret, pour aider les derniers. Personne ne lui a jamais dit merci.',
    malle: 'Tu vois ce coffre, à l\'entrée du monde ? Il s\'ouvre avec dix étoiles d\'or. Dedans, tu choisis le bonus que tu veux.',
    /* quand un niveau du début résiste */
    secours: {
      conseils: ['Un conseil : occupe-toi d\'abord des jetons des coins. Ce sont les plus durs à faire bouger ensuite.', 'Un conseil : regarde la case vide, c\'est elle que tu déplaces. Amène-la à côté du jeton que tu veux bouger.', 'Un conseil : un jeton bien placé peut repartir un moment. Il faut souvent reculer pour avancer.'],
      premier: 'Ce niveau est dur, et c\'est normal de chercher.', monstre: 'Le monstre ne se laisse pas faire : c\'est le niveau le plus dur du monde.', encore: 'Tu ne lâches rien, bravo !',
      don: n => `Je t'offre ${n} indice${n > 1 ? 's' : ''} : touche Indice, et je te montre le bon coup.`, regle: 'Mes indices ouvrent la suite comme une victoire normale. Pour le cristal, tu reviendras sans moi, quand tout ce monde sera fini.'
    },
    infini: 'Tu as fini le paradis. Quel exploit ! Le mode infini est ouvert, avec des niveaux sans fin. Il est sur l\'écran d\'accueil.'
  };

  /* ---------- sa bulle : dire(pages, puis). Une page : { texte, liste: [{ dessin, titre, dit }], brille : son médaillon s'illumine, indice : la liste est un indice de l'enquête }. On touche n'importe où pour la suite, la croix passe tout. ---------- */
  const $ = id => document.getElementById(id), calme = matchMedia('(prefers-reduced-motion:reduce)');
  let pages = [], ou = 0, suite = null, depuis = 0, bouche = 0;
  function montrer() {
    const p = pages[ou], b = $('jBulle'); depuis = performance.now(); $('jBuste').classList.toggle('brille', !!p.brille); $('jTexte').textContent = PT.typo(p.texte); $('jListe').hidden = !(p.liste || []).length; $('jListe').dataset.n = (p.liste || []).length; $('jListe').classList.toggle('indice', !!p.indice);
    $('jListe').innerHTML = (p.liste || []).map(x => `<li>${x.dessin}<span><b>${x.titre}</b>${x.dit}</span></li>`).join('');
    $('jPoints').innerHTML = pages.length > 1 ? pages.map((_, i) => `<i class="${i === ou ? 'ici' : ''}"></i>`).join('') : ''; $('jSuite').textContent = ou < pages.length - 1 ? 'Suite' : 'D\'accord';
    b.style.zoom = ''; const place = innerHeight - (getComputedStyle($('jade')).flexDirection === 'row' ? 42 : 150); for (let z = 1, k = 0; k < 9 && b.getBoundingClientRect().height > place; k++) b.style.zoom = z *= .94; b.style.setProperty('--z', b.style.zoom || 1);      // jamais de défilement, et on voit toujours son visage
    /* elle parle : la bouche bouge le temps de la phrase */
    clearInterval(bouche); $('jBuste').classList.remove('parle'); if (calme.matches) return; for (const e of [$('jTexte'), $('jListe')]) { e.getAnimations().forEach(a => a.cancel()); e.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'ease-out' }); }
    let n = Math.min(22, 4 + p.texte.length / 7 | 0); bouche = setInterval(() => { $('jBuste').classList.toggle('parle', n % 2 === 0 && n > 0); if (--n < 0) clearInterval(bouche); }, 115);
  }
  const avancer = () => { if (performance.now() - depuis < 180) return; if (ou < pages.length - 1) { ou++; PT.jeu.bruit(587, .12, .05); return montrer(); } $('jade').close(); };
  /* ce qui vient après sa bulle. Le navigateur ne prévient qu'un instant plus tard qu'elle est fermée : si elle reparle avant, on fait d'abord la suite d'avant, et l'annonce en retard ne compte plus. */
  const finir = () => { clearInterval(bouche); const s = suite; suite = null; if (s) s(); };
  /* un « ? » ou un « ! » ne passe jamais seul à la ligne */
  PT.typo = t => t.replace(/ (?=[?!:;»])/g, '\u00a0').replace(/« /g, '«\u00a0');
  PT.guide = {
    dire(l, puis) {
      if (!l.length) return puis && puis(); if (suite && !$('jade').open) finir(); pages = l; ou = 0; suite = puis || null; const S = $('jBuste'); if (!S.firstChild) S.innerHTML = PT.portrait();
      if (!$('jade').open) $('jade').showModal(); montrer(); $('jSuite').focus({ preventScroll: true });
    },
    medaillon: () => `<svg viewBox="-57.5 -111.5 115 115" aria-hidden="true">${PT.portrait(true)}</svg>`,
    brancher() {
      $('jade').addEventListener('click', e => { if (!e.target.closest('.croix')) avancer(); });
      $('jade').addEventListener('close', () => { if (!$('jade').open) finir(); });
      addEventListener('resize', () => { if ($('jade').open) montrer(); });
    }
  };
})(window.PT = window.PT || {});
