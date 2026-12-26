/* Power Talisman — atelier : dessiner un niveau, le vérifier, le publier avec un code, et jouer ceux des autres. */
{
  const $ = id => document.getElementById(id), { U, R } = PT, PAS = 2.4, COLS = 7, LIGNES = 8, AXE = PAS * (COLS - 1) / 2, MILIEU = PAS * (LIGNES - 1) / 2, ECART = 3.6, ECART_PONT = 4.6, MAX = 24, SECONDES = 8;      // SECONDES : combien de temps on voit un modèle caché
  const ETAPES = ['Cases', 'Traits', 'Jetons', 'Départ', 'Publier'];
  const TITRES = ['Place les cases de ton plateau', 'Relie les cases entre elles', 'Compose le modèle à retrouver', 'Mélange pour créer le départ', 'Donne un nom et publie'];
  const neuf = () => ({ nom: '', ronds: {}, types: {}, liens: [], roues: {}, volume: false, memoire: 0, enclos: {}, pouvoirs: [], rivaux: [], porteur: '', posee: '', poseur: '', faces: [], cordon: [], jumeaux: [], libres: [], miroir: false, but: {}, but2: null, suite: null, depart: null, solution: null, sym: true, etape: 0 });      // libres : jetons qui pourront finir n'importe où ; but2 et suite : le deuxième modèle et ses coups
  let b = neuf(), pile = [], outil = ['case', '-', 'dragon'], choix = null, travail = 0, aVenir = null, vue3 = null;   // choix : case touchée en premier

  const dist = (p, q) => Math.hypot(...p.map((v, i) => v - q[i])), dire = t => { $('aMessage').textContent = t; };
  const garder = () => { PT.jeu.etat.brouillon = b; PT.jeu.garder(); };
  const photo = () => { pile.push(JSON.stringify(b)); if (pile.length > 80) pile.shift(); };
  const special = k => b.types[k] === 'rds' || b.types[k] === 'monstre';
  const reflet = k => { if (b.volume) return; const [x, y] = b.ronds[k]; return Object.keys(b.ronds).find(q => Math.abs(b.ronds[q][0] - (2 * AXE - x)) < .15 && Math.abs(b.ronds[q][1] - y) < .15); };
  const plateau = () => {
    const de = t => Object.keys(b.ronds).filter(k => b.types[k] === t), pl = { ronds: b.ronds, liens: b.liens, rds: de('rds'), monstre: de('monstre')[0] }, plaque = de('plaque')[0], glace = de('glace'), leviers = de('levier');
    if (b.volume) pl.volume = true; if (glace.length) pl.glace = glace; if (leviers.length) pl.leviers = leviers; if (Object.keys(b.roues).length) pl.roues = b.roues;
    const enclos = de('enclos'), pouvoirs = b.pouvoirs.filter(p => Object.values(b.but).includes(p)); if (enclos.length) pl.enclos = Object.fromEntries(enclos.map(k => [k, b.enclos[k]])); if (pouvoirs.includes('tigre') && (glace.length || pl.roues)) pouvoirs.splice(pouvoirs.indexOf('tigre'), 1); if (pouvoirs.length) pl.pouvoirs = pouvoirs;
    const J = Object.values(b.but), rivaux = (b.rivaux || []).filter(i => PT.RIVAUX[i].every(p => J.includes(p))); if (rivaux.length) pl.rivaux = rivaux; if (b.porteur && J.includes(b.porteur) && b.liens.some(s => s.includes('='))) pl.porteur = b.porteur; else if (b.posee in b.ronds && !b.types[b.posee] && !roueDe(b.posee) && b.liens.some(s => s.includes('='))) pl.posee = b.posee;
    if (plaque) { pl.plaque = plaque; pl.poseur = b.poseur || BETES()[0]; } if (b.faces.some(p => J.includes(p))) pl.faces = b.faces; for (const d of ['cordon', 'jumeaux']) if (b[d].length && b[d].every(p => J.includes(p))) pl[d] = b[d]; return PT.preparer(pl);
  };
  const libres = () => b.libres.filter(p => Object.values(b.but).includes(p)), compte = () => Object.fromEntries(Object.entries(b.but).filter(e => !b.libres.includes(e[1])));
  const niveau = () => { const pl = plateau(), partiel = libres().length > 0; return JSON.parse(JSON.stringify({ nom: b.nom, memoire: b.memoire || undefined, passage: partiel || undefined, but2: (!partiel && b.but2) || undefined, plateau: pl, but: compte(), depart: b.depart || b.but })); };
  const coups = () => [...(b.solution || []), ...(b.but2 && b.suite || [])];
  const perime = () => { b.depart = b.solution = b.but2 = b.suite = null; travail++; };   // le plateau a changé : le départ est à refaire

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
    if (type === 'monstre' || type === 'plaque') for (const q in b.types) if (b.types[q] === type) delete b.types[q];
    if (type === 'case') delete b.types[k]; else b.types[k] = type;
    if (type === 'enclos') { if (!b.enclos[k]) { const pris = Object.values(b.enclos), ici = b.but[k]; b.enclos[k] = PT.estAnimal(ici) && !pris.includes(ici) ? ici : BETES().find(p => !pris.includes(p)) || BETES()[0]; } if (b.but[k] !== b.enclos[k]) delete b.but[k]; } else delete b.enclos[k];
    if (special(k)) delete b.but[k];
  }
  const BETES = () => PT.JETONS_CODE.filter(PT.estAnimal);
  function retirerCase(k) {
    const g = roueDe(k); if (g) { const t = b.roues[g]; delete b.roues[g]; b.roues = Object.fromEntries(Object.values(b.roues).map((x, i) => ['G' + (i + 1), x])); return t.forEach(retirerCase); }      // une roue part en entier
    delete b.ronds[k]; delete b.types[k]; delete b.but[k]; delete b.enclos[k]; b.liens = b.liens.filter(s => { const l = PT.lireLien(s); return l.a !== k && l.b !== k; });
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
    if ('|/=#'.includes(t) && dist(p, q) < ECART_PONT) return 'Trop court pour une porte : écarte les deux cases.';
    if ('+*{}'.includes(t) && dist(p, q) < ECART_PONT) return `Trop court pour ${'+*'.includes(t) ? 'un trait de jour ou de nuit' : 'une liane'} : écarte les deux cases.`;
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
      else if (t === 'enclos' && deja === t) { const l = BETES(); b.enclos[k] = l[(l.indexOf(b.enclos[k]) + 1) % l.length]; if (b.but[k] !== b.enclos[k]) delete b.but[k]; perime(); return fin(`Enclos réservé : ${PT.NOMS[b.enclos[k]].toLowerCase()}. Touche encore pour changer d'animal.`); }
      else if (t === 'plaque') { const l = BETES().filter(p => !b.faces.includes(p)); if (deja !== t) typer(k, t); b.poseur = deja === t ? l[(l.indexOf(b.poseur) + 1) % l.length] : l.includes(b.poseur) ? b.poseur : l.find(p => Object.values(b.but).includes(p)) || l[0]; perime(); return fin(`Plaque réservée : ${PT.NOMS[b.poseur].toLowerCase()}. Touche encore pour changer d'animal.`); }
      else { const v = deja === t ? 'case' : t; typer(k, v); if (m && m !== k && v !== 'monstre') typer(m, v); }
      perime(); return fin(t === 'enclos' && b.enclos[k] ? `Enclos réservé : ${PT.NOMS[b.enclos[k]].toLowerCase()}. Touche encore pour changer d'animal.` : '');
    }
    if (e === 1) {
      if (!choix) { choix = k; dessiner(); return dire('Touche maintenant l\'autre case.'); }
      if (choix === k) { choix = null; dessiner(); return dire(''); }
      const x = choix; choix = null; return tracer(x, k);
    }
    if (e === 2) {
      if (special(k)) return dire('Pas de jeton ici : cette case doit rester libre au départ.');
      const p = outil[2], ici = b.but[k];
      if (p === 'libre') { if (!ici) return dire('Touche un jeton déjà posé.'); if (!b.libres.includes(ici) && Object.keys(compte()).length < 2) return dire('Garde au moins un jeton qui compte.'); photo(); b.libres = b.libres.includes(ici) ? b.libres.filter(q => q !== ici) : [...b.libres, ici]; perime(); return fin(b.libres.includes(ici) ? 'Jeton libre : il pourra finir n\'importe où.' : 'Ce jeton compte de nouveau.'); }
      if (p === 'rivaux') { const i = PT.RIVAUX.findIndex(c => c.includes(ici)); if (i < 0) return dire('Touche un animal déjà posé.'); const [x, y] = PT.RIVAUX[i], autre = ici === x ? y : x, L = b.rivaux || (b.rivaux = []); if (L.includes(i)) { photo(); b.rivaux = L.filter(j => j !== i); perime(); return fin('Ils ne sont plus rivaux.'); }
        if (!Object.values(b.but).includes(autre)) return dire(`Son rival est l'autre animal du couple : ${PT.NOMS[autre].toLowerCase()}. Pose-le d'abord.`); photo(); b.rivaux = [...L, i]; if (PT.querelle(plateau(), b.but)) { pile.pop(); b.rivaux = L; return dire('Ces deux rivaux se touchent dans ton modèle : éloigne-les d\'abord.'); } perime(); return fin(`${PT.NOMS[x]} et ${PT.NOMS[y].toLowerCase()} sont rivaux : jamais côte à côte.`); }
      if (p === 'cle' && !ici) { if (b.types[k] || roueDe(k)) return dire('Pose la clé sur une case simple.'); photo(); b.porteur = ''; b.posee = b.posee === k ? '' : k; perime(); return fin(b.posee ? `La clé est par terre : le premier animal dessus la garde.${b.liens.some(s => s.includes('=')) ? '' : ' Ajoute une porte à clé (étape Traits).'}` : 'Il n\'y a plus de clé.'); }
      if (p === 'cle') { if (!PT.estAnimal(ici)) return dire('Touche un animal pour lui donner la clé, ou une case vide pour la poser par terre.'); if (b.faces.includes(ici)) return dire('Un jeton à deux faces ne peut pas porter la clé.'); photo(); b.posee = ''; b.porteur = b.porteur === ici ? '' : ici; perime(); return fin(b.porteur ? `${PT.NOMS[ici]} porte la clé : lui seul passe les portes à clé.${b.liens.some(s => s.includes('=')) ? '' : ' Ajoute une porte à clé (étape Traits).'}` : 'Plus personne ne porte la clé.'); }
      if (p === 'faces') return retourner(ici); if (p === 'cordon' || p === 'jumeaux') return attacher(k, p);
      if (p === 'rivaux' && b.faces.includes(ici)) return dire('Un jeton à deux faces n\'a pas de rival.'); if (p === 'pouvoir' && [...b.faces, ...b.cordon, ...b.jumeaux].includes(ici)) return dire('Cet animal a déjà un rôle : pas de pouvoir en plus.');
      if (b.faces.includes(p) && ici !== p && Object.values(b.but).some(q => q !== p && b.faces.includes(q))) return dire('Cet animal est l\'autre face d\'un jeton déjà posé.');
      if (p === 'pouvoir') { if (!FORTS[ici]) return dire('Seuls le lapin, le bœuf, le dragon et le tigre ont un pouvoir : pose-en un, puis touche-le.'); if (!b.pouvoirs.includes(ici) && ((ici === 'tigre' && (b.pouvoirs.includes('boeuf') || Object.keys(b.roues).length || Object.values(b.types).includes('glace'))) || (ici === 'boeuf' && b.pouvoirs.includes('tigre')))) return dire('Les pas du tigre ne vont pas avec les roues, la glace ou la force du bœuf.'); photo(); b.pouvoirs = b.pouvoirs.includes(ici) ? b.pouvoirs.filter(q => q !== ici) : [...b.pouvoirs, ici]; perime(); return fin(b.pouvoirs.includes(ici) ? FORTS[ici] : 'Pouvoir retiré.'); }
      if (p !== 'gomme' && b.enclos[k] && b.enclos[k] !== p) return dire(`Enclos réservé : ${PT.NOMS[b.enclos[k]].toLowerCase()}.`); photo();
      if (p === 'gomme' || ici === p) delete b.but[k];
      else { for (const q in b.but) if (b.but[q] === p) delete b.but[q]; b.but[k] = p; const reste = PT.JETONS_CODE.filter(j => !Object.values(b.but).includes(j)); outil[2] = reste.find(j => PT.JETONS_CODE.indexOf(j) > PT.JETONS_CODE.indexOf(p)) || reste[0] || p; }
      perime(); return fin('');
    }
    if (e === 3) {
      if (special(k)) return dire('Cette case reste vide au départ.');
      if (!choix) { choix = k; dessiner(); return dire('Touche la case avec qui échanger.'); }
      const x = choix; choix = null; if (x === k) { dessiner(); return dire(''); }
      const d0 = b.depart || b.but; if ([[x, d0[k]], [k, d0[x]]].some(([c, j]) => j && b.enclos[c] && b.enclos[c] !== j)) { dessiner(); return dire('Cet enclos est réservé à un autre animal.'); }
      { const e = { ...d0 }; [e[x], e[k]] = [e[k], e[x]]; if (separes(e)) { dessiner(); return dire('Les deux animaux attachés doivent rester côte à côte.'); } if (PT.querelle(plateau(), e)) { dessiner(); return dire('Deux rivaux se toucheraient au départ.'); } }
      photo(); const d = b.depart || (b.depart = { ...b.but }), p = d[x], q = d[k]; delete d[x]; delete d[k]; if (q) d[x] = q; if (p) d[k] = p; b.solution = null;
      fin('Je vérifie que c\'est faisable…'); return verifier();
    }
  }
  /* un jeton à deux faces : on touche encore pour changer l'animal caché, puis pour revenir à un jeton simple */
  function retourner(p) {
    if (!PT.estAnimal(p)) return dire('Touche un animal déjà posé : il aura une deuxième face.'); if (Object.keys(b.roues).length) return dire('Pas de jeton à deux faces avec des roues.');
    const J = Object.values(b.but), pris = [b.porteur, b.types && Object.values(b.types).includes('plaque') ? b.poseur : '', ...b.cordon, ...b.jumeaux, ...b.pouvoirs, ...Object.values(b.enclos), ...(b.rivaux || []).flatMap(i => PT.RIVAUX[i])], mien = b.faces.includes(p); if (!mien && pris.includes(p)) return dire('Cet animal a déjà un rôle : choisis-en un autre.');
    const l = BETES().filter(q => !J.includes(q) && !pris.includes(q)), cache = mien ? b.faces.find(q => q !== p) : '', suivant = l[l.indexOf(cache) + 1]; if (!l.length) return dire('Il faut un animal absent du plateau pour l\'autre face : retire un jeton.');
    photo(); b.faces = suivant ? [p, suivant] : []; b.libres = b.libres.filter(q => q !== p); perime(); fin(suivant ? `Deux faces : ${PT.NOMS[p].toLowerCase()} et ${PT.NOMS[suivant].toLowerCase()}. Touche encore pour changer l'autre face.` : 'Ce jeton n\'a plus qu\'une face.');
  }
  /* deux animaux attachés par un cordon, ou jumeaux : on touche l'un, puis l'autre */
  function attacher(k, t) {
    const p = b.but[k], nom = t === 'cordon' ? 'attachés' : 'jumeaux'; if (!PT.estAnimal(p)) return dire(`Touche deux animaux déjà posés pour en faire des animaux ${nom}.`);
    if (b[t].includes(p)) { photo(); b[t] = []; choix = null; perime(); return fin(`Ils ne sont plus ${nom}.`); }
    if (Object.keys(b.roues).length || Object.values(b.types).includes('glace')) return dire('Pas possible avec des roues ou de la glace.'); if (b.faces.includes(p) || b.pouvoirs.includes(p)) return dire('Cet animal a déjà un rôle : choisis-en un autre.');
    if (!choix) { choix = k; dessiner(); return dire('Touche maintenant l\'autre animal.'); } const x = choix, q = b.but[x]; choix = null; if (x === k || !q) { dessiner(); return dire(''); }
    if (t === 'cordon' && separes(b.but, [p, q])) { dessiner(); return dire('Choisis deux animaux côte à côte, reliés par un trait.'); }
    photo(); b.cordon = b.jumeaux = []; b[t] = [q, p]; perime(); fin(t === 'cordon' ? 'Ils sont attachés : l\'un suit toujours l\'autre.' : 'Ils sont jumeaux : ils bougent ensemble, dans la même direction.');
  }
  /* les deux animaux du cordon ne se touchent pas dans cette position */
  const separes = (o, d = b.cordon) => { if (!d.length) return false; const [x, y] = d.map(p => Object.keys(o).find(k => o[k] === p)); return !!x && !!y && !b.liens.some(s => { const l = PT.lireLien(s); return !l.portail && !l.rouge && ((l.a === x && l.b === y) || (l.a === y && l.b === x)); }); };
  function tracer(x, y, t = outil[1]) { photo(); const e = avecReflet(x, y, t); if (e) pile.pop(); else perime(); fin(e || ''); }
  function toucherTrait(i) {
    const l = PT.lireLien(b.liens[i]), t = outil[1]; if (b.etape !== 1) return; choix = null;
    if (l.porte && t === '/') { tracer(l.a, l.b, l.porte === 2 ? '|' : '/'); return dire(l.porte === 2 ? 'Porte ouverte au départ.' : 'Porte fermée au départ.'); }
    if (l.astre && t === '+') { tracer(l.a, l.b, l.astre === 2 ? '+' : '*'); return dire(l.astre === 2 ? 'Trait de jour : ouvert un coup sur deux, dès le départ.' : 'Trait de nuit : ouvert un coup sur deux, à partir du deuxième.'); }
    if (l.liane && t === '{') { tracer(l.a, l.b, l.liane === 2 ? '{' : '}'); return dire(l.liane === 2 ? 'Liane tendue au départ.' : 'Liane lâchée au départ.'); }
    l.sens && t === '>' ? tracer(l.b, l.a) : tracer(l.a, l.b);
  }
  function toucherPoint(x, y) {
    if (b.etape !== 0) return; if (outil[0] === 'gomme') return dire('Touche une case pour l\'effacer.');
    photo(); const m = 2 * AXE - x;
    if (outil[0].startsWith('roue')) { const n = +outil[0].slice(4), e = ajouterRoue(x, y, n); if (e) { pile.pop(); return dire(e); } if (b.sym && Math.abs(m - x) > .1) ajouterRoue(m, y, n); perime(); return fin('La roue est posée. Relie ses cases au reste.'); }
    const e = ajouterCase(x, y, outil[0]); if (e) { pile.pop(); return dire(e); }
    if (b.sym && Math.abs(m - x) > .1 && !['monstre', 'plaque'].includes(outil[0])) ajouterCase(m, y, outil[0]);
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
    photo(); const moi = ++travail, base = niveau(), P = base.plateau, libre = !!(P.glace || P.roues || P.leviers || P.enclos || P.pouvoirs || P.rivaux || P.porteur || P.posee || P.plaque || P.faces || P.cordon || P.jumeaux || base.passage || P.liens.some(s => /[+*{}]/.test(s))), fini = performance.now() + (vise > 30 ? 6000 : 3000); let mieux = null, k = Math.random() * 1e9 | 0, s = null, niv = null;
    dire('Je mélange…'); $('aOutils').querySelectorAll('[data-melange]').forEach(x => x.setAttribute('aria-pressed', x.dataset.melange === nom));
    tranches(moi, () => {
      if (performance.now() > fini || (mieux && Math.abs(mieux[1].length - vise) < 3)) {
        if (!mieux) { dire('Je n\'arrive pas à mélanger ce plateau : ajoute des traits ou libère une case.'); return true; }
        b.depart = Object.fromEntries(Object.entries(mieux[0]).filter(e => e[1])); b.solution = mieux[1]; fin(`Mélangé. Faisable en ${mieux[1].length} coups.`); return true;
      }
      if (!s) { const r = PT.hasard(k++), d = libre ? PT.brouiller(base.plateau, b.but, vise + r() * vise * 4 | 0, r) : PT.melanger(base.plateau, b.but, vise * 2 + r() * vise * 8 | 0, r); if (!d || PT.gagne(d, base.but) || (P.posee && d[P.posee])) return; niv = { ...base, depart: d }; s = base.plateau.roues ? PT.solveur(niv.plateau, PT.debut(niv), niv.but, 0, 30000, 500) : PT.solveur(niv.plateau, PT.debut(niv), niv.but, 3, 9000); }
      const c = s.avancer(300); if (c === undefined) return; s = null;
      if (c && c.length && (!mieux || Math.abs(c.length - vise) < Math.abs(mieux[1].length - vise))) mieux = [niv.depart, c];
    });
  }
  /* un deuxième modèle, à construire en partant du premier */
  function doubler() {
    photo(); const moi = ++travail, base = niveau(), depart = PT.debut({ plateau: base.plateau, depart: b.but }), vise = Math.max(8, Math.min(24, (b.solution || []).length)), fini = performance.now() + 4000; let k = Math.random() * 1e9 | 0, s = null, but = null, mieux = null; dire('Je prépare un deuxième modèle…');
    tranches(moi, () => {
      if (performance.now() > fini || (mieux && Math.abs(mieux[1].length - vise) < 4)) { if (!mieux) { pile.pop(); dire('Je n\'ai pas trouvé de deuxième modèle sur ce plateau.'); return true; } b.miroir = false; b.memoire = 0; [b.but2, b.suite] = mieux; fin(`Deuxième modèle prêt : ${coups().length} coups en tout.`); return true; }
      if (!s) { const r = PT.hasard(k++), d = PT.brouiller(base.plateau, b.but, vise + r() * vise * 4 | 0, r); but = Object.fromEntries(Object.entries(d).filter(e => e[1])); if (PT.gagne(d, b.but)) return; s = PT.solveur(base.plateau, depart, but, base.plateau.roues ? 0 : 3, 9000, base.plateau.roues ? 500 : 0); }
      const c = s.avancer(300); if (c === undefined) return; s = null; if (c && c.length && (!mieux || Math.abs(c.length - vise) < Math.abs(mieux[1].length - vise))) mieux = [but, c];
    });
  }
  function probleme() {
    const ks = Object.keys(b.ronds), n = Object.keys(b.but).length;
    if (ks.length < 4) return 'Il faut au moins 4 cases.';
    if (!b.liens.length) return 'Relie d\'abord les cases (étape Traits).';
    const seule = ks.find(k => !roueDe(k) && !b.liens.some(s => { const l = PT.lireLien(s); return l.a === k || l.b === k; })); if (seule) return 'Une case n\'est reliée à rien.';
    if (n < 2 || !Object.values(b.but).some(PT.estAnimal)) return 'Place au moins 2 jetons, dont un animal (étape Jetons).';
    if (n >= ks.length) return 'Laisse au moins une case vide pour pouvoir bouger.';
    const pl = plateau(), J = Object.values(b.but), grille = b.liens.some(s => s.includes('#'));
    if (b.liens.some(s => s.includes('=')) && !pl.porteur && !pl.posee) return 'Il y a une porte à clé, mais pas de clé (étape Jetons).'; if (pl.posee && b.but[pl.posee]) return 'La case où la clé est posée doit rester vide (étape Jetons).';
    if (pl.plaque && !grille) return 'Il y a une plaque mais pas de grille (étape Traits).'; if (!pl.plaque && grille) return 'Il y a une grille mais pas de plaque (étape Cases).';
    if (pl.plaque && !J.includes(pl.poseur)) return `L'animal de la plaque n'est pas sur le plateau : pose-le (${PT.NOMS[pl.poseur].toLowerCase()}, étape Jetons).`;
    if ((pl.faces || pl.cordon || pl.jumeaux) && pl.roues) return 'Pas de roue avec un jeton à deux faces, un cordon ou des jumeaux.'; if ((pl.cordon || pl.jumeaux) && pl.glace) return 'Pas de glace avec un cordon ou des jumeaux.';
    if (pl.cordon && separes(b.but)) return 'Les deux animaux attachés doivent être côte à côte dans le modèle (étape Jetons).';
    if (PT.querelle(plateau(), b.but)) return 'Deux rivaux se touchent dans ton modèle (étape Jetons).';
    if (Object.keys(b.enclos).some(k => b.but[k] && b.but[k] !== b.enclos[k])) return 'Un enclos ne peut garder que son animal (étape Jetons).';
    if (!Object.values(compte()).some(PT.estAnimal)) return 'Au moins un animal doit compter dans le modèle (étape Jetons).';
    if (b.liens.some(s => /[|/]/.test(s)) && !Object.values(b.types).includes('levier')) return 'Il y a une porte mais pas de levier (étape Cases).';
    if ((pl.porteur || pl.posee || pl.plaque || pl.faces || pl.cordon || pl.jumeaux) && !PT.decoder(PT.coder(niveau(), ''))) return 'Ces objets ne vont pas ensemble : retires-en un.';
  }

  /* ---------- dessin ---------- */
  function dessiner() {
    const pl = plateau(), e = b.etape, t = $('toile'), coins = { ronds: { ...b.ronds, a: [0, 0], z: [2 * AXE, 2 * MILIEU] } }, bo = PT.boite(e ? (Object.keys(b.ronds).length > 1 ? pl : coins) : b.volume ? pl : coins, R + (b.types && (b.porteur || Object.values(b.types).includes('plaque')) ? 20 : b.liens.some(s => s.includes('@')) ? 17 : 12));
    if (b.volume && !vue3) vue3 = PT.belleVue(pl); const lieux = PT.lieux(pl, vue3 || undefined), pos = e === 3 ? b.depart || b.but : b.but; let points = '';
    if (e === 0 && !b.volume) for (let i = 0; i < COLS; i++) for (let j = 0; j < LIGNES; j++) {
      const x = i * PAS, y = j * PAS; if (Object.values(b.ronds).some(q => dist(q, [x, y]) < ECART) || dansRoue([x, y])) continue;
      points += `<circle class="point" cx="${x * U}" cy="${y * U}" r="4.500"/><circle class="zone" data-x="${x.toFixed(1)}" data-y="${y.toFixed(1)}" cx="${x * U}" cy="${y * U}" r="23" tabindex="0" role="button" aria-label="Point libre, colonne ${i + 1}, ligne ${j + 1}"/>`;
    }
    const zones = e === 1 ? b.liens.map((s, i) => { const l = PT.lireLien(s), [x1, y1] = lieux[l.a], [x2, y2] = lieux[l.b], d = `M${x1} ${y1}L${x2} ${y2}`; return (l.portail ? `<path class="fil-portail" d="${d}" style="stroke:${PT.PORTAILS[b.liens.filter((q, j) => j < i && q.includes('@')).length % 4][0]}"/>` : '') + `<path d="${d}" data-l="${i}" fill="none" stroke="transparent" stroke-width="30" style="cursor:pointer"/>`; }) : [];
    t.setAttribute('viewBox', bo.join(' ')); t.style.touchAction = 'none';
    t.innerHTML = (e || b.volume ? PT.rosace(bo) : b.sym ? `<path d="M${AXE * U} ${bo[1] + 14}V${bo[1] + bo[3] - 14}" stroke="#dcb264" stroke-opacity=".3" stroke-width="1.500" stroke-dasharray="3 7" fill="none"/>` : '') + points + PT.dessinerRoues(pl, lieux).replace(/ tabindex="0" role="button" aria-label="[^"]*"/g, '');
    const cases = Object.keys(b.ronds).map((k, i) => { const [x, y, z] = lieux[k], p = pos[k], n = p ? PT.NOMS[p] : { rds: 'RDS', monstre: 'Case monstre', plaque: 'Plaque', levier: 'Case à levier', glace: 'Case gelée', enclos: 'Enclos' }[b.types[k]] || (roueDe(k) ? 'Case de roue' : 'Case vide');
        return [k, `<g class="case-a${choix === k ? ' choisi' : ''}" data-c="${k}" transform="translate(${x} ${y})${z === 1 ? '' : ` scale(${z})`}" tabindex="0" role="button" aria-label="${n}, case ${i + 1}">${PT.dessinerCase(pl, k, e >= 3 ? b.but[k] : '')}${k === b.posee && !p ? PT.cleTerre : ''}${p ? `<g${b.libres.includes(p) ? ' class="jeton-libre"' : ''}>${pl.faces && pl.faces.includes(p) ? PT.deuxFaces(pl.faces, p === pl.faces[1]) : PT.jeton(p)}</g>${PT.compagnon(pl.cordon, p) ? PT.attache : PT.compagnon(pl.jumeaux, p) ? PT.jumeau : ''}${p === b.porteur ? PT.porteCle : ''}${b.pouvoirs.includes(p) ? PT.marque(p) : ''}${PT.clan(pl, p)}` : ''}<circle class="appel" r="${R + 3}"/></g>`]; });
    const noeud = pl.cordon && pl.cordon.map(p => lieux[Object.keys(pos).find(k => pos[k] === p)]), corde = noeud && noeud.every(Boolean) ? `<g id="corde">${PT.cordonDe(...noeud)}</g>` : '';
    if (b.volume) {                                 // en 3D, ce qui est devant passe par-dessus
      const l = cases.map(([k, h]) => [lieux[k][3], h]); if (corde) l.push([Math.min(...noeud.map(q => q[3])) - .003, corde]); b.liens.forEach((s, i) => { const m = PT.lireLien(s); const T = PT.dessinerTraits({ ...pl, liens: [s] }, lieux); l.push([Math.min(lieux[m.a][3], lieux[m.b][3]) - .01, T.fond + T.dessus + (zones[i] || '')]); }); t.innerHTML += l.sort((x, y) => x[0] - y[0]).map(x => x[1]).join('');
    } else { const { fond, dessus } = PT.dessinerTraits(pl, lieux); t.innerHTML += fond + zones.join('') + (e < 2 ? '' : corde) + cases.map(x => x[1]).join('') + dessus; }
    t.classList.toggle('volume', b.volume);
    for (const g of t.querySelectorAll('.lien')) g.classList.add('libre');
    if (aVenir) { const g = t.querySelector(aVenir); if (g) g.focus({ preventScroll: true }); aVenir = null; }
  }

  const bouton = (attr, t, on) => `<button ${attr} aria-pressed="${!!on}">${t}</button>`;
  /* chaque outil montre l'objet qu'il pose */
  const CROIX = '<path d="M-13 -13L13 13M13 -13L-13 13" fill="none" stroke="#f7e2a4" stroke-width="6" stroke-linecap="round"/>', dessin = (s, boite) => `<svg viewBox="${boite}" aria-hidden="true">${s}</svg>`;
  const rond = s => dessin(s, '-42 -42 84 84'), brin = t => { const { fond, dessus } = PT.dessinerTraits({ ronds: { a: [-2.7, 0], z: [2.7, 0] }, liens: [`a${t}z`], rds: [] }); return dessin((fond + dessus).replace(/class="lien /g, 'class="lien libre '), '-62 -26 124 52'); };
  const anneau = n => rond(`<circle class="piste" r="24" style="stroke-width:17"/>${[...Array(n)].map((_, k) => { const a = ((n === 4 ? 45 : 0) + k * 360 / n) * Math.PI / 180; return `<circle cx="${(24 * Math.sin(a)).toFixed(1)}" cy="${(-24 * Math.cos(a)).toFixed(1)}" r="${n === 4 ? 10 : 8.5}" fill="#0a2422" stroke="#dcb264" stroke-width="2.500"/>`; }).join('')}<g transform="scale(.36)">${PT.moyeu(30, 1)}</g>`);
  const CASES = [['case', 'Case', () => rond(PT.puits())], ['rds', 'RDS', () => rond(PT.roue)], ['monstre', 'Monstre', () => rond(PT.gouffre)], ['plaque', 'Plaque', () => dessin(PT.dalle + PT.puits() + PT.gravure('coq'), '-60 -60 120 120')], ['levier', 'Levier', () => rond(PT.puits() + PT.insigneLevier)], ['glace', 'Glace', () => rond(PT.gele())], ['enclos', 'Enclos', () => rond(PT.barriere('tigre') + PT.puits())], ['roue4', 'Roue 4', () => anneau(4)], ['roue6', 'Roue 6', () => anneau(6)], ['gomme', 'Gomme', () => rond(CROIX)]];
  const TRAITS = [['-', 'Normal', () => brin('-')], ['~', 'Pont', () => brin('~')], ['>', 'Sens', () => brin('>')], ['=', 'À clé', () => brin('=')], ['!', 'Rouge', () => brin('-').replace('class="lien libre ', 'class="lien libre rouge ')], ['/', 'Porte', () => brin('/')], ['#', 'Grille', () => brin('#')], ['@', 'Portails', () => dessin([-30, 30].map(x => `<g transform="translate(${x} 0) scale(.5)" style="--c:${PT.PORTAILS[0][0]}">${PT.puits()}<g class="portail">${PT.arche}</g></g>`).join(''), '-62 -26 124 52')], ['x', 'Gomme', () => dessin(CROIX, '-62 -26 124 52')]];
  /* les rôles qu'on donne à un jeton déjà posé */
  const GRAND = '-46 -46 84 84', ROLES = [['libre', 'Libre', () => dessin(`<g class="jeton-libre">${PT.jeton('tigre')}</g>`, GRAND)], ['pouvoir', 'Pouvoir', () => dessin(PT.jeton('lapin') + PT.marque('lapin'), GRAND)], ['rivaux', 'Rivaux', () => dessin(PT.jeton('rat') + PT.signeClan(0), GRAND)], ['cle', 'Clé', () => dessin(PT.jeton('dragon') + PT.porteCle, GRAND)], ['faces', 'Deux faces', () => dessin(PT.deuxFaces(['coq', 'serpent']), GRAND)], ['cordon', 'Cordon', () => dessin(PT.jeton('singe') + PT.attache, GRAND)], ['jumeaux', 'Jumeaux', () => dessin(PT.jeton('mouton') + PT.jumeau, GRAND)]];
  const DE = '<rect x="-24" y="-24" width="48" height="48" rx="10" fill="none" stroke="#f7e2a4" stroke-width="5"/>' + [[-10, -10], [10, -10], [0, 0], [-10, 10], [10, 10]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.500" fill="#f7e2a4"/>`).join('');
  const dessins = new Map(), palette = (l, e, nom) => `<div class="palette" role="group" aria-label="${nom}">${l.map(([v, n, f]) => { if (!dessins.has(e + v)) dessins.set(e + v, f()); return bouton(`data-outil="${v}"`, dessins.get(e + v) + `<span>${n}</span>`, outil[e] === v); }).join('')}${e === 2 ? `<button data-hasard>${dessin(DE, GRAND)}<span>Au hasard</span></button>` : b.volume ? '' : bouton('data-sym', dessin('<path d="M0 -28V28" fill="none" stroke="#f7e2a4" stroke-width="3" stroke-dasharray="5 6"/><path d="M-10 -18L-34 14H-10ZM10 -18L34 14H10Z" fill="none" stroke="#f7e2a4" stroke-width="4" stroke-linejoin="round"/>', e ? '-62 -30 124 60' : '-42 -42 84 84') + '<span>Symétrie</span>', b.sym)}</div>`;
  const plat = v => { const pl = { ronds: Object.fromEntries(v.p.map((q, k) => [k, q])), liens: v.liens.map(l => l.join('-')), volume: true }; return Object.values(PT.lieux(pl, PT.belleVue(pl))).map(q => [q[0] / U, q[1] / U]); };
  const meler = (a, z) => a.flatMap((x, i) => i % 2 ? [x, z[i >> 1] || ''] : [x]).concat(z.slice(a.length >> 1)).join('');      // une forme en 3D après deux formes à plat, pour qu'on les voie sans chercher
  const permis = l => b.volume ? l.filter(([v]) => ['case', 'monstre', 'plaque', 'levier', 'enclos', 'gomme', '-', '>', '=', '/', '#', 'x'].includes(v)) : l;      // en 3D : ce qui reste lisible quand la forme tourne
  const AIDE = { libre: 'Touche un jeton : il pourra finir n\'importe où.', pouvoir: 'Touche le lapin, le bœuf, le dragon ou le tigre.', rivaux: 'Touche un animal dont le rival est posé.', cle: 'Touche un animal pour lui donner la clé, ou une case vide pour la poser par terre.', faces: 'Touche un animal : il aura une deuxième face.', cordon: 'Touche deux animaux côte à côte.', jumeaux: 'Touche deux animaux : ils bougeront ensemble.' };
  const FORTS = { lapin: 'Le lapin peut sauter par-dessus un jeton.', boeuf: 'Le bœuf peut pousser un jeton.', dragon: 'Le dragon peut s\'envoler une fois.', tigre: 'Le tigre ne reviendra jamais sur ses pas.' };
  function outils() {
    const e = b.etape, o = $('aOutils'), vide = !Object.keys(b.ronds).length;
    $('aEtape').textContent = TITRES[e]; $('aAnnuler').disabled = !pile.length; $('aVider').disabled = vide;
    $('aEtapes').innerHTML = ETAPES.map((x, i) => `<button data-e="${i}" ${i === e ? 'aria-current="step"' : ''}>${x}</button>`).join('');
    const suite = `<button class="or" data-suite>${ETAPES[e + 1] ? 'Continuer : ' + ETAPES[e + 1].toLowerCase() : ''}</button>`;
    const defile = o.querySelector('.formes') ? o.querySelector('.formes').scrollLeft : 0;
    o.innerHTML = e === 0 ? `<div class="rangee formes" role="group" aria-label="Partir d'une forme">${meler(PT.FORMES.map((f, i) => { const { p, liens } = PT.tracer(f); return `<button class="vignette" data-forme="${i}" aria-label="${f.nom}" title="${f.nom}">${PT.constellation(p, liens)}</button>`; }), PT.VOLUMES.map((v, i) => `<button class="vignette trois" data-volume="${i}" aria-label="${v.nom}, en 3D" title="${v.nom}, en 3D">${PT.constellation(plat(v), v.liens)}<span>3D</span></button>`))}</div>${palette(permis(CASES), 0, 'Sorte de case')}${suite}`
      : e === 1 ? `${palette(permis(TRAITS), 1, 'Sorte de trait')}<div class="rangee">${b.volume ? '' : '<button data-voisines>Tout relier</button>'}${suite}</div>`
      : e === 2 ? `<div class="jetons" role="group" aria-label="Jetons">${PT.JETONS_CODE.map(p => `<button data-outil="${p}" aria-pressed="${outil[2] === p}" class="${Object.values(b.but).includes(p) || (b.faces.includes(p) && Object.values(b.but).some(q => b.faces.includes(q))) ? 'pose' : ''}" aria-label="${PT.NOMS[p]}" title="${PT.NOMS[p]}"><svg viewBox="-28 -28 56 56">${PT.jeton(p)}</svg></button>`).join('')}${`<button data-outil="gomme" aria-pressed="${outil[2] === 'gomme'}" aria-label="Gomme" title="Gomme"><svg viewBox="-28 -28 56 56"><circle r="25" fill="#0a2625" stroke="#dcb264" stroke-width="2"/><path d="M-9 -9L9 9M9 -9L-9 9" stroke="#f7e2a4" stroke-width="4" stroke-linecap="round"/></svg></button>`}</div>${palette(ROLES, 2, 'Rôle d\'un jeton').replace('class="palette"', 'class="palette roles"')}${suite}`
      : e === 3 ? `<div class="rangee" role="group" aria-label="Mélanger">${[['facile', 'Facile'], ['moyen', 'Moyen'], ['dur', 'Difficile']].map(([v, n]) => `<button data-melange="${v}" aria-pressed="false">${n}</button>`).join('')}</div><div class="rangee"><button data-essai ${b.depart ? '' : 'disabled'}>Essayer</button>${suite}</div>`
      : `<label for="nNom">Nom du niveau</label><input id="nNom" maxlength="24" autocomplete="off" placeholder="Le secret du tigre"><div class="rangee" role="group" aria-label="Le modèle">${[['', 'Visible'], ['cache', 'Caché'], ['double', 'Double']].map(([v, n]) => bouton(`data-modele="${v}"`, n, v === (b.but2 ? 'double' : b.memoire ? 'cache' : ''))).join('')}</div><div class="rangee"><button data-essai ${b.depart ? '' : 'disabled'}>Essayer</button><button class="or" data-publier ${b.solution ? '' : 'disabled'}>Publier</button></div>`;
    if (e === 0) o.querySelector('.formes').scrollLeft = defile;
    if (e === 4) { $('nNom').value = b.nom; $('nNom').oninput = x => { b.nom = x.target.value; garder(); }; }
  }
  function etape(e) {
    travail++; choix = null; b.etape = e; for (const i of [0, 1]) if (!permis([CASES, TRAITS][i]).some(x => x[0] === outil[i])) outil[i] = ['case', '-'][i]; garder(); dessiner(); outils(); const pb = e > 2 && probleme();
    dire(pb || [b.volume ? 'Tire le fond pour faire tourner la forme.' : 'Touche un point pour poser une case, ou pars d\'une forme.', 'Touche deux cases pour les relier, ou un trait pour le changer.', 'Choisis un jeton, puis touche sa case.', 'Choisis une difficulté, ou échange deux jetons à la main.', b.solution ? `Prêt : ${Object.keys(b.but).length} jetons, faisable en ${coups().length} coups.` : 'Il manque un départ vérifié : passe par l\'étape Départ.'][e]);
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
        if (!(await limite(d.get())).exists) { await limite(d.set({ code: complet, nom, coups: coups().length, solution: PT.coderCoups(niv, coups()), date: Date.now() })); id = c; }
      }
    } catch (e) { raison = e && e.code === 'invalid_argument' ? 'Tu n\'as pas le droit d\'enregistrer un code court sur cette page.' : e && e.code === 'quota_exceeded' ? 'Il n\'y a plus de place pour un nouveau code court.' : 'Le code court n\'a pas pu être enregistré.'; } }
    if (!deja) { PT.jeu.etat.miens.unshift({ id, nom, code: complet, coups: coups().length }); PT.jeu.etat.miens.length = Math.min(PT.jeu.etat.miens.length, 40); } garder();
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
    if (d.outil) { outil[b.etape] = d.outil; choix = null; dessiner(); outils(); if (AIDE[d.outil] && b.etape === 2) dire(AIDE[d.outil]); }
    else if (d.forme) { photo(); forme(+d.forme); fin(PT.FORMES[d.forme].nom + ' : ajoute, enlève ou change des cases.'); }
    else if (d.volume) { photo(); volume(+d.volume); fin(PT.VOLUMES[d.volume].nom + ' : tire le fond pour faire tourner la forme.'); }
    else if ('modele' in d) {
      const v = d.modele; if (v === 'double' && libres().length) return dire('Pas possible avec des jetons libres.'); if (v === 'double') return b.depart ? doubler() : dire('Mélange d\'abord le départ.');
      b.memoire = v === 'cache' ? SECONDES : 0; b.miroir = false; b.but2 = b.suite = null; garder(); outils(); dire(v === 'cache' ? `Le modèle s'affichera ${SECONDES} secondes, puis il faudra s'en souvenir.` : 'Le modèle reste visible.');
    }
    else if ('sym' in d) { b.sym = !b.sym; garder(); dessiner(); outils(); dire(b.sym ? 'Tout ce que tu poses est copié de l\'autre côté.' : 'Symétrie coupée.'); }
    else if ('suite' in d) etape(b.etape + 1);
    else if ('voisines' in d) { photo(); voisines(); perime(); fin('Touche un trait pour changer sa sorte.'); }
    else if ('hasard' in d) { photo(); remplir(); perime(); fin('Tu peux encore échanger des jetons.'); }
    else if (d.melange) melanger({ facile: 12, moyen: 24, dur: 42 }[d.melange], d.melange);
    else if ('essai' in d) { travail++; PT.jeu.tester(niveau(), coups(), c => { if (b.solution && c.length >= coups().length) return; const r = PT.partager(niveau(), c); if (!r.solution.length) return; b.solution = r.solution; if (r.solution2) b.suite = r.solution2; garder(); }); }
    else if ('publier' in d) publier();
  };
  function remplir() {
    const r = Math.random, libres = PT.brasser(Object.keys(b.ronds).filter(k => !special(k) && k !== b.posee), r), rouge = b.liens.map(PT.lireLien).find(l => l.rouge); b.but = {};
    if (rouge) { const k = [rouge.a, rouge.b].find(q => libres.includes(q)); if (k) { b.but[k] = 'noir'; libres.splice(libres.indexOf(k), 1); } }
    for (const k in b.enclos) { const i = libres.indexOf(k), p = b.enclos[k]; if (i < 0) continue; libres.splice(i, 1); if (r() < .6 && !Object.values(b.but).includes(p)) b.but[k] = p; }
    b.faces = b.cordon = b.jumeaux = []; const cles = b.liens.some(s => s.includes('=')), dalle = Object.values(b.types).includes('plaque'); if (cles && !b.porteur && !b.posee) b.porteur = PT.ANIMAUX[r() * 12 | 0];      // la porte à clé et la plaque ont toujours leur animal
    const deja = Object.values(b.but), noms = [...(cles && b.porteur ? [b.porteur] : []), ...(dalle && !(cles && b.poseur === b.porteur) ? [b.poseur] : []), 'blanc', ...(r() < .5 ? ['echange'] : []), ...PT.brasser(PT.ANIMAUX, r)].filter((p, i, l) => !deja.includes(p) && l.indexOf(p) === i); b.libres = []; libres.slice(0, Math.min(12 - deja.length, libres.length - 1)).forEach((k, i) => b.but[k] = noms[i]);
  }
  $('aAnnuler').onclick = () => { if (!pile.length) return; const e = b.etape; travail++; choix = null; b = { ...neuf(), ...JSON.parse(pile.pop()) }; b.etape = e; vue3 = null; fin('Annulé.'); };
  $('aVider').onclick = () => { photo(); b = { ...neuf(), sym: b.sym }; outil[0] = 'case'; etape(0); };

  /* un brouillon d'avant : la case à la clé n'existe plus, c'est son gardien qui porte la clé */
  const moderne = q => { q = { ...neuf(), ...q }; for (const k in q.types) if (q.types[k] === 'cle') { delete q.types[k]; q.porteur = q.porteur || q.gardien || Object.values(q.but || {}).find(PT.estAnimal) || ''; q.depart = q.solution = q.but2 = q.suite = null; } delete q.gardien; return q; };
  PT.atelier = {
    ouvrir: () => { const q = PT.jeu.etat.brouillon; if (q && q.ronds) { b = moderne(q); vue3 = null; } etape(b.etape); },
    revenir: () => etape(b.etape), codes,
    demarrer: () => { const c = court((location.hash || '').slice(1)); if (c) { codes(); $('cCode').value = c; lire(c); } if (window.claude && window.claude.use) partage(); }
  };
}
