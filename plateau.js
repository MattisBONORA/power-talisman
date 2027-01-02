/* Power Talisman — dessin des plateaux : laque sombre, filets d'or, émail cloisonné. Sert au jeu, à l'accueil et à l'atelier. */
(function (PT) {
  /* sur téléphone, les jetons sont plus gros par rapport aux traits */
  const U = PT.U = 20, TEL = PT.TEL = Math.min(innerWidth, innerHeight) < 600, R = PT.R = TEL ? 32 : 27;
  const f1 = v => Math.round(v * 10) / 10;
  PT.jeton = (p, x = 0, y = 0, r = R) => `<use href="#p-${p}" x="${f1(x - r)}" y="${f1(y - r)}" width="${f1(r * 2)}" height="${f1(r * 2)}"/>`;
  /* Où se trouve chaque case à l'écran : [x, y, taille, profondeur]. En 3D, `m` est la rotation du plateau (trois lignes), et ce qui est devant paraît plus grand. */
  PT.pivoter = (m, a, b) => {                     // tourne de a autour de l'axe vertical, puis de b autour de l'axe horizontal de l'écran
    const [x, y, z] = m, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), z1 = z.map((v, i) => v * ca - x[i] * sa);
    return [x.map((v, i) => v * ca + z[i] * sa), y.map((v, i) => v * cb - z1[i] * sb), z1.map((v, i) => v * cb + y[i] * sb)];
  };
  PT.VUE = PT.pivoter([[1, 0, 0], [0, 1, 0], [0, 0, 1]], .53, -.36);
  const rayon = pl => Math.max(...Object.values(pl.ronds).map(v => Math.hypot(...v)));
  PT.lieux = (pl, m = PT.VUE) => {
    const r = pl.volume && rayon(pl);
    return Object.fromEntries(Object.entries(pl.ronds).map(([k, v]) => {
      if (!r) return [k, [f1(v[0] * U), f1(v[1] * U), 1, 0]];
      const [x, y, z] = m.map(l => l[0] * v[0] + l[1] * v[1] + l[2] * v[2]), s = 1 / (1 - z / r * .2); return [k, [f1(x * U * s), f1(y * U * s), Math.round(s * 1000) / 1000, z / r]];
    }));
  };
  PT.boite = (pl, marge) => {
    if (pl.volume) { const r = rayon(pl) * U * 1.03 + marge; return [-r, -r, r * 2, r * 2].map(f1); }
    const p = Object.values(pl.ronds), x = p.map(a => a[0] * U), y = p.map(a => a[1] * U); if (pl.file) { const [i, j] = PT.ouverture(pl), [u, v] = pl.ronds[pl.porte], d = ALLEE - marge; x.push(u * U + i * d); y.push(v * U + j * d); }
    const a = Math.min(...x) - marge, b = Math.min(...y) - marge;
    return [a, b, Math.max(...x) + marge - a, Math.max(...y) + marge - b].map(f1);
  };
  /* Photo : la porte s'ouvre vers un côté libre du plateau, celui qui prend le moins de place. Rend [x, y, angle du dessin]. */
  const ALLEE = R + 50;
  PT.ouverture = pl => {
    const P = pl.ronds, [x, y] = P[pl.porte], V = Object.values(P), bord = ([i, j]) => Math.max(...V.map(p => (p[0] - x) * i + (p[1] - y) * j));      // ce qu'il y a déjà du plateau de ce côté
    const libre = ([i, j]) => V.every(p => (p[0] - x) * i + (p[1] - y) * j < 1 || Math.abs((p[0] - x) * j - (p[1] - y) * i) > 4), C = [[-1, 0, 0], [0, -1, 90], [1, 0, 180], [0, 1, 270]], L = C.filter(libre);
    return (L.length ? L : C).reduce((m, d) => bord(d) > bord(m) + .5 ? d : m);
  };
  /* où se tient un jeton qui n'est pas encore entré, ou qui est déjà sorti */
  PT.dehors = (pl, lieux) => { const [i, j] = PT.ouverture(pl), [x, y] = lieux[pl.porte]; return [f1(x + i * ALLEE), f1(y + j * ALLEE), 1, 0]; };
  PT.portique = (pl, [x, y]) => { const h = R * .84, a = R + 27; return `<g class="portique" transform="translate(${x} ${y}) rotate(${PT.ouverture(pl)[2]})"><path class="allee" d="M${-ALLEE} ${f1(-h)}H0V${f1(h)}H${-ALLEE}Z"/><path class="rail" d="M${-ALLEE} ${f1(-h)}H${f1(-R * .62)}M${-ALLEE} ${f1(h)}H${f1(-R * .62)}"/><path class="entree" d="M${-a - 11} -13L${-a + 11} 0L${-a - 11} 13Z"/><path class="issue" d="M${-a + 11} -13L${-a - 11} 0L${-a + 11} 13Z"/></g>`; };
  /* Resserre ou étire un peu la forme pour que les jetons soient les plus gros possible dans une zone de l × h pixels, sans que rien ne se touche. */
  PT.ajuster = (pl, l, h, marge) => {
    if (pl.volume) return pl;
    const K = Object.keys(pl.ronds), P = K.map(k => pl.ronds[k].map(v => v * U)), gros = TEL ? 1.17 : 1, max = pl.roues ? 1.02 : TEL ? 1.5 : 1.26;   // un anneau qui tourne doit rester rond
    const liens = pl.liens.map(PT.lireLien).filter(x => !x.portail).map(x => [K.indexOf(x.a), K.indexOf(x.b), TEL ? x.rouge ? 112 : x.pont ? 98 : x.verrou || x.grille ? 106 : x.astre ? 100 : x.porte ? 104 : x.sens ? 104 : x.liane ? 96 : 92 : x.rouge ? 102 : x.pont ? 86 : x.verrou || x.grille ? 94 : x.astre ? 88 : x.porte ? 90 : x.sens ? 95 : x.liane ? 84 : 0, x.rouge ? 1.25 : x.sens ? 1.2 : 1]);      // un trait rouge doit toujours se voir entre ses deux jetons
    const pres = (Q, a, b) => Math.hypot(Q[a][0] - Q[b][0], Q[a][1] - Q[b][1]), cote = (Q, p, a, b) => {
      const dx = Q[b][0] - Q[a][0], dy = Q[b][1] - Q[a][1], t = Math.max(0, Math.min(1, ((Q[p][0] - Q[a][0]) * dx + (Q[p][1] - Q[a][1]) * dy) / (dx * dx + dy * dy)));
      return Math.hypot(Q[p][0] - Q[a][0] - t * dx, Q[p][1] - Q[a][1] - t * dy);
    };
    const place = (x, min) => x >= Math.min(min[0], min[1] * gros) - .01;
    const tenir = Q => K.every((_, a) => K.every((_, b) => b <= a || place(pres(Q, a, b), [TEL ? 81 : 78, pres(P, a, b)])))
      && liens.every(([a, b, d, g]) => (!d || place(pres(Q, a, b), [d, pres(P, a, b) * g])) && K.every((_, p) => p === a || p === b || place(cote(Q, p, a, b), [R + (TEL ? 11 : 14), cote(P, p, a, b)])));
    const etendue = i => Math.max(...P.map(p => p[i])) - Math.min(...P.map(p => p[i])), L = etendue(0), H = etendue(1), allee = [0, 0]; let mieux = null; if (pl.file) { const b = PT.boite(pl, marge), i = PT.ouverture(pl)[0] ? 0 : 1; allee[i] = Math.max(0, b[i + 2] - etendue(i) - marge * 2); }
    for (let x = .7; x < (TEL ? 1.501 : 1.301); x += .025) for (let y = .7; y < (TEL ? 1.801 : 1.301); y += .025) {
      if (x / y > max || y / x > max) continue;
      const zoom = Math.min(l / (L * x + marge * 2 + allee[0]), h / (H * y + marge * 2 + allee[1])), note = zoom * (1 - (TEL ? .05 : .12) * Math.abs(Math.log(x / y)));
      if ((!mieux || note > mieux.note) && tenir(P.map(p => [p[0] * x, p[1] * y]))) mieux = { note, x, y };
    }
    const { x, y } = mieux || { x: 1, y: 1 };
    return { ...pl, ronds: Object.fromEntries(K.map(k => [k, [pl.ronds[k][0] * x, pl.ronds[k][1] * y]])) };
  };
  PT.coche = '<g class="coche" transform="translate(20 20)"><circle r="10" fill="#f7e2a4" stroke="#0a2625" stroke-width="2.500"/><path d="M-4.500 .5L-1.300 4L5 -3.800" fill="none" stroke="#2a1a05" stroke-width="3" stroke-linecap="round"/></g>';
  PT.definitions = () => PT.symboles() + `
    <radialGradient id="puits" cx=".5" cy=".38" r=".7"><stop style="stop-color:var(--q1,#04110f)"/><stop offset=".62" style="stop-color:var(--q2,#0a2422)"/><stop offset="1" style="stop-color:var(--q3,#174642)"/></radialGradient>
    <linearGradient id="filet" x1=".1" y1="0" x2=".8" y2="1"><stop stop-color="#fbeab8"/><stop offset=".45" stop-color="#c8994a"/><stop offset="1" stop-color="#7a5620"/></linearGradient>
    <linearGradient id="bois" x2="0" y2="1"><stop stop-color="#e9b877"/><stop offset=".5" stop-color="#c0813f"/><stop offset="1" stop-color="#8a5324"/></linearGradient>
    <radialGradient id="gel" cx=".4" cy=".3" r=".85"><stop stop-color="#e9fbff"/><stop offset=".45" stop-color="#9ed6e6"/><stop offset="1" stop-color="#3f8ea6"/></radialGradient>
    <radialGradient id="abime" cx=".5" cy=".5" r=".5"><stop stop-color="#3b0a0c"/><stop offset=".55" stop-color="#19060c"/><stop offset="1" stop-color="#070308"/></radialGradient>
    <symbol id="i-cle" viewBox="-12 -12 24 24"><g fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"><circle cx="-4.500" cy="0" r="4"/><path d="M-.5 0H9M6 0V4M9 0V3"/></g></symbol>
    <symbol id="i-cadenas" viewBox="-12 -12 24 24"><path d="M-4 -1V-4.500A4 4 0 0 1 4 -4.500V-1" fill="none" stroke="currentColor" stroke-width="2.400"/><rect x="-6.500" y="-1.500" width="13" height="10" rx="2" fill="currentColor"/></symbol>
    <symbol id="i-ouvert" viewBox="-12 -12 24 24"><path d="M-4 -1V-7A4 4 0 0 1 4 -7V-5" fill="none" stroke="currentColor" stroke-width="2.400"/><rect x="-6.500" y="-1.500" width="13" height="10" rx="2" fill="currentColor"/></symbol>`;

  /* rosace discrète gravée au centre du plateau */
  PT.rosace = ([x, y, l, h]) => {
    const r = Math.min(l, h) * .47, cx = x + l / 2, cy = y + h / 2;
    return `<g class="rosace" transform="translate(${f1(cx)} ${f1(cy)}) scale(${(r / 100).toFixed(3)})"><circle r="100"/><circle r="95"/><circle r="62"/><circle r="24"/>${[...Array(12)].map((_, k) => `<path d="M0 -24C16 -40 16 -52 0 -62C-16 -52 -16 -40 0 -24Z M0 -62C22 -70 22 -86 0 -95C-22 -86 -22 -70 0 -62Z" transform="rotate(${k * 30})"/>`).join('')}</g>`;
  };

  /* ---------- traits ---------- */
  function pont(L, rayon) {                       // trois planches : chacune tombe à un passage
    const vide = L - rayon * 2 - 4, n = PT.REGLES.pont, w = Math.min(15, (vide - (n - 1) * 3) / n), e = Math.min(9, (vide - n * w) / n), t = n * w + (n - 1) * e;
    return `<g class="cordes"><path d="M${-L / 2} -6.500H${L / 2}M${-L / 2} 6.500H${L / 2}"/></g>` + [...Array(n)].map((_, i) => { const x = f1(-t / 2 + i * (w + e)); return `<g class="planche" data-i="${i}"><rect class="trou" x="${x}" y="-9.500" width="${f1(w)}" height="19" rx="1.500"/><g class="bois"><rect x="${x}" y="-9.500" width="${f1(w)}" height="19" rx="1.500"/><path d="M${f1(x + w * .35)} -6V6M${f1(x + w * .7)} -4V7"/></g></g>`; }).join('');
  }
  /* un lac gelé : une seule nappe sous toutes les cases gelées voisines */
  const nappe = (pl, lieux) => {
    if (!pl.glace) return ''; const g = new Set(pl.glace), V = {}, pt = k => f1(lieux[k][0]) + ' ' + f1(lieux[k][1]); let d = '';
    for (const s of pl.liens) { const l = PT.lireLien(s); if (l.portail || !g.has(l.a) || !g.has(l.b)) continue; (V[l.a] = V[l.a] || []).push(l.b); (V[l.b] = V[l.b] || []).push(l.a); d += `M${pt(l.a)}L${pt(l.b)}`; }
    for (const a in V) for (const b of V[a]) for (const c of V[b]) { if (c === a) continue; if (V[a].includes(c)) { if (a < b && b < c) d += `M${pt(a)}L${pt(b)}L${pt(c)}Z`; } else for (const e of V[c]) if (e !== b && a < c && a < b && b < e && V[a].includes(e) && !V[b].includes(e)) d += `M${pt(a)}L${pt(b)}L${pt(c)}L${pt(e)}Z`; }
    return d && `<g class="nappe"><path class="bord" d="${d}" style="stroke-width:${2 * R + 24}"/><path class="eau" d="${d}" style="stroke-width:${2 * R + 18}"/></g>`;
  };
  /* où se pose ce qui est sur un trait (flèches, porte, cadenas, soleil…) : au milieu, dans l'axe du trait ; `droit` = sans le tourner */
  PT.surTrait = (lieux, l, droit) => { const [x1, y1, s1 = 1] = lieux[l.a], [x2, y2, s2 = 1] = lieux[l.b], s = (s1 + s2) / 2; return `translate(${f1((x1 + x2) / 2)} ${f1((y1 + y2) / 2)})` + (droit ? '' : ` rotate(${f1(Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI)})`) + (Math.abs(s - 1) < .01 ? '' : ` scale(${s.toFixed(2)})`); };
  PT.surCase = (lieux, k) => { const [x, y, s = 1] = lieux[k]; return `translate(${x} ${y})` + (s === 1 ? '' : ` scale(${s})`); };
  PT.dessinerTraits = (pl, lieux = PT.lieux(pl)) => {
    let fond = nappe(pl, lieux), dessus = '';
    pl.liens.forEach((s, k) => {
      const l = PT.lireLien(s); if (l.portail) return;   // un portail se voit sur ses deux cases, pas entre elles
      const [x1, y1] = lieux[l.a], [x2, y2] = lieux[l.b], d = `M${f1(x1)} ${f1(y1)}L${f1(x2)} ${f1(y2)}`, L = Math.hypot(x2 - x1, y2 - y1);
      const place = PT.surTrait(lieux, l), droit = PT.surTrait(lieux, l, true);
      const sorte = l.rouge ? 'rouge' : l.pont ? 'pont' : l.sens ? 'sens' : l.verrou ? 'verrou' : l.grille ? 'grillage' : l.porte ? 'porte' : l.astre ? l.astre === 1 ? 'astral jour' : 'astral nuit clos' : l.liane ? 'enliane' : pl.glace && pl.glace.includes(l.a) && pl.glace.includes(l.b) ? 'gele' : '';
      fond += `<g class="lien ${sorte}" data-k="${k}">` + (l.pont ? `<path class="prise" d="${d}"/><g transform="${place}">${pont(L, R + 5)}</g>` : `<path class="prise" d="${d}"/><path class="sillon" d="${d}"/><path class="or" d="${d}"/>`) + '</g>';
      if (l.liane) fond += `<g class="liane${l.liane === 2 ? ' clos' : ''}" data-pose="${k}" transform="${place}">${liane(L, R)}</g>`;
      if (l.sens) dessus += `<g class="chevrons" data-s="${k}" data-pose="${k}" transform="${place}">${'<path d="M-8 -7L-1 0L-8 7M1 -7L8 0L1 7"/>'.repeat(2)}</g>`;
      if (l.porte) dessus += `<g class="battants${l.porte === 2 ? ' ferme' : ''}" data-d="${k}" data-pose="${k}" transform="${place}">${PT.battants}</g>`;
      if (l.astre) dessus += `<g class="signal${l.astre === 2 ? ' clos' : ''}" data-pose="${k}" data-droit="1" transform="${droit}">${l.astre === 1 ? PT.soleil : PT.lune}</g>`;
      if (l.grille) dessus += `<g class="huis herse" data-h="${k}" data-pose="${k}" transform="${place}">${PT.herse}</g>`;
      if (l.verrou && (pl.porteur || pl.posee || !pl.cle)) dessus += `<g class="huis" data-h="${k}" data-pose="${k}" transform="${place}">${PT.huis}</g><g class="huis ecusson" data-h="${k}" data-pose="${k}" data-droit="1" transform="${droit}">${PT.ecusson}</g>`;
      else if (l.verrou) dessus += `<g class="serrure" data-v="${k}" data-pose="${k}" data-droit="1" transform="${droit}"><circle r="12"/><use class="f" href="#i-cadenas" x="-9" y="-9.500" width="18" height="18"/><use class="o" href="#i-ouvert" x="-9" y="-9.500" width="18" height="18"/></g>`;
    });
    portails(pl).forEach(([k, i, s]) => { const [x, y] = lieux[k], c = PT.PORTAILS[i % 4]; fond += `<g class="portail" data-k="${pl.liens.indexOf(s)}" transform="translate(${x} ${y})" style="--c:${c[0]}">${PT.arche}</g>`; dessus += `<g transform="translate(${x} ${y})">${PT.sceau(i)}</g>`; });
    for (const k of pl.leviers || []) dessus += `<g data-lieu="${k}" transform="${PT.surCase(lieux, k)}">${PT.insigneLevier}</g>`;
    return { fond, dessus };
  };
  /* jour et nuit : un soleil ou une lune au milieu du trait, éteint quand ce n'est pas son heure */
  PT.soleil = `<circle class="ciel" r="13"/><circle class="feu" r="5"/><path class="feu rais" d="${[...Array(8)].map((_, i) => { const a = i * Math.PI / 4; return `M${f1(7.4 * Math.cos(a))} ${f1(7.4 * Math.sin(a))}L${f1(10 * Math.cos(a))} ${f1(10 * Math.sin(a))}`; }).join('')}"/>`;
  PT.lune = '<circle class="ciel" r="13"/><path class="feu" d="M3 -8.500A8.700 8.700 0 1 0 8.300 3.400A7 7 0 0 1 3 -8.500Z"/>';
  /* une liane : tendue d'une case à l'autre, ou lâchée et pendante de chaque côté */
  const liane = (L, r) => {
    const a = -L / 2 + r - 2, b = L / 2 - r + 2, l = Math.max(8, b - a), n = Math.max(2, Math.round(l / 13)), p = l / n, onde = `M${f1(a)} 0` + [...Array(n)].map((_, i) => `q${f1(p / 2)} ${i % 2 ? 9 : -9} ${f1(p)} 0`).join(''), bout = l * .3, feuille = (x, y, z, t) => `<path class="feuille" d="M0 0Q${4 * z} -5.500 ${10 * z} 0Q${4 * z} 5.500 0 0Z" transform="translate(${f1(x)} ${f1(y)}) rotate(${t})"/>`;
    return `<g class="tendue"><path class="creuse" d="${onde}"/><path class="tige" d="${onde}"/>${[...Array(n)].map((_, i) => feuille(a + p * (i + .5), i % 2 ? 4 : -4, 1, i % 2 ? 60 : -60)).join('')}</g><g class="lachee">${[1, -1].map(s => { const x = s > 0 ? a : b, d = `M${f1(x)} 0q${f1(s * bout * .7)} -2 ${f1(s * bout)} 6q${f1(s * 1.5)} 6 ${f1(-s * 3.5)} 7`; return `<path class="creuse" d="${d}"/><path class="tige" d="${d}"/>` + feuille(x + s * bout, 7, .8, s > 0 ? 35 : 145); }).join('')}</g>`;
  };
  PT.dessinerLiane = liane;
  /* portails : deux cases jumelles ont la même couleur et le même signe */
  PT.PORTAILS = [['#b99bff', 'M0 -6.500L6.500 5H-6.500Z'], ['#6be4ef', 'M-5 -5H5V5H-5Z'], ['#ff9cc4', 'M0 -7L7 0L0 7L-7 0Z'], ['#b4e86f', 'M-6 0A6 6 0 1 1 6 0A6 6 0 1 1 -6 0Z']];
  const portails = pl => pl.liens.filter(s => s.includes('@')).flatMap((s, i) => { const l = PT.lireLien(s); return [[l.a, i, s], [l.b, i, s]]; });
  /* une porte vue de dessus : deux battants qui pivotent sur leurs gonds */
  PT.battants = [-1, 1].map(s => `<g transform="translate(-7 ${s * 17}) scale(1 ${s})"><g class="battant"><rect x="-4" y="-17.500" width="8" height="19" rx="2.500"/><path d="M0 -13.500V-4"/></g><circle r="4.800"/></g>`).join('');
  /* la porte à clé : deux vantaux de laque entre deux piliers, et la serrure au milieu. Ouverte, les vantaux rentrent dans les piliers. */
  const vantaux = d => [-1, 1].map(s => `<g transform="scale(1 ${s})"><g class="vantail">${d}</g><rect class="pilier" x="-7" y="20" width="14" height="8" rx="2.500"/></g>`).join('');
  PT.huis = vantaux('<rect x="-9" y="-.5" width="18" height="22" rx="1.500"/><path d="M-4.500 4V18M4.500 4V18"/>');
  PT.ecusson = '<circle r="12"/><path d="M0 -6.800A4.200 4.200 0 0 1 2.300 .9L3.900 7H-3.900L-2.300 .9A4.200 4.200 0 0 1 0 -6.800Z"/>';
  /* la plaque de pression et sa grille : la même couleur, pour qu'on voie qu'elles vont ensemble */
  PT.herse = vantaux('<rect x="-9" y="-.5" width="18" height="22" rx="1.500"/><path d="M-4.800 0V21M0 0V21M4.800 0V21M-9 10H9"/>');
  const octogone = r => 'M' + [...Array(8)].map((_, i) => { const a = (i + .5) * Math.PI / 4; return f1(r * Math.sin(a)) + ' ' + f1(-r * Math.cos(a)); }).join('L') + 'Z';
  PT.dalle = `<g class="dalle"><path class="ombre-dalle" d="${octogone(R + 17)}" transform="translate(0 4)"/><g class="touche"><path class="plat" d="${octogone(R + 16)}"/><path class="arete" d="${octogone(R + 10.500)}"/>${[...Array(8)].map((_, i) => `<path class="cran-dalle" d="M-5 ${-R - 10.500}L0 ${-R - 6}L5 ${-R - 10.500}" transform="rotate(${i * 45})"/>`).join('')}</g></g>`;
  /* celui qui porte la clé : elle est accrochée à son jeton et se déplace avec lui */
  PT.porteCle = `<g class="porte-cle" transform="translate(${f1(-R * .8)} ${f1(-R * .8)})"><circle class="eclat-cle" r="18"/><circle class="fond-cle" r="14.500"/><g fill="none" stroke-linecap="round" stroke-linejoin="round" transform="rotate(-38)"><circle cx="-4.800" r="4.200"/><path d="M-.6 0H9.500M5.500 0V4.500M9.500 0V3.500"/></g></g>`;
  /* la clé par terre, posée sur sa case : la même que celle d'un porteur, en grand */
  PT.cleTerre = `<g class="cle-terre"><circle class="eclat-cle" r="${R + 2}"/><g class="cle-objet" transform="scale(1.55)">${PT.porteCle.replace(/ transform="[^"]*"/, '')}</g></g>`;
  PT.arche = `<circle class="lueur" r="${R + 13}"/><circle class="tourbillon" r="${R + 11.500}"/>`;
  PT.sceau = i => `<g class="signe" style="--c:${PT.PORTAILS[i % 4][0]}" transform="translate(${f1((R + 7) * .72)} ${f1(-(R + 7) * .72)})"><circle r="11.500"/><path d="${PT.PORTAILS[i % 4][1]}"/></g>`;

  /* un jeton qui ne compte pas (niveaux de passage) : une pierre grise, sans couleur ni laiton, l'animal à peine gravé */
  PT.caillou = (p, r = R * .9) => `<g class="caillou" transform="scale(${f1(r / 27 * 100) / 100})"><circle class="bord" r="27"/><circle class="face" r="23.500"/><g transform="scale(.78)">${PT.gravure(p, '#a3aeab')}</g></g>`;

  /* enclos : une barrière aux couleurs de l'animal qui a le droit d'entrer */
  PT.barriere = p => { const c = PT.PIERRES[p], r = R + 8, n = 14; return `<g class="enclos" style="--c:${c[0]}"><circle class="lisse" r="${r}"/>${[...Array(n)].map((_, i) => `<path d="M-2.600 ${-r + 4}V${-r - 2.5}L0 ${-r - 5.5}L2.600 ${-r - 2.5}V${-r + 4}Z" transform="rotate(${f1((i + .5) * 360 / n)})"/>`).join('')}</g>`; };
  /* le petit jeton attendu, dans le coin d'une case : le même partout, que la case soit vide ou occupée. bon : celui qui est là est le bon, une coche le barre.
     PT.NEUVES : chaque case montre, en petit, le jeton qu'elle attend (réglable). Sans cela, une case vide montre l'animal en grand, en transparence. */
  PT.NEUVES = true;
  const teinte = but => PT.PIERRES[but][but === 'blanc' ? 0 : but === 'noir' ? 2 : 1], VU = 'M-9 1L-2.600 8L10 -7.600';
  PT.sigle = (but, bon) => `<circle class="fond" r="${f1(R * .57)}"/><circle class="liston" r="${f1(R * .54)}" style="stroke:${teinte(but)}"/>${PT.jeton(but, 0, 0, R * .47)}` + (bon ? `<circle class="voile-bon" r="${f1(R * .47)}"/><path class="bon ombre-bon" d="${VU}"/><path class="bon" d="${VU}"/>` : '');
  PT.voulu = (but, bon) => `<g class="attendu voulu" transform="translate(${f1(R * .7)} ${f1(R * .7)})">${PT.sigle(but, bon)}</g>`;
  /* une case réservée : son animal est gravé au fond, on le voit quand la case est vide. Le jeton attendu à la fin, si c'en est un autre, reste en petit dans le coin. */
  const reservee = (p, but, c) => `<circle class="puits" r="${R + 2}"/>${PT.gravure(p, c)}` + (but ? `<circle class="email" r="${R + 4.700}" stroke="${PT.PIERRES[but][but === 'blanc' ? 0 : but === 'noir' ? 2 : 1]}"/>${emaux(R)}` : `<circle class="fil" r="${R + 2.200}"/>`) + (but && PT.NEUVES ? PT.voulu(but) : but && but !== p ? `<g class="attendu voulu" transform="translate(${f1(R * .7)} ${f1(R * .7)})"><circle r="${f1(R * .54)}"/>${PT.jeton(but, 0, 0, R * .47)}</g>` : '');
  /* la marque des animaux qui ont un pouvoir, en bas à gauche du jeton */
  const MARQUES = { lapin: 'M-6.500 4.500Q0 -10 6 2.500M6.800 -3L6.300 3.200L.6 1.500', boeuf: 'M-7 0H3M-.5 -4L3.500 0L-.5 4M7 -6V6', dragon: 'M-7.500 3.500Q-5 -6.500 7.500 -6Q4 -3 5 -1Q1 -1.500 .5 1.500Q-3 .5 -7.500 3.500Z', tigre: 'M-4.500 -5.500Q-6 1 -2.500 5.500M0 -6.500Q-1.500 .5 1.500 6.500M4.500 -6Q3.500 0 5.500 5' };
  /* les pas du tigre : trois griffures au fond de la case, et un anneau en pointillés qui se voit même sous un autre jeton */
  PT.griffes = `<circle class="piste-tigre" r="${R + 9}"/><g class="griffes">${['ombre-griffe', 'trait-griffe'].map(c => `<path class="${c}" d="M-10 -14Q-13 2 -5 15M0 -16Q-3 1 4 16M10 -15Q8 0 13 12"/>`).join('')}</g>`;
  PT.marque = p => `<g class="marque" transform="translate(${f1(-R * .74)} ${f1(R * .74)})"><circle r="11"/><path d="${MARQUES[p]}"/></g>`;

  /* ---------- rouages : un anneau de cases et, au centre, la roue à toucher ---------- */
  const dents = (r, n) => 'M' + [...Array(n * 4)].map((_, i) => { const a = (i - .5) * Math.PI / n / 2, q = i % 4 < 2 ? r : r * .82; return f1(q * Math.sin(a)) + ' ' + f1(-q * Math.cos(a)); }).join('L') + 'Z';
  PT.moyeu = (r, sens) => `<circle class="atteinte" r="${f1(r + 5)}"/><g class="dent"><path class="cran" d="${dents(r, 12)}"/><circle class="creux" r="${f1(r * .68)}"/></g><g class="fleche-roue" transform="scale(${f1(r * sens) / 30} ${f1(r) / 30})"><path d="M-12.500 5A13.500 13.500 0 1 1 9 10"/><path class="pointe" d="M2 9.500L12.500 14.500L14 3Z"/></g><circle class="tour" r="${f1(r + 3)}"/>`;
  PT.dessinerRoues = (pl, lieux = PT.lieux(pl)) => Object.entries(pl.roues || {}).map(([g, tour]) => {
    const c = [0, 1].map(i => tour.reduce((s, k) => s + lieux[k][i], 0) / tour.length), r = Math.hypot(lieux[tour[0]][0] - c[0], lieux[tour[0]][1] - c[1]), [a, b] = tour.map(k => lieux[k]), sens = Math.sign((a[0] - c[0]) * (b[1] - c[1]) - (a[1] - c[1]) * (b[0] - c[0]));
    return `<g transform="translate(${f1(c[0])} ${f1(c[1])})"><circle class="piste" r="${f1(r)}"/><circle class="rail" r="${f1(r)}"/><g class="rouage" data-g="${g}" data-sens="${sens}" data-n="${tour.length}" tabindex="0" role="button" aria-label="Tourner la roue d'un cran">${PT.moyeu(Math.min(40, r - R - 9), sens)}</g></g>`;
  }).join('');

  /* ---------- cases (repère centré) ---------- */
  const emaux = r => `<circle class="fil" r="${r + 2.2}"/><circle class="fil" r="${r + 7.2}"/>`;
  PT.gouffre = `<circle r="${R + 7}" fill="url(#filet)"/><circle r="${R + 5}" fill="#0b0508"/><circle r="${R + 3}" fill="url(#abime)"/>${[...Array(16)].map((_, a) => `<path d="M-4.200 -${R + 4}Q-1 -${R - 5} 0 -${R - 11}Q1 -${R - 5} 4.200 -${R + 4}Z" fill="${a % 2 ? '#a07632' : '#e2bd72'}" transform="rotate(${a * 22.5})"/>`).join('')}<path d="M-13 -4Q-7 -5 -3 1.500Q-9 3 -13 -4ZM13 -4Q7 -5 3 1.500Q9 3 13 -4Z" fill="#ff5a3c"/>`;
  PT.roue = `<circle class="puits" r="${R + 2}"/><g class="rayons">${[...Array(8)].map((_, a) => `<path d="M0 -11V-${R}" transform="rotate(${a * 45})"/>`).join('')}<circle r="${R - 3}"/><circle r="11"/></g><circle class="fil" r="${R + 2}"/><g class="bouchon"><circle r="${R + 1}"/><path d="M-10 -10L10 10M10 -10L-10 10"/></g>`;
  PT.insigneLevier = `<g class="insigne levier" transform="translate(-24 -24)"><circle r="13"/><path class="socle" d="M-7 6.500H7"/><g class="manche"><path d="M0 6V-4"/><circle class="boule" cy="-5.500" r="3.200"/></g></g>`;
  PT.insigneCle = `<g class="insigne" transform="translate(-24 -24)"><circle r="11.500"/><use href="#i-cle" x="-9" y="-9" width="18" height="18"/></g>`;
  /* la clé et son gardien : l'animal qui tient les cadenas ouverts est gravé dans la case, la clé dans le coin */
  PT.insigneGarde = () => `<g class="insigne garde-cle"><circle class="cadre" cx="-26" cy="-26" r="12.500"/><use href="#i-cle" x="-35" y="-35" width="18" height="18"/></g>`;
  PT.insigneDe = pl => pl.gardien ? PT.insigneGarde() : PT.insigneCle;
  /* les rivaux : même anneau, même signe pour les deux ennemis. Les couleurs suivent l'ordre du niveau, pour ne jamais se ressembler. */
  const CLANS = [['#ff6a55', 'M2 -7L-3.500 .8H3.500L-2 7'], ['#4fc3ff', 'M-5 -5L5 5M5 -5L-5 5'], ['#ffd84d', 'M-7 -4.500L-2 0L-7 4.500M7 -4.500L2 0L7 4.500'], ['#c792ff', 'M0 -6.500V1.500M0 6V6.300'], ['#7be08a', 'M-6 -2.500H6M-6 3H6M3 -7L-3 7'], ['#ff9f43', 'M-3 -6V6M3 -6V6']];
  PT.clan = (pl, p) => { const i = PT.couples(pl).findIndex(c => c.includes(p)); return i < 0 ? '' : PT.signeClan(i); };
  /* le jeton à deux faces : les deux animaux l'un sur l'autre, un seul visible, et l'animal caché en petit, entouré de flèches qui tournent */
  PT.deuxFaces = ([a, b], dos) => { const c = R * .74, petit = p => PT.jeton(p, 0, 0, 11.500); return `<g class="faces${dos ? ' dos' : ''}"><g class="recto">${PT.jeton(a)}</g><g class="verso">${PT.jeton(b)}</g><g class="revers" transform="translate(${f1(-c)} ${f1(c)})"><circle r="16.500"/><path d="M-13.500 -2A13.700 13.700 0 0 1 9 -10.300M4 -13L10 -9.800L6.200 -4.500M13.500 2A13.700 13.700 0 0 1 -9 10.300M-4 13L-10 9.800L-6.200 4.500"/><g class="recto">${petit(b)}</g><g class="verso">${petit(a)}</g></g></g>`; };
  /* deux animaux attachés : un anneau de cordon autour de chacun, et le cordon entre les deux (trois tracés que jeu.js tend d'un jeton à l'autre) */
  PT.attache = `<g class="attache"><circle class="gaine" r="${R + 1}"/><circle class="ame" r="${R + 1}"/><circle class="brins" r="${R + 1}"/></g>`;
  PT.cordonDe = (a, b) => ['gaine', 'ame', 'brins'].map(c => `<path class="${c}" d="M${f1(a[0])} ${f1(a[1])}L${f1(b[0])} ${f1(b[1])}"/>`).join('');
  /* les jumeaux : le même anneau blanc et deux flèches parallèles */
  PT.jumeau = `<g class="jumeau"><circle class="anneau" r="${R + 1}"/><circle class="lisere" r="${R + 5}"/><g transform="translate(${f1(-R * .76)} ${f1(-R * .76)})"><circle class="pastille" r="12"/><path d="M-6 -3.500H4M1 -6.500L4.500 -3.500L1 -.5M-6 4H4M1 1L4.500 4L1 7"/></g></g>`;
  PT.signeClan = i => `<g class="clan" style="--c:${CLANS[i][0]}"><circle class="anneau" r="${R + .8}"/><g transform="translate(${f1(R * .74)} ${f1(-R * .74)})"><circle class="pastille" r="11"/><path d="${CLANS[i][1]}"/></g></g>`;
  PT.puits = but => but ? `<circle class="puits" r="${R + 2}"/>${PT.NEUVES ? '' : `<g class="fantome">${PT.jeton(but, 0, 0, R - 2)}</g>`}<circle class="email" r="${R + 4.700}" stroke="${PT.PIERRES[but][but === 'blanc' ? 0 : but === 'noir' ? 2 : 1]}"/>${emaux(R)}${PT.NEUVES ? PT.voulu(but) : ''}` : `<circle class="puits" r="${R + 2}"/><circle class="fil" r="${R + 2.200}"/>`;
  const FLOCON = `<g class="givre"><path d="M-${R - 9} -3L-4 -${R - 10}M-${R - 7} 6L4 -${R - 7}M${R - 9} 5L6 ${R - 10}M${R - 6} -5L-5 ${R - 6}"/></g>`;
  PT.gele = but => PT.puits(but).replace('class="puits"', 'class="puits gel"').replace(/(<circle class="puits gel"[^>]*>)/, '$1' + FLOCON);
  PT.dessinerCase = (pl, k, but) => pl.enclos && pl.enclos[k] ? PT.barriere(pl.enclos[k]) + reservee(pl.enclos[k], but, PT.PIERRES[pl.enclos[k]][0]) : k === pl.plaque ? PT.dalle + reservee(pl.poseur, but) : pl.gardien && k === pl.cle && !pl.porteur ? reservee(pl.gardien, but, '#e2bd72') : k === pl.monstre ? PT.gouffre : pl.rds.includes(k) ? PT.roue : pl.glace && pl.glace.includes(k) ? PT.gele(but) : PT.puits(but);

  /* Le modèle vu dans un miroir : chaque case échangée avec celle qui lui fait face, à gauche ou à droite. null si la forme n'a pas de reflet. */
  PT.reflet = pl => {
    const K = Object.keys(pl.ronds).filter(k => k !== pl.monstre && !pl.rds.includes(k)), P = pl.ronds; if (pl.volume) return null;
    for (const a of K) { const c = (P[K[0]][0] + P[a][0]) / 2, m = {}; if (K.every(k => { const o = K.find(q => Math.abs(P[q][0] + P[k][0] - 2 * c) < .4 && Math.abs(P[q][1] - P[k][1]) < .4); m[k] = o; return !!o; }) && K.some(k => m[k] !== k)) return m; }
    return null;
  };
  /* modèle à retrouver, en petit */
  PT.miniature = (pl, but, lieux = PT.lieux(pl)) => {
    const cache = k => pl.rds.includes(k) || k === pl.monstre, ronds = Object.fromEntries(Object.entries(pl.ronds).filter(e => !cache(e[0]))), b = PT.boite({ ronds, volume: pl.volume }, R + 4);
    const l = pl.liens.map(PT.lireLien).filter(x => !x.portail && !cache(x.a) && !cache(x.b)).map(x => [x.a, x.b]).concat(Object.values(pl.roues || {}).flatMap(t => t.map((k, i) => [k, t[(i + 1) % t.length]]))).map(([a, c]) => `M${lieux[a][0]} ${lieux[a][1]}L${lieux[c][0]} ${lieux[c][1]}`).join('');
    return [b.join(' '), `<path class="trame" d="${l}"/>` + Object.keys(ronds).sort((a, c) => lieux[a][3] - lieux[c][3]).map(k => { const [x, y, s] = lieux[k]; return but[k] ? PT.jeton(but[k], x, y, (R + 3) * s) : `<circle class="trou" cx="${x}" cy="${y}" r="${f1((R - 3) * s)}"/>`; }).join('')];
  };
  /* Sur téléphone, le modèle dans une petite zone de l × h pixels : la même forme que le plateau, mais avec les jetons les plus gros possible.
     Les cases vides deviennent de petits points, et les jetons voisins s'écartent un peu dans la place libérée, sans jamais changer la silhouette. */
  PT.schema = (pl, but, l, h, ecartMax = .13) => {
    const K = Object.keys(pl.ronds), n = K.length, gros = K.map(k => but[k] ? 1 : .34), X = K.map(k => pl.ronds[k].map(v => v * U));
    const liens = pl.liens.map(PT.lireLien).filter(x => !x.portail).map(x => [x.a, x.b]).concat(Object.values(pl.roues || {}).flatMap(t => t.map((k, i) => [k, t[(i + 1) % t.length]]))), N = liens.map(x => x.map(k => K.indexOf(k)));
    const bord = i => [Math.min(...X.map(p => p[i])), Math.max(...X.map(p => p[i]))], [x0, x1] = bord(0), [y0, y1] = bord(1), A = X.map(p => [p[0] - (x0 + x1) / 2, p[1] - (y0 + y1) / 2]), L = Math.max(1, x1 - x0), H = Math.max(1, y1 - y0);
    const pas = Math.min(...N.map(([a, b]) => Math.hypot(A[a][0] - A[b][0], A[a][1] - A[b][1]))), loin = (Q, p, a, b) => { const dx = Q[b][0] - Q[a][0], dy = Q[b][1] - Q[a][1], t = Math.max(0, Math.min(1, ((Q[p][0] - Q[a][0]) * dx + (Q[p][1] - Q[a][1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(Q[p][0] - Q[a][0] - t * dx, Q[p][1] - Q[a][1] - t * dy); };
    const passe = N.flatMap(([a, b]) => K.map((_, p) => [p, a, b]).filter(([p]) => p !== a && p !== b && loin(A, p, a, b) > pas * .3));
    let Q = A;
    const essayer = r => {
      const W = Math.max(1, l - 2 * r - 4), V = Math.max(1, h - 2 * r - 4), z = Math.min(W / L, V / H), sx = Math.min(W / L, z * 1.18), sy = Math.min(V / H, z * 1.18), D = A.map(p => [p[0] * sx, p[1] * sy]), jeu = r * .1, max = ecartMax * pas * z; Q = D.map(p => p.slice());
      for (let t = 0; t < 90; t++) {               // les jetons qui se touchent se poussent, tous en même temps : une forme symétrique le reste
        const F = Q.map(() => [0, 0]); let choc = false;
        for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) { const dx = Q[i][0] - Q[j][0], dy = Q[i][1] - Q[j][1], d = Math.hypot(dx, dy) || 1, m = r * (gros[i] + gros[j]) + jeu - d; if (m > 0) { choc = choc || m > jeu * .3; const f = m * .32 / d; F[i][0] += dx * f; F[i][1] += dy * f; F[j][0] -= dx * f; F[j][1] -= dy * f; } }
        if (!choc) break;
        Q = Q.map((q, i) => { let u = [0, 1].map(c => { const b = (c ? V : W) / 2 + r * (1 - gros[i]); return Math.max(-b, Math.min(b, q[c] + F[i][c])); }); const e = Math.hypot(u[0] - D[i][0], u[1] - D[i][1]); return e > max ? u.map((v, c) => D[i][c] + (v - D[i][c]) * max / e) : u; });
      }
      for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) if (Math.hypot(Q[i][0] - Q[j][0], Q[i][1] - Q[j][1]) < r * (gros[i] + gros[j]) + jeu * .3) return false;
      return passe.every(([p, a, b]) => loin(Q, p, a, b) > r * gros[p] * .8);
    };
    /* à grands pas d'abord, puis plus finement */
    let r = Math.min(Math.min(l, h) * .145, Math.sqrt(l * h / gros.reduce((s, g) => s + g * g, 0)) * .56); while (r > 3 && !essayer(r)) r *= .9;
    for (const z of [1.07, 1.035]) if (r * z <= Math.min(l, h) * .15 && essayer(r * z)) { r *= z; break; } else essayer(r);
    return { r, liens, lieux: Object.fromEntries(K.map((k, i) => [k, [f1(Q[i][0] + l / 2), f1(Q[i][1] + h / 2), 1, 0]])) };
  };
  /* ce modèle-là, dessiné : [boîte, dessin]. En 3D, il tourne avec le plateau : `lieux` donne la vue du moment. */
  PT.modeleGros = (pl, but, l, h, lieux) => {
    let r, S, li, b = [0, 0, l, h];
    if (pl.volume) { const q = rayon(pl) * U; r = R * 1.25; li = lieux; S = pl.liens.map(PT.lireLien).map(x => [x.a, x.b]); b = [-q - r * 1.1, -q - r * 1.1, 2 * (q + r * 1.1), 2 * (q + r * 1.1)].map(f1); }
    else { const s = PT.schema(pl, but, l, h); r = s.r; S = s.liens; li = s.lieux; }
    const d = S.map(([a, c]) => `M${li[a][0]} ${li[a][1]}L${li[c][0]} ${li[c][1]}`).join('');
    return [b.join(' '), `<path class="trame" style="stroke-width:${f1(r * .16)}" d="${d}"/>` + Object.keys(li).sort((a, c) => li[a][3] - li[c][3]).map(k => { const [x, y, s] = li[k]; return but[k] ? `<g class="vu" data-m="${k}" transform="translate(${x} ${y}) scale(${(r * s / 32).toFixed(3)})"><circle class="halo" r="35"/>${PT.jeton(but[k], 0, 0, 32)}${PT.coche}</g>` : `<circle class="trou${k === pl.monstre ? ' bouche' : ''}" style="stroke-width:${f1(r * .1)}" cx="${x}" cy="${y}" r="${f1(r * .28 * s)}"/>`; }).join(''), r];
  };
  /* silhouette d'une forme : points d'or reliés */
  PT.silhouette = m => {                          // celle d'un monde : sa forme, ou celle du niveau choisi pour le représenter
    const M = PT.MODELES[m]; if (M.ronds) return PT.constellation(M.ronds, M.liens.split(' ').map(l => l.split('-')));
    const pl = PT.niveau(m, M.image).plateau, li = PT.lieux(pl), tours = Object.values(pl.roues || {});
    return PT.constellation(Object.fromEntries(Object.keys(li).map(k => [k, [li[k][0] / U, li[k][1] / U]])), pl.liens.map(PT.lireLien).map(l => [l.a, l.b]).concat(tours.flatMap(t => t.map((k, i) => [k, t[(i + 1) % t.length]]))));
  };
  PT.constellation = (ronds, liens) => {
    const b = PT.boite({ ronds }, 20);
    return `<svg class="constellation" viewBox="${b.join(' ')}" aria-hidden="true"><path d="${liens.map(([a, c]) => `M${f1(ronds[a][0] * U)} ${f1(ronds[a][1] * U)}L${f1(ronds[c][0] * U)} ${f1(ronds[c][1] * U)}`).join('')}"/>${Object.values(ronds).map(([x, y]) => `<circle cx="${f1(x * U)}" cy="${f1(y * U)}" r="15"/>`).join('')}</svg>`;
  };
  /* étoile à facettes ; m : 0 = pas encore gagnée, 1 = bronze, 2 = argent, 3 = or, 4 = cristal */
  PT.MATIERES = ['', 'bronze', 'argent', 'or', 'cristal'];
  PT.etoile = (x, y, r, m) => {
    const p = (q, s) => (x + q * Math.sin(s * Math.PI / 5)).toFixed(1) + ' ' + (y - q * Math.cos(s * Math.PI / 5)).toFixed(1), tour = q => 'M' + [...Array(10)].map((_, k) => p(k % 2 ? q * .47 : q, k)).join('L') + 'Z';
    return `<g class="etoile m${m}"><path class="bord" d="${tour(r)}" stroke-width="${(r * .3).toFixed(1)}"/>` + [...Array(5)].map((_, k) => `<path class="f${k % 2}" d="M${x} ${y}L${p(r * .47, 2 * k - 1)}L${p(r, 2 * k)}Z"/><path class="clair" d="M${x} ${y}L${p(r, 2 * k)}L${p(r * .47, 2 * k + 1)}Z"/>`).join('')
      + (m === 4 ? `<path class="coeur" d="${tour(r * .5)}"/><path class="eclat" d="M${x - r * .42} ${y - r * .78}q${r * .05} ${r * .25} ${r * .3} ${r * .3}q${-r * .25} ${r * .05} ${-r * .3} ${r * .3}q${-r * .05} ${-r * .25} ${-r * .3} ${-r * .3}q${r * .25} ${-r * .05} ${r * .3} ${-r * .3}Z"/>` : '') + '</g>';
  };
  PT.crane = n => `<svg class="crane c${n}" viewBox="-11 ${n > 1 ? -18 : -12} 22 ${n > 1 ? 29 : 23}" aria-hidden="true">${n > 1 ? '<path class="couronne" d="M-7.500 -9.500L-9 -16L-4 -12.800L0 -17.200L4 -12.800L9 -16L7.500 -9.500Z"/>' : ''}<path class="os" d="M-8.500 -2L-6.800 -7.500L-2.800 -10.300H2.800L6.800 -7.500L8.500 -2L6.800 3L4.800 4.500V9.500H-4.800V4.500L-6.800 3Z"/><path class="clair" d="M-8.500 -2L-6.800 -7.500L-2.800 -10.300H0L-1.500 -3.500Z"/><path class="ombre-os" d="M8.500 -2L6.800 3L4.800 4.500V9.500H1.500L1.500 -3.500Z"/><path class="vide" d="M-6.400 -2.800L-1.700 -1.600L-2.500 2.300L-5.400 2ZM6.400 -2.800L1.700 -1.600L2.500 2.300L5.400 2ZM0 2.400L1.500 5H-1.500Z"/><path class="dents" d="M-2.400 6.500V9.500M0 6.500V9.500M2.400 6.500V9.500"/></svg>`;
  PT.astre = m => `<svg class="astre" viewBox="0 0 24 24" aria-hidden="true">${PT.etoile(12, 12.8, 9.8, m)}</svg>`;
  /* la vue de départ d'une forme en 3D : parmi des vues proches, celle où les cases se cachent le moins */
  PT.belleVue = pl => {
    const c = Object.keys(pl.ronds); let mieux = null, top = -1;
    for (let a = 0; a < 24; a++) for (const b of [-.24, -.12, 0, .12, .24]) {
      const m = PT.pivoter(PT.VUE, a * Math.PI / 24, b), l = PT.lieux(pl, m); let pire = 1e9;
      for (let i = 0; i < c.length; i++) for (let j = 0; j < i; j++) { const p = l[c[i]], q = l[c[j]], e = Math.hypot(p[0] - q[0], p[1] - q[1]) / (p[2] + q[2]); if (e < pire) pire = e; }
      if (pire > top + .5) { top = pire; mieux = m; }
    }
    return mieux;
  };
})(window.PT = window.PT || {});
