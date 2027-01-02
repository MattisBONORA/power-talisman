/* Power Talisman — ce qui change chaque jour : la ronde des douze animaux et son enquête, les trois quêtes du jour ; et le coffre à étoiles d'or de chaque monde.
   Dans la sauvegarde : ronde { n : animaux déjà allumés, jour : le dernier jour où on est passé }, quetes { jour, l : [nom, fait, but, détail] }, coffres { monde : 1 }. Rater un jour ne fait rien perdre. */
(function (PT) {
  const $ = id => document.getElementById(id), J = () => PT.jeu, E = () => PT.jeu.etat, f1 = v => Math.round(v * 10) / 10;
  const premierBonus = () => Math.min(...Object.values(PT.BONUS).map(b => b.des));
  const DES = 5, OR = 10;                           // la ronde s'ouvre après cinq niveaux ; un coffre de monde demande dix étoiles d'or
  const ORDRE = ['rat', 'boeuf', 'tigre', 'lapin', 'dragon', 'serpent', 'cheval', 'mouton', 'singe', 'coq', 'chien', 'cochon'];      // l'ordre d'arrivée, dans la légende
  const cadeau = i => i === 11 ? 0 : i % 4 === 3 ? 2 : 1;      // combien de gemmes ce jour-là ; le douzième jour, un bonus au choix
  const le = a => 'le ' + PT.NOMS[a].toLowerCase(), du = a => 'du ' + PT.NOMS[a].toLowerCase();

  /* ---------- au premier tour, une enquête : un épisode par jour, puis les conseils des douze. Qui a volé un talisman, la nuit de la grande course ?
     La solution, pour ne rien casser en changeant une phrase : le voleur, c'est Jade, changée en dragon. Chaque témoin (jours 1, 2, 3, 7) n'a vu qu'un morceau de ce dragon ; au jour 1 elle dit qu'elle dormait, son seul mensonge ;
     au jour 5 le dragon refuse son talisman, car il en a déjà un : elle le porte au cou depuis le début (jade.js). La quatrième ombre (jour 8) et le radeau (jour 9), c'est la chimère : elle se dévoile au paradis (MOTS.ombre). ---------- */
  const COURSE = [
    ['Une nuit, il y a très longtemps, mon père, l\'Empereur de Jade, a lancé une grande course. Un talisman pour chacun des douze premiers animaux à passer le fleuve.',
      'Mais juste avant le départ, pendant que je dormais, quelqu\'un en a volé un ! Il n\'en restait que onze, pour douze animaux. Mon père a fait garder toutes les portes : on pouvait entrer, mais plus sortir.',
      'Le rat est arrivé premier, les pattes toutes sèches. Bizarre, quand on vient de passer un fleuve ! « Ce n\'est pas moi ! J\'ai vu le voleur dans le noir. Il avait des cornes. »'],
    ['Des cornes ? Juste à ce moment, le bœuf est entré. « Moi, un voleur ? J\'ai marché des heures avec le rat sur la tête ! Il a sauté devant la porte, pour passer premier. »',
      'Voilà pourquoi le rat avait les pattes sèches. Quel tricheur ! Puis le bœuf s\'est souvenu : « Une bête nous a doublés, dans le noir. Je n\'ai vu que ses pattes. Des pattes de tigre. »'],
    ['Le tigre est entré, trempé et furieux. « Voleur, moi ? Le courant m\'emportait, j\'allais me noyer ! Quelqu\'un m\'a attrapé par le cou, et m\'a posé sur la rive. »',
      'Un voleur qui s\'arrête pour sauver un tigre ? De plus en plus bizarre. « Je n\'ai vu que ses yeux. Deux grands yeux ronds, comme ceux d\'un lapin. »'],
    ['Un lapin, soulever un tigre ? Toute la salle a éclaté de rire. Sauf mon père. « Lapin, tu ne sais pas nager. Alors, comment as-tu passé le fleuve ? »',
      'Le lapin a baissé les oreilles. « J\'étais coincé sur un tronc, au milieu de l\'eau. Et puis un grand souffle m\'a poussé jusqu\'au bord. Il venait du ciel. »'],
    ['Du ciel ? À ce moment-là, un dragon s\'est posé devant la porte. Cinquième. Personne ne le connaissait, et il était magnifique. « Le souffle, c\'était moi. Ce lapin avait besoin d\'aide. »',
      'Un héros ! Mon père lui a tendu un talisman. Et là, surprise : le dragon a refusé. « Gardez-le pour le dernier. » Puis il est allé s\'asseoir tout au fond, dans l\'ombre.'],
    ['On entendait galoper le cheval. La porte s\'est ouverte… et c\'est le serpent qui est entré ! Il avait fait toute la course caché, enroulé autour d\'une patte du cheval.',
      '« Quand on est bien caché, on voit tout », a-t-il dit. « Je sais qui est le voleur. Il est dans cette salle. » Plus personne n\'osait bouger. Et le serpent n\'a rien voulu dire de plus.'],
    ['Le cheval était vexé. « Je suis le plus rapide, et je finis septième ! Ce serpent m\'a fait si peur que j\'ai bondi en arrière, juste devant la porte. »',
      '« Et ce n\'est pas tout. Cette nuit, une bête m\'a dépassé. Moi ! Elle avait une crinière, comme la mienne. Mais par terre, elle n\'a pas laissé une seule trace. »'],
    ['Le mouton, le singe et le coq sont arrivés ensemble, sur un radeau. Le singe se vantait, le coq se recoiffait. Le mouton, lui, tremblait.',
      '« Nous étions trois sur ce radeau », a-t-il dit tout bas. « Mais dans l\'eau, sous la lune, j\'ai compté quatre ombres. »'],
    ['« Ce radeau, c\'est moi qui l\'ai construit ! » répétait le singe. Mon père lui a tendu une corde. « Très bien. Alors, refais-moi un de ces nœuds. »',
      'Il a essayé dix fois. Impossible ! Le singe a fini par dire la vérité : le radeau les attendait au bord de l\'eau, déjà prêt. Mais alors, qui l\'avait construit ?'],
    ['Le coq s\'est perché à la fenêtre, et il a chanté. Enfin le matin ! Il faisait clair, et mon père a compté les animaux : le rat, le bœuf, le tigre, le lapin…',
      'Et au fond de la salle, une place vide. Le dragon avait disparu ! Pourtant, les portes étaient toujours gardées. Personne n\'était sorti du palais.'],
    ['Le chien n\'est arrivé qu\'au matin : il avait joué dans l\'eau toute la nuit. Mais il a le meilleur nez du monde. Mon père lui a fait sentir la place vide du dragon.',
      'Le chien a suivi l\'odeur. Il a traversé la salle, monté l\'escalier, poussé la porte de ma chambre… Et il s\'est assis devant moi.'],
    ['Tout le monde me regardait. C\'est là que le cochon est arrivé ! Dernier, la bouche pleine, tout content. Mon père a ouvert le coffre… Il restait un talisman, juste pour lui.',
      'Onze talismans, douze animaux, et il n\'en manquait pas ? Alors mon père a compris. Le dragon avait refusé le sien. Pourquoi ? Parce qu\'il en avait déjà un !',
      'Des cornes, des pattes de tigre, des yeux de lapin, une crinière, et pas une trace par terre : tout ça, c\'est un dragon ! Et le talisman volé, tu le vois depuis le premier jour. Regarde à mon cou.',
      'Eh oui. Le voleur, c\'était moi. Et le dragon aussi ! Je n\'avais pas le droit de courir, alors j\'ai pris un talisman, et il m\'a changée en dragon. Je t\'ai menti une seule fois : cette nuit-là, je ne dormais pas.',
      'Mon père m\'a regardée longtemps. Puis il a éclaté de rire. « Cinquième ? Mais tu voles ! » Pour me punir, il m\'a nommée gardienne des talismans. Depuis, je veille sur eux.',
      'Mais il reste un mystère. La quatrième ombre, sous le radeau : à cette heure-là, j\'étais déjà au palais. Alors, qui était-ce ? La réponse se cache au-dessus des nuages…']
  ];
  const CONSEILS = ['Commence par le jeton le plus coincé. Le reste suivra.', 'Inutile de pousser plus fort. Regarde plutôt quelle case il faut vider.', 'Avant d\'avancer, vérifie que tu sauras continuer.', 'Deux cases vides côte à côte, c\'est un trésor. Garde-les ensemble.', 'Garde ton plus beau pouvoir pour la fin.', 'Pars du modèle, et remonte. Quel a été le dernier coup ?', 'Fais tourner tout un cercle de jetons, plutôt qu\'un seul.', 'Un jeton bien placé a le droit de repartir. Il reviendra.', 'Si tu tournes en rond, recommence. Le deuxième départ est souvent le bon.', 'Range d\'abord les coins. Après, on y retourne difficilement.', 'Laisse toujours une sortie ouverte.', 'Tu bloques ? Va manger quelque chose. La solution arrive souvent après.'];

  /* ---------- les dessins : un coffre de laque cerclé d'or, et ses cinq gemmes ---------- */
  const gemme = (x, y, s, oui) => `<g transform="translate(${f1(x)} ${f1(y)}) scale(${s})"><path d="M0 -7L6 0L0 7L-6 0Z" fill="${oui ? '#ffc94d' : '#120a06'}" stroke="${oui ? '#fff3c6' : '#caa052'}" stroke-width="${oui ? 1.1 : 1}" stroke-linejoin="round"/>${oui ? '<path d="M0 -7L6 0H0Z" fill="#fff" opacity=".55"/><path d="M-6 0H0V7Z" fill="#b3641c" opacity=".5"/>' : ''}</g>`;
  /* (0, 0) est au milieu ; environ 60 de large, 50 de haut. gemmes : combien brillent, ou rien pour une serrure en étoile */
  PT.malle = (clair, fonce, gemmes, ouvert) => {
    const or = 'fill="url(#filet)" stroke="#5f3f13" stroke-width=".9" stroke-linejoin="round"', P = (d, c, o = 1) => `<path d="${d}" fill="${c}"${o < 1 ? ` opacity="${o}"` : ''}/>`, C = y => `<g transform="translate(0 ${y})">${P('M-26 -3L-22 -17L-14 -22H14L22 -17L26 -3Z', clair)}${P('M-22 -17L-14 -22H14L22 -17L14 -14H-14Z', '#fff', .32)}${P('M-26 -3L-22 -17L-14 -14L-16 -3Z', '#fff', .12)}${P('M26 -3L22 -17L14 -14L16 -3Z', '#000', .22)}<path d="M-26 -3L-22 -17L-14 -22H14L22 -17L26 -3Z" fill="none" stroke="url(#filet)" stroke-width="2.200" stroke-linejoin="round"/><path d="M-14 -21.500V-14L-16 -3M14 -21.500V-14L16 -3" fill="none" stroke="url(#filet)" stroke-width="2"/></g>`;
    return (ouvert === 'vide' ? C(-13) + P('M-25 -17H25V-2H-25Z', '#1b0d06') : ouvert ? `<g class="lueur-malle">${P('M0 -6L-34 -44L-16 -50ZM0 -6L-8 -54L8 -54ZM0 -6L16 -50L34 -44Z', '#ffe9a6', .5)}</g>${C(-15)}${P('M-26 -18H26V-2H-26Z', '#1b0d06')}${P('M-22 -2Q0 -26 22 -2Z', '#ffdf80', .9)}${[[-12, -6, 1.1], [0, -10, 1.3], [12, -6, 1.1]].map(g => gemme(...g, true)).join('')}` : C(0)) +
      P('M-25 1H25V17L20 23H-20L-25 17Z', fonce) + P('M-25 1H-15V23H-20L-25 17Z', '#fff', .13) + P('M25 1H15V23H20L25 17Z', '#000', .24) + P('M-15 1H15V8H-15Z', '#fff', .1) + `<path d="M-25 1H25V17L20 23H-20L-25 17Z" fill="none" stroke="url(#filet)" stroke-width="2.200" stroke-linejoin="round"/><path d="M-27.500 -4H27.500V3H-27.500Z" ${or}/>` +
      (gemmes === undefined ? `<path d="M-15 1V23M15 1V23" stroke="url(#filet)" stroke-width="2"/><path d="M-7.500 -6H7.500V6L0 12L-7.500 6Z" ${or}/>` + gemme(0, 1.5, .62, true) : [-18, -9, 0, 9, 18].map((x, i) => gemme(x, 12.5, .58, i < gemmes)).join(''));
  };
  /* la laque du coffre de chaque monde, pour qu'il se voie bien sur ses terres */
  const EMAUX = [['#2f9d8c', '#0f5246'], ['#e0574b', '#7a1a20'], ['#3f8fd0', '#173f78'], ['#f0a53c', '#94500f'], ['#c23a5c', '#641230'], ['#2f9d8c', '#0f5246'], ['#8f52d6', '#43207e'], ['#e0574b', '#7a1a20'], ['#d8477c', '#701740'], ['#2f7ed0', '#143f80'], ['#d8503a', '#701a18'], ['#2f9d8c', '#0c463c'], ['#8f6ae0', '#402a8c']];
  const MALLE = [['#b4392f', '#6b1418'], ['#2f9d8c', '#0f5246']], dessinMalle = (c, g, o, boite = '-36 -30 72 60') => `<svg class="malle-d" viewBox="${o ? '-36 -56 72 86' : boite}" aria-hidden="true">${PT.malle(...c, g, o)}</svg>`;
  /* la ronde : douze jetons autour du coffre ; ceux des jours passés brillent */
  const place = (i, r = 134) => [f1(Math.sin(i * Math.PI / 6) * r), f1(-Math.cos(i * Math.PI / 6) * r)];
  const petiteRonde = n => `<svg viewBox="-20 -20 40 40" aria-hidden="true"><circle r="12.500" fill="none" stroke="url(#filet)" stroke-width="1"/>${ORDRE.map((_, i) => { const [x, y] = place(i, 12.5); return `<circle cx="${x}" cy="${y}" r="${i < n ? 2.700 : 1.900}" fill="${i < n ? '#ffd76a' : '#2a1540'}" stroke="${i < n ? '#fff3c6' : '#caa052'}" stroke-width=".7"/>`; }).join('')}${gemme(0, 0, .95, true)}</svg>`;
  function roue(neuf) {
    const n = E().ronde.n, prete = aPrendre(), faits = prete ? n % 12 : n ? (n - 1) % 12 + 1 : 0;
    return `<circle r="134" fill="none" stroke="#120a06" stroke-width="9" opacity=".5"/><circle r="134" fill="none" stroke="url(#filet)" stroke-width="3.500"/>` + ORDRE.map((a, i) => {
      const [x, y] = place(i), [u, v] = place(i, 84), ici = prete && i === faits, oui = i < faits, c = cadeau(i);
      return `<g class="r-jour${oui ? ' oui' : ''}${ici ? ' ici' : ''}${neuf === i ? ' neuf' : ''}" data-jour="${i}" style="transform-origin:${x}px ${y}px"${oui || ici ? ` role="button" tabindex="0" aria-label="${ici ? 'Cadeau du jour : ' : 'Réécouter : '}${le(a)}"` : ''}>${ici || neuf === i ? `<circle class="halo" cx="${x}" cy="${y}" r="35" style="transform-origin:${x}px ${y}px"/>` : ''}<circle cx="${x}" cy="${y + 3}" r="30" fill="#04100f" opacity=".6"/><circle cx="${x}" cy="${y}" r="30" fill="#0d1f20" stroke="url(#filet)" stroke-width="1.600"/><g opacity="${oui ? 1 : ici ? .9 : .32}">${PT.jeton(a, x, y, 29)}</g></g>${c === 2 ? gemme(u - 6, v, .9, !oui) + gemme(u + 6, v, .9, !oui) : c === 0 ? `<g transform="translate(${u} ${v + 2}) scale(.52)">${PT.malle(...MALLE[0])}</g>` : ''}`;
    }).join('') + `<g transform="translate(0 4) scale(1.75)">${PT.malle(...MALLE[1], E().coffre)}</g>` + (neuf >= 0 && cadeau(neuf) ? Array.from({ length: cadeau(neuf) }, (_, k) => { const [x, y] = place(neuf); return `<g class="r-vol" style="--x:${x}px;--y:${y}px;animation-delay:${.35 + k * .22}s">${gemme(0, 0, 2.2, true)}</g>`; }).join('') : '');
  }

  /* ---------- les quêtes du jour : trois par jour, les mêmes toute la journée ---------- */
  const signe = d => `<svg class="bonus" viewBox="0 0 40 40" aria-hidden="true"><path d="${d}"/></svg>`;
  const QUETES = {                                 // combien de fois, ce qu'elle dit, son dessin, et si une victoire compte
    niveaux: [3, n => `Finis ${n} niveaux`, () => signe('M20 7L7 32H33ZM20 7V32M13.500 19.500H26.500'), () => true],
    tourne: [100, n => `Déplace ${n} jetons`, () => signe('M8 16A13 13 0 0 1 31 13M32 24A13 13 0 0 1 9 27M31 5V13H23M9 35V27H17'), null],
    argent: [3, n => `Gagne ${n} étoiles d'argent`, () => PT.astre(2), x => x.m >= 2],
    or: [2, n => n > 1 ? `Gagne ${n} étoiles d'or` : 'Gagne une étoile d\'or', () => PT.astre(3), x => x.m >= 3],
    seul: [2, n => `Finis ${n} niveaux sans aide`, () => signe('M14 27C14 22 9 20 9 14.500A11 11 0 0 1 31 14.500C31 20 26 22 26 27ZM15 32H25M17.500 36H22.500M5 5L35 35'), x => !x.aide],
    droit: [1, () => 'Finis un niveau sans annuler', () => signe('M6 20H33M24 10L34 20L24 30'), x => !x.defait],
    mieux: [1, () => 'Améliore une ancienne étoile', () => PT.astre(4), x => x.avant && x.m > x.eut],
    dur: [1, () => 'Finis un niveau à tête de mort', () => PT.crane(1), x => x.dur],
    jour: [1, () => 'Réussis le défi du jour', () => signe('M27.500 20A7.500 7.500 0 1 1 12.500 20A7.500 7.500 0 1 1 27.500 20M20 4V8M20 32V36M4 20H8M32 20H36M8.700 8.700L11.500 11.500M28.500 28.500L31.300 31.300M8.700 31.300L11.500 28.500M28.500 11.500L31.300 8.700'), x => x.mode === 'jour'],
    infini: [1, () => 'Finis une épreuve de l\'infini', () => signe('M20 20C14 11 5 12 5 20S14 29 20 20S35 12 35 20S26 29 20 20Z'), x => x.mode === 'epreuve'],
    monde: [1, (n, m) => `Finis un niveau chez ${le(PT.UNIVERS[m].animal)}`, m => `<svg class="medaille" viewBox="-32 -32 64 64" aria-hidden="true">${PT.jeton(PT.UNIVERS[m].animal, 0, 0, 30)}</svg>`, (x, m) => x.mode === 'saga' && x.sm === m]
  };
  function duJour() {
    const e = E(), j = J().jour(); if (e.quetes.jour === j && e.quetes.l.length) return e.quetes.l;
    const d = J().numeroJour(j), g = J().ouSuisJe(), ouverts = PT.UNIVERS.map((_, m) => m).filter(m => m < PT.GRANDS && J().mondeOuvert(m)), avant = ouverts.slice(0, -1), A = ['niveaux', 'tourne', 'argent'], B = ['seul', 'or', 'droit'], ok = { jour: J().defiOuvert() && !e.records['jour-' + j], mieux: J().aAmeliorer() > 1, monde: avant.length > 0, dur: J().durOuvert(), infini: J().infiniOuvert() };
    const C = ['jour', 'mieux', 'monde', 'dur', 'infini'].filter(k => ok[k]), a = A[d % 3], b = B[(d + (d / 3 | 0)) % 3], c = C.length ? C[d % C.length] : b === 'or' ? 'droit' : 'or';
    e.quetes = { jour: j, l: [a, b, c].map(k => [k, 0, k === 'or' && g < 25 ? 1 : QUETES[k][0], k === 'monde' ? avant[d % avant.length] : 0]) }; return e.quetes.l;      // rien n'est enregistré tant qu'on n'a pas joué : ouvrir le menu ne doit pas faire passer cette sauvegarde pour la plus récente
  }
  const texte = ([k, , n, p]) => QUETES[k][1](n, p), dessin = ([k, , , p]) => QUETES[k][2](p);
  /* quelque chose vient d'arriver : un jeton déplacé ('coup'), ou un niveau fini ('gagne', avec ce qu'il vaut). Rend les quêtes qui ont avancé, et les gemmes gagnées : une par quête, une de plus quand les trois sont finies. */
  function noter(quoi, x) {
    if (!ouverte()) return { lignes: [], gemmes: 0 }; const l = duJour(), lignes = []; let gemmes = 0;
    for (const q of l) { const Q = QUETES[q[0]]; if (q[1] >= q[2] || (quoi === 'coup' ? Q[3] : !Q[3] || !Q[3](x, q[3]))) continue; q[1]++; const fini = q[1] >= q[2]; if (fini) gemmes++; if (quoi === 'gagne' || fini) lignes.push({ texte: texte(q), fait: q[1], but: q[2], fini, dessin: dessin(q) }); }
    if (gemmes && l.every(q => q[1] >= q[2])) gemmes++; return { lignes, gemmes, tout: l.every(q => q[1] >= q[2]) };
  }

  /* ---------- la fenêtre ---------- */
  const ouverte = () => J().libre() || J().ouSuisJe() >= DES, aPrendre = () => ouverte() && E().ronde.jour !== J().jour();
  let dernier = null;                              // ce qu'on vient de gagner, affiché sous la ronde
  function dessiner(neuf = -1) {
    const R = E().ronde, n = R.n, prete = aPrendre(), ici = prete ? n % 12 : (n + 11) % 12, a = ORDRE[ici], c = cadeau(ici), suite = ORDRE[(ici + 1) % 12], conte = n <= 12 && !(prete && n === 12);
    $('rRond').innerHTML = roue(neuf);
    $('rJour').textContent = `Jour ${ici + 1} sur 12 : ${le(a)}`;
    $('rDit').innerHTML = PT.typo(prete ? c ? `Une ${c > 1 ? 'double ' : ''}gemme pour ton coffre${conte ? n ? ', et la suite de l\'enquête' : ', et le début d\'une enquête' : ''}.` : `La ronde est complète : choisis ton bonus${conte ? ', et découvre enfin le voleur' : ''} !` : (dernier || '') + `<span>Demain : ${le(suite)}. Si tu rates un jour, tu ne perds rien.</span>`);
    $('rPrendre').textContent = prete ? c ? 'Prendre le cadeau' : 'Choisir mon bonus' : conte ? `L'histoire ${du(a)}` : `Le conseil ${du(a)}`; 
    const l = duJour(), finies = l.filter(q => q[1] >= q[2]).length;
    $('rTitre').textContent = finies === 3 ? 'Les quêtes du jour sont finies !' : 'Les quêtes du jour';
    $('rQuetes').innerHTML = l.map(q => { const f = q[1] >= q[2]; return `<li class="${f ? 'fini' : ''}">${dessin(q)}<div><b>${texte(q)}</b>${q[2] > 1 ? `<span class="barre" style="--p:${Math.round(Math.min(1, q[1] / q[2]) * 100)}%"></span>` : ''}</div><small>${f ? '<svg class="ok" viewBox="0 0 24 24" aria-label="Finie"><path d="M5 12.500L10 17.500L19 7"/></svg>' : q[2] > 1 ? `${q[1]} sur ${q[2]}` : `<svg class="gem" viewBox="-8 -9 16 18" aria-label="Une gemme">${gemme(0, 0, 1, true)}</svg>`}</small></li>`; }).join('');
    $('rPied').textContent = finies === 3 ? 'De nouvelles quêtes t\'attendent demain.' : 'Une gemme par quête, et une de plus pour les trois. Cinq gemmes donnent un bonus.';
    if (!J().desBonus()) $('rPied').textContent = `Une gemme par quête. Ton coffre s'ouvrira au niveau ${premierBonus()}, avec ton premier bonus.`;
  }
  function ouvrir() { dernier = null; $('ronde').showModal(); dessiner(); }
  function prendre() {
    const R = E().ronde, i = R.n % 12; if (!aPrendre()) return conter((R.n + 11) % 12, R.n <= 12);
    const allumer = () => { R.n++; R.jour = J().jour(); };
    if (!cadeau(i)) return choisir('La ronde est complète !', 'Les douze animaux sont réunis. Choisis ton bonus.', 7000 + R.n, MALLE[1], d => { allumer(); dernier = `<b>${d}</b>`; J().garder(); dessiner(i); majBouton(); });
    allumer(); const dons = J().gemmes(cadeau(i)); J().garder(); dernier = dons.length ? `<b>Coffre plein ! Tu gagnes : ${PT.BONUS[dons[0][0]].nom}.</b>` : `<b>${cadeau(i) > 1 ? 'Deux gemmes' : 'Une gemme'} de plus dans ton coffre.</b>`;
    dessiner(i); majBouton(); if (E().son) PT.fanfare(dons.length ? 3 : 1); $('rPrendre').focus();
  }
  const conter = (i, conte) => { const a = ORDRE[i]; J().raconter(conte ? COURSE[i].map(texte => ({ texte, brille: /à mon cou/.test(texte) })) : [{ texte: `${le(a).replace('le', 'Le')} dit toujours : « ${CONSEILS[i]} »` }]); };

  /* ---------- choisir un bonus parmi trois : toujours les mêmes trois pour un même coffre ---------- */
  function choisir(titre, mot, graine, laque, puis) {
    const r = PT.hasard(graine), l = []; for (let k = 0; k < 40 && l.length < 3; k++) { const b = PT.tirerBonus(J().bonusOuvert, r); if (b && !l.includes(b)) l.push(b); } if (!l.length) return;
    const n = l.length < 2 ? 2 : 1, D = $('choix'); $('xMalle').innerHTML = PT.malle(...laque, undefined, true); $('xTitre').textContent = titre; $('xDit').textContent = PT.typo(l.length > 1 ? mot : mot.replace(/Choisis.*$/, 'Il est à toi.'));
    $('xListe').innerHTML = l.map(b => `<li><button type="button" data-prend="${b}">${PT.BONUS[b].dessin}<span><b>${PT.BONUS[b].nom}${n > 1 ? ` ×${n}` : ''}</b>${PT.BONUS[b].dit}</span></button></li>`).join('');
    D.onclick = e => { const b = e.target.closest('[data-prend]'); if (!b) return; const x = b.dataset.prend; D.onclick = null; J().donner(x, n); b.classList.add('pris'); $('xListe').classList.add('choisi'); $('xDit').textContent = PT.typo('C\'est à toi !'); if (E().son) PT.fanfare(3, true); puis(`Tu gagnes : ${PT.BONUS[x].nom}${n > 1 ? ` ×${n}` : ''}.`); setTimeout(() => { if (b.isConnected) D.close(); }, 1300); }; $('xListe').classList.remove('choisi'); D.showModal();
  }

  /* ---------- le coffre de chaque monde, à côté de son enseigne : dix étoiles d'or l'ouvrent ---------- */
  const dores = m => J().dores(m), pleine = m => dores(m) >= OR, prise = m => !!E().coffres[m];
  const malleCarte = (m, M, C) => { const n = Math.min(OR, dores(m)), p = prise(m), b = !p && pleine(m) && J().desBonus(), c = PT.UNIVERS[m].laque; return `<button class="malle${p ? ' prise' : b ? ' prete' : ''}" data-malle="${m}" style="left:${f1(M.malle[0])}px;top:${f1(M.malle[1])}px" aria-label="Coffre ${m === PT.GRANDS ? 'de la chimère' : du(PT.UNIVERS[m].animal)}, ${p ? 'déjà ouvert' : b ? 'à ouvrir' : `${n} étoiles d'or sur ${OR}`}">${dessinMalle(EMAUX[m] || [c[1], c[2]], undefined, p && 'vide', '-32 -27 64 54')}${p ? '' : `<small>${PT.astre(3)}${b ? 'Ouvre !' : n + '/' + OR}</small>`}</button>`; };
  function toucherMalle(m, redessiner) {
    const M = PT.UNIVERS[m], qui = m === PT.GRANDS ? 'de la chimère' : du(M.animal), n = dores(m);
    if (!prise(m) && pleine(m) && J().desBonus()) return choisir(`Le coffre ${qui}`, 'Dix étoiles d\'or ! Choisis ton bonus.', 9000 + m, EMAUX[m], d => { E().coffres[m] = 1; J().garder(); redessiner(); });
    J().raconter([{ texte: prise(m) ? 'Tu as déjà ouvert ce coffre. Chaque monde a le sien !' : pleine(m) ? `Dix étoiles d'or, bravo ! Ce coffre s'ouvrira au niveau ${premierBonus()}, avec ton premier bonus.` : `Gagne ${OR} étoiles d'or dans ce monde, et ce coffre s'ouvre. Dedans, tu choisis le bonus que tu veux.`, liste: [{ dessin: dessinMalle(EMAUX[m] || M.laque.slice(1), undefined, prise(m) && 'vide'), titre: `Le coffre ${qui}`, dit: `${Math.min(OR, n)} étoile${n > 1 ? 's' : ''} d'or sur ${OR}` }] }]);
  }

  /* ---------- le bouton du menu ---------- */
  function majBouton() { const b = $('bRonde'); b.hidden = !ouverte(); if (b.hidden) return; const n = E().ronde.n, p = aPrendre(); b.innerHTML = petiteRonde(p ? n % 12 : n ? (n - 1) % 12 + 1 : 0); b.classList.toggle('neuf', p); b.setAttribute('aria-label', p ? 'Aujourd\'hui : un cadeau t\'attend' : 'Aujourd\'hui : la ronde et les quêtes'); }
  PT.ronde = { DES, ouverte, aPrendre, ouvrir, noter, malleCarte, toucherMalle, majBouton, connait: k => k in QUETES, dessin: () => petiteRonde(5).replace('<svg ', '<svg class="bonus plein" '), dessinMalle: () => dessinMalle(MALLE[0]).replace('malle-d', 'bonus plein') };
  $('bRonde').onclick = ouvrir; $('rPrendre').onclick = prendre;
  const jeton = e => { const g = e.target.closest('[data-jour]'); if (!g) return; const i = +g.dataset.jour, n = E().ronde.n; if (g.classList.contains('ici')) return prendre(); if (g.classList.contains('oui')) conter(i, n <= 12 && !(n === 12 && aPrendre())); };
  $('rRond').addEventListener('click', jeton); $('rRond').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); jeton(e); } });
})(window.PT = window.PT || {});
