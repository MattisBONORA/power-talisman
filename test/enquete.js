/* Power Talisman — l'enquête des douze jours : qui a volé un talisman ? Chaque jour, un animal donne un indice (ronde.js) ; le carnet les garde ; à la fin, le joueur écrit le nom du voleur, et Jade le récompense.
   La solution, pour ne rien casser en changeant une phrase : c'est Jade, changée en dragon par le talisman volé.
   Jours 1 à 5 : chaque indice fait accuser l'animal suivant, qui est innocent, jusqu'au dragon. Jours 6 à 12 : le dragon est un déguisement, et chaque indice montre Jade d'un peu plus près. Elle, elle fait l'innocente : « je dors » (jour 1), le singe imite mal (jour 9), des rubans, il y en a partout (jour 11).
   Les deux derniers indices se voient sur elle dans tout le jeu (jade.js) : le ruban vert, et le talisman volé, qui est son médaillon du dragon. Le radeau du jour 8, c'est la chimère : elle se dévoile au paradis (MOTS.radeau).
   Dans la sauvegarde : ronde.faux, le nombre d'erreurs ; « g:voleur » dans vus, une fois l'enquête résolue. */
(function (PT) {
  const $ = id => document.getElementById(id), J = () => PT.jeu, E = () => PT.jeu.etat, FIN = 'g:voleur';
  const ORDRE = ['rat', 'boeuf', 'tigre', 'lapin', 'dragon', 'serpent', 'cheval', 'mouton', 'singe', 'coq', 'chien', 'cochon'];      // l'ordre d'arrivée, dans la légende
  const medaille = a => `<svg class="medaille" viewBox="-32 -32 64 64" aria-hidden="true">${PT.jeton(a, 0, 0, 30)}</svg>`;

  /* ---------- un épisode par jour : l'indice du carnet, puis ce que Jade raconte. Des phrases courtes, une idée à la fois. ---------- */
  const COURSE = [
    ['Il a des cornes.',
      'Il y a très longtemps, mon père, l\'Empereur de Jade, lance une grande course. Les douze premiers animaux arrivés au palais gagnent chacun un talisman.',
      'Mais juste avant le départ, en pleine nuit, quelqu\'un vole un talisman ! Moi, je dors, je ne vois rien. Qui est le voleur ? À toi de le trouver : je te donne un indice par jour.',
      'Le rat arrive premier. « J\'ai vu le voleur s\'enfuir dans le noir. Il a des cornes ! »'],
    ['Il a des pattes de tigre.',
      'Des cornes ? Justement, voilà le bœuf ! C\'est lui, le voleur ? Non. Il a marché toute la nuit, avec le rat sur son dos. Et juste avant l\'arrivée, le rat a sauté pour passer premier !',
      'Le bœuf a vu le voleur, lui aussi. « Il courait dans le noir. Il a des pattes de tigre ! »'],
    ['Il a des yeux de lapin.',
      'Des pattes de tigre ? Justement, voilà le tigre, tout mouillé ! C\'est lui ? Non. Il se noyait dans le fleuve, et quelqu\'un l\'a sauvé. Devine qui : le voleur !',
      'Un voleur gentil ? Bizarre… « Je l\'ai vu de tout près », dit le tigre. « Il a de grands yeux ronds. Des yeux de lapin ! »'],
    ['Il vole dans le ciel.',
      'Des yeux de lapin ? Justement, voilà le lapin ! C\'est lui ? Non. Il ne sait pas nager : il est resté coincé sur une branche, au milieu du fleuve.',
      '« Et puis quelqu\'un a soufflé très fort, et ma branche est arrivée au bord. J\'ai levé la tête… Le voleur était dans le ciel ! »'],
    ['C\'est un dragon !',
      'Des cornes, des pattes de tigre, des yeux de lapin, et il vole dans le ciel… Mais oui, c\'est un dragon ! Et justement, un dragon se pose devant le palais.',
      'Il est cinquième, alors mon père lui tend un talisman. Il n\'en veut pas ! Et il ne dit pas un mot. Tout le monde crie : « C\'est lui, le voleur ! » L\'enquête est finie ? Oh non…'],
    ['C\'est un faux dragon !',
      'Mon père veut enfermer le dragon. « Attendez ! » dit une petite voix. C\'est le serpent : il est venu en cachette, enroulé autour d\'une patte du cheval.',
      '« Moi, je change de peau, alors je m\'y connais. Ce n\'est pas un vrai dragon. C\'est un déguisement ! Quelqu\'un se cache dessous. »'],
    ['Il habite au palais.',
      'Qui se cache sous le dragon ? Le cheval arrive, très fâché. À cause du serpent, il a perdu une place !',
      '« J\'ai suivi ce dragon jusqu\'ici », dit-il. « Il connaît toutes les portes du palais, même les portes secrètes. C\'est sûr, il habite ici ! »'],
    ['Il a peur de son père.',
      'Le mouton, le singe et le coq arrivent ensemble, sur un radeau. Ils l\'ont trouvé au bord du fleuve, déjà prêt. Qui l\'a mis là ? Mystère !',
      'Le mouton tremble encore. « Cette nuit, le dragon nous a parlé. Il a dit : surtout, ne dites rien à mon père ! »'],
    ['Il a une voix de fille.',
      'Le singe imite tout le monde, et tout le monde rit. Il fait le bœuf, il fait le tigre… Puis il imite la voix du dragon.',
      'D\'un coup, plus personne ne rit. C\'est une voix de fille ! Voilà pourquoi le dragon ne disait rien. Euh… moi, je trouve que ce singe imite très mal.'],
    ['Il est encore au palais.',
      'Le coq chante, et le soleil se lève. Mon père regarde au fond de la salle… Le dragon a disparu !',
      'Pourtant, toutes les portes sont fermées. « La magie s\'arrête au matin », dit le coq. « Le voleur a repris sa vraie forme. Il est encore là, avec nous ! »'],
    ['Il porte un ruban vert.',
      'Le chien arrive tout mouillé : il a joué dans l\'eau toute la nuit. Mais il a le meilleur nez du monde ! Mon père lui fait sentir la place du dragon.',
      'Le chien suit l\'odeur, il monte l\'escalier… et il revient avec un bout de ruban vert. Comme le mien ? Euh… Des rubans, il y en a partout, tu sais !'],
    ['Il a le talisman au cou.',
      'Le cochon arrive dernier, la bouche pleine : il s\'est arrêté pour manger. La course est finie, et aucun animal n\'est le voleur. Alors, qui ?',
      'Le cochon regarde autour de lui. « Moi, j\'ai vu le voleur. Il porte le talisman volé à son cou. Et il le porte encore : je le vois d\'ici ! »']
  ];
  const QUESTION = 'Euh… Bon. Tu as les douze indices, maintenant. Alors, à ton avis : qui est le voleur ?';
  const AVEU = premier => [
    { texte: `Oui… C'est moi, la voleuse ! ${premier ? 'Tu as trouvé du premier coup, bravo !' : 'Tu m\'as démasquée, bravo !'} Le talisman volé est à mon cou depuis le premier jour. Regarde !`, brille: true },
    { texte: 'Je rêvais de faire la course, mais mon père ne voulait pas. Alors, cette nuit-là, je ne dormais pas : j\'ai pris un talisman, et il m\'a changée en dragon.' },
    { texte: 'Mon père s\'est mis très en colère… puis il a éclaté de rire. Ma punition : garder tous les talismans. Voilà pourquoi je suis leur gardienne !' },
    { texte: 'Mais il reste un mystère. Le radeau, ce n\'était pas moi ! Alors, qui l\'a construit ? La réponse t\'attend au paradis, tout en haut de la carte.' }
  ];
  /* ce qu'elle répond quand on accuse quelqu'un d'autre, puis un coup de pouce, de plus en plus clair */
  const NON = {
    rat: 'Le rat ? Non. Il a passé la nuit sur le dos du bœuf.', boeuf: 'Le bœuf ? Non. Il marchait, avec le rat sur son dos.', tigre: 'Le tigre ? Non. Il se noyait, et c\'est le voleur qui l\'a sauvé !', lapin: 'Le lapin ? Non. Il était coincé sur sa branche, au milieu du fleuve.',
    serpent: 'Le serpent ? Non. Il était caché sur une patte du cheval.', cheval: 'Le cheval ? Non. Il galopait, avec le serpent accroché à sa patte.', mouton: 'Le mouton ? Non. Il était sur le radeau, avec le singe et le coq.', singe: 'Le singe ? Non. Il était sur le radeau, avec le mouton et le coq.',
    coq: 'Le coq ? Non. Il était sur le radeau, avec le mouton et le singe.', chien: 'Le chien ? Non. Il a joué dans l\'eau toute la nuit.', cochon: 'Le cochon ? Non. Il était bien trop occupé à manger !', chimere: 'La chimère ? Non, elle n\'a rien volé. Mais elle a un autre secret…',
    pere: 'Mon père ? Non. Pourquoi volerait-il ses propres talismans ?', joueur: 'Toi ? Mais non ! Tu n\'étais même pas là.', dragon: 'Oui, le voleur est bien le dragon ! Mais ce dragon est un déguisement. Qui se cache dessous ?', '': 'Je ne connais personne de ce nom au palais.'
  };
  const AIDES = ['Relis bien les indices 7, 8 et 9.', 'Un conseil : le voleur n\'est pas un animal.', 'Un conseil : le voleur te parle depuis le premier jour.', 'Allez, je t\'aide : son nom commence par un J, et il a quatre lettres.'];

  /* ---------- le nom qu'on écrit : sans majuscules ni accents, une petite faute est permise ---------- */
  const SUSPECTS = { jade: 'jade', fille: 'fille princesse', pere: 'empereur pere papa roi', dragon: 'dragon dragonne', rat: 'rat souris', boeuf: 'boeuf buffle vache taureau', tigre: 'tigre tigresse', lapin: 'lapin lapine lievre', serpent: 'serpent', cheval: 'cheval jument', mouton: 'mouton chevre brebis', singe: 'singe', coq: 'coq poule', chien: 'chien chienne', cochon: 'cochon porc', chimere: 'chimere', toi: 'toi vous narratrice gardienne', joueur: 'moi' };
  const NOMS = Object.entries(SUSPECTS).flatMap(([q, l]) => l.split(' ').map(mot => [mot, q])), EXACTS = ['fille', 'pere', 'papa', 'vous'];
  const presque = (a, b) => { if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; const [x, y] = [a.slice(i), b.slice(i)]; return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1); };
  function qui(texte) {
    const mots = texte.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').split(/[^a-z]+/).filter(Boolean);
    const vus = mots.map(m => NOMS.find(([n]) => n === m) || (m.length > 2 && NOMS.find(([n]) => n.length > 3 && !EXACTS.includes(n) && presque(m, n)))).filter(Boolean).map(x => x[1]), a = q => vus.includes(q);
    return a('fille') ? 'jade' : a('pere') ? 'pere' : a('jade') || a('toi') ? 'jade' : vus[0] || '';      // « la fille de l'Empereur », c'est elle ; « l'Empereur de Jade », c'est son père
  }

  /* ---------- où en est l'enquête ---------- */
  const resolue = () => E().vus.includes(FIN), attend = () => E().ronde.n >= 12 && !resolue(), prix = () => Math.max(1, 3 - (E().ronde.faux | 0)), combien = n => ['', 'un bonus', 'deux bonus', 'trois bonus'][n];
  const indice = i => ({ dessin: medaille(ORDRE[i]), titre: PT.typo(COURSE[i][0]), dit: `Indice ${i + 1} sur 12` });
  let vains = 0, ecoute = false;                   // les noms qui n'ont rien donné depuis l'ouverture du jeu ; et si on vient d'entendre le dernier témoin
  function conter(i) {
    const l = COURSE[i].slice(1).map(texte => ({ texte })); l[l.length - 1].liste = [indice(i)]; l[l.length - 1].indice = true; if (i === 11 && attend()) l.push({ texte: QUESTION });
    J().raconter(l, () => { if (i < 11) return; ecoute = true; if (attend() && !$('carnet').open) ouvrir(); });
  }

  /* ---------- le carnet : les douze indices, et à la fin la question ---------- */
  function ecrire() {
    const n = Math.min(12, E().ronde.n), q = attend(), fini = resolue(), faux = E().ronde.faux | 0;
    $('eTitre').textContent = PT.typo(fini ? 'Enquête résolue !' : q ? 'Qui est le voleur ?' : 'Mon carnet');
    $('eDit').textContent = PT.typo(fini ? 'C\'était Jade ! Touche un indice pour réécouter l\'histoire.' : q ? faux ? `Écris son nom. Il reste ${combien(prix())} à gagner.` : 'Écris son nom. Du premier coup, tu gagnes trois bonus !' : `${n > 1 ? `${n} indices` : 'Un indice'} sur 12. À la fin, écris le nom du voleur pour gagner trois bonus !`);
    $('eListe').innerHTML = COURSE.map(([dit], i) => i < n || fini ? `<li><button type="button" data-indice="${i}"><b>${i + 1}</b>${medaille(ORDRE[i])}<span>${PT.typo(dit)}</span></button></li>` : `<li class="futur"><b>${i + 1}</b>${medaille(ORDRE[i])}<span>Jour ${i + 1}</span></li>`).join('');
    $('fVoleur').hidden = !q; $('eFin').hidden = !fini;
  }
  const souris = matchMedia('(pointer:fine)'), viser = () => { if (!$('fVoleur').hidden && souris.matches) $('eNom').focus(); };      // au doigt, le clavier cacherait les indices : il ne s'ouvre que si on touche la case
  function ouvrir() { ecrire(); $('eNom').value = ''; $('carnet').showModal(); viser(); }
  /* la question, après avoir entendu le dernier témoin */
  const demander = () => E().ronde.n === 12 && !ecoute ? conter(11) : ouvrir();

  function accuser(nom) {
    const q = qui(nom), R = E().ronde, rate = q && q !== 'dragon'; if (q === 'jade') return avouer();
    const aide = AIDES[Math.min(AIDES.length - 1, Math.max(vains, R.faux | 0))], texte = NON[q] + (q === 'dragon' && !vains ? '' : ' ' + aide); vains++; if (rate) { R.faux = (R.faux | 0) + 1; J().garder(); }
    J().raconter([{ texte, liste: ORDRE.includes(q) && rate ? [{ dessin: medaille(q), titre: 'Innocent', dit: 'Ce n\'est pas le voleur.' }] : [], indice: true }], () => { ecrire(); $('eNom').value = ''; viser(); });
  }
  function avouer() {
    const premier = !(E().ronde.faux | 0), n = prix(), dons = recompense(n); E().vus.push(FIN); for (const [b, k] of dons) J().donner(b, k); J().garder(); ecrire();      // tout est gardé avant qu'elle parle
    J().raconter(AVEU(premier), () => offrir(dons, n));
  }
  /* n bonus : les ailes du dragon d'abord, c'est son histoire, puis des bonus différents. Si aucun n'est encore ouvert, le premier de tous attendra dans la réserve. */
  function recompense(n) {
    const r = PT.hasard(12012), l = J().bonusOuvert('ailes') ? ['ailes'] : []; for (let b; l.length < n && (b = PT.tirerBonus(x => J().bonusOuvert(x) && !l.includes(x), r));) l.push(b);
    if (!l.length) l.push(PT.premierBonus()); const d = l.map(b => [b, 1]); for (let k = d.length; k < n; k++) d[k % d.length][1]++; return d;
  }
  function offrir(dons, n) {
    $('xMalle').innerHTML = PT.malle('#2f9d8c', '#0f5246', undefined, true); $('xTitre').textContent = PT.typo('Enquête résolue !'); $('xDit').textContent = PT.typo(`Jade t'offre ${combien(n)}.` + PT.ronde.reserve());
    $('xListe').classList.remove('choisi'); $('xListe').innerHTML = dons.map(([b, k]) => `<li><div class="don">${PT.BONUS[b].dessin}<span><b>${PT.BONUS[b].nom}${k > 1 ? ` ×${k}` : ''}</b>${PT.BONUS[b].dit}</span></div></li>`).join(''); $('xMerci').hidden = false; const des = performance.now(); $('choix').onclick = e => { if (performance.now() - des < 500) e.stopPropagation(); }; $('choix').showModal(); if (E().son) PT.fanfare(3, true);
  }

  $('eListe').onclick = e => { const b = e.target.closest('[data-indice]'); if (b) conter(+b.dataset.indice); };
  $('fVoleur').onsubmit = e => { e.preventDefault(); const nom = $('eNom').value.trim(); if (!nom) return $('eNom').focus(); $('eNom').blur(); accuser(nom); };
  $('eFin').onclick = () => J().raconter(AVEU(false));
  PT.enquete = { ORDRE, conter, ouvrir, demander, attend, resolue };
})(window.PT = window.PT || {});
