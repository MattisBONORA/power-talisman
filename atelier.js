/* Power Talisman — atelier : dessiner un niveau, le vérifier, le publier avec un code, et jouer ceux des autres. */
{
  const $ = id => document.getElementById(id), { U, R } = PT, PAS = 2.4, COLS = 7, LIGNES = 8, AXE = PAS * (COLS - 1) / 2, MILIEU = PAS * (LIGNES - 1) / 2, ECART = 3.6, ECART_PONT = 4.6, MAX = 24, SECONDES = 8;      // SECONDES : combien de temps on voit un modèle caché
  const ETAPES = ['Cases', 'Traits', 'Jetons', 'Départ', 'Publier'];
  const TITRES = ['Place les cases de ton plateau', 'Relie les cases entre elles', 'Compose le modèle à retrouver', 'Mélange pour créer le départ', 'Donne un nom et publie'];
  const neuf = () => ({ nom: '', ronds: {}, types: {}, liens: [], roues: {}, volume: false, memoire: 0, but: {}, depart: null, solution: null, sym: true, etape: 0 });
  let b = neuf(), pile = [], outil = ['case', '-', 'dragon'], choix = null, travail = 0, aVenir = null, vue3 = null;   // choix : case touchée en premier

  const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), dire = t => { $('aMessage').textContent = t; };
  const garder = () => { PT.jeu.etat.brouillon = b; PT.jeu.garder(); };
  const photo = () => { pile.push(JSON.stringify(b)); if (pile.length > 80) pile.shift(); };
  const special = k => b.types[k] === 'rds' || b.types[k] === 'monstre';
  const reflet = k => { if (b.volume) return; const [x, y] = b.ronds[k]; return Object.keys(b.ronds).find(q => Math.abs(b.ronds[q][0] - (2 * AXE - x)) < .15 && Math.abs(b.ronds[q][1] - y) < .15); };
  const plateau = () => {
    const de = t => Object.keys(b.ronds).filter(k => b.types[k] === t), pl = { ronds: b.ronds, liens: b.liens, rds: de('rds'), monstre: de('monstre')[0], cle: de('cle')[0] }, glace = de('glace'), leviers = de('levier');
    if (b.volume) pl.volume = true; if (glace.length) { pl.glace = glace; pl.suite = PT.aligner(pl); } if (leviers.length) pl.leviers = leviers; if (Object.keys(b.roues).length) pl.roues = b.roues; return pl;
  };
  const niveau = () => JSON.parse(JSON.stringify({ nom: b.nom, memoire: b.memoire || undefined, plateau: plateau(), but: b.but, depart: b.depart || b.but }));
  const perime = () => { b.depart = b.solution = null; travail++; };   // le plateau a changé : le départ est à refaire

  /* ---------- modifications ---------- */
  function ajouterCase(x, y, type) {
    if (Object.keys(b.ronds).length >= MAX) return `${MAX} cases au maximum.`;
    if (Object.values(b.ronds).some(q => dist(q, [x, y]) < ECART)) return 'Trop près d\'une autre case.';
    if (b.liens.some(s => surTrait([x, y], s))) return 'Un trait passe déjà ici.';
    if (dansRoue([x, y])) return 'Cette place est à l\'intérieur d\'une roue.';
    let n = 0; while ('N' + n in b.ronds) n++; const k = 'N' + n; b.ronds[k] = [+x.toFixed(1), +y.toFixed(1)]; typer(k, type);
  }
  /* une roue : un anneau de 4 ou 6 cases posé d'un coup, toujours en entier sur le plateau */
  const centre = t => [0, 1].map(i => t.reduce((s, k) => s + b.ronds[k][i], 0) / t.length), roueDe = k => Object.keys(b.roues).find(g => b.roues[g].includes(k));
  const dansRoue = (q, marge = 1) => Object.values(b.roues).some(t => { const c = centre(t); return dist(q, c) < dist(b.ronds[t[0]], c) + marge; });
  const coince = (v, a, z) => Math.min(z, Math.max(a, v));
  function ajouterRoue(x, y, n) {
    const r = n === 4 ? 2.4 * Math.SQRT2 : 4.7, a0 = n === 4 ? 45 : 0, lx = n === 4 ? 2.4 : 4.07, ly = n === 4 ? 2.4 : 4.7; if (b.sym && Math.abs(x - AXE) < lx + 1.8) x = AXE;
    const cx = coince(x, lx, 2 * AXE - lx), cy = coince(y, ly, 2 * MILIEU - ly), p = [...Array(n).keys()].map(k => { const a = (a0 + k * 360 / n) * Math.PI / 180; return [cx + r * Math.sin(a), cy - r * Math.cos(a)].map(v => +v.toFixed(1)); });
    if (Object.keys(b.roues).length >= 4) return 'Quatre roues au maximum.'; if (Object.keys(b.ronds).length + n > MAX) return `${MAX} cases au maximum.`;
    if (Object.values(b.ronds).some(q => dist(q, [cx, cy]) < r + 1 || p.some(z => dist(q, z) < ECART)) || b.liens.some(s => !PT.lireLien(s).portail && ecartAuTrait([cx, cy], s) < r + 1.5) || Object.values(b.roues).some(t => dist(centre(t), [cx, cy]) < r + dist(b.ronds[t[0]], centre(t)) + 1)) return 'Pas assez de place pour une roue ici.';
    const noms = p.map(q => { let i = 0; while ('N' + i in b.ronds) i++; b.ronds['N' + i] = q; return 'N' + i; }); b.roues['G' + (Object.keys(b.roues).length + 1)] = noms;
  }
  const ecartAuTrait = (q, s) => { const l = PT.lireLien(s); return ecart(q, b.ronds[l.a], b.ronds[l.b]); }, ecart = (q, u, v) => { const L = dist(u, v) || 1, t = coince(((q[0] - u[0]) * (v[0] - u[0]) + (q[1] - u[1]) * (v[1] - u[1])) / L / L, 0, 1); return dist(q, [u[0] + t * (v[0] - u[0]), u[1] + t * (v[1] - u[1])]); };
  function surTrait(q, s, exc = []) { const l = PT.lireLien(s); if (l.portail || exc.includes(l.a) || exc.includes(l.b)) return false; return passe(q, b.ronds[l.a], b.ronds[l.b]); }
  const passe = (q, u, v) => { const L = dist(u, v), t = ((q[0] - u[0]) * (v[0] - u[0]) + (q[1] - u[1]) * (v[1] - u[1])) / L / L; return t > 0 && t < 1 && dist(q, [u[0] + t * (v[0] - u[0]), u[1] + t * (v[1] - u[1])]) < 1.9; };
  function typer(k, type) {
    if (type === 'monstre' || type === 'cle') for (const q in b.types) if (b.types[q] === type) delete b.types[q];
    if (type === 'case') delete b.types[k]; else b.types[k] = type;
    if (special(k)) delete b.but[k];
  }
  function retirerCase(k) {
    const g = roueDe(k); if (g) { const t = b.roues[g]; delete b.roues[g]; b.roues = Object.fromEntries(Object.values(b.roues).map((x, i) => ['G' + (i + 1), x])); return t.forEach(retirerCase); }      // une roue part en entier
    delete b.ronds[k]; delete b.types[k]; delete b.but[k]; b.liens = b.liens.filter(s => { const l = PT.lireLien(s); return l.a !== k && l.b !== k; });
  }
  const trouver = (x, y) => b.liens.findIndex(s => { const l = PT.lireLien(s); return (l.a === x && l.b === y) || (l.a === y && l.b === x); });
  function relier(x, y, t) {                       // crée le trait, ou change sa sorte
    const i = trouver(x, y), s = t === '!' ? `${x}-${y}!` : x + t + y;
    if (t === 'x') { if (i >= 0) b.liens.splice(i, 1); return; }
    const p = b.ronds[x], q = b.ronds[y];
    if (roueDe(x) && roueDe(x) === roueDe(y)) return 'Ces deux cases sont déjà sur la même roue.';
    if (t === '@') {                               // un portail relie deux cases à distance : rien ne peut le gêner
      const autres = b.liens.filter((l, j) => j !== i && l.includes('@')).map(PT.lireLien); if (special(x) || special(y)) return 'Pas de portail sur cette case.';
      if (autres.some(l => [l.a, l.b].some(k => k === x || k === y))) return 'Une case ne peut avoir qu\'un portail.'; if (autres.length >= 4) return 'Quatre paires de portails au maximum.';
      if (i < 0 && b.liens.length >= 60) return '60 traits au maximum.'; i < 0 ? b.liens.push(s) : b.liens[i] = s; return;
    }
    if (t === '~' && dist(p, q) < ECART_PONT) return 'Trop court pour un pont : écarte les deux cases.';
    if ('|/'.includes(t) && dist(p, q) < ECART_PONT) return 'Trop court pour une porte : écarte les deux cases.';
    if (!b.volume && Object.values(b.roues).some(c => ecart(centre(c), p, q) < dist(b.ronds[c[0]], centre(c)) - .3)) return 'Ce trait couperait une roue.';
    if (!b.volume && Object.keys(b.ronds).some(k => k !== x && k !== y && passe(b.ronds[k], p, q))) return 'Une case est sur le chemin.';
    if (i < 0 && b.liens.length >= 60) return '60 traits au maximum.';
    i < 0 ? b.liens.push(s) : b.liens[i] = s;
  }
  function avecReflet(x, y, t) {
    const e = relier(x, y, t), a = b.sym && reflet(x), c = b.sym && reflet(y);
    if (!e && a && c && a !== c && !((a === x && c === y) || (a === y && c === x))) relier(a, c, t);
    return e;
  }
  function voisines() {                            // relie chaque case à ses plus proches, sans croisement ni case traversée
    const ks = Object.keys(b.ronds), l = [], croise = (a, c, d, e) => { const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); return o(a, c, d) * o(a, c, e) < 0 && o(d, e, a) * o(d, e, c) < 0; };
    ks.forEach((x, i) => ks.slice(i + 1).forEach(y => { const d = dist(b.ronds[x], b.ronds[y]); if (d < 7.300) l.push([d, x, y]); }));
    for (const [, x, y] of l.sort((p, q) => p[0] - q[0])) {
      if (trouver(x, y) >= 0 || b.liens.some(s => { const m = PT.lireLien(s); return !m.portail && croise(b.ronds[x], b.ronds[y], b.ronds[m.a], b.ronds[m.b]); })) continue;
      relier(x, y, '-');
    }
  }
  function forme(i) {
    const { p, liens } = PT.tracer(PT.FORMES[i]), y = p.map(q => q[1]), dy = MILIEU - (Math.min(...y) + Math.max(...y)) / 2, garde = { nom: b.nom, sym: b.sym, etape: b.etape };
    b = { ...neuf(), ...garde }; vue3 = null; p.forEach((q, k) => b.ronds['N' + k] = [+(q[0] + AXE).toFixed(1), +(q[1] + dy).toFixed(1)]); b.liens = liens.map(([u, v]) => `N${u}-N${v}`);
  }
  function volume(i) { const v = PT.VOLUMES[i]; b = { ...neuf(), nom: b.nom, sym: b.sym, etape: b.etape, volume: true }; vue3 = null; v.p.forEach((q, k) => b.ronds['N' + k] = q.slice()); b.liens = v.liens.map(([x, y]) => `N${x}-N${y}`); }

  /* ---------- touches sur le plateau ---------- */
  function toucherCase(k) {
    const e = b.etape;
    if (e === 0) {
      photo(); const m = b.sym && reflet(k), t = outil[0], deja = b.types[k] || 'case';
      if (t === 'gomme') { const r = roueDe(k); retirerCase(k); if (m && m !== k && m in b.ronds && !!roueDe(m) === !!r) retirerCase(m); }
      else if (t.startsWith('roue')) { pile.pop(); return dire('Touche un point libre pour poser la roue.'); }
      else if (roueDe(k) && t !== 'case') { pile.pop(); return dire('Les cases d\'une roue restent simples.'); }
      else { const v = deja === t ? 'case' : t; typer(k, v); if (m && m !== k && v !== 'monstre' && v !== 'cle') typer(m, v); }
      perime(); return fin('');
    }
    if (e === 1) {
      if (!choix) { choix = k; dessiner(); return dire('Touche maintenant l\'autre case.'); }
      if (choix === k) { choix = null; dessiner(); return dire(''); }
      const x = choix; choix = null; return tracer(x, k);
    }
    if (e === 2) {
      if (special(k)) return dire('Pas de jeton ici : cette case doit rester libre au départ.');
      photo(); const p = outil[2], ici = b.but[k];
      if (p === 'gomme' || ici === p) delete b.but[k];
      else { for (const q in b.but) if (b.but[q] === p) delete b.but[q]; b.but[k] = p; const reste = PT.JETONS_CODE.filter(j => !Object.values(b.but).includes(j)); outil[2] = reste.find(j => PT.JETONS_CODE.indexOf(j) > PT.JETONS_CODE.indexOf(p)) || reste[0] || p; }
      perime(); return fin('');
    }
    if (e === 3) {
      if (special(k)) return dire('Cette case reste vide au départ.');
      if (!choix) { choix = k; dessiner(); return dire('Touche la case avec qui échanger.'); }
      const x = choix; choix = null; if (x === k) { dessiner(); return dire(''); }
      photo(); const d = b.depart || (b.depart = { ...b.but }), p = d[x], q = d[k]; delete d[x]; delete d[k]; if (q) d[x] = q; if (p) d[k] = p; b.solution = null;
      fin('Je vérifie que c\'est faisable…'); return verifier();
    }
  }
  function tracer(x, y, t = outil[1]) { photo(); const e = avecReflet(x, y, t); if (e) pile.pop(); else perime(); fin(e || ''); }
  function toucherTrait(i) {
    const l = PT.lireLien(b.liens[i]), t = outil[1]; if (b.etape !== 1) return; choix = null;
    if (l.porte && t === '/') { tracer(l.a, l.b, l.porte === 2 ? '|' : '/'); return dire(l.porte === 2 ? 'Porte ouverte au départ.' : 'Porte fermée au départ.'); }
    l.sens && t === '>' ? tracer(l.b, l.a) : tracer(l.a, l.b);
  }
  function toucherPoint(x, y) {
    if (b.etape !== 0) return; if (outil[0] === 'gomme') return dire('Touche une case pour l\'effacer.');
    photo(); const m = 2 * AXE - x;
    if (outil[0].startsWith('roue')) { const n = +outil[0].slice(4), e = ajouterRoue(x, y, n); if (e) { pile.pop(); return dire(e); } if (b.sym && Math.abs(m - x) > .1) ajouterRoue(m, y, n); perime(); return fin('La roue est posée. Relie ses cases au reste.'); }
    const e = ajouterCase(x, y, outil[0]); if (e) { pile.pop(); return dire(e); }
    if (b.sym && Math.abs(m - x) > .1 && !['monstre', 'cle'].includes(outil[0])) ajouterCase(m, y, outil[0]);
    perime(); fin('');
  }
  const fin = t => { garder(); dessiner(); outils(); dire(t); };

  /* ---------- vérification et mélange ---------- */
  const tranches = (moi, f) => { const pas = () => { if (moi !== travail) return; const t = performance.now(); let r; do r = f(); while (r === undefined && performance.now() - t < 14); if (r === undefined) setTimeout(pas); }; setTimeout(pas); };
  function verifier() {
    const moi = ++travail, niv = niveau(), recherche = PT.trouver(niv.plateau, PT.debut(niv), niv.but);
    if (PT.gagne(niv.depart, niv.but)) return dire('Le départ est identique au modèle : mélange les jetons.');
    tranches(moi, () => {
      const r = recherche.next(); if (!r.done) return; const c = r.value.coups;
      if (!c) { outils(); dire(!r.value.sur ? 'Je n\'ai pas trouvé de solution. Réussis-le toi-même avec « Essayer » pour pouvoir le publier.' : 'Impossible à finir : change le départ ou ajoute des traits.'); return true; }
      b.solution = c; garder(); outils(); dire(`Faisable en ${c.length} coups.`); return true;
    });
  }
  function melanger(vise, nom) {
    const pb = probleme(); if (pb) return dire(pb);
    photo(); const moi = ++travail, base = niveau(), libre = !!(base.plateau.glace || base.plateau.roues || base.plateau.leviers), fini = performance.now() + (vise > 30 ? 6000 : 3000); let mieux = null, k = Math.random() * 1e9 | 0, s = null, niv = null;
    dire('Je mélange…'); $('aOutils').querySelectorAll('[data-melange]').forEach(x => x.setAttribute('aria-pressed', x.dataset.melange === nom));
    tranches(moi, () => {
      if (performance.now() > fini || (mieux && Math.abs(mieux[1].length - vise) < 3)) {
        if (!mieux) { dire('Je n\'arrive pas à mélanger ce plateau : ajoute des traits ou libère une case.'); return true; }
        b.depart = Object.fromEntries(Object.entries(mieux[0]).filter(e => e[1])); b.solution = mieux[1]; fin(`Mélangé. Faisable en ${mieux[1].length} coups.`); return true;
      }
      if (!s) { const r = PT.hasard(k++), d = libre ? PT.brouiller(base.plateau, base.but, vise + r() * vise * 4 | 0, r) : PT.melanger(base.plateau, base.but, vise * 2 + r() * vise * 8 | 0, r); if (!d || PT.gagne(d, base.but)) return; niv = { ...base, depart: d }; s = base.plateau.roues ? PT.solveur(niv.plateau, PT.debut(niv), niv.but, 0, 30000, 500) : PT.solveur(niv.plateau, PT.debut(niv), niv.but, 3, 9000); }
      const c = s.avancer(300); if (c === undefined) return; s = null;
      if (c && c.length && (!mieux || Math.abs(c.length - vise) < Math.abs(mieux[1].length - vise))) mieux = [niv.depart, c];
    });
  }
  function probleme() {
    const ks = Object.keys(b.ronds), n = Object.keys(b.but).length;
    if (ks.length < 4) return 'Il faut au moins 4 cases.';
    if (!b.liens.length) return 'Relie d\'abord les cases (étape Traits).';
    const seule = ks.find(k => !roueDe(k) && !b.liens.some(s => { const l = PT.lireLien(s); return l.a === k || l.b === k; })); if (seule) return 'Une case n\'est reliée à rien.';
    if (n < 2 || !Object.values(b.but).some(PT.estAnimal)) return 'Place au moins 2 jetons, dont un animal (étape Jetons).';
    if (n >= ks.length) return 'Laisse au moins une case vide pour pouvoir bouger.';
    if (b.liens.some(s => s.includes('=')) && !b.types[plateau().cle]) return 'Il y a un cadenas mais pas de clé (étape Cases).';
    if (b.liens.some(s => /[|/]/.test(s)) && !Object.values(b.types).includes('levier')) return 'Il y a une porte mais pas de levier (étape Cases).';
  }

  /* ---------- dessin ---------- */
  function dessiner() {
    const pl = plateau(), e = b.etape, t = $('toile'), coins = { ronds: { ...b.ronds, a: [0, 0], z: [2 * AXE, 2 * MILIEU] } }, bo = PT.boite(e ? (Object.keys(b.ronds).length > 1 ? pl : coins) : b.volume ? pl : coins, R + (b.liens.some(s => s.includes('@')) ? 17 : 12));
    if (b.volume && !vue3) vue3 = PT.belleVue(pl); const lieux = PT.lieux(pl, vue3 || undefined), pos = e === 3 ? b.depart || b.but : b.but; let points = '';
    if (e === 0 && !b.volume) for (let i = 0; i < COLS; i++) for (let j = 0; j < LIGNES; j++) {
      const x = i * PAS, y = j * PAS; if (Object.values(b.ronds).some(q => dist(q, [x, y]) < ECART) || dansRoue([x, y])) continue;
      points += `<circle class="point" cx="${x * U}" cy="${y * U}" r="4.500"/><circle class="zone" data-x="${x.toFixed(1)}" data-y="${y.toFixed(1)}" cx="${x * U}" cy="${y * U}" r="23" tabindex="0" role="button" aria-label="Point libre, colonne ${i + 1}, ligne ${j + 1}"/>`;
    }
    const zones = e === 1 ? b.liens.map((s, i) => { const l = PT.lireLien(s), [x1, y1] = lieux[l.a], [x2, y2] = lieux[l.b], d = `M${x1} ${y1}L${x2} ${y2}`; return (l.portail ? `<path class="fil-portail" d="${d}" style="stroke:${PT.PORTAILS[b.liens.filter((q, j) => j < i && q.includes('@')).length % 4][0]}"/>` : '') + `<path d="${d}" data-l="${i}" fill="none" stroke="transparent" stroke-width="30" style="cursor:pointer"/>`; }) : [];
    t.setAttribute('viewBox', bo.join(' ')); t.style.touchAction = 'none';
    t.innerHTML = (e || b.volume ? PT.rosace(bo) : b.sym ? `<path d="M${AXE * U} ${bo[1] + 14}V${bo[1] + bo[3] - 14}" stroke="#dcb264" stroke-opacity=".3" stroke-width="1.500" stroke-dasharray="3 7" fill="none"/>` : '') + points + PT.dessinerRoues(pl, lieux).replace(/ tabindex="0" role="button" aria-label="[^"]*"/g, '');
    const cases = Object.keys(b.ronds).map((k, i) => { const [x, y, z] = lieux[k], p = pos[k], n = p ? PT.NOMS[p] : { rds: 'RDS', monstre: 'Case monstre', cle: 'Case clé', levier: 'Case à levier', glace: 'Case gelée' }[b.types[k]] || (roueDe(k) ? 'Case de roue' : 'Case vide');
        return [k, `<g class="case-a${choix === k ? ' choisi' : ''}" data-c="${k}" transform="translate(${x} ${y})${z === 1 ? '' : ` scale(${z})`}" tabindex="0" role="button" aria-label="${n}, case ${i + 1}">${PT.dessinerCase(pl, k, e >= 3 ? b.but[k] : '')}${p ? PT.jeton(p) : ''}${b.types[k] === 'cle' ? PT.insigneCle : ''}<circle class="appel" r="${R + 3}"/></g>`]; });
    if (b.volume) {                                 // en 3D, ce qui est devant passe par-dessus
      const l = cases.map(([k, h]) => [lieux[k][3], h]); b.liens.forEach((s, i) => { const m = PT.lireLien(s); l.push([Math.min(lieux[m.a][3], lieux[m.b][3]) - .01, PT.dessinerTraits({ ...pl, liens: [s] }, lieux).fond + (zones[i] || '')]); }); t.innerHTML += l.sort((x, y) => x[0] - y[0]).map(x => x[1]).join('');
    } else { const { fond, dessus } = PT.dessinerTraits(pl, lieux); t.innerHTML += fond + zones.join('') + cases.map(x => x[1]).join('') + dessus; }
    t.classList.toggle('volume', b.volume);
    for (const g of t.querySelectorAll('.lien')) g.classList.add('libre');
    if (aVenir) { const g = t.querySelector(aVenir); if (g) g.focus({ preventScroll: true }); aVenir = null; }
  }

  const bouton = (attr, t, on) => `<button ${attr} aria-pressed="${!!on}">${t}</button>`;
  /* chaque outil montre l'objet qu'il pose */
  const CROIX = '<path d="M-13 -13L13 13M13 -13L-13 13" fill="none" stroke="#f7e2a4" stroke-width="6" stroke-linecap="round"/>', dessin = (s, boite) => `<svg viewBox="${boite}" aria-hidden="true">${s}</svg>`;
  const rond = s => dessin(s, '-42 -42 84 84'), brin = t => { const { fond, dessus } = PT.dessinerTraits({ ronds: { a: [-2.7, 0], z: [2.7, 0] }, liens: [`a${t}z`], rds: [] }); return dessin((fond + dessus).replace(/class="lien /g, 'class="lien libre '), '-62 -26 124 52'); };
  const anneau = n => rond(`<circle class="piste" r="24" style="stroke-width:17"/>${[...Array(n)].map((_, k) => { const a = ((n === 4 ? 45 : 0) + k * 360 / n) * Math.PI / 180; return `<circle cx="${(24 * Math.sin(a)).toFixed(1)}" cy="${(-24 * Math.cos(a)).toFixed(1)}" r="${n === 4 ? 10 : 8.5}" fill="#0a2422" stroke="#dcb264" stroke-width="2.500"/>`; }).join('')}<g transform="scale(.36)">${PT.moyeu(30, 1)}</g>`);
  const CASES = [['case', 'Case', () => rond(PT.puits())], ['rds', 'RDS', () => rond(PT.roue)], ['monstre', 'Monstre', () => rond(PT.gouffre)], ['cle', 'Clé', () => rond(PT.puits() + PT.insigneCle)], ['levier', 'Levier', () => rond(PT.puits() + PT.insigneLevier)], ['glace', 'Glace', () => rond(PT.gele())], ['roue4', 'Roue 4', () => anneau(4)], ['roue6', 'Roue 6', () => anneau(6)], ['gomme', 'Gomme', () => rond(CROIX)]];
  const TRAITS = [['-', 'Normal', () => brin('-')], ['~', 'Pont', () => brin('~')], ['>', 'Sens', () => brin('>')], ['=', 'Cadenas', () => brin('=')], ['!', 'Rouge', () => brin('-').replace('class="lien libre ', 'class="lien libre rouge ')], ['/', 'Porte', () => brin('/')], ['@', 'Portails', () => dessin([-30, 30].map(x => `<g transform="translate(${x} 0) scale(.5)" style="--c:${PT.PORTAILS[0][0]}">${PT.puits()}<g class="portail">${PT.arche}</g></g>`).join(''), '-62 -26 124 52')], ['x', 'Gomme', () => dessin(CROIX, '-62 -26 124 52')]];
  const dessins = new Map(), palette = (l, e, nom) => `<div class="palette" role="group" aria-label="${nom}">${l.map(([v, n, f]) => { if (!dessins.has(e + v)) dessins.set(e + v, f()); return bouton(`data-outil="${v}"`, dessins.get(e + v) + `<span>${n}</span>`, outil[e] === v); }).join('')}${b.volume ? '' : bouton('data-sym', dessin('<path d="M0 -28V28" fill="none" stroke="#f7e2a4" stroke-width="3" stroke-dasharray="5 6"/><path d="M-10 -18L-34 14H-10ZM10 -18L34 14H10Z" fill="none" stroke="#f7e2a4" stroke-width="4" stroke-linejoin="round"/>', e ? '-62 -30 124 60' : '-42 -42 84 84') + '<span>Symétrie</span>', b.sym)}</div>`;
  const plat = v => { const pl = { ronds: Object.fromEntries(v.p.map((q, k) => [k, q])), liens: v.liens.map(l => l.join('-')), volume: true }; return Object.values(PT.lieux(pl, PT.belleVue(pl))).map(q => [q[0] / U, q[1] / U]); };
  const meler = (a, z) => a.flatMap((x, i) => i % 2 ? [x, z[i >> 1] || ''] : [x]).concat(z.slice(a.length >> 1)).join('');      // une forme en 3D après deux formes à plat, pour qu'on les voie sans chercher
  const permis = l => b.volume ? l.filter(([v]) => ['case', 'monstre', 'gomme', '-', 'x'].includes(v)) : l;      // en 3D : des cases et des traits simples, et un monstre
  function outils() {
    const e = b.etape, o = $('aOutils'), vide = !Object.keys(b.ronds).length;
    $('aEtape').textContent = TITRES[e]; $('aAnnuler').disabled = !pile.length; $('aVider').disabled = vide;
    $('aEtapes').innerHTML = ETAPES.map((x, i) => `<button data-e="${i}" ${i === e ? 'aria-current="step"' : ''}>${x}</button>`).join('');
    const suite = `<button class="or" data-suite>${ETAPES[e + 1] ? 'Continuer : ' + ETAPES[e + 1].toLowerCase() : ''}</button>`;
    const defile = o.querySelector('.formes') ? o.querySelector('.formes').scrollLeft : 0;
    o.innerHTML = e === 0 ? `<div class="rangee formes" role="group" aria-label="Partir d'une forme">${meler(PT.FORMES.map((f, i) => { const { p, liens } = PT.tracer(f); return `<button class="vignette" data-forme="${i}" aria-label="${f.nom}" title="${f.nom}">${PT.constellation(p, liens)}</button>`; }), PT.VOLUMES.map((v, i) => `<button class="vignette trois" data-volume="${i}" aria-label="${v.nom}, en 3D" title="${v.nom}, en 3D">${PT.constellation(plat(v), v.liens)}<span>3D</span></button>`))}</div>${palette(permis(CASES), 0, 'Sorte de case')}${suite}`
      : e === 1 ? `${palette(permis(TRAITS), 1, 'Sorte de trait')}<div class="rangee">${b.volume ? '' : '<button data-voisines>Tout relier</button>'}${suite}</div>`
      : e === 2 ? `<div class="jetons" role="group" aria-label="Jetons">${PT.JETONS_CODE.map(p => `<button data-outil="${p}" aria-pressed="${outil[2] === p}" class="${Object.values(b.but).includes(p) ? 'pose' : ''}" aria-label="${PT.NOMS[p]}" title="${PT.NOMS[p]}"><svg viewBox="-28 -28 56 56">${PT.jeton(p)}</svg></button>`).join('')}${`<button data-outil="gomme" aria-pressed="${outil[2] === 'gomme'}" aria-label="Gomme" title="Gomme"><svg viewBox="-28 -28 56 56"><circle r="25" fill="#0a2625" stroke="#dcb264" stroke-width="2"/><path d="M-9 -9L9 9M9 -9L-9 9" stroke="#f7e2a4" stroke-width="4" stroke-linecap="round"/></svg></button>`}</div><div class="rangee"><button data-hasard>Au hasard</button>${suite}</div>`
      : e === 3 ? `<div class="rangee" role="group" aria-label="Mélanger">${[['facile', 'Facile'], ['moyen', 'Moyen'], ['dur', 'Difficile']].map(([v, n]) => `<button data-melange="${v}" aria-pressed="false">${n}</button>`).join('')}</div><div class="rangee"><button data-essai ${b.depart ? '' : 'disabled'}>Essayer</button>${suite}</div>`
      : `<label for="nNom">Nom du niveau</label><input id="nNom" maxlength="24" autocomplete="off" placeholder="Le secret du tigre"><button class="reglage" data-cache role="switch" aria-checked="${!!b.memoire}"><span>Modèle caché<small>On le voit ${SECONDES} secondes, puis on joue de mémoire</small></span><i></i></button><div class="rangee"><button data-essai ${b.depart ? '' : 'disabled'}>Essayer</button><button class="or" data-publier ${b.solution ? '' : 'disabled'}>Publier</button></div>`;
    if (e === 0) o.querySelector('.formes').scrollLeft = defile;
    if (e === 4) { $('nNom').value = b.nom; $('nNom').oninput = x => { b.nom = x.target.value; garder(); }; }
  }
  function etape(e) {
    travail++; choix = null; b.etape = e; for (const i of [0, 1]) if (!permis([CASES, TRAITS][i]).some(x => x[0] === outil[i])) outil[i] = ['case', '-'][i]; garder(); dessiner(); outils(); const pb = e > 2 && probleme();
    dire(pb || [b.volume ? 'Tire le fond pour faire tourner la forme.' : 'Touche un point pour poser une case, ou pars d\'une forme.', 'Touche deux cases pour les relier, ou un trait pour le changer.', 'Choisis un jeton, puis touche sa case.', 'Choisis une difficulté, ou échange deux jetons à la main.', b.solution ? `Prêt : ${Object.keys(b.but).length} jetons, faisable en ${b.solution.length} coups.` : 'Il manque un départ vérifié : passe par l\'étape Départ.'][e]);
    if (e === 3 && !b.depart && !pb) melanger(24, 'moyen');
  }

  /* ---------- publication ---------- */
  const NOMS_CODE = ['TIGRE', 'DRAGON', 'LAPIN', 'SERPENT', 'MOUTON', 'BOEUF', 'CHEVAL', 'CHIEN', 'COQ', 'RAT', 'SINGE', 'COCHON'];
  let base = null;                                 // espace partagé du jeu en ligne ; absent hors ligne ou sans compte
  const partage = () => base = base || Promise.race([(async () => { try { return window.claude && window.claude.use ? await window.claude.use('db') : null; } catch { return null; } })(), new Promise(r => setTimeout(r, 10000, null))]).then(d => { if (!d) base = null; return d; });
  const limite = p => Promise.race([p, new Promise((_, r) => setTimeout(r, 10000, new Error('délai')))]);
  async function publier() {
    if (!b.solution) return; const bt = $('aOutils').querySelector('[data-publier]'); bt.disabled = true; dire('Je publie…');
    const niv = niveau(), nom = b.nom.trim(), complet = PT.coder(niv, nom), deja = PT.jeu.etat.miens.find(m => m.code === complet); let id = deja && deja.id, raison = '';
    if (!id) { const db = await partage(); if (!db) raison = 'Le code court n\'est pas disponible ici.'; else try {
      for (let k = 0; k < 6 && !id; k++) {
        const c = NOMS_CODE[Math.random() * 12 | 0] + '-' + (100 + Math.random() * 900 | 0), d = db.doc('niveaux/' + c);
        if (!(await limite(d.get())).exists) { await limite(d.set({ code: complet, nom, coups: b.solution.length, solution: PT.coderCoups(niv, b.solution), date: Date.now() })); id = c; }
      }
    } catch (e) { raison = e && e.code === 'invalid_argument' ? 'Tu n\'as pas le droit d\'enregistrer un code court sur cette page.' : e && e.code === 'quota_exceeded' ? 'Il n\'y a plus de place pour un nouveau code court.' : 'Le code court n\'a pas pu être enregistré.'; } }
    if (!deja) { PT.jeu.etat.miens.unshift({ id, nom, code: complet, coups: b.solution.length }); PT.jeu.etat.miens.length = Math.min(PT.jeu.etat.miens.length, 40); } garder();
    bt.disabled = false; dire(id ? `Publié avec le code ${id}.` : 'Ton niveau est prêt à partager.');
    $('tp').textContent = id ? 'Niveau publié' : 'Niveau prêt'; $('pCourt').hidden = !id; $('pCode').textContent = id || ''; $('pComplet').value = complet; $('pCopier').textContent = 'Copier le code'; $('pCopier2').textContent = 'Copier le code complet';
    $('pNote').textContent = id ? 'Ou ce code complet, qui marche même sans accès aux niveaux publiés :' : `${raison} Envoie ce code complet, il marche partout :`;
    $('publie').showModal(); $('pComplet').scrollTop = 0;
  }
  const copier = (bt, texte, champ) => async () => { try { await navigator.clipboard.writeText(texte()); bt.textContent = 'Copié'; } catch { if (champ) { champ.focus(); champ.select(); } bt.textContent = 'Sélectionne et copie'; } };
  $('pCopier').onclick = copier($('pCopier'), () => $('pCode').textContent); $('pCopier2').onclick = copier($('pCopier2'), () => $('pComplet').value, $('pComplet'));

  /* ---------- jouer un code ---------- */
  const dc = t => { $('cMessage').textContent = t; };
  const empreinte = s => { let h = 5381; for (const c of s) h = Math.imul(h, 33) ^ c.charCodeAt(0); return (h >>> 0).toString(36).padStart(7, '0'); };
  const court = s => { const m = s.trim().toUpperCase().replace(/Œ/g, 'OE').match(/^([A-Z]+)[\s-]*(\d{3})$/); return m && NOMS_CODE.includes(m[1]) ? m[1] + '-' + m[2] : null; };
  const jouerCode = (code, id, coups) => { const q = PT.decoder(code); if (!q) return false; $('codes').close(); PT.jeu.recu(code, id || 'complet-' + empreinte(code), typeof coups === 'string' && /^[0-9a-n]{2,400}$/.test(coups) ? coups : ''); return true; };
  async function lire(s) {
    const c = court(s), mien = c && PT.jeu.etat.miens.find(m => m.id === c);
    if (mien && jouerCode(mien.code, c)) return;
    if (!c) { if (!jouerCode(s.replace(/\s+/g, ''))) dc('Ce code n\'est pas valide. Vérifie qu\'il est entier.'); return; }
    dc('Je cherche ce niveau…'); const db = await partage(); if (!db) return dc('Les codes courts ne sont pas disponibles ici. Demande le code complet.');
    try { const d = await limite(db.doc('niveaux/' + c).get()), v = d.exists && d.data(); if (!v) return dc('Aucun niveau avec ce code.'); if (!jouerCode(v.code, c, v.solution)) dc('Ce niveau est abîmé, je ne peux pas l\'ouvrir.'); } catch { dc('Je n\'arrive pas à lire les niveaux publiés. Réessaie dans un instant.'); }
  }
  function ligne(m, retirable) {                   // noms venus d'autres joueurs : toujours posés comme du texte simple
    const d = document.createElement('button'), n = document.createElement('span'), i = document.createElement('small'); d.type = 'button'; d.className = 'ligne';
    n.textContent = m.nom || 'Sans nom'; i.textContent = (m.id || 'Code complet') + (m.coups ? ` · ${m.coups} coups` : ''); d.append(n, i); d.onclick = () => jouerCode(m.code, m.id, m.solution) || dc('Ce niveau est abîmé, je ne peux pas l\'ouvrir.'); return d;
  }
  function liste(el, titre, l) { el.textContent = ''; if (!l.length) return; const h = document.createElement('h3'); h.textContent = titre; el.append(h, ...l.map(m => ligne(m))); }
  async function codes() {
    dc(''); $('cCode').value = ''; const miens = PT.jeu.etat.miens; liste($('cMiens'), 'Mes niveaux', miens.slice(0, 8)); $('cPublies').textContent = '';
    if (!$('codes').open) $('codes').showModal();
    const db = await partage(); if (!db) return;
    try {
      const s = await limite(db.collection('niveaux').orderBy('date', 'desc').limit(20).get()), l = s.docs.map(d => { const v = d.data() || {}; return { id: d.id, nom: String(v.nom || '').slice(0, 24), code: v.code, solution: v.solution, coups: Math.min(999, v.coups | 0) }; });
      liste($('cPublies'), 'Derniers niveaux publiés', l.filter(m => court(m.id) === m.id && !miens.some(x => x.id === m.id) && PT.decoder(m.code)).slice(0, 12));
    } catch { }
  }
  $('fCode').onsubmit = e => { e.preventDefault(); const v = $('cCode').value; if (!v.trim()) return dc('Écris d\'abord un code.'); lire(v); };

  /* ---------- gestes et boutons ---------- */
  const t = $('toile'); let tire = null, ignore = 0, tour = null;
  /* en 3D, tirer le fond fait tourner la forme */
  t.addEventListener('pointerdown', e => { if (b.volume && !e.button && !(b.etape === 1 && e.target.closest('[data-c]'))) tour = { id: e.pointerId, x: e.clientX, y: e.clientY, n: 0 }; });
  t.addEventListener('pointermove', e => {
    if (!tour || e.pointerId !== tour.id) return; const dx = e.clientX - tour.x, dy = e.clientY - tour.y; if (!tour.n && Math.hypot(dx, dy) < 6) return;
    if (!tour.n) try { t.setPointerCapture(e.pointerId); } catch { } tour.n++; tour.x = e.clientX; tour.y = e.clientY; const k = 3.2 / Math.min(t.clientWidth, t.clientHeight); vue3 = PT.pivoter(vue3 || PT.VUE, dx * k, -dy * k); dessiner();
  });
  for (const x of ['pointerup', 'pointercancel']) t.addEventListener(x, () => { if (tour && tour.n) ignore = performance.now(); tour = null; });
  t.addEventListener('pointerdown', e => { const c = e.target.closest('[data-c]'); tire = c && b.etape === 1 ? c.dataset.c : null; });
  t.addEventListener('pointerup', e => { if (!tire) return; const x = tire, v = document.elementFromPoint(e.clientX, e.clientY), c = v && v.closest('#toile [data-c]'); tire = null; if (c && c.dataset.c !== x) { ignore = performance.now(); choix = null; tracer(x, c.dataset.c); } });
  const agir = g => { if (g.dataset.c) toucherCase(g.dataset.c); else if (g.dataset.l) toucherTrait(+g.dataset.l); else if (g.dataset.x) toucherPoint(+g.dataset.x, +g.dataset.y); };
  t.addEventListener('click', e => { if (performance.now() - ignore < 80) return; const g = e.target.closest('[data-c],[data-l],[data-x]'); if (g) agir(g); });
  t.addEventListener('keydown', e => { const g = e.target.closest('[data-c],[data-x]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); aVenir = g.dataset.c ? `[data-c="${g.dataset.c}"]` : `[data-c]`; agir(g); } });
  $('aEtapes').onclick = e => { const x = e.target.closest('[data-e]'); if (x) etape(+x.dataset.e); };
  $('aOutils').onclick = e => {
    const x = e.target.closest('button'); if (!x || x.disabled) return; const d = x.dataset;
    if (d.outil) { outil[b.etape] = d.outil; choix = null; dessiner(); outils(); }
    else if (d.forme) { photo(); forme(+d.forme); fin(PT.FORMES[d.forme].nom + ' : ajoute, enlève ou change des cases.'); }
    else if (d.volume) { photo(); volume(+d.volume); fin(PT.VOLUMES[d.volume].nom + ' : tire le fond pour faire tourner la forme.'); }
    else if ('cache' in d) { b.memoire = b.memoire ? 0 : SECONDES; garder(); outils(); dire(b.memoire ? `Le modèle s'affichera ${SECONDES} secondes, puis il faudra s'en souvenir.` : 'Le modèle reste visible.'); }
    else if ('sym' in d) { b.sym = !b.sym; garder(); dessiner(); outils(); dire(b.sym ? 'Tout ce que tu poses est copié de l\'autre côté.' : 'Symétrie coupée.'); }
    else if ('suite' in d) etape(b.etape + 1);
    else if ('voisines' in d) { photo(); voisines(); perime(); fin('Touche un trait pour changer sa sorte.'); }
    else if ('hasard' in d) { photo(); remplir(); perime(); fin('Tu peux encore échanger des jetons.'); }
    else if (d.melange) melanger({ facile: 12, moyen: 24, dur: 42 }[d.melange], d.melange);
    else if ('essai' in d) { travail++; PT.jeu.tester(niveau(), b.solution, c => { if (!b.solution || c.length < b.solution.length) { b.solution = c; garder(); } }); }
    else if ('publier' in d) publier();
  };
  function remplir() {
    const r = Math.random, libres = PT.brasser(Object.keys(b.ronds).filter(k => !special(k)), r), rouge = b.liens.map(PT.lireLien).find(l => l.rouge), n = Math.min(12, libres.length - 1); b.but = {};
    if (rouge) { const k = [rouge.a, rouge.b].find(q => libres.includes(q)); if (k) { b.but[k] = 'noir'; libres.splice(libres.indexOf(k), 1); } }
    const noms = ['blanc', ...(r() < .5 ? ['echange'] : []), ...PT.brasser(PT.ANIMAUX, r)]; libres.slice(0, n - (rouge ? 1 : 0)).forEach((k, i) => b.but[k] = noms[i]);
  }
  $('aAnnuler').onclick = () => { if (!pile.length) return; const e = b.etape; travail++; choix = null; b = { ...neuf(), ...JSON.parse(pile.pop()) }; b.etape = e; vue3 = null; fin('Annulé.'); };
  $('aVider').onclick = () => { photo(); b = { ...neuf(), sym: b.sym }; outil[0] = 'case'; etape(0); };

  PT.atelier = {
    ouvrir: () => { const q = PT.jeu.etat.brouillon; if (q && q.ronds) { b = { ...neuf(), ...q }; vue3 = null; } etape(b.etape); },
    revenir: () => etape(b.etape), codes,
    demarrer: () => { const c = court((location.hash || '').slice(1)); if (c) { codes(); $('cCode').value = c; lire(c); } if (window.claude && window.claude.use) partage(); }
  };
}
