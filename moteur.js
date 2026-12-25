/* Power Talisman — moteur : règles, solveur, mélange. Aucun affichage ici. */
(function (PT) {
  /* Limites à ajuster facilement */
  PT.REGLES = { blanc: 3, pont: 3, echange: 1 };   // coups du blanc, passages d'un pont fragile, échanges par niveau
  PT.ESSAIS = [[2.5, 90000], [4, 60000], [1.7, 120000]];   // réglages successifs du solveur pour un indice : [poids, positions max]
  const JETONS = ['blanc', 'noir', 'echange'];
  PT.estAnimal = p => !!p && !JETONS.includes(p);

  /* plateau = { ronds:{id:[x,y]}, liens:[...], rds:[ids], monstre:id, cle:id }
     'A-B' trait normal · 'A-B!' trait rouge (jeton noir seul) · 'A~B' pont fragile · 'A>B' sens unique · 'A=B' cadenas (s'ouvre dès qu'un jeton arrive sur la case clé) */
  PT.lireLien = s => {
    const rouge = s.endsWith('!'), t = rouge ? s.slice(0, -1) : s, sens = t.includes('>'), pont = t.includes('~'), verrou = t.includes('=');
    const [a, b] = t.split(/[>~=-]/);
    return { a, b, rouge, sens, pont, verrou };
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
  const lienEchange = (pl, l) => !l.rouge && !l.pont && !l.sens && !l.verrou && !special(pl, l.a) && !special(pl, l.b);

  /* ---------- partie ---------- */
  PT.debut = niv => {
    const pos = {}, ponts = {}, ferme = {};
    for (const k in niv.plateau.ronds) pos[k] = niv.depart[k] || null;
    for (const s of niv.plateau.liens) if (s.includes('~')) ponts[s] = PT.REGLES.pont;
    return { pos, ponts, ferme, blanc: PT.REGLES.blanc, echange: PT.REGLES.echange, ouvert: false };
  };
  /* Destinations d'un pion : [{vers, lien, echange}] */
  PT.destinations = (pl, jeu, de) => {
    const { pos } = jeu, pion = pos[de], r = [];
    if (!pion || (pion === 'blanc' && !jeu.blanc)) return r;
    for (const s of pl.liens) {
      const l = PT.lireLien(s), vers = l.a === de ? l.b : l.b === de ? l.a : null;
      if (!vers || r.some(d => d.vers === vers)) continue;
      if (!pos[vers]) { if (PT.droit(pl, l, de, pion) && !jeu.ferme[vers] && !(l.pont && !jeu.ponts[s]) && !(l.verrou && !jeu.ouvert)) r.push({ vers, lien: s }); }
      else if (pion === 'echange' && jeu.echange && PT.estAnimal(pos[vers]) && lienEchange(pl, l)) r.push({ vers, lien: s, echange: true });
    }
    return r;
  };
  PT.appliquer = (pl, jeu, de, vers) => {
    const d = PT.destinations(pl, jeu, de).find(x => x.vers === vers);
    if (!d) return false;
    const { pos } = jeu;
    if (pos[de] === 'blanc') jeu.blanc--;
    if (d.echange) jeu.echange--;
    if (d.lien.includes('~')) jeu.ponts[d.lien]--;
    [pos[de], pos[vers]] = [pos[vers], pos[de]];
    if ((pl.rds || []).includes(de)) jeu.ferme[de] = true;
    if (vers === pl.cle || (d.echange && de === pl.cle)) jeu.ouvert = true;
    return true;
  };
  PT.gagne = (pos, but) => Object.keys(but).every(k => pos[k] === but[k]);

  /* Rejoue une solution : la rend si elle gagne vraiment, sinon une liste vide. */
  PT.verifier = (niv, coups) => { const j = PT.debut(niv); return coups.length && coups.every(m => PT.appliquer(niv.plateau, j, ...m)) && PT.gagne(j.pos, niv.but) ? coups : []; };

  /* ---------- solveur : A* pondéré, avance par petits paquets. poids 1 = minimum exact ---------- */
  PT.solveur = function (pl, jeu, but, poids = 3, max = 200000) {
    const pions = Object.values(but), ids = Object.keys(pl.ronds), n = ids.length, idx = Object.fromEntries(ids.map((k, i) => [k, i]));
    const ponts = pl.liens.filter(s => s.includes('~')), rds = (pl.rds || []).map(k => idx[k]), P = ponts.length;
    const iR = n + P, iB = iR + rds.length, iE = iB + 1, iO = iE + 1, clef = pl.cle && pl.liens.some(x => x.includes('=')) ? idx[pl.cle] : -1, tB = pions.indexOf('blanc'), tE = pions.indexOf('echange');
    const sortie = pions.map(() => ids.map(() => [])), troc = ids.map(() => []);
    for (const s of pl.liens) {
      const l = PT.lireLien(s), a = idx[l.a], b = idx[l.b], j = ponts.indexOf(s);
      pions.forEach((p, t) => { if (PT.droit(pl, l, l.a, p)) sortie[t][a].push([b, j, l.verrou]); if (PT.droit(pl, l, l.b, p)) sortie[t][b].push([a, j, l.verrou]); });
      if (lienEchange(pl, l)) { troc[a].push(b); troc[b].push(a); }
    }
    const animal = pions.map(PT.estAnimal);
    const cible = pions.map(p => idx[Object.keys(but).find(k => but[k] === p)]);
    const dist = pions.map((p, t) => {
      const d = Array(n).fill(99); d[cible[t]] = 0; const f = [cible[t]];
      for (let i = 0; i < f.length; i++) for (let u = 0; u < n; u++)
        if (d[u] === 99 && sortie[t][u].some(m => m[0] === f[i])) { d[u] = d[f[i]] + 1; f.push(u); }
      return d;
    });
    const s0 = new Uint8Array(iO + 1);            // places, puis compteurs : ponts, RDS fermées, blanc, échange, cadenas ouvert
    for (const k in jeu.pos) if (jeu.pos[k]) s0[idx[k]] = pions.indexOf(jeu.pos[k]) + 1;
    ponts.forEach((s, j) => s0[n + j] = jeu.ponts[s]); rds.forEach((_, j) => s0[iR + j] = jeu.ferme[pl.rds[j]] ? 1 : 0);
    s0[iB] = tB < 0 ? 0 : jeu.blanc; s0[iE] = tE < 0 ? 0 : jeu.echange; s0[iO] = clef >= 0 && jeu.ouvert ? 1 : 0;
    let h0 = 0; for (let i = 0; i < n; i++) if (s0[i]) h0 += dist[s0[i] - 1][i];
    const cle = s => String.fromCharCode(...s);
    const vus = new Map([[cle(s0), 0]]), piles = [], noeuds = [{ s: s0, g: 0, h: h0, p: -1, m: 0 }];
    let bas = 0, explores = 0, fini = h0 >= 99 ? false : null, coupe = false;
    const range = (i, f) => { f = Math.round(f * 4); (piles[f] || (piles[f] = [])).push(i); if (f < bas) bas = f; };
    range(0, poids * h0);
    const chemin = i => { const r = []; for (; noeuds[i].p >= 0; i = noeuds[i].p) r.push([ids[noeuds[i].m >> 5], ids[noeuds[i].m & 31]]); return r.reverse(); };
    const ajouter = (s, g, h, i, u, v) => {
      const k = cle(s), o = vus.get(k); if (o !== undefined && o <= g) return;
      vus.set(k, g); noeuds.push({ s, g, h, p: i, m: u << 5 | v });
      range(noeuds.length - 1, g + poids * (h && s[iE] ? h - 1 : h));   // un échange peut rapprocher deux pions d'un coup
    };
    return {
      get explores() { return explores; }, get coupe() { return coupe; },
      avancer(budget = 5000) {                    // undefined : à poursuivre ; null : pas trouvé ; sinon la liste des coups
        if (fini !== null) return fini || null;
        while (budget-- > 0) {
          while (bas < piles.length && !(piles[bas] && piles[bas].length)) bas++;
          if (bas >= piles.length || explores > max) { coupe = explores > max; fini = false; return null; }
          const i = piles[bas].pop(), N = noeuds[i], S = N.s;
          if (N.h === 0) return fini = chemin(i);
          if (vus.get(cle(S)) < N.g) continue;
          explores++;
          for (let u = 0; u < n; u++) {
            const t = S[u] - 1; if (t < 0 || (t === tB && !S[iB])) continue;
            for (const [v, j, verrou] of sortie[t][u]) {
              if (S[v] || (j >= 0 && !S[n + j]) || (verrou && !S[iO])) continue;
              const rv = rds.indexOf(v); if (rv >= 0 && S[iR + rv]) continue;
              const h = N.h - dist[t][u] + dist[t][v]; if (h >= 99) continue;
              const s = S.slice(); s[v] = t + 1; s[u] = 0;
              if (t === tB) s[iB]--; if (j >= 0) s[n + j]--;
              const ru = rds.indexOf(u); if (ru >= 0) s[iR + ru] = 1; if (v === clef) s[iO] = 1;
              ajouter(s, N.g + 1, h, i, u, v);
            }
            if (t === tE && S[iE]) for (const v of troc[u]) {
              const w = S[v] - 1; if (w < 0 || !animal[w]) continue;
              const h = N.h - dist[t][u] + dist[t][v] - dist[w][v] + dist[w][u]; if (h >= 99) continue;
              const s = S.slice(); s[v] = t + 1; s[u] = w + 1; s[iE] = 0; if (v === clef || u === clef) s[iO] = 1; ajouter(s, N.g + 1, h, i, u, v);
            }
          }
        }
        return undefined;
      }
    };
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

  /* Identité d'une position, compteurs compris. */
  PT.empreinte = jeu => Object.keys(jeu.pos).map(k => jeu.pos[k] || '-').join() + '|' + Object.values(jeu.ponts).join() + '|' + Object.keys(jeu.ferme).filter(k => jeu.ferme[k]).join() + '|' + jeu.blanc + jeu.echange + (jeu.ouvert ? 'o' : '');
})(typeof window === 'undefined' ? module.exports : (window.PT = window.PT || {}));
