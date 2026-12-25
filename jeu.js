/* Power Talisman — accueil, partie, tutoriel, sauvegarde. */
{
  const $ = id => document.getElementById(id), { U, R } = PT, CLE = 'power-talisman', INFINI = 5;
  $('symboles').innerHTML = PT.definitions();   // intro.js en a déjà posé une partie pour le dragon

  /* mode : 'modele' (m, i), 'infini' (n), 'jour', 'code' (code reçu), 'test' (niveau de l'atelier), 'versus' (duel en ligne) */
  const NEUF = () => ({ v: 3, mode: 'modele', m: 0, i: 0, n: 1, temps: 0, parti: false, aide: false, son: true, musique: true, records: {}, vus: [], coups: [], code: null, jour: '', miens: [], brouillon: null, tout: false, compte: null, quand: 0 });
  let etat = NEUF();
  let niv, jeu, choisi, suite = null, calcul = 0, route = new Map(), ecran = '', deplie = 0, essai = null, seche = '', chasse = 0, recul = 0, tenace = '', forme = null, taille = [0, 0], duel = null, solo = null;   // route : position connue -> coups qui mènent au modèle

  /* pendant un versus, c'est la partie mise de côté qui est enregistrée */
  const PARTIE = ['mode', 'm', 'i', 'n', 'coups', 'temps', 'parti', 'aide', 'gagne', 'jour', 'code'], part = () => Object.fromEntries(PARTIE.map(k => [k, etat[k]])), aGarder = () => solo ? { ...etat, ...solo } : etat;
  const garder = () => { etat.quand = Date.now(); try { localStorage.setItem(CLE, JSON.stringify(aGarder())); } catch { } if (PT.compte) PT.compte.change(); };
  const bruit = (...a) => etat.son && PT.bruit(...a);
  /* un record : [meilleur nombre de coups, meilleur temps en secondes, réussites]. Réussites : 1 = fini, 2 = objectif de coups, 4 = objectif de temps, 8 = parfait. Ce qui est réussi une fois reste acquis. */
  const rec = (m, i) => etat.records[m + 1 + '-' + (i + 1)], matiere = b => !b ? 0 : b & 8 ? 4 : (b & 6) === 6 ? 3 : b & 6 ? 2 : 1, NOM = m => PT.MATIERES[m], deNom = m => (/^[aeiou]/.test(NOM(m)) ? 'd\'' : 'de ') + NOM(m);   // 1 bronze, 2 argent, 3 or, 4 cristal
  const secondes = () => Math.floor(etat.temps / 1000), duree = s => `${s / 60 | 0}:${deuxieme(s % 60)}`;
  const modeleOuvert = m => etat.tout || m === 0 || !!rec(m - 1, 9) || (m < INFINI && [...Array(10).keys()].some(i => rec(m, i)));
  const niveauOuvert = (m, i) => etat.tout || i === 0 || !!rec(m, i - 1) || !!rec(m, i);
  const deuxieme = v => String(v).padStart(2, '0');
  const aujourdhui = () => { const d = new Date(); return `${d.getFullYear()}-${deuxieme(d.getMonth() + 1)}-${deuxieme(d.getDate())}`; };
  const numeroJour = j => { const [a, m, d] = j.split('-').map(Number); return Math.round((Date.UTC(a, m - 1, d) - Date.UTC(2026, 0, 1)) / 864e5); };
  const cleNiveau = () => ({ modele: etat.m + 1 + '-' + (etat.i + 1), infini: 'inf-' + etat.n, jour: 'jour-' + etat.jour, code: etat.code && 'code-' + etat.code.id })[etat.mode];
  const fini = () => PT.gagne(jeu.pos, niv.but);

  /* ---------- règles : le même tableau sert au tutoriel et à la page Règles ---------- */
  const vue = s => `<svg viewBox="-62 -34 124 68" aria-hidden="true">${s}</svg>`, en = (x, s, z = .72) => `<g transform="translate(${x} 0) scale(${z})">${s}</g>`;
  const trait = (c = '', a = -34, b = 34) => `<g class="lien libre ${c}"><path class="sillon" d="M${a} 0H${b}"/><path class="or" d="M${a} 0H${b}"/></g>`;
  const chevron = x => `<g class="chevrons" transform="translate(${x}) scale(.9)">${'<path d="M-4 -7L3 0L-4 7"/>'.repeat(2)}</g>`;
  const planches = n => PT.dessinerTraits({ ronds: { a: [-2.6, 0], b: [2.6, 0] }, liens: ['a~b'] }).fond.replace(/class="planche" data-i="(\d)"/g, (t, i) => +i >= n ? 'class="planche tombe"' : t).replace('class="lien pont"', `class="lien pont${n ? '' : ' coupe'}"`);
  const coche = '<g class="coche" transform="translate(20 20)"><circle r="10" fill="#f7e2a4" stroke="#0a2625" stroke-width="2.500"/><path d="M-4.500 .5L-1.300 4L5 -3.800" fill="none" stroke="#2a1a05" stroke-width="3" stroke-linecap="round"/></g>';
  const aLien = (n, t) => n.plateau.liens.some(l => PT.lireLien(l)[t]), chezLui = (n, p) => Object.keys(n.but).every(k => n.but[k] !== p || n.depart[k] === p);
  const REGLES = [
    ['glisser', 'Glisser', 'Touche un jeton relié à une case vide, ou tire-le du doigt : il suit le trait jusqu\'à la case.', trait() + en(34, PT.puits()) + PT.jeton('dragon', -34, 0, 22), () => true],
    ['modele', 'Le modèle', 'Tu gagnes quand chaque jeton est à sa place du modèle. La couleur autour d\'une case dit qui y va, et une coche confirme.', en(-30, PT.puits('serpent'), .78) + en(30, PT.puits('serpent') + PT.jeton('serpent') + coche.replace('"coche"', '""'), .78), () => true],
    ['matieres', 'Les quatre étoiles', 'Bronze : niveau fini. Argent : objectif de temps ou de coups. Or : les deux. Cristal : la meilleure solution, sans indice.', [[-27, -14], [27, -14], [-27, 18], [27, 18]].map(([x, y], i) => PT.etoile(x, y, 16, i + 1)).join(''), () => true],
    ['blanc', 'Le jeton blanc', `${PT.REGLES.blanc} déplacements maximum par niveau : le chiffre indique ce qu'il lui reste. Il n'a droit ni à la RDS ni à la case monstre.`, trait() + en(34, PT.puits()) + PT.jeton('blanc', -34, 0, 22) + `<text class="reste" x="-34" y="8" style="font-size:22px">${PT.REGLES.blanc}</text>`, n => !chezLui(n, 'blanc')],
    ['pont2', 'Le pont fragile', `Il a ${PT.REGLES.pont} planches. Chaque jeton qui passe en fait tomber une. Sans planche, le pont est coupé. Le jeton noir n'y a pas droit.`, `<g transform="translate(0 -17) scale(.78)">${planches(3)}${en(-52, PT.puits(), .5)}${en(52, PT.puits(), .5)}</g><g transform="translate(0 17) scale(.78)">${planches(1)}${en(-52, PT.puits(), .5)}${en(52, PT.puits(), .5)}</g>`, n => aLien(n, 'pont')],
    ['noir', 'Le jeton noir', 'Il ne bouge pas, sauf sur les traits rouges. Il faut faire avec.', PT.jeton('noir', 0, 0, 27), n => Object.values(n.but).includes('noir')],
    ['rds', 'RDS, la roue de secours', 'Une case en plus qui ne sert qu\'une fois : un jeton y entre, en ressort, puis elle se ferme.', trait() + PT.jeton('chien', -34, 0, 22) + en(34, PT.roue, .8), n => n.plateau.rds.length > 0],
    ['rouge', 'Le trait rouge', 'Chemin réservé au jeton noir. Personne d\'autre ne peut y passer.', trait('rouge') + en(34, PT.puits()) + PT.jeton('noir', -34, 0, 22), n => aLien(n, 'rouge')],
    ['fleche', 'La RDS fléchée', 'Même règle que la RDS, mais dans un seul sens : on entre et on sort en suivant les flèches.', trait('', -46, 46) + PT.jeton('serpent', -46, 0, 14) + en(0, PT.roue, .62) + en(48, PT.puits(), .42) + chevron(-25) + chevron(27), n => n.plateau.liens.some(s => { const l = PT.lireLien(s); return l.sens && n.plateau.rds.includes(l.b); })],
    ['echange', 'Le jeton d\'échange', 'Il glisse comme un animal. En plus, une seule fois par niveau, il peut prendre la place d\'un animal voisin.', trait() + PT.jeton('echange', -34, 0, 22) + PT.jeton('lapin', 34, 0, 22), n => Object.values(n.but).includes('echange')],
    ['monstre', 'La case monstre', 'Une place en plus, utilisable autant de fois que tu veux. Interdite aux jetons blanc et noir.', trait('', -40, 40) + PT.jeton('boeuf', -42, 0, 17) + en(0, PT.gouffre, .8) + PT.jeton('chien', 42, 0, 17), n => !!n.plateau.monstre],
    ['sens', 'Le sens unique', 'On ne passe que dans le sens des flèches, jamais dans l\'autre.', trait('', -36, 36) + PT.jeton('coq', -36, 0, 21) + en(36, PT.puits(), .7) + chevron(-3) + chevron(6), n => n.plateau.liens.some(s => { const l = PT.lireLien(s); return l.sens && !n.plateau.rds.includes(l.a) && !n.plateau.rds.includes(l.b); })],
    ['cadenas', 'La clé et le cadenas', 'Un trait à cadenas est fermé. Dès qu\'un jeton arrive sur la case à la clé, tous les cadenas s\'ouvrent, et pour de bon.', '<g class="lien verrou"><path class="sillon" d="M-46 0H8"/><path class="or" d="M-46 0H8"/></g>' + PT.jeton('tigre', -44, 0, 17) + en(6, PT.puits(), .5) + '<g class="serrure" transform="translate(-19 0)"><circle r="10"/><use href="#i-cadenas" x="-7.500" y="-8" width="15" height="15"/></g>' + en(44, PT.puits() + PT.insigneCle, .68), n => aLien(n, 'verrou')]
  ];
  function regles(l, titre, bouton) {
    $('tr').textContent = titre; $('jouer').textContent = bouton; $('jouer').hidden = !bouton;
    $('liste').innerHTML = l.map(r => `<li>${vue(r[3])}<div><h3>${r[1]}</h3>${r[2]}</div></li>`).join('');
    if (!$('regles').open) $('regles').showModal(); $('regles').scrollTop = 0;
  }
  function tutoriel() {
    const l = REGLES.filter(r => !etat.vus.includes(r[0]) && r[4](niv));
    if (!l.length) return;
    const debut = !etat.vus.length; etat.vus.push(...l.map(r => r[0])); garder();
    regles(l, debut ? 'Comment jouer' : l.length > 1 ? 'Nouvelles règles' : 'Nouvelle règle', 'Jouer');
  }

  /* ce que lance le bouton Jouer : la partie en cours, ou le niveau d'après si elle est gagnée */
  function reprise() {
    const { mode, m, i, n, coups, temps, gagne } = etat, perdu = mode === 'test' || (mode === 'jour' && etat.jour !== aujourdhui()) || (gagne && (mode === 'jour' || mode === 'code'));
    if (perdu) return { mode: 'modele', m, i, coups: [] };
    if (!gagne) return { mode, m, i, n, coups, temps };
    if (mode === 'infini') return { mode, n: n + 1, coups: [] };
    return i < 9 ? { mode, m, i: i + 1, coups: [] } : m < 4 ? { mode, m: m + 1, i: 0, coups: [] } : { mode: 'infini', n, coups: [] };
  }

  /* ---------- accueil ---------- */
  const total = m => [4, 3, 2, 1].map(x => [x, [...Array(10).keys()].filter(i => rec(m, i) && matiere(rec(m, i)[2]) === x).length]).filter(e => e[1]).map(([x, n]) => `<i title="${n} étoile${n > 1 ? 's' : ''} ${deNom(x)}">${PT.astre(x)}${n}</i>`).join('');
  const prochain = m => { const i = [...Array(10).keys()].find(i => !rec(m, i)); return i ?? 0; };
  const cadenas = '<svg viewBox="-12 -12 24 24" aria-hidden="true"><use href="#i-cadenas" x="-12" y="-12" width="24" height="24"/></svg>';
  function accueil() {
    const q = reprise(), traits = PT.MODELES.map(M => PT.constellation(M.ronds, M.liens.split(' ').map(l => l.split('-'))));
    $('onglets').innerHTML = PT.MODELES.map((M, m) => `<button data-modele="${m}" aria-pressed="${deplie === m}" class="${modeleOuvert(m) ? '' : 'ferme'}" aria-label="${M.nom}, ${M.titre}${modeleOuvert(m) ? '' : ', verrouillé'}">${traits[m]}${modeleOuvert(m) ? '' : cadenas}</button>`).join('');
    $('modeles').innerHTML = PT.MODELES.map((M, m) => {
      const ouvert = modeleOuvert(m);
      return `<article class="modele${ouvert ? '' : ' ferme'}${deplie === m ? ' ici' : ''}">${traits[m]}<div><h2>${M.titre}</h2><small>${ouvert ? M.nom : `Termine le modèle ${m} pour l'ouvrir`}</small></div><span class="total">${ouvert ? total(m) : cadenas}</span>`
        + `<div class="dix">${[...Array(10)].map((_, i) => { const o = ouvert && niveauOuvert(m, i), r = rec(m, i), la = q.mode === 'modele' && q.m === m && q.i === i; return `<button data-m="${m}" data-i="${i}" ${o ? '' : 'disabled'} class="${la ? 'la' : ''}" aria-label="Niveau ${i + 1}${i === 9 ? ', monstre' : ''}${r ? `, étoile ${deNom(matiere(r[2]))}${r[1] === null ? '' : ', ' + duree(r[1])}` : o ? '' : ', verrouillé'}">${i === 9 ? `<svg class="gueule" viewBox="-36 -36 72 72" aria-hidden="true">${PT.gouffre}</svg>` : `<span>${i + 1}</span>`}${r ? PT.astre(matiere(r[2])) + (r[1] === null ? '' : `<small>${duree(r[1])}</small>`) : ''}</button>`; }).join('')}</div></article>`;
    }).join('');
    $('continuer').querySelector('span').textContent = { infini: `Épreuve infinie ${q.n}`, jour: 'Défi du jour', code: 'Niveau reçu' }[q.mode] || `${PT.MODELES[q.m].titre}, niveau ${q.i + 1}`;
    const texte = (mode, t, ferme) => { const b = document.querySelector(`#modes [data-mode=${mode}]`); b.lastElementChild.textContent = t; b.disabled = !!ferme; };
    const inf = modeleOuvert(INFINI); texte('infini', inf ? `Épreuve ${etat.n}` : 'Après le modèle\u00a05', !inf);
    const j = etat.records['jour-' + aujourdhui()]; texte('jour', !j ? 'Chaque jour' : j[1] === null ? 'Réussi' : `${j[0]} coups, ${duree(j[1])}`);
  }
  $('embleme').innerHTML = `<svg viewBox="-165 -66 330 132">${PT.rosace([-66, -66, 132, 132])}${[['serpent', -128, 10, 25], ['tigre', 128, 10, 25], ['boeuf', -78, -2, 34], ['coq', 78, -2, 34], ['dragon', 0, -4, 52]].map(([p, x, y, r]) => `<circle cx="${x + 1}" cy="${y + 5}" r="${r}" fill="#020b0a" opacity=".45"/>` + PT.jeton(p, x, y, r)).join('')}</svg>`;

  function aller(e) {
    ecran = e; for (const x of ['accueil', 'partie', 'atelier']) $(x).hidden = x !== e;
    if (e === 'accueil') { calcul++; const q = reprise(); if (q.mode === 'modele') deplie = q.m; accueil(); }
    scrollTo(0, 0); if (e === 'accueil') tenir();
  }
  /* l'accueil ne défile jamais : si la fenêtre est vraiment trop petite, il rétrécit */
  function tenir() { const a = $('accueil'); a.style.zoom = ''; for (let z = 1, k = 0; k < 8 && z > .45 && (a.scrollHeight > a.clientHeight + 1 || a.scrollWidth > a.clientWidth + 1); k++) a.style.zoom = z *= .92; }
  addEventListener('resize', () => { if (ecran === 'accueil') tenir(); });

  /* ---------- dessin de la partie ---------- */
  const lieu = k => { const [x, y] = niv.plateau.ronds[k]; return `translate(${x * U}px,${y * U}px)`; };
  function dessiner() {
    const svg = $('plateau'), marge = R + 9; taille = [svg.clientWidth, svg.clientHeight]; forme = forme || niv.plateau;
    niv.plateau = taille[0] > 50 && taille[1] > 50 ? PT.ajuster(forme, ...taille, marge) : forme;
    const pl = niv.plateau, b = PT.boite(pl, marge), ordre = Object.keys(jeu.pos).filter(k => jeu.pos[k]);
    svg.setAttribute('viewBox', b.join(' ')); svg.classList.remove('fini');
    const { fond, dessus } = PT.dessinerTraits(pl);
    svg.innerHTML = PT.rosace(b) + fond
      + Object.keys(pl.ronds).map(k => `<g class="case" data-r="${k}" transform="translate(${pl.ronds[k][0] * U} ${pl.ronds[k][1] * U})">${PT.dessinerCase(pl, k, niv.but[k])}<circle class="appel" r="${R}"/></g>`).join('')
      + ordre.map((k, i) => { const p = jeu.pos[k]; return `<g class="pion" data-p="${p}" tabindex="0" role="button" style="--i:${i};transform:${lieu(k)}"><g class="corps"><circle class="ombre" cx="1" cy="4" r="${R}"/>${PT.jeton(p)}${p === 'blanc' ? '<text class="reste" y="9.500"></text>' : ''}<circle class="tour" r="${R + 4}"/>${coche}</g></g>`; }).join('')
      + dessus + (pl.cle ? `<g transform="translate(${pl.ronds[pl.cle][0] * U} ${pl.ronds[pl.cle][1] * U})">${PT.insigneCle}</g>` : '');
    const [boite, mini] = PT.miniature(pl, niv.but); for (const x of ['mini', 'grand']) { $(x).setAttribute('viewBox', boite); $(x).innerHTML = mini; }
  }
  /* écran tourné ou fenêtre agrandie : on redessine à la bonne taille */
  new ResizeObserver(() => { const s = $('plateau'); if (ecran !== 'partie' || !niv || geste || (Math.abs(s.clientWidth - taille[0]) < 4 && Math.abs(s.clientHeight - taille[1]) < 4)) return; dessiner(); rafraichir(); if (fini()) s.classList.add('fini'); }).observe($('plateau'));
  const elPion = p => $('plateau').querySelector(`[data-p="${p}"]`), elCase = k => $('plateau').querySelector(`[data-r="${k}"]`);
  const ou = p => Object.keys(jeu.pos).find(k => jeu.pos[k] === p), cases = k => PT.destinations(niv.plateau, jeu, k);

  function rafraichir() {
    const pl = niv.plateau, svg = $('plateau'), utiles = new Set(); let bons = 0;
    for (const e of svg.querySelectorAll('.offert')) offrir(e, false);
    for (const g of svg.querySelectorAll('.pion')) {
      const p = g.dataset.p, k = ou(p), ok = niv.but[k] === p, d = cases(k); bons += ok;
      d.forEach(x => x.echange || utiles.add(x.lien));
      g.style.transform = lieu(k); g.classList.toggle('ok', ok); g.classList.remove('choisi', 'aide', 'tire', 'non');
      g.classList.toggle('use', p === 'echange' && !jeu.echange);
      if (p === 'blanc') g.querySelector('.reste').textContent = jeu.blanc;
      g.setAttribute('aria-label', PT.NOMS[p] + (p === 'blanc' ? `, ${jeu.blanc} déplacements restants` : '') + (ok ? ', bien placé' : '') + (d.length ? ', peut bouger' : ', bloqué'));
    }
    for (const e of svg.querySelectorAll('.lien')) {
      const s = pl.liens[e.dataset.k]; e.classList.toggle('libre', utiles.has(s)); e.classList.toggle('coupe', jeu.ponts[s] === 0); e.classList.toggle('ouvert', jeu.ouvert);
      if (s in jeu.ponts) for (const q of e.querySelectorAll('.planche')) q.classList.toggle('tombe', +q.dataset.i >= jeu.ponts[s]);
    }
    for (const e of svg.querySelectorAll('.serrure')) e.classList.toggle('ouvert', jeu.ouvert);
    for (const k of pl.rds) elCase(k).classList.toggle('ferme', !!jeu.ferme[k]);
    choisi = null;
    if (duel) PT.versus.avance(bons); viser();
    proposer(0); $('annuler').disabled = !etat.coups.length || !!(duel && fini()); $('refaire').disabled = !!duel && $('annuler').disabled; $('indice').disabled = fini();
  }
  /* nombre de coups autorisés, et ce qu'il en reste ; pas de limite quand on essaie son propre niveau */
  const maxi = () => niv.par && etat.mode !== 'test' ? PT.objectifs(niv.par).max : Infinity, reste = () => maxi() - etat.coups.length;
  /* le chrono et le compteur de coups, chacun avec son objectif, et l'étoile qu'on aurait en finissant maintenant */
  const reussites = () => { const c = etat.coups.length, t = secondes(), o = niv.par && PT.objectifs(niv.par), dansC = !o || c <= o.coups, dansT = !o || t <= o.temps; return 1 | (dansC ? 2 : 0) | (dansT ? 4 : 0) | (o && c <= niv.par && dansT && !etat.aide ? 8 : 0); };
  function viser() {
    const o = !duel && niv.par && PT.objectifs(niv.par), met = (id, t, passe) => { const e = $(id); e.textContent = t ? 'but ' + t : ''; e.classList.toggle('passe', !!passe); };
    met('oCoups', o && o.coups, o && etat.coups.length > o.coups); met('oTemps', o && duree(o.temps), o && secondes() > o.temps);
    $('temps').textContent = duree(secondes()); $('coups').textContent = etat.coups.length; $('maxi').textContent = maxi() < Infinity ? `/${maxi()}` : ''; $('coups').classList.toggle('presque', reste() <= 10);
    const b = $('enjeu'), m = o ? matiere(reussites()) : 0; b.hidden = !o; if (b.dataset.m !== String(m)) { b.dataset.m = m; b.innerHTML = PT.astre(m); b.setAttribute('aria-label', `Étoile ${m ? deNom(m) : ''} en jeu : voir les quatre étoiles`); }
  }
  /* ce qu'il faut faire pour chaque étoile de ce niveau */
  const conditions = () => { const o = PT.objectifs(niv.par), t = duree(o.temps); return ['', 'Finis le niveau.', `${o.coups} coups au plus, ou ${t} au plus.`, `${o.coups} coups au plus, et ${t} au plus.`, `${niv.par} coups au plus, ${t} au plus, sans indice.`]; };
  function paliers() { const c = conditions(); $('lPaliers').innerHTML = [4, 3, 2, 1].map(m => `<li>${PT.astre(m)}<div><h3>${NOM(m)[0].toUpperCase() + NOM(m).slice(1)}</h3>${c[m]}</div></li>`).join(''); $('paliers').showModal(); }
  /* le chrono : il part dès que le niveau s'affiche et s'arrête dans les menus, les fenêtres et quand la page est cachée. En versus, il ne s'arrête jamais. */
  let tic = performance.now();
  setInterval(() => {
    const t = performance.now(), passe = Math.min(1000, t - tic); tic = t;
    if (duel) { if (ecran === 'partie' && !etat.gagne) { etat.temps = Date.now() - duel.debut; viser(); } return; }
    if (ecran !== 'partie' || !etat.parti || etat.gagne || document.hidden || document.querySelector('dialog[open]:not(#modele)')) return;
    const avant = secondes(); etat.temps += passe; if (secondes() !== avant) viser();
  }, 200);
  addEventListener('pagehide', () => garder()); document.addEventListener('visibilitychange', () => { if (document.hidden) garder(); });
  function offrir(e, oui) {
    e.classList.toggle('offert', oui); if (e.dataset.p) return;
    if (oui) { e.setAttribute('tabindex', 0); e.setAttribute('role', 'button'); e.setAttribute('aria-label', 'Aller sur cette case'); } else ['tabindex', 'role', 'aria-label'].forEach(a => e.removeAttribute(a));
  }
  const cibleDe = d => d.echange ? elPion(jeu.pos[d.vers]) : elCase(d.vers);
  const dire = t => { $('message').textContent = t; };

  /* ---------- partie ---------- */
  function remettre(coups) {
    jeu = PT.debut(niv); etat.coups = []; etat.gagne = false;
    for (const [a, b] of coups) { if (!PT.appliquer(niv.plateau, jeu, a, b)) break; etat.coups.push([a, b]); }
  }
  function jouer(de, vers) {
    if (fini()) return;
    const p = jeu.pos[de], q = jeu.pos[vers], d = cases(de).find(x => x.vers === vers), ouvert = jeu.ouvert; calcul++;
    if (!PT.appliquer(niv.plateau, jeu, de, vers)) return rafraichir();
    suite = suite && suite.length && suite[0][0] === de && suite[0][1] === vers ? suite.slice(1) : null;
    etat.coups.push([de, vers]); etat.parti = true; garder(); rafraichir();
    const r = d.lien in jeu.ponts ? jeu.ponts[d.lien] : null, verrous = aLien(niv, 'verrou');
    dire(q ? `Échange fait avec : ${PT.NOMS[q].toLowerCase()}.` : verrous && jeu.ouvert && !ouvert ? 'Clic ! Les cadenas sont ouverts.' : r === 0 ? 'Dernière planche tombée : le pont est coupé.' : r ? `Une planche est tombée : encore ${r} passage${r > 1 ? 's' : ''}.` : p === 'blanc' && !jeu.blanc ? 'Le jeton blanc ne peut plus bouger.' : niv.plateau.rds.includes(de) ? 'Cette RDS est maintenant fermée.' : '');
    if (r !== null) bruit(130, .16, .12); bruit(niv.but[vers] === p ? 587 : 294, .12, .09);
    if (fini()) return gagner();
    if (!duel && reste() === 0) return plein();             // prévenu une seule fois, sans être bloqué
    if (!Object.keys(jeu.pos).some(k => cases(k).length)) dire('Plus aucun coup possible : annule ou recommence.');
    else if ([20, 10, 5].includes(reste())) dire(`Plus que ${reste()} coups avant le maximum.`);
  }
  function plein() { rafraichir(); dire(''); $('tplein').textContent = `${maxi()} coups joués`; if (!$('plein').open) $('plein').showModal(); }
  function gagner() {
    if (duel) { etat.temps = Date.now() - duel.debut; etat.gagne = true; rafraichir(); $('plateau').classList.add('fini'); [294, 440, 587, 880].forEach((f, i) => bruit(f, .6, .1, i * .13)); return PT.versus.fini(etat.temps); }
    const c = etat.coups.length, t = secondes(), o = niv.par && PT.objectifs(niv.par), gagnees = reussites(), cle = cleNiveau(), avant = cle && etat.records[cle], mieux = (a, b) => a === null || a === undefined ? b : Math.min(a, b), nouveau = etat.mode === 'modele' && etat.i === 9 && !avant;
    if (cle) etat.records[cle] = [mieux(avant && avant[0], c), mieux(avant && avant[1], t), gagnees | (avant ? avant[2] : 0)];
    etat.gagne = true; garder(); $('plateau').classList.add('fini'); [294, 440, 587, 880].forEach((f, i) => bruit(f, .6, .1, i * .13));
    if (essai) essai.reussi(etat.coups.slice());
    const m = matiere(gagnees), tenu = b => gagnees & b ? 'oui' : 'non', cond = o && conditions();
    $('tg').textContent = `Étoile ${deNom(m)}`; $('trio').innerHTML = PT.astre(m).replace('class="astre"', `class="astre grande g${m}"`);
    $('mesures').innerHTML = [[4, 'Temps', duree(t), o && duree(o.temps)], [2, 'Coups', c, o && o.coups]].map(([b, x, y, z]) => `<li class="${tenu(b)}"><span>${x}</span><b>${y}</b><small>${z ? `but ${z}` : ''}</small></li>`).join('');
    const bat = [avant && avant[0] !== null && c < avant[0] && 'de coups', avant && avant[1] !== null && t < avant[1] && 'de temps'].filter(Boolean);
    $('bilan').textContent = bat.length ? `Nouveau record ${bat.join(' et ')} !` : m === 4 ? 'Parfait : aucune solution plus courte n\'est connue.' : cond ? `Pour l'étoile ${deNom(m + 1)} : ${cond[m + 1][0].toLowerCase() + cond[m + 1].slice(1)}` : '';
    $('cadeau').hidden = !nouveau; $('cadeau').textContent = etat.m < 4 ? `Modèle ${etat.m + 2} débloqué : ${(PT.MODELES[etat.m + 1] || {}).titre || ''}` : 'Mode infini débloqué !';
    $('suivant').textContent = { modele: etat.i < 9 ? 'Niveau suivant' : etat.m < 4 ? 'Passer au modèle ' + (etat.m + 2) : 'Entrer dans l\'infini', infini: 'Épreuve suivante', test: 'Retour à l\'atelier' }[etat.mode] || 'Retour au menu';
    $('sortir').hidden = !['modele', 'infini'].includes(etat.mode);
    const ici = niv; setTimeout(() => { if (ici === niv && ecran === 'partie' && fini() && !$('gagne').open) $('gagne').showModal(); }, 1100);
  }
  function obtenir() {
    if (duel) return { ...duel.niv, solution: [], par: 0 };
    if (etat.mode === 'infini') return PT.epreuve(etat.n);
    if (etat.mode === 'jour') return PT.lirePret(PT.JOURS[((numeroJour(etat.jour) % PT.JOURS.length) + PT.JOURS.length) % PT.JOURS.length]);
    if (etat.mode === 'code') { const q = PT.decoder(etat.code.code); return q && { ...q, solution: PT.verifier(q, PT.lireCoups(etat.code.sol || '')), par: 0 }; }
    if (etat.mode === 'test') return essai && { ...essai.niv, solution: essai.solution || [], par: (essai.solution || []).length };
    return PT.niveau(etat.m, etat.i);
  }
  function charger(coups = [], temps = 0) {
    calcul++; suite = null; tenace = ''; if (etat.mode !== 'test') essai = null;
    niv = obtenir(); if (!niv) { etat.mode = 'modele'; etat.code = null; niv = obtenir(); coups = []; temps = 0; }
    if (niv.solution.length) niv.par = niv.solution.length;
    niv = { ...niv }; forme = null; route = new Map(); baliser(PT.debut(niv), niv.solution);
    const M = PT.MODELES[etat.m];
    [$('t1').textContent, $('t2').textContent] = { modele: [M.titre, `${M.nom}, niveau ${etat.i + 1}${etat.i === 9 ? ', monstre' : ''}`], infini: [`Épreuve ${etat.n}`, niv.nom], jour: ['Défi du jour', etat.jour.split('-').reverse().join('/')], code: [niv.nom || 'Niveau reçu', etat.code && etat.code.id.length < 14 ? etat.code.id : 'Code complet'], test: [niv.nom || 'Mon niveau', 'Essai'], versus: ['Versus', duel && duel.titre] }[etat.mode];
    remettre(coups); etat.temps = temps; etat.parti = true; if (!temps && !etat.coups.length) etat.aide = false; $('indice').textContent = duel ? 'Abandonner' : 'Indice'; $('rivaux').hidden = !duel; garder(); aller('partie'); dessiner(); rafraichir(); dire(''); if (duel) return; tutoriel();
    if (!niv.solution.length) { const ici = niv; chercher(PT.debut(niv), c => { if (ici !== niv || !c) return; baliser(PT.debut(niv), c); if (!niv.par || c.length < niv.par) { niv.par = c.length; viser(); } }, true); }
  }

  /* ---------- solveur en tâche de fond ---------- */
  function chercher(depart, fin, libre, essais, limite = Infinity, muet = false) {
    const moi = libre ? null : ++calcul, ici = niv, recherche = PT.trouver(niv.plateau, JSON.parse(JSON.stringify(depart)), niv.but, essais, limite); let lent = false;
    const pas = () => {
      if (ici !== niv || (moi !== null && moi !== calcul)) return;
      const t = performance.now(); let r;
      do r = recherche.next(); while (!r.done && performance.now() - t < 14);
      if (r.done) return fin(r.value.coups, r.value.sur);
      if (!libre && !muet && !lent && r.value && r.value[2]) { lent = true; dire('Je cherche un chemin plus long…'); }
      setTimeout(pas);
    };
    setTimeout(pas);
  }
  const baliser = (depart, c) => { const j = JSON.parse(JSON.stringify(depart)); c.forEach((m, i) => { const k = PT.empreinte(j), r = route.get(k); if (!r || r.length > c.length - i) route.set(k, c.slice(i)); PT.appliquer(niv.plateau, j, ...m); }); };
  /* combien de coups annuler pour retrouver une position dont on connaît la solution */
  function reculer() { const j = PT.debut(niv); let bon = 0; etat.coups.forEach((m, i) => { PT.appliquer(niv.plateau, j, ...m); const r = route.get(PT.empreinte(j)); if (r && i + 1 + r.length <= maxi()) bon = i + 1; }); return etat.coups.length - bon; }
  /* Le plus petit retour en arrière qui laisse assez de coups pour finir. Si annuler k coups suffit, en annuler plus suffit aussi : on coupe en deux à chaque essai. */
  function remonter(fin) {
    const total = etat.coups.length, place = maxi() - total; let bas = Math.max(1, 1 - place), haut = reculer();
    const pas = () => {
      if (haut <= bas) { chasse = 0; return fin(haut); }
      const k = bas + haut >> 1, j = PT.debut(niv); etat.coups.slice(0, total - k).forEach(m => PT.appliquer(niv.plateau, j, ...m));
      chercher(j, c => { if (c) { baliser(j, c); haut = k; } else bas = k + 1; pas(); }, false, [[2.5, 40000], [0, 40000, 500]], place + k, true); chasse = calcul;
    };
    pas();
  }
  /* le bouton Annuler propose de revenir d'un coup là où c'est encore faisable */
  function proposer(n) { recul = n > 1 ? n : 0; $('annuler').textContent = recul ? `Annuler ${recul}` : 'Annuler'; $('annuler').classList.toggle('or', !!recul); $('indice').classList.toggle('or', !recul && !duel); }
  /* L'indice regarde aussi loin que le maximum de coups à partir d'ici, même au-delà de ce qu'il reste : trouvé, trouvé mais trop loin, ou pas trouvé. */
  function indice() {
    if (!(suite && suite.length)) suite = route.get(PT.empreinte(jeu)) || null;
    const ici = PT.empreinte(jeu); if (ici === tenace) tenace = '*';       // deuxième appui après « trop loin » : on montre quand même
    let loin = null; if (tenace !== '*' && suite && suite.length > reste()) { loin = suite; suite = null; }
    if (suite && suite.length) {
      const [a, b] = suite[0], p = jeu.pos[a], g = elPion(p);
      if (g.classList.contains('aide')) return jouer(a, b);
      etat.temps += PT.INDICE * 1000; etat.parti = etat.aide = true; garder(); rafraichir(); g.classList.add('aide'); choisi = a; offrir(cibleDe({ vers: b, echange: !!jeu.pos[b] }), true);
      return dire((jeu.pos[b] ? 'Échange ces deux jetons.' : `${PT.NOMS[p]} : va vers la case qui clignote.`) + ` (+${PT.INDICE}\u00a0s)`);
    }
    if (chasse && chasse === calcul) return;       // déjà en train de chercher
    const encore = ici === seche, essais = encore ? PT.ESSAIS_LONGS : PT.ESSAIS; seche = ''; dire('Je cherche…');
    const bilan = (c, sur) => {
      chasse = 0;
      if (c && c.length) { baliser(jeu, c); suite = c; return indice(); }
      if (!sur && !encore) seche = ici; if (!etat.coups.length) return conclure(0, sur); dire(loin ? 'Trouvé, mais trop loin. Je cherche où revenir…' : 'Pas trouvé. Je cherche où revenir…'); remonter(n => conclure(n, sur));
    };
    const conclure = (n, sur) => {
      const annule = `annule ${n} coup${n > 1 ? 's' : ''}`; proposer(n);
      if (loin) { tenace = ici; suite = loin; dire(`Trouvé, mais trop loin : ${loin.length} coups, ${reste() > 0 ? `il t'en reste ${reste()}` : 'maximum dépassé'}. ${annule[0].toUpperCase() + annule.slice(1)}, ou retouche Indice pour continuer.`); }
      else if (sur) dire(n ? `Pas de solution d'ici${maxi() < Infinity ? `, même en ${maxi()} coups` : ''} : ${annule}.` : 'Ce niveau n\'a pas de solution.');
      else dire((encore ? 'Je n\'ai toujours pas trouvé.' : 'Pas trouvé. Retouche Indice pour chercher plus loin') + (encore ? (n ? ` Le plus sûr : ${annule}.` : '') : n ? `, ou ${annule}.` : '.'));
    };
    const serrer = () => { chercher(jeu, bilan, false, essais, reste()); chasse = calcul; };     // un chemin trop long est connu : en existe-t-il un qui tient dans ce qu'il reste ?
    const trop = c => { loin = c; baliser(jeu, c); if (reste() > 0) serrer(); else bilan(null, true); };
    if (loin) return trop(loin);
    chercher(jeu, (c, sur) => c && c.length > reste() && tenace !== '*' ? trop(c) : bilan(c, sur), false, essais, maxi()); chasse = calcul;
  }

  /* ---------- gestes ---------- */
  function toucher(p) {
    const k = ou(p), g = elPion(p); if (fini()) return;
    if (choisi && g.classList.contains('offert')) return jouer(choisi, k);
    const d = cases(k);
    if (choisi === k && !g.classList.contains('aide')) { rafraichir(); return dire(''); }
    if (d.length === 1 && !d[0].echange) return jouer(k, d[0].vers);
    rafraichir();
    if (!d.length) {
      g.getBoundingClientRect(); g.classList.add('non'); bruit(120, .1, .06);
      return dire(p === 'noir' ? 'Le jeton noir ne bouge que sur les traits rouges.' : p === 'blanc' && !jeu.blanc ? 'Le jeton blanc a déjà fait tous ses déplacements.' : 'Aucune case libre à côté de ce jeton.');
    }
    choisi = k; g.classList.add('choisi'); d.forEach(v => offrir(cibleDe(v), true)); dire(d.some(v => v.echange) ? 'Choisis une case, ou l\'animal avec qui échanger.' : 'Choisis la case où aller.');
  }
  let geste = null; const plateau = $('plateau');
  const pointSvg = e => new DOMPoint(e.clientX, e.clientY).matrixTransform(plateau.getScreenCTM().inverse());
  plateau.addEventListener('pointerdown', e => {
    const g = e.target.closest('.pion'), r = e.target.closest('.case.offert');
    if (r && choisi) return jouer(choisi, r.dataset.r);
    if (!g || e.button || geste) return;
    const k = ou(g.dataset.p);
    geste = { g, k, p: g.dataset.p, o: pointSvg(e), id: e.pointerId, d: fini() ? [] : cases(k), v: null, t: 0 };
    try { g.setPointerCapture(e.pointerId); } catch { }
  });
  plateau.addEventListener('pointermove', e => {
    if (!geste || e.pointerId !== geste.id) return;
    const q = pointSvg(e), dx = q.x - geste.o.x, dy = q.y - geste.o.y;
    if (Math.hypot(dx, dy) < 7 && !geste.bouge) return;
    geste.bouge = true;
    const [x, y] = niv.plateau.ronds[geste.k].map(v => v * U); let m = null;
    for (const { vers } of geste.d) {
      const [a, b] = niv.plateau.ronds[vers].map(n => n * U), L = Math.hypot(a - x, b - y), pr = (dx * (a - x) + dy * (b - y)) / L;
      if (!m || pr > m.pr) m = { vers, pr, t: Math.max(0, Math.min(1, pr / L)), a, b };
    }
    if (!m) return;
    geste.v = m.vers; geste.t = m.t; geste.g.classList.add('tire');
    geste.g.style.transform = `translate(${x + (m.a - x) * m.t}px,${y + (m.b - y) * m.t}px)`;
  });
  const lacher = (e, annule) => {
    if (!geste || e.pointerId !== geste.id) return;
    const q = geste; geste = null; q.g.classList.remove('tire');
    if (annule) return rafraichir();
    if (!q.bouge) return toucher(q.p);
    if (q.v && q.t > (jeu.pos[q.v] ? .55 : .3)) return jouer(q.k, q.v);
    q.d.length ? rafraichir() : toucher(q.p);
  };
  plateau.addEventListener('pointerup', e => lacher(e)); plateau.addEventListener('pointercancel', e => lacher(e, true));
  plateau.addEventListener('keydown', e => {
    const g = e.target.closest('.pion'), r = e.target.closest('.case.offert');
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (r) { const p = jeu.pos[choisi]; jouer(choisi, r.dataset.r); elPion(p).focus(); } else if (g) toucher(g.dataset.p); }
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (dir && g) {
      e.preventDefault(); if (fini()) return;
      const k = ou(g.dataset.p), [x, y] = niv.plateau.ronds[k]; let m = null;
      for (const { vers, echange } of cases(k)) { if (echange) continue; const [a, b] = niv.plateau.ronds[vers], c = ((a - x) * dir[0] + (b - y) * dir[1]) / Math.hypot(a - x, b - y); if (c > .4 && (!m || c > m[1])) m = [vers, c]; }
      if (m) jouer(k, m[0]);
    }
  });

  /* ---------- boutons ---------- */
  const revenir = c => { calcul++; suite = null; tenace = ''; remettre(c); plateau.classList.remove('fini'); garder(); rafraichir(); dire(''); };
  const annuler = () => { const n = recul; if (etat.coups.length) revenir(etat.coups.slice(0, -(n || 1))); if (n) dire('D\'ici, c\'est faisable.'); }, refaire = () => { if (!duel) { etat.temps = 0; etat.aide = false; } revenir([]); };
  const lancer = (mode, plus = {}) => { Object.assign(etat, plus, { mode }); charger(); };
  const sortir = () => { if (duel) return PT.versus.abandonner(); if (etat.mode === 'test') { aller('atelier'); PT.atelier.revenir(); } else aller('accueil'); };
  $('cible').onclick = () => $('modele').showModal(); $('annuler').onclick = annuler; $('refaire').onclick = refaire; $('indice').onclick = () => duel ? PT.versus.abandonner() : indice(); $('enjeu').onclick = paliers;
  $('chemin').onclick = e => { const a = e.target.closest('[data-modele]'), b = e.target.closest('[data-i]'); if (b) return lancer('modele', { m: +b.dataset.m, i: +b.dataset.i }); if (a) { deplie = +a.dataset.modele; accueil(); document.querySelector(`[data-modele="${deplie}"]`).focus({ preventScroll: true }); } };
  $('continuer').onclick = () => { const { coups, temps, ...q } = reprise(); Object.assign(etat, q); charger(coups, temps); };
  $('modes').onclick = e => { const b = e.target.closest('[data-mode]'); if (!b) return; ({ infini: () => lancer('infini'), jour: () => lancer('jour', { jour: aujourdhui() }), atelier: () => { aller('atelier'); PT.atelier.ouvrir(); }, code: () => PT.atelier.codes() })[b.dataset.mode](); };
  $('suivant').onclick = () => { $('gagne').close(); if (etat.mode === 'infini') return lancer('infini', { n: etat.n + 1 }); if (etat.mode !== 'modele') return sortir(); if (etat.i < 9) return lancer('modele', { i: etat.i + 1 }); etat.m < 4 ? lancer('modele', { m: etat.m + 1, i: 0 }) : lancer('infini'); };
  $('pAnnuler').onclick = () => { $('plein').close(); revenir(etat.coups.slice(0, -10)); }; $('pRefaire').onclick = () => { $('plein').close(); refaire(); }; $('pContinuer').onclick = () => $('plein').close();
  $('encore').onclick = () => { $('gagne').close(); refaire(); }; $('sortir').onclick = $('gFermer').onclick = () => { $('gagne').close(); sortir(); };
  $('jouer').onclick = () => $('regles').close();
  const majOptions = () => { $('oMusique').setAttribute('aria-checked', etat.musique); $('oSon').setAttribute('aria-checked', etat.son); };
  $('oMusique').onclick = () => { etat.musique = !etat.musique; PT.musique(etat.musique); majOptions(); garder(); };
  $('oSon').onclick = () => { etat.son = !etat.son; majOptions(); garder(); bruit(440); };
  document.addEventListener('click', e => {
    const o = e.target.closest('[data-ouvre]'), f = e.target.closest('[data-ferme]');
    if (o) o.dataset.ouvre === 'regles' ? regles(REGLES, 'Les règles', '') : (majOptions(), $('options').showModal());
    if (f) f.closest('dialog').close();
    if (e.target.closest('[data-retour]')) ecran === 'partie' ? sortir() : aller('accueil');
  });
  /* pour les créateurs : cinq touches sur le titre ouvrent ou referment tous les niveaux */
  let touches = [];
  document.querySelector('h1').onclick = () => { const t = Date.now(); touches = touches.filter(x => t - x < 2500).concat(t); if (touches.length < 5) return; touches = []; etat.tout = !etat.tout; garder(); accueil(); $('t1').textContent = ''; bruit(etat.tout ? 587 : 220, .3); };
  addEventListener('keydown', e => {
    if (ecran !== 'partie' || document.querySelector('dialog[open]') || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === 'z' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); annuler(); }
    else if (e.ctrlKey || e.metaKey) return;
    else if (k === 'u') annuler(); else if (k === 'r') refaire(); else if (k === 'i' && !duel && !$('indice').disabled) indice(); else if (k === 'escape') sortir();
  });
  /* le navigateur n'autorise le son qu'après un premier geste */
  const premier = () => { if (etat.musique) PT.musique(true); removeEventListener('pointerdown', premier, true); removeEventListener('keydown', premier, true); };
  addEventListener('pointerdown', premier, true); addEventListener('keydown', premier, true);

  /* ce que l'atelier utilise */
  PT.jeu = {
    get etat() { return etat; }, garder, aller, coche,
    /* ce que le compte utilise : remplacer toute la sauvegarde, ou repartir de zéro (null) */
    get ecran() { return ecran; },
    get garde() { return aGarder(); },
    adopter: s => { const la = duel && part(); etat = { ...NEUF(), son: etat.son, musique: etat.musique }; adopter(s); if (la) { solo = part(); Object.assign(etat, la); } garder(); if (ecran === 'accueil') aller('accueil'); },
    /* ce que le versus utilise : jouer un niveau contre la montre, revenir à l'accueil, rappeler les règles spéciales */
    versus: (q, titre) => { if (!solo) solo = part(); duel = { niv: q, titre, debut: Date.now() }; etat.mode = 'versus'; charger(); },
    finVersus: () => { if (solo) Object.assign(etat, solo); duel = solo = null; niv = null; aller('accueil'); },
    rappels: q => REGLES.slice(3).filter(r => r[4](q)).map(r => `<li>${vue(r[3])}<div><h3>${r[1]}</h3>${r[2].split(/(?<=[.]) /).slice(...(r[0] === 'echange' ? [1] : [0, 1])).join(' ').replace('En plus, une', 'Une')}</div></li>`).join(''), bruit, dire,
    tester: (q, solution, reussi) => { essai = { niv: q, solution, reussi }; etat.mode = 'test'; charger(); },
    recu: (code, id, sol) => lancer('code', { code: { code, id, sol } })
  };

  /* ---------- démarrage : on reprend les réglages, les étoiles et la partie en cours ---------- */
  /* reprend une sauvegarde, quelle que soit sa version, et répare ce qui cloche */
  const adopter = s => {
    if (s && s.records && typeof s.records === 'object') {
      if ((s.v || 1) < 2) { if (s.m === 3) { s.m = 0; s.i = 0; s.coups = []; } s.n = 1; for (const k in s.records) if (k.startsWith('inf-')) delete s.records[k]; }   // première version : l'infini a changé
      if (s.v !== 3) {   // avant le chrono : un record valait [coups, étoiles]. Les niveaux refaits gardent l'étoile « fini », les autres aussi celle des coups.
        s.coups = []; s.temps = 0; s.gagne = false;
        for (const k in s.records) { const [m, i] = k.split('-').map(Number), c = s.records[k][0], pareil = m === 1 && ![8, 9].includes(i); s.records[k] = [pareil ? c : null, null, pareil && c <= PT.objectifs(PT.niveau(0, i - 1).solution.length).coups ? 3 : 1]; }
      }
      etat = { ...etat, ...s, v: 3 };
    }
    const borne = (v, a, b) => Math.min(b, Math.max(a, v | 0));
    etat.m = borne(etat.m, 0, 4); etat.i = borne(etat.i, 0, 9); etat.n = Math.max(1, etat.n | 0); etat.temps = Math.max(0, +etat.temps || 0);
    for (const k of ['vus', 'coups', 'miens']) if (!Array.isArray(etat[k])) etat[k] = [];
    if (!['modele', 'infini', 'jour', 'code'].includes(etat.mode) || (etat.mode === 'code' && !etat.code)) { etat.mode = 'modele'; etat.coups = []; }
    for (const k in etat.records) { const r = etat.records[k], bon = x => x === null || (Number.isFinite(x) && x >= 0); if (!Array.isArray(r) || r.length !== 3 || !bon(r[0]) || !bon(r[1]) || !(r[2] >= 1 && r[2] <= 15)) delete etat.records[k]; }
  };
  const demarrer = d => {
    let s = d && d.records ? d : null;
    if (!s) try { s = JSON.parse(localStorage.getItem(CLE)); } catch { }
    adopter(s); majOptions(); aller('accueil');
    PT.atelier.demarrer();
  };
  addEventListener('DOMContentLoaded', () => {
    const h = window.claude && window.claude.hot;
    if (h && h.snapshot) h.snapshot(() => etat);
    if (h && h.ready) h.ready(demarrer); else demarrer(h && h.data);
  });
}
