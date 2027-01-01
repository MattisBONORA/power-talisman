/* Power Talisman — la grande carte : un seul long chemin qui monte à travers les mondes, comme un cordon de talisman.
   Tout est calculé pour la largeur de l'écran. Seuls les mondes visibles sont dessinés. */
(function (PT) {
  const NB = 25, NM = PT.UNIVERS.length, HAUT = NM - 1, { sin, cos, PI, abs, sign, hypot, min, max, round } = Math, f = v => Math.round(v * 10) / 10;
  /* pour chaque monde : de quel côté part la route, forme des virages, longues lignes plus ou moins plates, largeur en bas et en haut */
  const ALLURE = [[1, .86, .62, 1, 1], [-1, .95, .5, .9, 1], [1, .78, .66, 1, .9], [-1, 1, .44, 1, 1], [1, .72, .7, 1, 1], [-1, .92, .55, .94, 1], [1, .84, .6, 1, .92], [-1, .76, .68, 1, 1], [1, 1, .4, 1, .94], [-1, .88, .58, .92, 1], [1, .8, .62, 1, 1], [-1, .9, .52, 1, .86], [1, .82, .6, 1, .8]];
  const HEX = c => c.length < 6 ? [1, 2, 3].map(i => parseInt(c[i] + c[i], 16)) : [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), mele = (a, b, t) => { const x = HEX(a), y = HEX(b); return '#' + x.map((v, i) => round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  /* dans chaque monde, deux clairières [où, de quel côté] : la route s'y serre de l'autre côté et laisse la place à un monument */
  const CLAIRS = [[[.3, 1], [.7, -1]], [[.27, -1], [.68, 1]], [[.32, 1], [.74, -1]], [[.3, -1], [.72, 1]], [[.26, 1], [.7, -1]], [[.33, -1], [.73, 1]], [[.28, 1], [.71, -1]], [[.31, -1], [.7, 1]], [[.27, 1], [.72, -1]], [[.3, -1], [.7, 1]], [[.29, 1], [.73, -1]], [[.32, -1], [.71, 1]], [[.3, 1], [.7, -1]]];
  const serre = (w, t) => { let a = 1, d = 0; for (const [t0, c] of CLAIRS[w]) { const g = Math.exp(-(((t - t0) / .125) ** 2)); a -= .56 * g; d -= c * .5 * g; } return [a, d]; };
  /* la teinte des nuages est celle des plateaux du monde : couleur en bas, couleur en haut */
  const SOLS = PT.UNIVERS.map(U => U.sol || [mele(U.laque[2], U.laque[1], .5), mele(U.laque[1], '#c9974a', .12)]);

  /* ---------- le tracé ---------- */
  PT.grandeCarte = (l, h) => {
    const large = min(l, 920), pion = max(50, min(68, large * .137)), marge = pion * .5 + max(10, large * .035), A = large / 2 - marge, rang = pion * (large > 600 ? 2.36 : 2.12), vise = pion * (large > 600 ? 1.74 : 1.5), porte = pion * 3.35, cx = l / 2;
    const tete = max(96, h * .16), pied = max(118, h * .2), mondes = [];
    for (let w = 0; w < NM; w++) {
      const [sens, p, k, e0, e1] = ALLURE[w]; let n = 2, P, L;
      for (; n < 14; n++) {      // assez de virages pour que les étapes respirent
        P = []; L = [0]; const N = 640, H = n * rang;
        for (let q = 0; q <= N; q++) { const t = q / N, a = n * PI * t, s = sin(a), [u, d] = serre(w, t); P.push([cx + A * (d + sens * (e0 + (e1 - e0) * t) * u * sign(s) * abs(s) ** p), H * (t - k * sin(2 * a) / (2 * n * PI))]); if (q) L.push(L[q - 1] + hypot(P[q][0] - P[q - 1][0], P[q][1] - P[q - 1][1])); }
        if (L[N] / (NB - 1) >= vise) break;
      }
      mondes.push({ w, n, P, L, H: n * rang, h: n * rang + porte + pion * 1.75 });      // P : hauteur comptée depuis la première étape, vers le haut
    }
    let y = tete + mondes.reduce((s, m) => s + m.h, 0) + pied; const total = y; y -= pied;
    for (const m of mondes) {
      m.bas = y; m.haut = y - m.h; const y0 = y - porte + pion * .3; m.y1 = y0; m.points = m.P.map(q => [q[0], y0 - q[1]]);
      m.etapes = []; m.rangs = []; let k = 0; for (let i = 0; i < NB; i++) { const v = m.L[m.L.length - 1] * i / (NB - 1); while (k < m.L.length - 1 && m.L[k] < v) k++; m.etapes.push(m.points[k]); m.rangs.push(k); }
      /* les clairières : [milieu, hauteur, bord de la route, côté] */
      const N = m.points.length - 1; m.clairs = CLAIRS[m.w].map(([t0, c]) => { let bord = -9e9; for (let q = round((t0 - .07) * N); q <= (t0 + .07) * N; q++) bord = max(bord, c * (m.points[q][0] - cx)); return { x: cx + c * (bord + pion * .7 + l / 2) / 2, y: m.points[round(t0 * N)][1], l: l / 2 - bord - pion * .7, cote: c }; });
      delete m.P; delete m.L; y = m.haut;
    }
    mondes[0].bas = total; mondes[0].h = total - mondes[0].haut; mondes[HAUT].haut = 0; mondes[HAUT].h = mondes[HAUT].bas;
    const au = g => { const m = mondes[g / NB | 0]; return m.etapes[g % NB]; };
    /* du talisman d'un monde au premier niveau du suivant : la corde ondule un peu à travers les nuages */
    const passage = w => { const [x0, y0] = mondes[w - 1].etapes[NB - 1], [x1, y1] = mondes[w].etapes[0], c = w % 2 ? 1 : -1, r = []; for (let i = 0; i < 24; i++) { const t = i / 24; r.push([x0 + (x1 - x0) * t + c * pion * .3 * sin(2 * PI * t) * sin(PI * t), y0 + (y1 - y0) * t]); } return r; };
    /* le bout de route entre deux étapes, comptées de 0 à 324 */
    const entre = (a, b) => { if (a > b) return entre(b, a).reverse(); const r = []; for (let g = a; g < b; g++) { const m = mondes[g / NB | 0], i = g % NB; if (i < NB - 1) r.push(...m.points.slice(m.rangs[i], m.rangs[i + 1] + 1)); else r.push(...passage(m.w + 1), mondes[m.w + 1].etapes[0]); } return r.length ? r : [au(a)]; };
    /* la route d'un monde, avec le passage de la porte qui vient du monde d'avant ; `i` : jusqu'à quelle étape */
    const route = (w, i = NB - 1) => { const m = mondes[w], debut = w ? passage(w) : []; return i < 0 ? [] : debut.concat(m.points.slice(0, m.rangs[i] + 1)); };
    /* la place du coffre : à côté de la première étape, du côté où la route ne passe pas */
    const loin = pion * 1.45; for (const m of mondes) { const y0 = m.y1, P = route(m.w).filter(p => abs(p[1] - y0) < pion * 2.6); let n = -9e9; for (const c of [-1, 1]) for (let a = 1.5; a < 3.2; a += .1) for (let b = -1.1; b <= .36; b += .1) { const x = cx + c * a * pion, y = y0 + b * pion; if (abs(x - cx) > l / 2 - pion * .8) continue; let d = loin * loin; for (const p of P) { const u = p[0] - x, v = p[1] - y, q = u * u + v * v; if (q < d) d = q; } const v = Math.sqrt(d) * 3 - hypot(x - cx, y - y0); if (v > n) { n = v; m.malle = [x, y]; } } }
    return { l, h: total, pion, cx, large, porte, mondes, au, entre, route, passage };
  };
  const chemin = P => P.length ? 'M' + P.filter((_, i) => i < 30 || i % 3 === 0 || i === P.length - 1).map(q => f(q[0]) + ' ' + f(q[1])).join('L') : '';
  /* les torons du cordon : de petits traits en biais, tous les `pas` pixels */
  const torons = (P, pas, e) => { let d = '', reste = 0; for (let i = 1; i < P.length; i++) { const [x, y] = P[i - 1], dx = P[i][0] - x, dy = P[i][1] - y, L = hypot(dx, dy); if (!L) continue; const u = dx / L, v = dy / L; while (reste <= L) { const a = x + u * reste, b = y + v * reste; d += `M${f(a - v * e - u * e * .55)} ${f(b + u * e - v * e * .55)}L${f(a + v * e + u * e * .55)} ${f(b - u * e + v * e * .55)}`; reste += pas; } reste -= L; } return d; };

  const or = a => `rgb(247 222 160/${a})`, O = (x, y, r, c, o = '') => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${c}" ${o}/>`;

  /* ---------- les nuages entre deux mondes ---------- */
  /* un banc : des bosses en haut, des bosses plus plates en bas, un filet d'or et des volutes */
  const banc = (x0, x1, y, h, pas, r, fond, a = .85) => {
    const haut = [], bas = []; for (let x = x0; x < x1 - pas * .3;) { const v = min(x1 - x, pas * (.7 + r() * .7)); haut.push(v); x += v; } for (let x = x1; x > x0 + pas * .3;) { const v = min(x - x0, pas * (.8 + r() * .8)); bas.push(v); x -= v; }
    let d = `M${f(x0)} ${f(y)}`, X = x0, volutes = ''; const niveau = i => y - h * (.12 + .3 * abs(sin(i * 1.7 + x0)));
    haut.forEach((v, i) => { const y2 = i === haut.length - 1 ? y : niveau(i), rr = v * (.54 + r() * .05); d += `A${f(rr)} ${f(rr * .92)} 0 0 1 ${f(X + v)} ${f(y2)}`; if (v > pas * .85) { const q = v * .13, cx = X + v * .5, cy = y - h * .3 - v * .16; volutes += `M${f(cx - q * 1.9)} ${f(cy + q * 1.3)}a${f(q * 1.9)} ${f(q * 1.9)} 0 1 1 ${f(q * 3.4)} ${f(q * .7)}a${f(q * 1.2)} ${f(q * 1.2)} 0 1 1 ${f(-q * 2.1)} ${f(-q * .9)}`; } X += v; });
    bas.forEach((v, i) => { d += `A${f(v * .72)} ${f(v * .5)} 0 0 1 ${f(X - v)} ${f(i === bas.length - 1 ? y : y + h * .16 * (i % 2 ? .4 : 1))}`; X -= v; });
    return `<path d="${d}Z" fill="${fond}" stroke="${or(a)}" stroke-width="1.700" stroke-linejoin="round"/><path d="${volutes}" fill="none" stroke="${or(a * .75)}" stroke-width="1.500" stroke-linecap="round"/>`;
  };
  /* les nuages au pied du monde w : ceux du fond, sous le cordon, et deux grands bancs devant, qui s'écartent quand le monde s'ouvre */
  PT.nuages = (C, w) => {
    const m = C.mondes[w], { l, cx, pion } = C, y = m.bas, r = PT.hasard(w * 977 + 5), id = 'nue' + w, large = l + pion * 6;
    const N = SOLS[w], em = PT.PIERRES[PT.UNIVERS[w].animal], deg = `<defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="#fbe6ad"/><stop offset=".5" stop-color="#dcae58"/><stop offset="1" stop-color="${mele('#9a6a2a', N[0], .25)}"/></linearGradient><linearGradient id="${id}b" x2="0" y2="1"><stop stop-color="${mele(em[0], '#e9c274', .22)}"/><stop offset="1" stop-color="${mele(em[1], em[2], .45)}"/></linearGradient><linearGradient id="${id}c" x2="0" y2="1"><stop stop-color="${mele(em[1], N[1], .3)}"/><stop offset="1" stop-color="${mele(em[2], N[0], .5)}"/></linearGradient></defs>`, g = pion * 1.2, bout = pion * 3.4;
    return { haut: y - pion * 2.6, h: pion * 5.2, ecart: g + pion * .7,
      fond: deg + banc(-pion * 1.2, l + pion, y - pion * .62, pion * .95, pion * 1.7, r, `url(#${id}c)`, .55) + banc(-pion, l + pion * 1.3, y - pion * .08, pion * .95, pion * 1.45, r, `url(#${id}b)`, .7) + banc(-pion * 1.5, l + pion, y + pion * .48, pion * .8, pion * 1.25, r, `url(#${id}b)`, .8),
      gauche: banc(-bout, cx - g * 1.25, y - pion * .12, pion * .95, pion * 1.35, r, `url(#${id})`) + banc(-bout, cx - g * 1.35, y + pion * .5, pion * .7, pion * 1.1, r, `url(#${id})`),
      droite: banc(cx + g * 1.25, l + bout, y - pion * .02, pion * .95, pion * 1.35, r, `url(#${id})`) + banc(cx + g * 1.5, l + bout, y + pion * .56, pion * .7, pion * 1.1, r, `url(#${id})`) };
  };

  /* le cordon : une ombre, une âme, des torons ; la partie déjà faite brille */
  PT.cordon = (C, w, jusque) => {
    const e = C.pion * .15, tout = C.route(w), fait = C.route(w, jusque), d = chemin(tout), t = (c, k, x, plus = '') => `<path d="${x}" stroke="${c}" stroke-width="${f(k)}" ${plus}/>`;
    return `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${t('#000', e * 2.5, d, `opacity=".28" transform="translate(0 ${f(e * .7)})"`)}${t('#3c2a18', e * 2.35, d)}${t('#d9cbb0', e * 1.8, d)}${t('#a08d6e', e * .42, torons(tout, e * 1.15, e * .74), 'stroke-linecap="butt"')}${fait.length ? t('#4a1410', e * 2.35, chemin(fait)) + t('#d8402c', e * 1.8, chemin(fait)) + t('#f8d778', e * .5, torons(fait, e * 1.15, e * .74), 'stroke-linecap="butt"') : ''}</g>` + perles(C, w, jusque);
  };
  const perles = (C, w, jusque) => { const m = C.mondes[w], e = C.pion * .15; let s = ''; for (let i = 0; i < NB - 1; i++) { const [x, y] = m.points[(m.rangs[i] + m.rangs[i + 1]) / 2 | 0], fait = i < jusque; s += O(x, y + e * .35, e * 1.12, '#2a1a0c', 'opacity=".55"') + O(x, y, e * 1.05, fait ? '#8a5f1e' : '#6f624c') + O(x - e * .1, y - e * .12, e * .82, fait ? '#f3cf78' : '#cbbd9c') + O(x - e * .3, y - e * .36, e * .26, '#fffbe8'); } return s; };
  PT.solDe = w => SOLS[w];
})(window.PT = window.PT || {});
