/* Power Talisman — les bonus : ce qu'ils changent au niveau, et comment on les gagne. Aucun achat : ils se gagnent en jouant. */
(function (PT) {
  const COUPS = 5, INDICES = 3, copie = pl => JSON.parse(JSON.stringify(pl)), refaire = pl => { for (const k of ['suite', 'lignes', 'pas']) delete pl[k]; return PT.preparer(pl); };
  const contient = (pl, signes) => pl.liens.some(s => signes.some(c => s.includes(c))), jetons = n => Object.values(n.depart);
  const libere = (pl, signes) => { pl.liens = pl.liens.map(s => { const l = PT.lireLien(s); return !l.rouge && signes.some(c => s.includes(c)) ? l.a + '-' + l.b : s; }); return pl; };

  /* ---------- la roue de secours en plus : la meilleure place au bord du plateau, sans toucher ni croiser quoi que ce soit ---------- */
  const seg = (p, a, b) => { const u = [b[0] - a[0], b[1] - a[1]], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1]) / (u[0] * u[0] + u[1] * u[1] || 1))); return Math.hypot(p[0] - a[0] - t * u[0], p[1] - a[1] - t * u[1]); };
  const cote = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])), croise = (a, b, c, d) => cote(a, b, c) !== cote(a, b, d) && cote(c, d, a) !== cote(c, d, b);
  PT.placeRoue = pl => {
    if (pl.volume || pl.file) return null;
    const R = pl.ronds, K = Object.keys(R), L = pl.liens.map(PT.lireLien), prises = new Set([...pl.rds, pl.monstre, ...(pl.glace || []), ...Object.values(pl.roues || {}).flat(), ...Object.keys(pl.enclos || {})]);
    const longs = L.filter(l => !l.portail).map(l => Math.hypot(R[l.a][0] - R[l.b][0], R[l.a][1] - R[l.b][1])).sort((a, b) => a - b), D = Math.max(4.2, Math.min(5.6, longs[longs.length >> 1] || 5));
    const boite = P => { const x = P.map(p => p[0]), y = P.map(p => p[1]); return [Math.max(...x) - Math.min(...x), Math.max(...y) - Math.min(...y)]; }, [l0, h0] = boite(Object.values(R)); let top = null;
    for (const k of K) {
      if (prises.has(k)) continue; const c = R[k], degre = L.filter(l => !l.rouge && (l.a === k || l.b === k)).length; if (!degre) continue;
      for (let g = 0; g < 360; g += 15) {
        const p = [c[0] + D * Math.cos(g * Math.PI / 180), c[1] + D * Math.sin(g * Math.PI / 180)];
        if (K.some(q => q !== k && (Math.hypot(R[q][0] - p[0], R[q][1] - p[1]) < 3.7 || seg(R[q], c, p) < 2.1))) continue;
        if (L.some(l => !l.portail && (seg(p, R[l.a], R[l.b]) < 2.3 || (l.a !== k && l.b !== k && croise(c, p, R[l.a], R[l.b]))))) continue;
        const [l, h] = boite([...Object.values(R), p]), prix = (l - l0) / (l0 || 1) + (h - h0) / (h0 || 1) - degre * .04; if (!top || prix < top.prix) top = { prix, k, p: p.map(v => Math.round(v * 10) / 10) };
      }
    }
    return top;
  };

  /* ---------- la liste : va(niveau) dit s'il sert ici, pose(niveau) rend le niveau changé ---------- */
  const dessin = d => `<svg class="bonus" viewBox="0 0 40 40" aria-hidden="true">${d}</svg>`;
  PT.BONUS = {
    roue: { nom: 'Roue de secours', dit: 'Ajoute une case qui sert une fois, au bord du plateau.', poids: .5, des: 60, dessin: dessin('<circle cx="20" cy="20" r="14.500"/><circle cx="20" cy="20" r="5"/><path d="M20 5.500V15M20 25V34.500M5.500 20H15M25 20H34.500M9.700 9.700L16.500 16.500M23.500 23.500L30.300 30.300M9.700 30.300L16.500 23.500M23.500 16.500L30.300 9.700"/>'),
      va: n => !!PT.placeRoue(n.plateau), pose: n => { const pl = copie(n.plateau), t = PT.placeRoue(pl); if (!t) return n; pl.ronds.sos = t.p; pl.liens.push(t.k + '-sos'); pl.rds.push('sos'); return { ...n, plateau: refaire(pl) }; } },
    coups: { nom: `${COUPS} coups offerts`, dit: `Tes ${COUPS} premiers coups ne comptent pas.`, poids: 10, des: 30, dessin: dessin('<path d="M20 4L34 12V28L20 36L6 28V12Z"/><text x="20" y="26.500">+5</text>'), va: () => true },
    indice: { nom: `${INDICES} indices offerts`, dit: `Tes ${INDICES} premiers indices ne coûtent rien.`, poids: 8, des: 45, dessin: dessin('<path d="M14 27C14 22 9 20 9 14.500A11 11 0 0 1 31 14.500C31 20 26 22 26 27ZM15 32H25M17.500 36H22.500"/>'), va: () => true },
    pont: { nom: 'Pont solide', dit: 'Les ponts ne cassent plus.', poids: 4, des: 73, dessin: dessin('<path d="M4 27H36M7 27V15M33 27V15M7 15Q20 29 33 15M14 27V20M20 27V22M26 27V20M7 27V33M33 27V33"/>'), va: n => contient(n.plateau, ['~']) && !n.plateau.glace, pose: n => ({ ...n, plateau: refaire(libere(copie(n.plateau), ['~'])) }) },
    passe: { nom: 'Passe-partout', dit: 'Toutes les portes sont ouvertes dès le départ.', poids: 3, des: 112, dessin: dessin('<circle cx="13" cy="20" r="7.500"/><path d="M20.500 20H36M30 20V27M35 20V25"/>'), va: n => contient(n.plateau, ['=', '#', '|', '/']) && !n.plateau.glace, pose: n => { const pl = libere(copie(n.plateau), ['=', '#', '|', '/']); for (const k of ['porteur', 'posee', 'plaque', 'poseur', 'leviers', 'cle', 'gardien']) delete pl[k]; return { ...n, plateau: refaire(pl) }; } },
    memoire: { nom: 'Bonne mémoire', dit: 'Le modèle reste affiché pendant tout le niveau.', poids: 2, des: 67, dessin: dessin('<path d="M4 20Q20 3 36 20Q20 37 4 20Z"/><circle cx="20" cy="20" r="5.500"/>'), va: n => !!n.memoire, pose: n => ({ ...n, memoire: 0 }) },
    ailes: { nom: 'Ailes du dragon', dit: 'Le dragon peut s\'envoler une fois vers n\'importe quelle case vide.', poids: 1.5, des: 97, dessin: dessin('<path d="M20 30C14 20 9 14 3 11C6 20 9 25 14 28M20 30C26 20 31 14 37 11C34 20 31 25 26 28M20 12V34M16 16L20 11L24 16"/>'),
      va: n => !n.plateau.file && jetons(n).includes('dragon') && !PT.pouvoir(n.plateau, 'dragon') && !['cordon', 'jumeaux', 'faces'].some(k => (n.plateau[k] || []).includes('dragon')) && n.plateau.porteur !== 'dragon', pose: n => { const pl = copie(n.plateau); pl.pouvoirs = [...(pl.pouvoirs || []), 'dragon']; return { ...n, plateau: refaire(pl) }; } }
  };
  PT.BONUS_COUPS = COUPS; PT.BONUS_INDICES = INDICES;
  PT.premierBonus = () => Object.keys(PT.BONUS).reduce((a, b) => PT.BONUS[b].des < PT.BONUS[a].des ? b : a);      // le premier à s'ouvrir : avant lui, un bonus gagné attend dans la réserve
  PT.bonusUtiles = niv => Object.keys(PT.BONUS).filter(b => PT.BONUS[b].va(niv));
  PT.poserBonus = (niv, l) => l.reduce((n, b) => PT.BONUS[b] && PT.BONUS[b].pose && PT.BONUS[b].va(n) ? PT.BONUS[b].pose(n) : n, niv);
  /* un bonus au hasard, parmi ceux qui sont déjà débloqués : les plus forts sont les plus rares */
  PT.tirerBonus = (ouvert, r = Math.random) => { const l = Object.entries(PT.BONUS).filter(([b]) => ouvert(b)); let x = r() * l.reduce((s, [, b]) => s + b.poids, 0); return l.length ? (l.find(([, b]) => (x -= b.poids) < 0) || l[0])[0] : null; };
})(window.PT = window.PT || {});
