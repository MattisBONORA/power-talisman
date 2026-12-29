/* Power Talisman — moteur : règles, solveur, mélange. Aucun affichage ici. */
(function (PT) {
  /* Limites à ajuster facilement */
  PT.REGLES = { blanc: 3, pont: 3, echange: 1 };   // coups du blanc, passages d'un pont fragile, échanges par niveau
  /* Les deux objectifs d'un niveau, calculés depuis la meilleure solution connue (`par` coups) : 20 % de coups en plus, et un temps en secondes, réflexion de départ comprise, plus large quand le niveau est long.
     `max` est le nombre de coups autorisés, volontairement large : quatre fois la meilleure solution. */
  PT.objectifs = par => ({ coups: Math.ceil(par * 1.2), temps: Math.max(45, Math.ceil((10 + par * (4 + par / 30)) / 5) * 5), max: par * 4 });
  PT.INDICE = 10;   // secondes ajoutées au chrono par indice
  /* Recherches successives pour un indice : [poids, positions max, largeur]. La première est rapide, les suivantes vont chercher les chemins très longs. */
  PT.ESSAIS = [[2.5, 60000], [0, 200000, 1000], [0, 450000, 4000]];
  PT.ESSAIS_LONGS = [[4, 200000], [0, 800000, 12000]];     // quand le joueur redemande un indice au même endroit
  const JETONS = ['blanc', 'noir', 'echange'];
  PT.estAnimal = p => !!p && !JETONS.includes(p);

  /* plateau = { ronds:{id:[x,y]}, liens:[...], rds:[ids], monstre:id, cle:id }
     'A-B' trait normal · 'A-B!' trait rouge (jeton noir seul) · 'A~B' pont fragile · 'A>B' sens unique · 'A=B' cadenas (s'ouvre dès qu'un jeton arrive sur la case clé) · 'A@B' portails jumeaux
     'A|B' porte ouverte au départ · 'A/B' porte fermée au départ : chaque fois qu'un jeton arrive sur une case à levier (leviers:[ids]), toutes les portes changent.
     En plus, dans les derniers mondes : glace:[ids] (on y glisse tout droit) et roues:{G1:[ids]} (un anneau de cases qui tourne d'un cran ; le coup s'écrit ['G1', 'G1']). */
  PT.lireLien = s => {
    const rouge = s.endsWith('!'), t = rouge ? s.slice(0, -1) : s, sens = t.includes('>'), pont = t.includes('~'), verrou = t.includes('='), portail = t.includes('@'), porte = t.includes('|') ? 1 : t.includes('/') ? 2 : 0;      // porte : 1 = ouverte au départ, 2 = fermée au départ
    const [a, b] = t.split(/[>~=@|/-]/);
    return { a, b, rouge, sens, pont, verrou, portail, porte };
  };
  const special = (pl, k) => k === pl.monstre || (pl.rds || []).includes(k);
  /* Le pion a-t-il le droit d'emprunter ce lien depuis `de` ? (sans regarder les compteurs ni les places prises) */
  PT.droit = (pl, l, de, pion) => {
    if (l.sens && l.a !== de) return false;
    if (l.rouge) return pion === 'noir';
    if (pion === 'noir') return false;
    if (pion === 'blanc' && (special(pl, l.a) || special(pl, l.b))) return false;
    return true;
  };
  /* Sur la glace, un jeton continue tout droit : pour chaque pas 'A>B' qui arrive sur une case gelée, la case d'après dans l'alignement. À calculer une fois, sur la forme d'origine. */
  PT.aligner = pl => {
    const suite = {}, L = pl.liens.map(PT.lireLien).filter(l => !l.rouge && !l.pont && !l.sens && !l.verrou && !l.portail && !l.porte), voisins = k => L.filter(l => l.a === k || l.b === k).map(l => l.a === k ? l.b : l.a);
    for (const b of pl.glace || []) for (const a of voisins(b)) for (const c of voisins(b)) {
      const [x, y] = pl.ronds[b], u = [x - pl.ronds[a][0], y - pl.ronds[a][1]], v = [pl.ronds[c][0] - x, pl.ronds[c][1] - y];
      if (c !== a && (u[0] * v[0] + u[1] * v[1]) / Math.hypot(...u) / Math.hypot(...v) > .98) suite[a + '>' + b] = c;
    }
    return suite;
  };
  const glisser = (pl, jeu, de, vers, pion) => {      // toutes les cases traversées, la dernière est l'arrivée
    const via = [vers]; let a = de, b = vers, c;
    while (pl.glace && pl.glace.includes(b) && (c = pl.suite[a + '>' + b]) && !jeu.pos[c] && !jeu.ferme[c] && !(pion === 'blanc' && special(pl, c))) { via.push(c); a = b; b = c; }
    return via;
  };
  PT.passe = (l, bascule) => !l.porte || (l.porte === 1) !== !!bascule;      // cette porte est-elle ouverte en ce moment ?
  const levier = (pl, k) => !!pl.leviers && pl.leviers.includes(k);
  const lienEchange = (pl, l) => !l.rouge && !l.pont && !l.sens && !l.verrou && !l.portail && !l.porte && !special(pl, l.a) && !special(pl, l.b);

  /* ---------- partie ---------- */
  PT.debut = niv => {
    const pos = {}, ponts = {}, ferme = {};
    for (const k in niv.plateau.ronds) pos[k] = niv.depart[k] || null;
    for (const s of niv.plateau.liens) if (s.includes('~')) ponts[s] = PT.REGLES.pont;
    return { pos, ponts, ferme, blanc: PT.REGLES.blanc, echange: PT.REGLES.echange, ouvert: false, bascule: false };
  };
  /* Destinations d'un pion : [{vers, lien, echange, via}] ; d'une roue : un seul coup, tourner d'un cran */
  PT.destinations = (pl, jeu, de) => {
    if (pl.roues && pl.roues[de]) return [{ vers: de, lien: de, tour: pl.roues[de] }];
    const { pos } = jeu, pion = pos[de], r = [];
    if (!pion || (pion === 'blanc' && !jeu.blanc)) return r;
    for (const s of pl.liens) {
      const l = PT.lireLien(s), vers = l.a === de ? l.b : l.b === de ? l.a : null;
      if (!vers || r.some(d => d.vers === vers)) continue;
      if (!pos[vers]) { if (PT.droit(pl, l, de, pion) && !jeu.ferme[vers] && !(l.pont && !jeu.ponts[s]) && !(l.verrou && !jeu.ouvert) && PT.passe(l, jeu.bascule)) { const via = glisser(pl, jeu, de, vers, pion), fin = via[via.length - 1]; if (!r.some(x => x.vers === fin)) r.push({ vers: fin, lien: s, via }); } }
      else if (pion === 'echange' && jeu.echange && PT.estAnimal(pos[vers]) && lienEchange(pl, l)) r.push({ vers, lien: s, echange: true });
    }
    return r;
  };
  PT.appliquer = (pl, jeu, de, vers) => {
    const d = PT.destinations(pl, jeu, de).find(x => x.vers === vers);
    if (!d) return false;
    const { pos } = jeu;
    if (d.tour) { const avant = d.tour.map(k => pos[k]); d.tour.forEach((_, i) => pos[d.tour[(i + 1) % avant.length]] = avant[i]); return true; }
    if (pos[de] === 'blanc') jeu.blanc--;
    if (d.echange) jeu.echange--;
    if (d.lien.includes('~')) jeu.ponts[d.lien]--;
    [pos[de], pos[vers]] = [pos[vers], pos[de]];
    if ((pl.rds || []).includes(de)) jeu.ferme[de] = true;
    if (vers === pl.cle || (d.echange && de === pl.cle)) jeu.ouvert = true;
    if (levier(pl, vers) || (d.echange && levier(pl, de))) jeu.bascule = !jeu.bascule;
    return true;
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
  PT.verifier = (niv, coups) => { const j = PT.debut(niv); return coups.length && coups.every(m => PT.appliquer(niv.plateau, j, ...m)) && PT.gagne(j.pos, niv.but) ? coups : []; };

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
    r.cap = cap; r.index = new Int32Array(cap * 2).fill(-1);
  };
  PT.solveur = function (pl, jeu, but, poids = 3, max = 200000, large = 0, limite = Infinity) {
    const pions = Object.values(but), ids = Object.keys(pl.ronds), n = ids.length, roues = Object.values(pl.roues || {}).map(t => t.map(k => ids.indexOf(k))), noms = ids.concat(Object.keys(pl.roues || {})), idx = Object.fromEntries(ids.map((k, i) => [k, i]));
    const ponts = pl.liens.filter(s => s.includes('~')), rds = (pl.rds || []).map(k => idx[k]);
    const iR = n + ponts.length, iB = iR + rds.length, iE = iB + 1, iO = iE + 1, iP = iO + 1, T = iP + 1;   // places, puis compteurs : ponts, RDS fermées, blanc, échange, cadenas ouvert, portes basculées
    const clef = pl.cle && pl.liens.some(x => x.includes('=')) ? idx[pl.cle] : -1, tB = pions.indexOf('blanc'), tE = pions.indexOf('echange'), levs = ids.map(k => levier(pl, k)), portes = levs.includes(true);
    const sortie = pions.map(() => ids.map(() => [])), troc = ids.map(() => []);
    for (const s of pl.liens) {
      const l = PT.lireLien(s), a = idx[l.a], b = idx[l.b], j = ponts.indexOf(s), v = l.verrou ? 1 : l.porte ? 1 + l.porte : 0;
      if (l.pont && !jeu.ponts[s]) continue;      // pont tombé : plus personne n'y passera
      pions.forEach((p, t) => { if (!jeu.ferme[l.b] && PT.droit(pl, l, l.a, p)) sortie[t][a].push(b, j, v); if (!jeu.ferme[l.a] && PT.droit(pl, l, l.b, p)) sortie[t][b].push(a, j, v); });
      if (lienEchange(pl, l)) { troc[a].push(b); troc[b].push(a); }
    }
    /* glace : `apres1[t][a * n + b]` = case suivante quand le pion t arrive de a sur la case gelée b, -1 s'il s'y arrête. `un[t][a]` = tout ce que le pion peut atteindre en un coup, roues comprises. */
    const gel = (pl.glace || []).length, apres1 = pions.map(p => { const s = new Int8Array(n * n).fill(-1); if (gel) for (const k in pl.suite) { const [a, b] = k.split('>'), c = pl.suite[k]; if (!(p === 'blanc' && special(pl, c))) s[idx[a] * n + idx[b]] = idx[c]; } return s; });
    const un = sortie.map((S, t) => S.map((E, u) => { const r = []; for (let e = 0; e < E.length; e += 3) for (let a = u, b = E[e], c; b >= 0; c = apres1[t][a * n + b], a = b, b = c) r.push(b); for (const C of roues) { const i = C.indexOf(u); if (i >= 0) r.push(C[(i + 1) % C.length]); } return r; }));
    const animal = pions.map(PT.estAnimal), roue = ids.map((_, i) => rds.indexOf(i)), cible = pions.map(p => idx[Object.keys(but).find(k => but[k] === p)]);
    /* distance de chaque case au but. Hors d'atteinte en marchant, un animal peut encore y arriver grâce au jeton d'échange : on compte alors 2000 (1000 pour le jeton lui-même). */
    const LOIN = pions.map((p, t) => animal[t] ? 2000 : t === tE ? 1000 : 9000);
    const dist = pions.map((p, t) => {
      const d = Array(n).fill(LOIN[t]); d[cible[t]] = 0; const f = [cible[t]];
      for (let i = 0; i < f.length; i++) for (let u = 0; u < n; u++)
        if (d[u] === LOIN[t] && un[t][u].includes(f[i])) { d[u] = d[f[i]] + 1; f.push(u); }
      return d;
    });
    const perdu = (h, ech) => h >= (ech ? 4000 : 1000);
    const [Z1, Z2] = HASARD, R = tables(T); if (!R.cap) agrandir(R, 1 << 14); R.index.fill(-1); R.tete.fill(-1);
    const s0 = new Uint8Array(T), compte = !roues.length, saut = Math.max(1, ...roues.map(C => C.length));   // une roue rapproche plusieurs jetons d'un coup, et emporte le jeton blanc sans user ses déplacements
    for (const k in jeu.pos) if (jeu.pos[k]) s0[idx[k]] = pions.indexOf(jeu.pos[k]) + 1;
    ponts.forEach((s, j) => s0[n + j] = jeu.ponts[s]); rds.forEach((_, j) => s0[iR + j] = jeu.ferme[pl.rds[j]] ? 1 : 0);
    s0[iB] = tB < 0 ? 0 : jeu.blanc; s0[iE] = tE < 0 ? 0 : jeu.echange; s0[iO] = clef >= 0 && jeu.ouvert ? 1 : 0; s0[iP] = portes && jeu.bascule ? 1 : 0;
    let couche = [], apres = [], rang = 0, tri = false, N = 0, bas = 65535, explores = 0, fini = null, coupe = false, nc = 0, x1 = 0, x2 = 0, b0 = 0;
    const C = new Uint8Array(64), met = (c, v) => { const w = R.etats[b0 + c]; x1 ^= Z1[c * 32 + w] ^ Z1[c * 32 + v]; x2 ^= Z2[c * 32 + w] ^ Z2[c * 32 + v]; C[nc++] = c; C[nc++] = v; };
    const place = (a, b) => { const M = R.index.length - 1; let t = (a ^ Math.imul(b, 31)) & M, o; while ((o = R.index[t]) >= 0 && !(R.h1[o] === a && R.h2[o] === b)) t = t + 1 & M; return t; };
    const poser = (g, h, p, coup, ech) => {       // range la position C, tirée de la position p, si on ne la connaît pas déjà en aussi court
      if (g + (compte ? h % 1000 - (ech ? 1 : 0) : Math.ceil(h % 1000 / saut)) > limite) return;   // trop loin du but pour les coups qui restent
      let t = place(x1, x2); const o = R.index[t]; if (o >= 0 && R.g[o] <= g) return;
      if (N >= R.cap) { agrandir(R, R.cap * 2); for (let i = 0; i < N; i++) R.index[place(R.h1[i], R.h2[i])] = i; t = place(x1, x2); }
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
      for (let i = 0; i < n; i++) essai[i] = E[o + i]; for (let q = 0; q < nc; q += 2) if (C[q] < n) essai[C[q]] = C[q + 1];
      let s = 0; for (let i = 0; i < n; i++) if (essai[i] && tour1[i] < 0) s += dist[essai[i] - 1][i];
      for (let q = 0; q < roues.length; q++) { const A = roues[q], L = A.length; let m = 1e9; for (let k = 0; k < L; k++) { let x = k; for (let i = 0; i < L; i++) { const t = essai[A[i]]; if (t && tour1[A[i]] === q) x += dist[t - 1][A[(i + k) % L]]; } if (x < m) m = x; } s += m; }
      return s;
    };
    let h0 = 0; if (compte) { for (let i = 0; i < n; i++) if (s0[i]) h0 += dist[s0[i] - 1][i]; } else h0 = estimer(s0, 0);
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
            const E = sortie[t][u], dt = dist[t], ech = R.etats[b0 + iE];
            for (let e = 0; e < E.length; e += 3) {
              let v = E[e]; const j = E[e + 1], S = R.etats;
              if (S[b0 + v] || (j >= 0 && !S[b0 + n + j]) || (E[e + 2] === 1 && !S[b0 + iO]) || (E[e + 2] > 1 && (E[e + 2] === 2) === !!S[b0 + iP]) || (roue[v] >= 0 && S[b0 + iR + roue[v]])) continue;
              if (gel) for (let a = u, c; (c = apres1[t][a * n + v]) >= 0 && !S[b0 + c]; ) { a = v; v = c; }
              let nh = h - dt[u] + dt[v]; if (compte && (perdu(nh, ech) || (t === tB && dt[v] >= S[b0 + iB]))) continue;
              nc = 0; x1 = R.h1[i]; x2 = R.h2[i]; met(v, t + 1); met(u, 0);
              if (t === tB) met(iB, S[b0 + iB] - 1); if (j >= 0) met(n + j, S[b0 + n + j] - 1);
              if (roue[u] >= 0) met(iR + roue[u], 1); if (v === clef && !S[b0 + iO]) met(iO, 1); if (levs[v]) met(iP, 1 - S[b0 + iP]);
              if (!compte && perdu(nh = estimer(R.etats, b0), ech)) continue;
              poser(g + 1, nh, i, u << 5 | v, ech);
            }
            if (t === tE && ech) for (const v of troc[u]) {
              const w = R.etats[b0 + v] - 1; if (w < 0 || !animal[w]) continue;
              let nh = h - dt[u] + dt[v] - dist[w][v] + dist[w][u]; if (compte && perdu(nh, 0)) continue;
              nc = 0; x1 = R.h1[i]; x2 = R.h2[i]; met(v, t + 1); met(u, w + 1); met(iE, 0);
              if ((v === clef || u === clef) && !R.etats[b0 + iO]) met(iO, 1); if (levs[v] || levs[u]) met(iP, 1 - R.etats[b0 + iP]); if (!compte && perdu(nh = estimer(R.etats, b0), 0)) continue; poser(g + 1, nh, i, u << 5 | v, 0);
            }
          }
          for (let q = 0; q < roues.length; q++) {
            const T1 = roues[q], ech = R.etats[b0 + iE]; let nh; nc = 0; x1 = R.h1[i]; x2 = R.h2[i];
            for (let k = 0; k < T1.length; k++) { const b = T1[(k + 1) % T1.length], t = R.etats[b0 + T1[k]]; if (t !== R.etats[b0 + b]) met(b, t); }
            if (nc && !perdu(nh = estimer(R.etats, b0), ech)) poser(g + 1, nh, i, (n + q) << 5 | (n + q), ech);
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
      if (c) return { coups: c.length > 30 ? yield* raccourcir(pl, jeu, but, c, 120000) : c, sur: true };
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
    const jeu = PT.debut({ plateau: pl, depart: but }), noms = Object.keys(pl.ronds).concat(Object.keys(pl.roues || {})), special = k => k === pl.monstre || (pl.rds || []).includes(k); let avant = '';
    jeu.ouvert = true; jeu.bascule = r() < .5;
    for (let i = 0; i < pas; i++) {
      const c = noms.flatMap(k => PT.destinations(pl, jeu, k).filter(d => !special(d.vers)).map(d => [k, d.vers])); if (!c.length) break;
      const d = c.filter(m => m[0] + m[1] !== avant), [de, vers] = (d.length ? d : c)[r() * (d.length || c.length) | 0], tour = pl.roues && pl.roues[de];
      for (let k = tour ? 1 + r() * (tour.length - 1) | 0 : 1; k > 0; k--) PT.appliquer(pl, jeu, de, vers); avant = vers + de;
    }
    return jeu.pos;
  };

  /* Identité d'une position, compteurs compris. */
  PT.empreinte = jeu => Object.keys(jeu.pos).map(k => jeu.pos[k] || '-').join() + '|' + Object.values(jeu.ponts).join() + '|' + Object.keys(jeu.ferme).filter(k => jeu.ferme[k]).join() + '|' + jeu.blanc + jeu.echange + (jeu.ouvert ? 'o' : '') + (jeu.bascule ? 'p' : '');
})(typeof window === 'undefined' ? module.exports : (window.PT = window.PT || {}));
