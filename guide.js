/* Power Talisman — Jade, la gardienne des talismans : son portrait, ce qu'elle dit et sa bulle. */
(PT => {
  /* ---------- le portrait : émail plein cerné d'or, comme les jetons ---------- */
  const f = v => Math.round(v * 10) / 10, miroir = s => s + `<g transform="scale(-1 1)">${s}</g>`;
  const deg = (id, x1, y1, x2, y2, ...c) => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${c.map((k, i) => `<stop offset="${f(i / (c.length - 1) * 100)}%" stop-color="${k}"/>`).join('')}</linearGradient>`;
  PT.definitionsGuide = () => deg('j-peau', .1, 0, .9, 1, '#f7dfc0', '#ecc79f', '#cf9b72') + deg('j-cou', 0, 0, 0, 1, '#b97f59', '#dcae85') + deg('j-poil', .1, 0, .9, 1, '#3c5563', '#1b2a35', '#0b1219') +
    deg('j-robe', .1, 0, .8, 1, '#2f9d8c', '#12625b', '#083531') + deg('j-manteau', 0, 0, .7, 1, '#b4392f', '#7c1d1f', '#460c12') + deg('j-or', 0, 0, .4, 1, '#fff0c0', '#dcb264', '#96692a') + deg('j-levre', 0, 0, 0, 1, '#c9463a', '#e2705c');
  const O = 'stroke="url(#j-or)" stroke-linejoin="round" stroke-linecap="round"', fil = (d, e = 1, o = 1) => `<path d="${d}" fill="none" ${O} stroke-width="${e}" opacity="${o}"/>`, trait = (d, c, e) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${e}" stroke-linecap="round"/>`;

  /* le buste, de face : (0, 0) est sous le menton. Le médaillon qu'elle porte est l'animal du monde où l'on est. */
  PT.portrait = animal => {
    /* le peigne : un éventail de lames d'or derrière le chignon */
    const peigne = [-68, -46, -23, 0, 23, 46, 68].map((a, i) => { const L = 34 - Math.abs(i - 3) * 2.6; return `<g transform="translate(0 -104) rotate(${a})"><path d="M-3.200 -14L-4.400 ${-L}L0 ${-L - 7}L4.400 ${-L}L3.200 -14Z" fill="url(#j-or)" stroke="#5f3f13" stroke-width=".7"/><path d="M0 -16V${-L - 1}" stroke="#8d6629" stroke-width=".8"/><circle cy="${-L - 1}" r="1.900" fill="${i % 2 ? '#d8503a' : '#3fb39c'}" stroke="#5f3f13" stroke-width=".6"/></g>`; }).join('');
    const chignon = `<ellipse cy="-104" rx="25" ry="18.500" fill="url(#j-poil)" ${O} stroke-width="1.300"/>` + fil('M-21 -102C-14 -116 10 -118 20 -106M-16 -96C-10 -108 8 -110 15 -100M-8 -92C-4 -99 5 -100 8 -94', .8, .5) + `<path d="M-19 -93Q0 -81 19 -93L16.500 -86Q0 -75 -16.500 -86Z" fill="url(#j-or)" stroke="#5f3f13" stroke-width=".7"/>`;
    const nuque = `<path d="M0 -92C-34 -94 -47 -70 -45 -42C-44 -20 -48 -4 -42 18L-24 30H24L42 18C48 -4 44 -20 45 -42C47 -70 34 -94 0 -92Z" fill="url(#j-poil)" ${O} stroke-width="1.300"/>`;
    const cou = `<path d="M-12 -14V10C-12 21 -22 25 -30 29L0 74L30 29C22 25 12 21 12 10V-14Z" fill="url(#j-cou)"/><path d="M-12 -4C-6 6 6 6 12 -4V3C6 14 -6 14 -12 3Z" fill="#8f5a3b" opacity=".45"/>`;
    /* une robe de jade à col croisé, une large ceinture, un manteau de laque rouge ouvert devant */
    const robe = `<path d="M-30 28C-42 34 -50 40 -52 48L-44 120H44L52 48C50 40 42 34 30 28L0 74Z" fill="url(#j-robe)"/><path d="M30 26L40 32L-6 112H-24Z" fill="#0b3b38" ${O} stroke-width="1"/><path d="M30 26L35 28.500L-12 112H-24Z" fill="#f3e6c8"/><path d="M-30 26L-40 32L6 112H24Z" fill="#0b3b38" ${O} stroke-width="1.200"/><path d="M-30 26L-34.500 28L12 112H24Z" fill="#fbf1d8" stroke="#a47c3c" stroke-width=".6"/><path d="M-46 100Q0 109 46 100V124H-46Z" fill="url(#j-manteau)" ${O} stroke-width="1.300"/>` + fil('M-46 105Q0 114 46 105', .8, .8);
    const manteau = miroir(`<path d="M-27 27C-48 33 -76 42 -87 64L-99 124H-32L-46 40Z" fill="url(#j-manteau)" ${O} stroke-width="1.300"/>` + fil('M-52 38C-46 62 -42 92 -39 124', 2.4) + fil('M-56 39C-51 62 -48 92 -45 124', .7, .7) + `<g transform="translate(-72 76)">${fil('M-9 7A5.500 5.500 0 0 1 -8 -4A8 8 0 0 1 7 -6A6 6 0 0 1 10 6M-4 5A4 4 0 1 1 1 1.500M-14 11H13M-9 15H8', 1, .85)}</g>`);
    const collier = fil('M-21 31C-18 52 -9 62 0 67C9 62 18 52 21 31', 1.6) + (animal ? `<circle cy="82" r="18" fill="url(#j-or)" stroke="#5f3f13" stroke-width=".8"/>${PT.jeton(animal, 0, 82, 15.6)}` : `<circle cy="78" r="11" fill="#3fb39c" ${O} stroke-width="2.500"/>`);
    const boucles = miroir(`<path d="M-35.500 -33V-26" stroke="#dcb264" stroke-width="1.300"/><circle cx="-35.500" cy="-22" r="3.700" fill="#3fb39c" stroke="url(#j-or)" stroke-width="1.200"/><path d="M-35.500 -18L-38 -7L-35.500 -3L-33 -7Z" fill="url(#j-or)" stroke="#5f3f13" stroke-width=".6"/>`);
    /* le visage : un ovale clair, un côté dans l'ombre, des traits fins */
    const visage = '<path d="M-32 -50C-32 -28 -26 -12 -11 -2.500Q0 4 11 -2.500C26 -12 32 -28 32 -50C32 -72 17 -84 0 -84S-32 -72 -32 -50Z" fill="url(#j-peau)" stroke="#a5713f"/><path d="M8 -84C22 -80 32 -70 32 -50C32 -28 26 -12 11 -2.500Q6 .5 2 1C16 -9 24 -25 23 -46C23 -62 18 -76 8 -84Z" fill="#a9683f" opacity=".24"/>' + miroir('<ellipse cx="-19.500" cy="-25" rx="7" ry="4.500" fill="#d9674e" opacity=".2"/>');
    const AMANDE = 'M-24.500 -39C-20 -47 -10 -47 -5 -36.500C-10 -31.500 -19 -31.800 -24.500 -39Z';
    const ouvert = miroir(`<path d="${AMANDE}" fill="#fdf6e8"/><circle cx="-14.200" cy="-39.300" r="5.600" fill="#1c5247"/><circle cx="-14.200" cy="-38.300" r="4.100" fill="#43a48a"/><circle cx="-14.200" cy="-39.300" r="2.600" fill="#0b1413"/><path d="M-27 -42.500C-20.500 -49.500 -9.500 -48.500 -4.500 -36.500C-10 -44.500 -19.500 -45.500 -27 -42.500Z" fill="#14181f" stroke="#14181f" stroke-width="1.200" stroke-linejoin="round"/>${trait('M-22.500 -36.500C-18 -31 -10.500 -31 -6 -35.500', '#7d4d30', .9)}`) + '<circle cx="-12.300" cy="-41.500" r="1.600" fill="#fff"/><circle cx="16.100" cy="-41.500" r="1.600" fill="#fff"/>';
    const clos = miroir(`<path d="${AMANDE}" fill="#e4bb90" stroke="#e4bb90" stroke-width="2.500"/>${trait('M-26 -39.500C-19.500 -32.500 -10 -32 -4.500 -36.500', '#14181f', 2.1)}`);
    const sourcils = miroir('<path d="M-27.500 -53.500C-20 -59 -11 -58.500 -5.500 -54.500C-12 -56 -20 -56 -27.500 -53.500Z" fill="#1b2a35" stroke="#1b2a35" stroke-width=".9" stroke-linejoin="round"/>');
    const nez = `<g opacity=".8">${trait('M3 -40C3.500 -33 5.300 -28.500 4.600 -25C3.300 -22.700 -1.500 -22.200 -3.800 -24.500', '#a5643f', 1.2)}</g>`;
    const bouche = `<path d="M-9.500 -14.800C-5.500 -16.800 -2 -17.500 0 -16.200C2 -17.500 5.500 -16.800 9.500 -14.800C5.500 -7.800 -5.500 -7.800 -9.500 -14.800Z" fill="url(#j-levre)"/>${trait('M-11 -16C-5.500 -11.800 5.500 -11.800 11 -16', '#7a221c', 1.1)}`;
    const parle = `<path d="M-9 -15.500C-5 -17.500 -2 -18 0 -17C2 -18 5 -17.500 9 -15.500C6 -5.500 -6 -5.500 -9 -15.500Z" fill="url(#j-levre)"/><path d="M-6.800 -14.500Q0 -16 6.800 -14.500C4.500 -8.700 -4.500 -8.700 -6.800 -14.500Z" fill="#4e1212"/><path d="M-5.300 -14.500Q0 -15.700 5.300 -14.500L4.300 -12.700H-4.300Z" fill="#fdf6e8"/>`;
    /* le bandeau, et les cheveux par-dessus */
    const bandeau = '<path d="M-31 -58C-20 -71 -8 -74 0 -71C8 -74 20 -71 31 -58" fill="none" stroke="#8a5a2c" stroke-width="2.600" opacity=".35"/>' + fil('M-31 -60C-20 -73 -8 -76 0 -73C8 -76 20 -73 31 -60', 1.8) + `<circle cy="-72.500" r="3.900" fill="#3fb39c" ${O} stroke-width="1.500"/><path d="M0 -68L-2 -64L0 -60.500L2 -64Z" fill="url(#j-or)" stroke="#5f3f13" stroke-width=".5"/>`;
    const meche = miroir(`<path d="M0 -84C-6 -70 -24 -66 -31.500 -46C-34 -36 -32.500 -26 -35 -18C-45 -30 -45 -46 -43 -58C-39 -82 -20 -93 0 -92Z" fill="url(#j-poil)" ${O} stroke-width="1.100"/>` + fil('M-3 -87C-13 -78 -30 -72 -37 -48M-8 -89C-22 -84 -36 -74 -40 -54', .8, .45));
    return `<g class="j-tete derriere">${peigne}${nuque}</g>${cou}${robe}${manteau}${collier}<g class="j-tete">${chignon}${visage}${nez}<g class="j-bouche">${bouche}</g><g class="j-parle">${parle}</g>${sourcils}<g class="j-ouvert">${ouvert}</g><g class="j-clos">${clos}</g>${bandeau}${meche}${boucles}</g>`;
  };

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
    ronde: 'Chaque jour, un nouvel animal rejoint la ronde. Il t\'apporte un cadeau, et je te raconte son histoire. Il y a aussi trois petites quêtes ! C\'est sur l\'écran d\'accueil, en bas à droite.',
    malle: 'Tu vois ce coffre, à l\'entrée du monde ? Il s\'ouvre avec dix étoiles d\'or. Dedans, tu choisis le bonus que tu veux.',
    /* quand un niveau du début résiste */
    secours: {
      conseils: ['Un conseil : occupe-toi d\'abord des jetons des coins. Ce sont les plus durs à faire bouger ensuite.', 'Un conseil : regarde la case vide, c\'est elle que tu déplaces. Amène-la à côté du jeton que tu veux bouger.', 'Un conseil : un jeton bien placé peut repartir un moment. Il faut souvent reculer pour avancer.'],
      premier: 'Ce niveau est dur, et c\'est normal de chercher.', monstre: 'Le monstre ne se laisse pas faire : c\'est le niveau le plus dur du monde.', encore: 'Tu ne lâches rien, bravo !',
      don: n => `Je t'offre ${n} indice${n > 1 ? 's' : ''} : touche Indice, et je te montre le bon coup.`, regle: 'Mes indices ouvrent la suite comme une victoire normale. Pour le cristal, tu reviendras sans moi, quand tout ce monde sera fini.'
    },
    infini: 'Tu as fini le paradis. Quel exploit ! Le mode infini est ouvert, avec des niveaux sans fin. Il est sur l\'écran d\'accueil.'
  };

  /* ---------- sa bulle : dire(pages, puis). Une page : { texte, liste: [{ dessin, titre, dit }] }. On touche n'importe où pour la suite, la croix passe tout. ---------- */
  const $ = id => document.getElementById(id), calme = matchMedia('(prefers-reduced-motion:reduce)');
  let pages = [], ou = 0, suite = null, depuis = 0, bouche = 0;
  function montrer() {
    const p = pages[ou], b = $('jBulle'); depuis = performance.now(); $('jTexte').textContent = PT.typo(p.texte); $('jListe').hidden = !(p.liste || []).length; $('jListe').dataset.n = (p.liste || []).length;
    $('jListe').innerHTML = (p.liste || []).map(x => `<li>${x.dessin}<span><b>${x.titre}</b>${x.dit}</span></li>`).join('');
    $('jPoints').innerHTML = pages.length > 1 ? pages.map((_, i) => `<i class="${i === ou ? 'ici' : ''}"></i>`).join('') : ''; $('jSuite').textContent = ou < pages.length - 1 ? 'Suite' : 'D\'accord';
    b.style.zoom = ''; const place = innerHeight - (getComputedStyle($('jade')).flexDirection === 'row' ? 42 : 150); for (let z = 1, k = 0; k < 9 && b.getBoundingClientRect().height > place; k++) b.style.zoom = z *= .94;      // jamais de défilement, et on voit toujours son visage
    /* elle parle : la bouche bouge le temps de la phrase */
    clearInterval(bouche); $('jBuste').classList.remove('parle'); if (calme.matches) return; for (const e of [$('jTexte'), $('jListe')]) { e.getAnimations().forEach(a => a.cancel()); e.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'ease-out' }); }
    let n = Math.min(22, 4 + p.texte.length / 7 | 0); bouche = setInterval(() => { $('jBuste').classList.toggle('parle', n % 2 === 0 && n > 0); if (--n < 0) clearInterval(bouche); }, 115);
  }
  const avancer = () => { if (performance.now() - depuis < 180) return; if (ou < pages.length - 1) { ou++; PT.jeu.bruit(587, .12, .05); return montrer(); } $('jade').close(); };
  /* un « ? » ou un « ! » ne passe jamais seul à la ligne */
  PT.typo = t => t.replace(/ (?=[?!:;»])/g, '\u00a0').replace(/« /g, '«\u00a0');
  PT.guide = {
    dire(l, animal, puis) {
      if (!l.length) return puis && puis(); pages = l; ou = 0; suite = puis || null; const S = $('jBuste'); if (S.dataset.a !== animal) { S.dataset.a = animal; S.innerHTML = PT.portrait(animal); }
      if (!$('jade').open) $('jade').showModal(); montrer(); $('jSuite').focus({ preventScroll: true });
    },
    medaillon: () => `<svg viewBox="-61 -124 122 122" aria-hidden="true">${PT.portrait('')}</svg>`,
    brancher() {
      $('jade').addEventListener('click', e => { if (!e.target.closest('.croix')) avancer(); });
      $('jade').addEventListener('close', () => { clearInterval(bouche); const s = suite; suite = null; if (s) s(); });
      addEventListener('resize', () => { if ($('jade').open) montrer(); });
    }
  };
})(window.PT = window.PT || {});
