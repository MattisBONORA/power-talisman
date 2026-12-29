/* Power Talisman — moteur : règles, solveur, mélange. Aucun affichage ici. */
(function (PT) {
  /* Limites à ajuster facilement */
  PT.REGLES = { blanc: 3, pont: 3, echange: 1, vol: 1 };   // coups du blanc, passages d'un pont fragile, échanges et vols du dragon par niveau
  /* Les étoiles ne regardent que les coups, comparés au but : la meilleure solution connue (`par` coups). Cristal : le but, pile. Or : 1,5 fois le but. Argent : 2,5 fois. Bronze : 4 fois. Au-delà, le niveau est fini, mais sans étoile. */
  PT.objectifs = par => ({ cristal: par, or: Math.max(par + 1, Math.floor(par * 1.5)), argent: Math.max(par + 2, Math.floor(par * 2.5)), max: par * 4 });
  PT.paliers = par => { const o = PT.objectifs(par); return [Infinity, o.max, o.argent, o.or, o.cristal]; };      // coups permis pour l'étoile 1 (bronze), 2 (argent), 3 (or), 4 (cristal)
  PT.etoilePour = (coups, par) => [4, 3, 2, 1].find(m => coups <= PT.paliers(par)[m]) || 0;
  PT.INDICE = 2; PT.REVOIR = 5;   // coups ajoutés par un indice, et par un nouveau regard sur un modèle caché
  /* Recherches successives pour un indice : [poids, positions max, largeur]. La première est rapide, les suivantes vont chercher les chemins très longs. */
  PT.ESSAIS = [[2.5, 60000], [0, 200000, 1000], [0, 450000, 4000]];
  PT.ESSAIS_LONGS = [[4, 200000], [0, 800000, 12000]];     // quand le joueur redemande un indice au même endroit
  const JETONS = ['blanc', 'noir', 'echange'];
  PT.estAnimal = p => !!p && !JETONS.includes(p);
  /* Les six couples d'ennemis du zodiaque. Dans un plateau, rivaux:[numéros] dit lesquels sont fâchés : ils ne peuvent jamais se trouver sur deux cases reliées par un trait. */
  PT.RIVAUX = [['rat', 'cheval'], ['boeuf', 'mouton'], ['tigre', 'singe'], ['lapin', 'coq'], ['dragon', 'chien'], ['serpent', 'cochon']];

  /* plateau = { ronds:{id:[x,y]}, liens:[...], rds:[ids], monstre:id, cle:id }
     'A-B' trait normal · 'A-B!' trait rouge (jeton noir seul) · 'A~B' pont fragile · 'A>B' sens unique · 'A=B' cadenas (s'ouvre dès qu'un jeton arrive sur la case clé) · 'A@B' portails jumeaux
     Avec porteur:'rat', c'est une porte à clé : seul le rat, qui porte la clé, peut l'ouvrir en y passant ; ensuite elle reste ouverte pour tous. C'est la règle du jeu.
     Avec posee:id au lieu de porteur, la clé attend par terre sur cette case : le premier animal qui s'y arrête la prend et la garde (jeu.porteur). Le blanc, le noir et l'échange ne la ramassent pas.
     Les vieux codes marchent encore : avec gardien:'rat', les cadenas ne sont ouverts que tant que cet animal est sur la case clé ; sans gardien ni porteur, ils s'ouvrent pour de bon dès qu'un jeton arrive sur la case clé.
     'A#B' grille : ouverte seulement tant que l'animal `poseur` est posé sur sa plaque (plaque:id) : elle ne réagit à personne d'autre.
     faces:[coq, serpent] : un seul jeton, qui se retourne à chaque pas ; dans les positions il porte le nom de la face visible.
     cordon:[a, b] : deux animaux attachés, toujours voisins ; quand l'un avance, l'autre prend sa place. jumeaux:[a, b] : quand l'un fait un pas, l'autre fait le même pas dans la même direction, s'il peut.
     'A|B' porte ouverte au départ · 'A/B' porte fermée au départ : chaque fois qu'un jeton arrive sur une case à levier (leviers:[ids]), toutes les portes changent.
     'A+B' trait de jour · 'A*B' trait de nuit : à chaque coup joué, le jour et la nuit s'échangent (on commence de jour) · 'A{B' liane accrochée · 'A}B' liane décrochée : dès qu'un jeton passe par une liane, toutes changent de côté.
     enclos:{case: animal} : seul cet animal peut y entrer. pouvoirs:[animaux] : dans ce niveau, le lapin saute par-dessus un jeton voisin, le bœuf pousse le jeton voisin d'une case, le dragon vole une fois vers n'importe quelle case vide, le tigre ne revient jamais sur une case qu'il a quittée.
     Photo : file:[jetons] attendent dehors, porte:id est la case par où ils entrent, un par un (le coup s'écrit [porte, porte]). Quand tous sont entrés et rangés comme le modèle (cliche), la photo est prise. Ensuite celui qui doit sortir s'en va tout seul dès qu'il est à la porte : premier entré, premier sorti. Le niveau est gagné quand tout le monde est dehors. Seulement avec des traits simples, rouges, des ponts et des sens uniques.
     En plus, dans les derniers mondes : glace:[ids] (on y glisse tout droit) et roues:{G1:[ids]} (un anneau de cases qui tourne d'un cran ; le coup s'écrit ['G1', 'G1']). */
  PT.lireLien = s => {
    const rouge = s.endsWith('!'), t = rouge ? s.slice(0, -1) : s, sens = t.includes('>'), pont = t.includes('~'), verrou = t.includes('='), grille = t.includes('#'), portail = t.includes('@'), porte = t.includes('|') ? 1 : t.includes('/') ? 2 : 0, astre = t.includes('+') ? 1 : t.includes('*') ? 2 : 0, liane = t.includes('{') ? 1 : t.includes('}') ? 2 : 0;      // 1 = ouvert au départ, 2 = fermé au départ
    const [a, b] = t.split(/[>~=@|/+*{}#-]/);
    return { a, b, rouge, sens, pont, verrou, grille, portail, porte, astre, liane, simple: t.includes('-') && !rouge };
  };
  const special = (pl, k) => k === pl.monstre || (pl.rds || []).includes(k);
  /* Le pion a-t-il le droit d'emprunter ce lien depuis `de` ? (sans regarder les compteurs ni les places prises) */
  PT.dos = (pl, p) => !pl.faces ? p : p === pl.faces[0] ? pl.faces[1] : p === pl.faces[1] ? pl.faces[0] : p;      // l'autre face d'un jeton à deux faces
  PT.compagnon = (duo, p) => !duo ? null : p === duo[0] ? duo[1] : p === duo[1] ? duo[0] : null;
  const accueille = (pl, k, pion) => !pl.enclos || !pl.enclos[k] || pl.enclos[k] === pion;
  PT.droit = (pl, l, de, pion) => {
    if (!accueille(pl, l.a === de ? l.b : l.a, pion)) return false;
    if (l.sens && l.a !== de) return false;
    if (l.rouge) return pion === 'noir';
    if (pion === 'noir') return false;
    if (pion === 'blanc' && (special(pl, l.a) || special(pl, l.b))) return false;
    return true;
  };
  /* Sur la glace, un jeton continue tout droit : pour chaque pas 'A>B' qui arrive sur une case gelée, la case d'après dans l'alignement. À calculer une fois, sur la forme d'origine. Le saut et la poussée s'en servent aussi, sur toutes les cases ordinaires. */
  PT.pouvoir = (pl, p) => !!pl.pouvoirs && pl.pouvoirs.includes(p);
  PT.preparer = pl => { if (pl.glace) pl.suite = PT.aligner(pl); if (PT.pouvoir(pl, 'lapin') || PT.pouvoir(pl, 'boeuf')) pl.lignes = PT.aligner(pl, Object.keys(pl.ronds).filter(k => !special(pl, k)), true); if (pl.jumeaux) pl.pas = PT.paralleles(pl); return pl; };
  /* pour les jumeaux : à chaque pas 'A>B', où mène le même pas (même direction, longueur voisine) depuis chacune des autres cases */
  PT.paralleles = pl => {
    const E = pl.liens.map(PT.lireLien).filter(l => !l.portail && !l.rouge).flatMap(l => [[l.a, l.b], [l.b, l.a]]).map(([a, b]) => { const u = pl.ronds[b].map((x, i) => x - pl.ronds[a][i]); return { a, b, u, n: Math.hypot(...u) }; }), r = {};
    for (const e of E) { const m = r[e.a + '>' + e.b] = {}, top = {}; for (const f of E) { if (f.a === e.a) continue; const c = e.u.reduce((s, x, i) => s + x * f.u[i], 0) / e.n / f.n; if (c > .97 && f.n < e.n * 1.7 && e.n < f.n * 1.7 && !(top[f.a] >= c)) { top[f.a] = c; m[f.a] = f.b; } } }
    return r;
  };
  PT.aligner = (pl, cases = pl.glace, ordinaires = false) => {
    const suite = {}, L = pl.liens.map(PT.lireLien).filter(l => l.simple && !(ordinaires && (special(pl, l.a) || special(pl, l.b)))), voisins = k => L.filter(l => l.a === k || l.b === k).map(l => l.a === k ? l.b : l.a);
    for (const b of cases || []) for (const a of voisins(b)) for (const c of voisins(b)) {
      const m = pl.ronds[b], u = m.map((x, i) => x - pl.ronds[a][i]), v = m.map((x, i) => pl.ronds[c][i] - x);
      if (c !== a && u.reduce((s, x, i) => s + x * v[i], 0) / Math.hypot(...u) / Math.hypot(...v) > .98) suite[a + '>' + b] = c;
    }
    return suite;
  };
  const glisser = (pl, jeu, de, vers, pion) => {      // toutes les cases traversées, la dernière est l'arrivée
    const via = [vers]; let a = de, b = vers, c;
    while (pl.glace && pl.glace.includes(b) && (c = pl.suite[a + '>' + b]) && !jeu.pos[c] && !jeu.ferme[c] && accueille(pl, c, pion) && !(pion === 'blanc' && special(pl, c))) { via.push(c); a = b; b = c; }
    return via;
  };
  const ouvre = (t, change) => !t || (t === 1) !== !!change;
  PT.passe = (l, jeu) => ouvre(l.porte, jeu.bascule) && ouvre(l.astre, jeu.cycle) && ouvre(l.liane, jeu.liane);      // cette porte, ce trait de jour ou cette liane laisse-t-il passer en ce moment ?
  const levier = (pl, k) => !!pl.leviers && pl.leviers.includes(k);
  const lienEchange = (pl, l) => l.simple && !special(pl, l.a) && !special(pl, l.b);

  /* une porte à clé, une grille : ce jeton peut-il y passer en partant de `de` ? */
  PT.ouverte = (pl, jeu, l, s, de, pion) => l.verrou ? pl.porteur || pl.posee ? !!jeu.portes[s] || pion === (pl.porteur || jeu.porteur) : jeu.ouvert : !l.grille || (jeu.pos[pl.plaque] === pl.poseur && pl.plaque !== de);
  const prendre = (pl, jeu) => { if (pl.posee && !jeu.porteur && PT.estAnimal(jeu.pos[pl.posee])) jeu.porteur = jeu.pos[pl.posee]; return jeu; };      // la clé par terre : le premier arrivé la garde
  const garde = (pl, pos) => !!pl.gardien && pos[pl.cle] === pl.gardien;      // le gardien est-il à son poste ?

  /* ---------- partie ---------- */
  PT.debut = niv => {
    const pos = {}, ponts = {}, ferme = {}, portes = {};
    for (const k in niv.plateau.ronds) pos[k] = niv.depart[k] || null;
    for (const s of niv.plateau.liens) if (s.includes('~')) ponts[s] = PT.REGLES.pont; else if ((niv.plateau.porteur || niv.plateau.posee) && s.includes('=')) portes[s] = false;
    return prendre(niv.plateau, { ...(niv.plateau.file ? { file: 0, photo: false } : {}), pos, ponts, ferme, portes, porteur: null, blanc: PT.REGLES.blanc, echange: PT.REGLES.echange, vol: PT.REGLES.vol, ouvert: garde(niv.plateau, pos), bascule: false, cycle: false, liane: false, traces: {} });
  };
  /* Photo. jeu.file : combien sont entrés, puis, une fois la photo prise, combien sont ressortis. */
  const cliche = (pl, jeu) => {
    if (!jeu.photo && jeu.file === pl.file.length && PT.gagne(jeu.pos, pl.cliche)) { jeu.photo = true; jeu.file = 0; }
    while (jeu.photo && jeu.file < pl.file.length && jeu.pos[pl.porte] === pl.file[jeu.file]) { jeu.pos[pl.porte] = null; jeu.file++; }
    return true;
  };
  /* le niveau est-il gagné ? */
  PT.reussi = (pl, jeu, but) => pl.file ? jeu.photo && jeu.file === pl.file.length : PT.gagne(jeu.pos, but);
  /* les pas du tigre : les cases qu'il a déjà quittées lui sont fermées, à lui seul */
  const ouTigre = pos => Object.keys(pos).find(k => pos[k] === 'tigre');
  const foulee = (pl, jeu, de, d) => { const a = ouTigre(jeu.pos), b = ouTigre(apres(jeu.pos, de, d)); return a !== b && !!jeu.traces[b]; };
  /* les cases voisines où le tigre ne peut pas revenir */
  PT.traces = (pl, jeu, de) => PT.pouvoir(pl, 'tigre') && jeu.pos[de] === 'tigre' ? atteintes(pl, jeu, de).filter(d => jeu.traces[d.vers]).map(d => d.vers) : [];
  /* ---------- les rivaux ---------- */
  const TRAITS = new WeakMap(), relies = pl => { let v = TRAITS.get(pl); if (!v) { TRAITS.set(pl, v = new Set()); for (const s of pl.liens) { const l = PT.lireLien(s); if (!l.portail) v.add(l.a + ' ' + l.b).add(l.b + ' ' + l.a); } } return v; };
  PT.couples = pl => (pl.rivaux || []).map(i => PT.RIVAUX[i]);
  /* deux rivaux côte à côte dans cette position ? rend leurs deux cases */
  PT.querelle = (pl, pos) => { if (!pl.rivaux) return null; const ou = {}; for (const k in pos) if (pos[k]) ou[pos[k]] = k; for (const i of pl.rivaux) { const [a, b] = PT.RIVAUX[i], x = ou[a], y = ou[b]; if (x && y && relies(pl).has(x + ' ' + y)) return [x, y]; } return null; };
  const apres = (pos, de, d) => { const q = { ...pos }; if (d.tour) d.tour.forEach((k, i) => q[d.tour[(i + 1) % d.tour.length]] = pos[k]); else { if (d.pousse) { q[d.pousse] = q[d.vers]; q[d.vers] = null; } [q[de], q[d.vers]] = [q[d.vers], q[de]]; if (d.duo) { q[d.duo.vers] = q[d.duo.de]; q[d.duo.de] = null; } } return q; };
  /* L'autre jeton de la paire, quand celui-ci va de `de` à `vers` : son pas à lui, null s'il ne peut pas le faire, undefined s'il n'y a pas de paire. */
  const second = (pl, jeu, de, vers, pion) => {
    const lie = PT.compagnon(pl.cordon, pion), q = lie || PT.compagnon(pl.jumeaux, pion), ici = q && Object.keys(jeu.pos).find(k => jeu.pos[k] === q); if (!ici) return undefined;
    const la = lie ? de : (pl.pas[de + '>' + vers] || {})[ici]; if (!la || la === vers || jeu.ferme[la] || (la === de ? (pl.rds || []).includes(de) : jeu.pos[la])) return null;
    const s = pl.liens.find(x => { const l = PT.lireLien(x); return (l.a === ici && l.b === la) || (l.b === ici && l.a === la); }); if (!s) return null; const l = PT.lireLien(s);
    return !PT.droit(pl, l, ici, q) || (l.pont && !jeu.ponts[s]) || (l.grille && pl.plaque === de) || !PT.ouverte(pl, jeu, l, s, ici, q) || !PT.passe(l, jeu) ? null : { qui: q, de: ici, vers: la, lien: s };
  };
  PT.destinations = (pl, jeu, de) => { let r = atteintes(pl, jeu, de); if (PT.pouvoir(pl, 'tigre')) r = r.filter(d => !foulee(pl, jeu, de, d)); return pl.rivaux ? r.filter(d => !PT.querelle(pl, apres(jeu.pos, de, d))) : r; };
  /* les coups que seule une rivalité interdit : [{vers, betes: les deux ennemis}] */
  PT.refus = (pl, jeu, de) => { if (!pl.rivaux) return []; const r = []; for (const d of atteintes(pl, jeu, de)) { const p = apres(jeu.pos, de, d), q = PT.querelle(pl, p); if (q) r.push({ vers: d.vers, betes: q.map(k => p[k]) }); } return r; };
  /* Destinations d'un pion : [{vers, lien, echange, via, saut, pousse, vol}] ; d'une roue : un seul coup, tourner d'un cran */
  const atteintes = (pl, jeu, de) => {
    if (pl.roues && pl.roues[de]) return [{ vers: de, lien: de, tour: pl.roues[de] }];
    const { pos } = jeu, pion = pos[de], r = [];
    if (pl.file && de === pl.porte && !pion && !jeu.photo && jeu.file < pl.file.length) return [{ vers: de, lien: '', entre: true }];
    if (!pion || (pion === 'blanc' && !jeu.blanc)) return r;
    for (const s of pl.liens) {
      const l = PT.lireLien(s), vers = l.a === de ? l.b : l.b === de ? l.a : null;
      if (!vers || r.some(d => d.vers === vers)) continue;
      if (!pos[vers]) { if (PT.droit(pl, l, de, pion) && !jeu.ferme[vers] && !(l.pont && !jeu.ponts[s]) && PT.ouverte(pl, jeu, l, s, de, pion) && PT.passe(l, jeu)) { const via = glisser(pl, jeu, de, vers, pion), fin = via[via.length - 1], duo = second(pl, jeu, de, fin, pion); if (!(duo === null && pl.cordon && pl.cordon.includes(pion)) && !r.some(x => x.vers === fin)) r.push(duo ? { vers: fin, lien: s, via, duo } : { vers: fin, lien: s, via }); } }
      else if (pion === 'echange' && jeu.echange && PT.estAnimal(pos[vers]) && !PT.compagnon(pl.cordon, pos[vers]) && lienEchange(pl, l) && accueille(pl, vers, pion) && accueille(pl, de, pos[vers])) r.push({ vers, lien: s, echange: true });
      else if (pl.lignes && lienEchange(pl, l) && (pion === 'lapin' || pion === 'boeuf') && PT.pouvoir(pl, pion)) {
        const c = pl.lignes[de + '>' + vers]; if (!c || pos[c]) continue;
        if (pion === 'lapin') { if (accueille(pl, c, pion) && !r.some(x => x.vers === c)) r.push({ vers: c, lien: s, via: [vers, c], saut: vers }); }
        else if (accueille(pl, vers, pion) && accueille(pl, c, pos[vers]) && !PT.compagnon(pl.cordon, pos[vers])) r.push({ vers, lien: s, via: [vers], pousse: c });
      }
    }
    if (pion === 'dragon' && jeu.vol && PT.pouvoir(pl, 'dragon')) for (const k in pos) if (!pos[k] && !special(pl, k) && accueille(pl, k, pion) && !r.some(x => x.vers === k)) r.push({ vers: k, lien: '', via: [k], vol: true });
    return r;
  };
  PT.appliquer = (pl, jeu, de, vers) => {
    const d = PT.destinations(pl, jeu, de).find(x => x.vers === vers);
    if (!d) return false;
    if (d.entre) { jeu.pos[de] = pl.file[jeu.file++]; return cliche(pl, jeu); }
    if (PT.pouvoir(pl, 'tigre')) { const a = ouTigre(jeu.pos); if (a && ouTigre(apres(jeu.pos, de, d)) !== a) jeu.traces = { ...jeu.traces, [a]: true }; }
    const { pos } = jeu; if (pl.liens.some(s => /[+*]/.test(s))) jeu.cycle = !jeu.cycle;
    if (d.tour) { const avant = d.tour.map(k => pos[k]); d.tour.forEach((_, i) => pos[d.tour[(i + 1) % avant.length]] = avant[i]); if (pl.gardien) jeu.ouvert = garde(pl, pos); prendre(pl, jeu); return true; }
    if (pos[de] === 'blanc') jeu.blanc--;
    if (d.echange) jeu.echange--;
    if (d.vol) jeu.vol--; if (/[{}]/.test(d.lien)) jeu.liane = !jeu.liane;
    if (d.lien.includes('~')) jeu.ponts[d.lien]--; if (d.lien in jeu.portes) jeu.portes[d.lien] = true;
    if (d.pousse) { pos[d.pousse] = pos[vers]; pos[vers] = null; if (d.pousse === pl.cle) jeu.ouvert = true; if (levier(pl, d.pousse)) jeu.bascule = !jeu.bascule; }
    [pos[de], pos[vers]] = [pos[vers], pos[de]]; if (pl.faces) pos[vers] = PT.dos(pl, pos[vers]);
    if (d.duo) { const x = d.duo; pos[x.vers] = pos[x.de]; pos[x.de] = null; if (x.lien.includes('~')) jeu.ponts[x.lien]--; if (x.lien in jeu.portes) jeu.portes[x.lien] = true; if ((pl.rds || []).includes(x.de)) jeu.ferme[x.de] = true; if (levier(pl, x.vers)) jeu.bascule = !jeu.bascule; }
    if ((pl.rds || []).includes(de)) jeu.ferme[de] = true;
    if (vers === pl.cle || (d.echange && de === pl.cle)) jeu.ouvert = true;
    if (levier(pl, vers) || (d.echange && levier(pl, de))) jeu.bascule = !jeu.bascule;
    if (pl.gardien) jeu.ouvert = garde(pl, pos);
    prendre(pl, jeu); return pl.file ? cliche(pl, jeu) : true;
  };
  /* Plateau en 3D : toutes les façons de tourner la forme sur elle-même. Le même arrangement vu d'un autre côté est le même modèle.
     Chaque rotation est donnée comme { case: case où elle arrive } ; la première ne change rien. */
  PT.rotations = pl => {
    const K = Object.keys(pl.ronds), n = K.length, c = [0, 1, 2].map(i => K.reduce((s, k) => s + pl.ronds[k][i], 0) / n), V = K.map(k => pl.ronds[k].map((x, i) => x - c[i]));
    const sc = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], pres = (a, b) => Math.abs(a - b) < .15, L = new Set(pl.liens.flatMap(s => { const l = PT.lireLien(s); return [l.a + ' ' + l.b, l.b + ' ' + l.a]; }));
    const r = [Object.fromEntries(K.map(k => [k, k]))], i0 = V.findIndex(v => sc(v, v) > .5), j0 = V.findIndex(v => { const x = cr(V[i0], v); return sc(x, x) > .5; }); if (j0 < 0) return r;
    const a = V[i0], b = V[j0], w = cr(a, b), aa = sc(a, a), bb = sc(b, b), ab = sc(a, b), det = aa * bb - ab * ab;
    const parts = V.map(v => { const p = sc(v, a), q = sc(v, b); return [(p * bb - q * ab) / det, (q * aa - p * ab) / det, sc(v, w) / sc(w, w)]; });      // chaque case écrite avec a, b et leur perpendiculaire
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      if ((i === i0 && j === j0) || !pres(sc(V[i], V[i]), aa) || !pres(sc(V[j], V[j]), bb) || !pres(sc(V[i], V[j]), ab)) continue;
      const x = cr(V[i], V[j]), m = {}, pris = new Set();
      const ok = parts.every(([p, q, s], k) => { const v = [0, 1, 2].map(t => p * V[i][t] + q * V[j][t] + s * x[t]), o = V.findIndex(u => Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]) < .3); if (o < 0 || pris.has(o)) return false; pris.add(o); m[K[k]] = K[o]; return true; });
      if (ok && (!pl.monstre || m[pl.monstre] === pl.monstre) && pl.liens.every(s => { const l = PT.lireLien(s); return L.has(m[l.a] + ' ' + m[l.b]); })) r.push(m);
    }
    return r;
  };
  /* le modèle vu de chaque côté, sans doublon */
  PT.modelesTournes = (pl, but) => { const vus = new Set(); return !pl.volume ? [but] : PT.rotations(pl).map(m => Object.fromEntries(Object.entries(but).map(([k, p]) => [m[k], p]))).filter(b => { const s = Object.keys(b).sort().map(k => k + b[k]).join(); return !vus.has(s) && vus.add(s); }); };
  PT.gagne = (pos, but) => Object.keys(but).every(k => pos[k] === but[k]);

  /* Rejoue une solution : la rend si elle gagne vraiment, sinon une liste vide. */
  /* la même vérification pour un niveau à deux modèles : on coupe la suite de coups là où le premier est réussi */
  PT.partager = (niv, coups) => {
    if (!niv.but2) return { solution: PT.verifier(niv, coups) }; const j = PT.debut(niv);
    for (let i = 0; i < coups.length; i++) { if (!PT.appliquer(niv.plateau, j, ...coups[i])) break; if (PT.gagne(j.pos, niv.but)) { const solution2 = PT.verifier({ plateau: niv.plateau, depart: Object.fromEntries(Object.entries(j.pos).filter(e => e[1])), but: niv.but2 }, coups.slice(i + 1)); if (solution2.length) return { solution: coups.slice(0, i + 1), solution2 }; break; } }
    return { solution: [] };
  };
  PT.verifier = (niv, coups) => { const j = PT.debut(niv); return coups.length && coups.every(m => PT.appliquer(niv.plateau, j, ...m)) && PT.reussi(niv.plateau, j, niv.but) ? coups : []; };

  /* ---------- solveur : A* pondéré, avance par petits paquets. poids 1 = presque toujours le minimum ----------
     Avec `large`, la recherche avance coup par coup en ne gardant que les `large` meilleures positions : elle trouve les chemins très longs.
     Avec `limite`, elle abandonne tout chemin qui dépasserait ce nombre de coups.
     Tout est rangé dans de grands tableaux de nombres : c'est moins joli, mais bien plus rapide sur un téléphone. */
  const HASARD = [12345, 67890].map(z => Int32Array.from({ length: 160 * 32 }, () => { z = z + 0x6D2B79F5 | 0; let t = Math.imul(z ^ z >>> 15, 1 | z); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return (t ^ t >>> 14) | 0; }));
  const reserve = [];                             // tableaux d'une recherche finie, prêts à resservir
  const tables = taille => {
    const i = reserve.findIndex(r => r.taille >= taille); if (i >= 0) return reserve.splice(i, 1)[0];
    return { taille, cap: 0, tete: new Int32Array(1 << 16) };
  };
  const agrandir = (r, cap) => {
    const plus = (A, k, n) => { const t = new A(n); if (r[k]) t.set(r[k]); r[k] = t; };
    plus(Uint8Array, 'etats', cap * r.taille); plus(Uint16Array, 'g', cap); plus(Uint16Array, 'h', cap); plus(Uint16Array, 'coup', cap);
    for (const k of ['pere', 'h1', 'h2', 'suite']) plus(Int32Array, k, cap);
    r.cap = cap;
  };
  /* la table qui retrouve une position : elle part petite et grandit avec la recherche, pour rester dans la mémoire rapide */
  const annuaire = (r, taille) => { r.annuaires = r.annuaires || {}; return r.index = (r.annuaires[taille] = r.annuaires[taille] || new Int32Array(taille)).fill(-1); };
  /* Photo : on regarde toutes les positions, de proche en proche. La première solution trouvée est donc la plus courte, et si rien n'est trouvé, c'est vraiment perdu.
     Une position = un octet par case, puis blanc, échange, un compteur par pont, la file et la photo. */
  const photographe = (pl, jeu, max, limite) => {
    const ids = Object.keys(pl.ronds), n = ids.length, m = pl.file.length, noms = [null, ...pl.file, 'noir'], num = p => p ? noms.indexOf(p) : 0, porte = ids.indexOf(pl.porte), vise = ids.map(k => num(pl.cliche[k])), ponts = pl.liens.filter(s => s.includes('~'));
    const iB = n, iE = n + 1, iP = n + 2, iF = iP + ponts.length, iC = iF + 1, T = iC + 1, tB = num('blanc'), tE = num('echange'), noir = m + 1, voies = ids.map(() => []);
    for (const s of pl.liens) { const l = PT.lireLien(s), a = ids.indexOf(l.a), b = ids.indexOf(l.b), j = ponts.indexOf(s); voies[a].push([b, l.rouge, j, l.simple]); if (!l.sens) voies[b].push([a, l.rouge, j, l.simple]); }
    let cap = 1 << 13, etats = new Uint8Array(cap * T), pere = new Int32Array(cap), coup = new Uint16Array(cap), index = new Int32Array(cap * 4).fill(-1), N = 0, i = 0, fini = null, but = -1, coupe = false; const t = new Uint8Array(T);
    const cle = (A, o) => { let h = 2166136261; for (let k = 0; k < T; k++) h = Math.imul(h ^ A[o + k], 16777619); return (h ^ h >>> 15) & index.length - 1; };
    const ranger = (p, c) => {
      if (!t[iC] && t[iF] === m) { let k = 0; while (k < n && t[k] === vise[k]) k++; if (k === n) { t[iC] = 1; t[iF] = 0; } }
      while (t[iC] && t[iF] < m && t[porte] === t[iF] + 1) { t[porte] = 0; t[iF]++; }
      let q = cle(t, 0), o; while ((o = index[q]) >= 0) { let k = 0; while (k < T && etats[o * T + k] === t[k]) k++; if (k === T) return; q = q + 1 & index.length - 1; }
      if (N === cap) { cap *= 2; const e = new Uint8Array(cap * T), a = new Int32Array(cap), b = new Uint16Array(cap); e.set(etats); a.set(pere); b.set(coup); etats = e; pere = a; coup = b; index = new Int32Array(cap * 4).fill(-1); for (let k = 0; k < N; k++) { let u = cle(etats, k * T); while (index[u] >= 0) u = u + 1 & index.length - 1; index[u] = k; } q = cle(t, 0); while (index[q] >= 0) q = q + 1 & index.length - 1; }
      etats.set(t, N * T); pere[N] = p; coup[N] = c; index[q] = N; if (t[iC] && t[iF] === m && but < 0) but = N; N++;
    };
    ids.forEach((k, a) => t[a] = num(jeu.pos[k])); t[iB] = jeu.blanc; t[iE] = jeu.echange; ponts.forEach((s, j) => t[iP + j] = jeu.ponts[s]); t[iF] = jeu.file; t[iC] = jeu.photo ? 1 : 0; ranger(-1, 0);
    let bord = 1, loin = 0;      // les positions avant `bord` sont à `loin` coups du départ
    return {
      get explores() { return i; }, get coupe() { return coupe; },
      avancer(budget = 5000) {
        while (fini === null && budget-- > 0) {
          if (but >= 0) { const r = []; for (let q = but; pere[q] >= 0; q = pere[q]) r.push([ids[coup[q] >> 5], ids[coup[q] & 31]]); fini = r.length <= limite && r.reverse(); break; }
          if (i === bord) { bord = N; loin++; } if (i >= N || loin >= limite || N > max) { coupe = N > max; fini = false; break; }
          const o = i * T, mettre = () => { for (let k = 0; k < T; k++) t[k] = etats[o + k]; };
          if (!etats[o + iC] && etats[o + iF] < m && !etats[o + porte]) { mettre(); t[porte] = ++t[iF]; ranger(i, porte << 5 | porte); }
          for (let a = 0; a < n; a++) {
            const j = etats[o + a]; if (!j || (j === tB && !etats[o + iB])) continue;
            for (const [b, rouge, p, simple] of voies[a]) {
              const w = etats[o + b];
              if (w) { if (j === tE && etats[o + iE] && simple && w !== noir && w !== tB) { mettre(); t[a] = w; t[b] = j; t[iE] = 0; ranger(i, a << 5 | b); } continue; }
              if ((j === noir) !== rouge || (p >= 0 && !etats[o + iP + p])) continue;
              mettre(); t[a] = 0; t[b] = j; if (j === tB) t[iB]--; if (p >= 0) t[iP + p]--; ranger(i, a << 5 | b);
            }
          }
          i++;
        }
        return fini === null ? undefined : fini || null;
      }
    };
  };
  PT.solveur = function (pl, jeu, but, poids = 3, max = 200000, large = 0, limite = Infinity) {
    if (pl.file) return photographe(pl, jeu, 2e6, limite);
    /* Les jetons absents du modèle vont où ils veulent. Ceux que rien ne distingue comptent pour un seul et même jeton : il y a beaucoup moins de positions à regarder. */
    const aPrendre = !!pl.posee && !jeu.porteur, speciaux = [pl.gardien, pl.porteur, jeu.porteur, pl.poseur, ...(pl.faces || []), ...(pl.cordon || []), ...(pl.jumeaux || [])], libres = Object.values(jeu.pos).filter(p => p && !Object.values(but).includes(p)), pareil = libres.filter(p => !aPrendre && PT.estAnimal(p) && !PT.pouvoir(pl, p) && !Object.values(pl.enclos || {}).includes(p) && !speciaux.includes(p) && !PT.couples(pl).flat().includes(p)), pions = Object.values(but).concat(libres.filter(p => !pareil.includes(p)), pareil.slice(0, 1)), quel = p => pareil.includes(p) ? rebut : pions.indexOf(p), rebut = pions.length - 1; for (const f of pl.faces || []) if (!pions.includes(f)) pions.push(f);
    const dos = pions.map(p => pions.indexOf(PT.dos(pl, p))), duo = pions.map(p => pions.indexOf(PT.compagnon(pl.cordon, p) || PT.compagnon(pl.jumeaux, p))), liesA = pions.map(p => !!PT.compagnon(pl.cordon, p)), tQ = pions.indexOf(pl.poseur) + 1, aDeux = duo.some(x => x >= 0);
    const ids = Object.keys(pl.ronds), n = ids.length, roues = Object.values(pl.roues || {}).map(t => t.map(k => ids.indexOf(k))), noms = ids.concat(Object.keys(pl.roues || {})), idx = Object.fromEntries(ids.map((k, i) => [k, i]));
    const ponts = pl.liens.filter(s => s.includes('~')), serrures = pl.porteur || pl.posee ? pl.liens.filter(s => s.includes('=')) : [], rds = (pl.rds || []).map(k => idx[k]);
    const iR = n + ponts.length + serrures.length, plaque = pl.plaque ? idx[pl.plaque] : -1, iB = iR + rds.length, iE = iB + 1, iO = iE + 1, iP = iO + 1, iC = iP + 1, iL = iC + 1, iV = iL + 1, tT = PT.pouvoir(pl, 'tigre') ? pions.indexOf('tigre') : -1, iT = iV + 1, T = iT + (tT < 0 ? 0 : n);   // places, puis compteurs : ponts, portes à clé ouvertes, RDS fermées, blanc, échange, cadenas ouvert, portes basculées, nuit, lianes basculées, vol du dragon, cases quittées par le tigre
    const cads = pl.cle && !pl.porteur && pl.liens.some(x => x.includes('=')), clef = cads && !pl.gardien ? idx[pl.cle] : -1, poste = cads && pl.gardien ? idx[pl.cle] : -1, tG = pions.indexOf(pl.gardien) + 1, duels = PT.couples(pl).map(c => c.map(p => pions.indexOf(p) + 1)).filter(c => c[0] && c[1]), tB = pions.indexOf('blanc'), tE = pions.indexOf('echange'), levs = ids.map(k => levier(pl, k)), portes = levs.includes(true), cycle = pl.liens.some(s => /[+*]/.test(s)), lianes = pl.liens.some(s => /[{}]/.test(s));
    const tL = PT.pouvoir(pl, 'lapin') ? pions.indexOf('lapin') : -1, tP = PT.pouvoir(pl, 'boeuf') ? pions.indexOf('boeuf') : -1, tD = PT.pouvoir(pl, 'dragon') ? pions.indexOf('dragon') : -1, admis = pions.map(p => ids.map(k => accueille(pl, k, p))), lignes = ids.map(() => []);      // lignes[u] : v, c, v, c… = la case voisine et celle d'après, tout droit
    if (tL >= 0 || tP >= 0) for (const k in pl.lignes) { const [a, b] = k.split('>'); lignes[idx[a]].push(idx[b], idx[pl.lignes[k]]); }
    const sortie = pions.map(() => ids.map(() => [])), troc = ids.map(() => []);
    for (const s of pl.liens) {
      const l = PT.lireLien(s), a = idx[l.a], b = idx[l.b], serrure = serrures.indexOf(s), j = serrure < 0 ? ponts.indexOf(s) : ponts.length + serrure, v = serrure >= 0 ? 8 : l.grille ? 10 : l.verrou ? 1 : l.porte ? 1 + l.porte : l.astre ? 3 + l.astre : l.liane ? 5 + l.liane : 0;
      if (l.pont && !jeu.ponts[s]) continue;      // pont tombé : plus personne n'y passera
      pions.forEach((p, t) => { const w = v !== 8 ? v : p === pl.porteur ? 9 : pl.posee ? 11 : 8; if (!jeu.ferme[l.b] && PT.droit(pl, l, l.a, p)) sortie[t][a].push(b, j, w); if (!jeu.ferme[l.a] && PT.droit(pl, l, l.b, p)) sortie[t][b].push(a, j, w); });      // 8 : porte à clé, 9 : la même pour celui qui a la clé, 10 : grille, 11 : porte à clé quand la clé se ramasse
      if (lienEchange(pl, l)) { troc[a].push(b); troc[b].push(a); }
    }
    /* glace : `apres1[t][a * n + b]` = case suivante quand le pion t arrive de a sur la case gelée b, -1 s'il s'y arrête. `un[t][a]` = tout ce que le pion peut atteindre en un coup, roues comprises. */
    const gel = (pl.glace || []).length, apres1 = pions.map(p => { const s = new Int8Array(n * n).fill(-1); if (gel) for (const k in pl.suite) { const [a, b] = k.split('>'), c = pl.suite[k]; if (!(p === 'blanc' && special(pl, c)) && accueille(pl, c, p)) s[idx[a] * n + idx[b]] = idx[c]; } return s; });
    const un = sortie.map((S, t) => S.map((E, u) => { const r = []; for (let e = 0; e < E.length; e += 3) for (let a = u, b = E[e], c; b >= 0; c = apres1[t][a * n + b], a = b, b = c) r.push(b); for (const C of roues) { const i = C.indexOf(u); if (i >= 0) r.push(C[(i + 1) % C.length]); }
      if (t === tL) for (let q = 1; q < lignes[u].length; q += 2) r.push(lignes[u][q]); if (tP >= 0) lignes.forEach(l => { for (let q = 0; q < l.length; q += 2) if (l[q] === u && admis[t][l[q + 1]]) r.push(l[q + 1]); }); return r; }));
    const animal = pions.map(PT.estAnimal), roue = ids.map((_, i) => rds.indexOf(i)), cible = pions.map(p => { const k = Object.keys(but).find(k => but[k] === p); return k === undefined ? -1 : idx[k]; });
    /* distance de chaque case au but. Hors d'atteinte en marchant, un animal peut encore y arriver grâce au jeton d'échange : on compte alors 2000 (1000 pour le jeton lui-même). */
    const LOIN = pions.map((p, t) => animal[t] ? 2000 : t === tE ? 1000 : 9000);
    const dist = pions.map((p, t) => {
      if (cible[t] < 0) return Array(n).fill(0);
      const d = Array(n).fill(LOIN[t]); d[cible[t]] = 0; const f = [cible[t]];
      for (let i = 0; i < f.length; i++) for (let u = 0; u < n; u++)
        if (d[u] === LOIN[t] && un[t][u].includes(f[i])) { d[u] = d[f[i]] + 1; f.push(u); }
      return d;
    });
    /* un jeton à deux faces : sa distance compte aussi le bon côté */
    if (pl.faces) { const [a, b] = pl.faces.map(f => pions.indexOf(f)), t0 = cible[a] >= 0 ? a : b; if (cible[t0] >= 0) { for (const t of [a, b]) dist[t].fill(2000); dist[t0][cible[t0]] = 0; const f = [[t0, cible[t0]]]; for (const [t, v] of f) for (let u = 0; u < n; u++) { const o = dos[t]; if (dist[o][u] === 2000 && un[o][u].includes(v)) { dist[o][u] = dist[t][v] + 1; f.push([o, u]); } } } else for (const t of [a, b]) dist[t].fill(0); }
    /* jumeaux : pas[u * n + v][p] = où le même pas mène depuis p */
    const pas = pl.jumeaux ? Array.from({ length: n * n }, () => new Int8Array(n).fill(-1)) : null; if (pas) for (const k in pl.pas) { const [a, b] = k.split('>'); for (const p in pl.pas[k]) pas[idx[a] * n + idx[b]][idx[p]] = idx[pl.pas[k][p]]; }
    const envol = tD < 0 ? null : dist[tD].map((d, i) => cible[tD] < 0 || special(pl, ids[cible[tD]]) ? d : Math.min(d, 1));      // tant qu'il peut voler, le dragon est à un coup de tout
    const perdu = (h, ech) => h >= (ech ? 4000 : 1000);
    const [Z1, Z2] = HASARD, R = tables(T); if (!R.cap) agrandir(R, 1 << 14); annuaire(R, 1 << 13); R.tete.fill(-1);
    const s0 = new Uint8Array(T), compte = !roues.length && tP < 0 && !aDeux, saut = Math.max(tP < 0 && !aDeux ? 1 : 2, ...roues.map(C => C.length));   // une roue rapproche plusieurs jetons d'un coup, et emporte le jeton blanc sans user ses déplacements
    for (const k in jeu.pos) if (jeu.pos[k]) s0[idx[k]] = quel(jeu.pos[k]) + 1;
    ponts.forEach((s, j) => s0[n + j] = jeu.ponts[s]); serrures.forEach((s, j) => s0[n + ponts.length + j] = jeu.portes[s] ? 1 : 0); rds.forEach((_, j) => s0[iR + j] = jeu.ferme[pl.rds[j]] ? 1 : 0);
    s0[iB] = tB < 0 ? 0 : jeu.blanc; s0[iE] = tE < 0 ? 0 : jeu.echange; s0[iO] = pl.posee ? jeu.porteur ? pions.indexOf(jeu.porteur) + 1 : 0 : cads && jeu.ouvert ? 1 : 0; s0[iP] = portes && jeu.bascule ? 1 : 0; s0[iC] = cycle && jeu.cycle ? 1 : 0; s0[iL] = lianes && jeu.liane ? 1 : 0; s0[iV] = tD < 0 ? 0 : jeu.vol; if (tT >= 0) for (const k in jeu.traces) s0[iT + idx[k]] = 1;
    let couche = [], apres = [], rang = 0, tri = false, N = 0, bas = 65535, explores = 0, fini = null, coupe = false, nc = 0, x1 = 0, x2 = 0, b0 = 0;
    const C = new Uint8Array(64), met = (c, v) => { const w = R.etats[b0 + c]; x1 ^= Z1[c * 32 + w] ^ Z1[c * 32 + v]; x2 ^= Z2[c * 32 + w] ^ Z2[c * 32 + v]; C[nc++] = c; C[nc++] = v; };
    const place = (a, b) => { const M = R.index.length - 1; let t = (a ^ Math.imul(b, 31)) & M, o; while ((o = R.index[t]) >= 0 && !(R.h1[o] === a && R.h2[o] === b)) t = t + 1 & M; return t; };
    /* des rivaux côte à côte : ce coup n'existe pas */
    const lieu = new Int8Array(32), voisin = duels.length ? ids.map(a => ids.map(b => relies(pl).has(a + ' ' + b))) : null;
    const fache = p => { const d = p * T; lieu.fill(-1); for (let u = 0; u < n; u++) lieu[R.etats[d + u]] = u; for (let q = 0; q < nc; q += 2) if (C[q] < n && C[q + 1]) lieu[C[q + 1]] = C[q]; return duels.some(([a, b]) => voisin[lieu[a]][lieu[b]]); };
    const auPoste = p => { let t = R.etats[p * T + poste]; for (let q = 0; q < nc; q += 2) if (C[q] === poste) t = C[q + 1]; const v = tG && t === tG ? 1 : 0; if (v !== R.etats[p * T + iO]) met(iO, v); };
    const terre = aPrendre ? idx[pl.posee] : -1, ramasse = p => { if (R.etats[p * T + iO]) return; let t = R.etats[p * T + terre]; for (let q = 0; q < nc; q += 2) if (C[q] === terre) t = C[q + 1]; if (t && animal[t - 1]) met(iO, t); };      // la clé par terre : iO dit qui l'a prise
    /* le tigre bouge : jamais vers une case déjà quittée, et celle qu'il quitte se ferme pour lui */
    const pister = p => { const d = p * T; for (let q = 0, m = nc; q < m; q += 2) if (C[q] < n && C[q + 1] === tT + 1) { if (R.etats[d + iT + C[q]]) return false; for (let u = 0; u < n; u++) if (R.etats[d + u] === tT + 1) { met(iT + u, 1); break; } return true; } return true; };
    const poser = (g, h, p, coup, ech) => {       // range la position C, tirée de la position p, si on ne la connaît pas déjà en aussi court
      if (g + (compte ? h % 1000 - (ech ? 1 : 0) : Math.ceil(h % 1000 / saut)) > limite) return;   // trop loin du but pour les coups qui restent
      if (p >= 0) { if (voisin && fache(p)) return; if (tT >= 0 && !pister(p)) return; if (poste >= 0) auPoste(p); if (terre >= 0) ramasse(p); }
      let t = place(x1, x2); const o = R.index[t]; if (o >= 0 && R.g[o] <= g) return;
      if (N >= R.cap) agrandir(R, R.cap * 2);
      if (N * 2 >= R.index.length) { annuaire(R, R.index.length * 4); for (let i = 0; i < N; i++) R.index[place(R.h1[i], R.h2[i])] = i; t = place(x1, x2); }
      const i = N++, d = i * T; if (p >= 0) R.etats.copyWithin(d, p * T, p * T + T); else R.etats.set(s0, d);
      for (let q = 0; q < nc; q += 2) R.etats[d + C[q]] = C[q + 1];
      R.g[i] = g; R.h[i] = h; R.pere[i] = p; R.coup[i] = coup; R.h1[i] = x1; R.h2[i] = x2; R.index[t] = i;
      if (large) { apres.push(i); return; }
      const reste = h % 1000 + (h >= 1000 ? 6 : 0), f = Math.min(65534, Math.round((g + poids * (reste && R.etats[d + iE] ? reste - 1 : reste)) * 4));   // un échange peut rapprocher deux pions d'un coup
      R.suite[i] = R.tete[f]; R.tete[f] = i; if (f < bas) bas = f;
    };
    /* avec des roues, la distance se compte à une rotation près : un anneau dans le bon ordre mais décalé de deux crans est à deux coups, pas à douze */
    const tour1 = ids.map((_, i) => roues.findIndex(C => C.includes(i))), essai = new Uint8Array(n);
    const estimer = (E, o) => {
      let vol = E[o + iV]; for (let i = 0; i < n; i++) essai[i] = E[o + i]; for (let q = 0; q < nc; q += 2) if (C[q] < n) essai[C[q]] = C[q + 1]; else if (C[q] === iV) vol = C[q + 1];
      const D = t => t === tD && vol ? envol : dist[t];
      let s = 0; for (let i = 0; i < n; i++) if (essai[i] && tour1[i] < 0) s += D(essai[i] - 1)[i];
      for (let q = 0; q < roues.length; q++) { const A = roues[q], L = A.length; let m = 1e9; for (let k = 0; k < L; k++) { let x = k; for (let i = 0; i < L; i++) { const t = essai[A[i]]; if (t && tour1[A[i]] === q) x += D(t - 1)[A[(i + k) % L]]; } if (x < m) m = x; } s += m; }
      return s;
    };
    let h0 = 0; if (compte) { for (let i = 0; i < n; i++) if (s0[i]) h0 += (s0[i] - 1 === tD && s0[iV] ? envol : dist[s0[i] - 1])[i]; } else h0 = estimer(s0, 0);
    for (let i = 0; i < T; i++) { x1 ^= Z1[i * 32 + s0[i]]; x2 ^= Z2[i * 32 + s0[i]]; }
    const uB = tB < 0 ? -1 : s0.subarray(0, n).indexOf(tB + 1);
    /* à distance égale du but, mieux vaut garder ses ponts, ses roues de secours, son échange et ses coups de jeton blanc */
    const note = i => { const d = i * T; let k = R.h[i] * 4 - 3 * R.etats[d + iB] - 4 * R.etats[d + iE]; for (let q = n; q < iR; q++) k -= R.etats[d + q]; for (let q = iR; q < iB; q++) k += 3 * R.etats[d + q]; return k; };
    const finir = r => { fini = r; if (reserve.length < 2) reserve.push(R); return r; };
    if (perdu(h0, s0[iE]) || (compte && uB >= 0 && dist[tB][uB] > s0[iB])) fini = false; else poser(0, h0, -1, 0, s0[iE]);
    return {
      get explores() { return explores; }, get coupe() { return coupe; },
      avancer(budget = 5000) {                    // undefined : à poursuivre ; null : pas trouvé ; sinon la liste des coups
        if (fini !== null) return fini || null;
        while (budget-- > 0) {
          let i;
          if (large) {
            if (rang >= couche.length) { couche = apres.sort((a, b) => note(a) - note(b) || R.h1[a] - R.h1[b]); apres = []; rang = 0; if (couche.length > large) { couche.length = large; tri = true; } }
            if (!couche.length || explores > max) { coupe = tri || couche.length > 0; finir(false); return null; }
            i = couche[rang++];
          } else {
            while (bas < 65535 && R.tete[bas] < 0) bas++;
            if (bas >= 65535 || explores > max) { coupe = bas < 65535; finir(false); return null; }
            i = R.tete[bas]; R.tete[bas] = R.suite[i];
          }
          const h = R.h[i], g = R.g[i];
          if (h === 0) { const r = []; for (let q = i; R.pere[q] >= 0; q = R.pere[q]) r.push([noms[R.coup[q] >> 5], noms[R.coup[q] & 31]]); return finir(r.reverse()); }
          if (R.index[place(R.h1[i], R.h2[i])] !== i) continue;   // retrouvée depuis par un chemin plus court
          explores++; b0 = i * T;
          for (let u = 0; u < n; u++) {
            const t = R.etats[b0 + u] - 1; if (t < 0 || (t === tB && !R.etats[b0 + iB])) continue;
            const E = sortie[t][u], vol = t === tD && R.etats[b0 + iV], dt = vol ? envol : dist[t], ech = R.etats[b0 + iE]; let marche = 0;      // marche : les cases atteintes sans voler
            for (let e = 0; e < E.length; e += 3) {
              let v = E[e]; const j = E[e + 1], S = R.etats, z = E[e + 2] !== 11 ? E[e + 2] : S[b0 + iO] === t + 1 ? 9 : 8;
              if (S[b0 + v] || (j >= 0 && z !== 9 && !S[b0 + n + j]) || (z === 1 && !S[b0 + iO]) || (z === 10 && (u === plaque || S[b0 + plaque] !== tQ)) || (z > 1 && z < 8 && !(z & 1) === !!S[b0 + (z < 4 ? iP : z < 6 ? iC : iL)]) || (roue[v] >= 0 && S[b0 + iR + roue[v]])) continue;
              if (gel) for (let a = u, c; (c = apres1[t][a * n + v]) >= 0 && !S[b0 + c] && !(roue[c] >= 0 && S[b0 + iR + roue[c]]); ) { a = v; v = c; }
              let p2 = -1, c2 = -1, j2 = -1, z2 = 0;
              if (duo[t] >= 0) {      // le deuxième de la paire
                for (let k = 0; k < n; k++) if (S[b0 + k] === duo[t] + 1) { p2 = k; break; }
                if (p2 >= 0) { c2 = liesA[t] ? u : pas[u * n + v][p2]; if (c2 === v || (c2 >= 0 && (roue[c2] >= 0 && (c2 === u || S[b0 + iR + roue[c2]]) || (c2 !== u && S[b0 + c2])))) c2 = -1;
                  if (c2 >= 0) { const F = sortie[duo[t]][p2]; let f = 0; while (f < F.length && F[f] !== c2) f += 3; if (f >= F.length) c2 = -1; else { j2 = F[f + 1]; z2 = F[f + 2] !== 11 ? F[f + 2] : S[b0 + iO] === duo[t] + 1 ? 9 : 8; if ((j2 >= 0 && z2 !== 9 && !S[b0 + n + j2]) || (z2 === 1 && !S[b0 + iO]) || (z2 === 10 && (u === plaque || p2 === plaque || S[b0 + plaque] !== tQ)) || (z2 > 1 && z2 < 8 && !(z2 & 1) === !!S[b0 + (z2 < 4 ? iP : z2 < 6 ? iC : iL)])) c2 = -1; } }
                  if (c2 < 0 && liesA[t]) continue; }
              }
              marche |= 1 << v; let nh = h - dt[u] + (dos[t] === t ? dt : dist[dos[t]])[v]; if (compte && (perdu(nh, ech) || (t === tB && dt[v] >= S[b0 + iB]))) continue;
              nc = 0; x1 = R.h1[i]; x2 = R.h2[i]; met(v, dos[t] + 1); if (c2 !== u) met(u, 0); if (c2 >= 0) { met(p2, 0); met(c2, duo[t] + 1); if (j2 >= 0 && z2 < 8) met(n + j2, S[b0 + n + j2] - 1); if (z2 === 9 && !S[b0 + n + j2]) met(n + j2, 1); if (roue[p2] >= 0) met(iR + roue[p2], 1); }
              if (t === tB) met(iB, S[b0 + iB] - 1); if (j >= 0 && z < 8) met(n + j, S[b0 + n + j] - 1); if (z === 9 && !S[b0 + n + j]) met(n + j, 1);
              if (roue[u] >= 0) met(iR + roue[u], 1); if (v === clef && !S[b0 + iO]) met(iO, 1); if (levs[v] !== (c2 >= 0 && levs[c2])) met(iP, 1 - S[b0 + iP]); if (cycle) met(iC, 1 - S[b0 + iC]); if (z === 6 || z === 7) met(iL, 1 - S[b0 + iL]);
              if (!compte && perdu(nh = estimer(R.etats, b0), ech)) continue;
              poser(g + 1, nh, i, u << 5 | v, ech);
            }
            /* le saut du lapin, la poussée du bœuf, le vol du dragon */
            if (t === tL || t === tP) for (let q = 0; q < lignes[u].length; q += 2) {
              const v = lignes[u][q], c = lignes[u][q + 1], S = R.etats, w = S[b0 + v]; if (!w || S[b0 + c]) continue; const f = t === tL ? c : v;
              if (!admis[t][f] || (t === tP && (!admis[w - 1][c] || liesA[w - 1]))) continue; let nh = h - dt[u] + dt[f]; if (compte && perdu(nh, ech)) continue;
              nc = 0; x1 = R.h1[i]; x2 = R.h2[i]; if (t === tP) met(c, w); met(f, t + 1); met(u, 0); if (cycle) met(iC, 1 - S[b0 + iC]);
              if ((f === clef || (t === tP && c === clef)) && !S[b0 + iO]) met(iO, 1); if (levs[f] !== (t === tP && levs[c])) met(iP, 1 - S[b0 + iP]);
              if (!compte && perdu(nh = estimer(S, b0), ech)) continue; poser(g + 1, nh, i, u << 5 | f, ech);
            }
            if (vol) for (let v = 0; v < n; v++) {
              const S = R.etats; if (S[b0 + v] || marche >> v & 1 || !admis[t][v] || special(pl, ids[v])) continue; let nh = h - dt[u] + dist[t][v]; if (compte && perdu(nh, ech)) continue;
              nc = 0; x1 = R.h1[i]; x2 = R.h2[i]; met(v, t + 1); met(u, 0); met(iV, S[b0 + iV] - 1); if (cycle) met(iC, 1 - S[b0 + iC]); if (roue[u] >= 0) met(iR + roue[u], 1);
              if (v === clef && !S[b0 + iO]) met(iO, 1); if (levs[v]) met(iP, 1 - S[b0 + iP]); if (!compte && perdu(nh = estimer(S, b0), ech)) continue; poser(g + 1, nh, i, u << 5 | v, ech);
            }
            if (t === tE && ech) for (const v of troc[u]) {
              const w = R.etats[b0 + v] - 1; if (w < 0 || !animal[w] || liesA[w] || !admis[t][v] || !admis[w][u]) continue; const dw = w === tD && R.etats[b0 + iV] ? envol : dist[w];
              let nh = h - dt[u] + dt[v] - dw[v] + dw[u]; if (compte && perdu(nh, 0)) continue;
              nc = 0; x1 = R.h1[i]; x2 = R.h2[i]; met(v, t + 1); met(u, w + 1); met(iE, 0);
              if ((v === clef || u === clef) && !R.etats[b0 + iO]) met(iO, 1); if (levs[v] || levs[u]) met(iP, 1 - R.etats[b0 + iP]); if (cycle) met(iC, 1 - R.etats[b0 + iC]); if (!compte && perdu(nh = estimer(R.etats, b0), 0)) continue; poser(g + 1, nh, i, u << 5 | v, 0);
            }
          }
          for (let q = 0; q < roues.length; q++) {
            const T1 = roues[q], ech = R.etats[b0 + iE]; let nh; nc = 0; x1 = R.h1[i]; x2 = R.h2[i];
            for (let k = 0; k < T1.length; k++) { const b = T1[(k + 1) % T1.length], t = R.etats[b0 + T1[k]]; if (t !== R.etats[b0 + b]) met(b, t); }
            const tourne = nc > 0; if (cycle) met(iC, 1 - R.etats[b0 + iC]);
            if ((tourne || cycle) && !perdu(nh = estimer(R.etats, b0), ech)) poser(g + 1, nh, i, (n + q) << 5 | (n + q), ech);
          }
        }
        return undefined;
      }
    };
  };
  /* Raccourcit une solution trop longue en refaisant de petits bouts de chemin. */
  function* raccourcir(pl, jeu, but, coups, budget) {
    const copie = j => JSON.parse(JSON.stringify(j)), rejouer = c => { const j = copie(jeu), r = [copie(j)]; for (const m of c) { if (!PT.appliquer(pl, j, ...m)) return null; r.push(copie(j)); } return PT.gagne(j.pos, but) ? r : null; };
    let etapes = rejouer(coups);
    for (const w of [24, 36]) for (let i = coups.length - w; i > -w && budget > 0; i -= 8) {
      const a = Math.max(0, i), b = Math.min(coups.length, a + w), vise = Object.fromEntries(Object.entries(etapes[b].pos).filter(e => e[1]));
      const s = PT.solveur(pl, etapes[a], vise, 1.3, 6000); let c; while ((c = s.avancer(300)) === undefined) yield; budget -= s.explores;
      if (!c || c.length >= b - a) continue;
      const n = [...coups.slice(0, a), ...c, ...coups.slice(b)], e = rejouer(n); if (e) { coups = n; etapes = e; }
    }
    return coups;
  }
  /* Cherche une solution par petites tranches : { coups, sur }. Sans coups, `sur` dit si c'est vraiment perdu dans la limite de coups (tout a été essayé) ou seulement introuvable. */
  PT.trouver = function* (pl, jeu, but, essais = PT.ESSAIS, limite = Infinity) {
    for (const e of pl.roues && essais.length > 1 ? essais.slice(1) : essais) {   // avec des roues, avancer coup par coup donne tout de suite de bien meilleurs chemins
      const [poids, max, large = 0] = e, s = PT.solveur(pl, jeu, but, poids, max, large, limite); let c; while ((c = s.avancer(300)) === undefined) yield e;
      if (c) return { coups: c.length > 30 && !pl.file ? yield* raccourcir(pl, jeu, but, c, 120000) : c, sur: true };
      if (!s.coupe) return { coups: null, sur: true };
    }
    return { coups: null, sur: false };
  };
  PT.resoudre = (niv, poids, max) => PT.solveur(niv.plateau, PT.debut(niv), niv.but, poids, max).avancer(Infinity);

  /* ---------- hasard reproductible ---------- */
  PT.hasard = graine => () => {
    graine = graine + 0x6D2B79F5 | 0; let t = Math.imul(graine ^ graine >>> 15, 1 | graine);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  PT.brasser = (a, r) => { a = a.slice(); for (let i = a.length; i > 1;) { const j = r() * i-- | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* Mélange à l'envers depuis le modèle, en respectant toutes les limites : le niveau obtenu est toujours faisable. */
  PT.melanger = function (pl, but, pas, r) {
    const pos = {}, L = pl.liens.map(s => [s, PT.lireLien(s)]), ponts = {}, usee = {}; let blanc = PT.REGLES.blanc, ech = PT.REGLES.echange, avant = '';
    for (const k in pl.ronds) pos[k] = but[k] || null;
    const encombre = () => pos[pl.monstre] || (pl.rds || []).some(k => pos[k]);
    for (let i = 0; i < pas || (encombre() && i < pas + 400); i++) {
      const c = [];
      for (const [s, l] of L) for (const [de, vers] of [[l.a, l.b], [l.b, l.a]]) {
        const p = pos[vers]; if (!p) continue;    // on remonte le temps : p était en `de` et a joué vers `vers`
        if (i < pas && (pl.rds || []).includes(vers) && r() < .97) continue;   // garder la roue de secours ouverte, sinon tout se bloque trop tôt
        if (!pos[de]) {
          if (!PT.droit(pl, l, de, p) || (p === 'blanc' && !blanc) || (l.pont && (ponts[s] || 0) >= PT.REGLES.pont) || usee[de]) continue;
          c.push([de, vers, s]); if (p === 'noir') c.push([de, vers, s], [de, vers, s]);
        } else if (p === 'echange' && ech && PT.estAnimal(pos[de]) && lienEchange(pl, l)) c.push([de, vers, s]);
      }
      if (!c.length) break;
      const d = c.filter(m => m[0] + m[1] !== avant), [de, vers, s] = (d.length ? d : c)[r() * (d.length || c.length) | 0];
      if (pos[vers] === 'blanc') blanc--; if (pos[de]) ech--; if (s.includes('~')) ponts[s] = (ponts[s] || 0) + 1;
      if ((pl.rds || []).includes(vers)) usee[vers] = 1;
      [pos[de], pos[vers]] = [pos[vers], pos[de]]; avant = vers + de;
    }
    return encombre() ? null : pos;
  };
  /* Mélange en jouant au hasard depuis le modèle : pour la glace, les portes et les roues, dont on ne peut pas remonter le temps. Rien ne dit que le retour existe : c'est au solveur de le vérifier. */
  PT.brouiller = function (pl, but, pas, r) {
    if (PT.pouvoir(pl, 'tigre')) pl = { ...pl, pouvoirs: pl.pouvoirs.filter(p => p !== 'tigre') };      // pendant le mélange, le tigre va où il veut
    if (pl.posee) pl = { ...pl, posee: undefined };      // la clé par terre : portes ouvertes à tous pendant le mélange
    if (pl.gardien && r() < .6) pl = { ...pl, gardien: undefined };      // les cadenas grands ouverts pour ce mélange : sinon on ne les passerait presque jamais
    if (pl.porteur && r() < .6) pl = { ...pl, porteur: undefined }; if (pl.plaque && r() < .6) pl = PT.preparer({ ...pl, plaque: undefined, poseur: undefined, liens: pl.liens.map(s => s.replace('#', '-')) });
    const jeu = PT.debut({ plateau: pl, depart: but }), noms = Object.keys(pl.ronds).concat(Object.keys(pl.roues || {})), special = k => k === pl.monstre || (pl.rds || []).includes(k); let avant = '';
    jeu.ouvert = pl.gardien ? jeu.ouvert : true; if (r() < .6) for (const s in jeu.portes) jeu.portes[s] = true; jeu.bascule = r() < .5; jeu.cycle = r() < .5; jeu.liane = r() < .5;
    for (let i = 0; i < pas; i++) {
      const c = noms.flatMap(k => PT.destinations(pl, jeu, k).filter(d => !special(d.vers)).map(d => [k, d.vers])); if (!c.length) break;
      const d = c.filter(m => m[0] + m[1] !== avant), [de, vers] = (d.length ? d : c)[r() * (d.length || c.length) | 0], tour = pl.roues && pl.roues[de];
      for (let k = tour ? 1 + r() * (tour.length - 1) | 0 : 1; k > 0; k--) PT.appliquer(pl, jeu, de, vers); avant = vers + de;
    }
    return jeu.pos;
  };

  /* Identité d'une position, compteurs compris. */
  PT.empreinte = jeu => Object.keys(jeu.pos).map(k => jeu.pos[k] || '-').join() + '|' + Object.values(jeu.ponts).join() + '|' + Object.keys(jeu.ferme).filter(k => jeu.ferme[k]).join() + '|' + jeu.blanc + jeu.echange + (jeu.ouvert ? 'o' : '') + (jeu.bascule ? 'p' : '') + (jeu.cycle ? 'n' : '') + (jeu.liane ? 'l' : '') + (jeu.vol ? '' : 'v') + (jeu.traces ? Object.keys(jeu.traces).sort().map(k => 't' + k).join('') : '') + (jeu.porteur ? 'k' + jeu.porteur : '') + Object.values(jeu.portes).map(Number).join('') + (jeu.file === undefined ? '' : 'f' + jeu.file + (jeu.photo ? 'x' : ''));
})(typeof window === 'undefined' ? module.exports : (window.PT = window.PT || {}));
