/* Power Talisman — dessin des plateaux : laque sombre, filets d'or, émail cloisonné. Sert au jeu, à l'accueil et à l'atelier. */
(function (PT) {
  const U = PT.U = 20, R = PT.R = 27;
  const f1 = v => Math.round(v * 10) / 10;
  PT.jeton = (p, x = 0, y = 0, r = R) => `<use href="#p-${p}" x="${f1(x - r)}" y="${f1(y - r)}" width="${f1(r * 2)}" height="${f1(r * 2)}"/>`;
  PT.boite = (pl, marge) => {
    const p = Object.values(pl.ronds), x = p.map(a => a[0] * U), y = p.map(a => a[1] * U), a = Math.min(...x) - marge, b = Math.min(...y) - marge;
    return [a, b, Math.max(...x) + marge - a, Math.max(...y) + marge - b].map(f1);
  };
  /* Resserre ou étire un peu la forme pour que les jetons soient les plus gros possible dans une zone de l × h pixels, sans que rien ne se touche. */
  PT.ajuster = (pl, l, h, marge) => {
    const K = Object.keys(pl.ronds), P = K.map(k => pl.ronds[k].map(v => v * U)), liens = pl.liens.map(PT.lireLien).map(x => [K.indexOf(x.a), K.indexOf(x.b), x.pont ? 86 : x.verrou ? 88 : x.sens ? 82 : 0]);
    const pres = (Q, a, b) => Math.hypot(Q[a][0] - Q[b][0], Q[a][1] - Q[b][1]), cote = (Q, p, a, b) => {
      const dx = Q[b][0] - Q[a][0], dy = Q[b][1] - Q[a][1], t = Math.max(0, Math.min(1, ((Q[p][0] - Q[a][0]) * dx + (Q[p][1] - Q[a][1]) * dy) / (dx * dx + dy * dy)));
      return Math.hypot(Q[p][0] - Q[a][0] - t * dx, Q[p][1] - Q[a][1] - t * dy);
    };
    const place = (x, min) => x >= Math.min(min[0], min[1]) - .01;
    const tenir = Q => K.every((_, a) => K.every((_, b) => b <= a || place(pres(Q, a, b), [78, pres(P, a, b)])))
      && liens.every(([a, b, d]) => (!d || place(pres(Q, a, b), [d, pres(P, a, b)])) && K.every((_, p) => p === a || p === b || place(cote(Q, p, a, b), [R + 14, cote(P, p, a, b)])));
    const etendue = i => Math.max(...P.map(p => p[i])) - Math.min(...P.map(p => p[i])), L = etendue(0), H = etendue(1); let mieux = null;
    for (let x = .7; x < 1.301; x += .025) for (let y = .7; y < 1.301; y += .025) {
      if (x / y > 1.26 || y / x > 1.26) continue;
      const zoom = Math.min(l / (L * x + marge * 2), h / (H * y + marge * 2)), note = zoom * (1 - .12 * Math.abs(Math.log(x / y)));
      if ((!mieux || note > mieux.note) && tenir(P.map(p => [p[0] * x, p[1] * y]))) mieux = { note, x, y };
    }
    const { x, y } = mieux || { x: 1, y: 1 };
    return { ...pl, ronds: Object.fromEntries(K.map(k => [k, [pl.ronds[k][0] * x, pl.ronds[k][1] * y]])) };
  };
  PT.definitions = () => PT.symboles() + `
    <radialGradient id="puits" cx=".5" cy=".38" r=".7"><stop stop-color="#04110f"/><stop offset=".62" stop-color="#0a2422"/><stop offset="1" stop-color="#174642"/></radialGradient>
    <linearGradient id="filet" x1=".1" y1="0" x2=".8" y2="1"><stop stop-color="#fbeab8"/><stop offset=".45" stop-color="#c8994a"/><stop offset="1" stop-color="#7a5620"/></linearGradient>
    <linearGradient id="bois" x2="0" y2="1"><stop stop-color="#e9b877"/><stop offset=".5" stop-color="#c0813f"/><stop offset="1" stop-color="#8a5324"/></linearGradient>
    <radialGradient id="abime" cx=".5" cy=".5" r=".5"><stop stop-color="#3b0a0c"/><stop offset=".55" stop-color="#19060c"/><stop offset="1" stop-color="#070308"/></radialGradient>
    <symbol id="i-cle" viewBox="-12 -12 24 24"><g fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"><circle cx="-4.500" cy="0" r="4"/><path d="M-.5 0H9M6 0V4M9 0V3"/></g></symbol>
    <symbol id="i-cadenas" viewBox="-12 -12 24 24"><path d="M-4 -1V-4.500A4 4 0 0 1 4 -4.500V-1" fill="none" stroke="currentColor" stroke-width="2.400"/><rect x="-6.500" y="-1.500" width="13" height="10" rx="2" fill="currentColor"/></symbol>`;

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
  PT.dessinerTraits = pl => {
    let fond = '', dessus = '';
    pl.liens.forEach((s, k) => {
      const l = PT.lireLien(s), [x1, y1] = pl.ronds[l.a].map(v => v * U), [x2, y2] = pl.ronds[l.b].map(v => v * U), d = `M${f1(x1)} ${f1(y1)}L${f1(x2)} ${f1(y2)}`, L = Math.hypot(x2 - x1, y2 - y1);
      const place = `translate(${f1((x1 + x2) / 2)} ${f1((y1 + y2) / 2)}) rotate(${f1(Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI)})`;
      const sorte = l.rouge ? 'rouge' : l.pont ? 'pont' : l.sens ? 'sens' : l.verrou ? 'verrou' : '';
      fond += `<g class="lien ${sorte}" data-k="${k}">` + (l.pont ? `<path class="prise" d="${d}"/><g transform="${place}">${pont(L, R + 5)}</g>` : `<path class="prise" d="${d}"/><path class="sillon" d="${d}"/><path class="or" d="${d}"/>`) + '</g>';
      if (l.sens) dessus += `<g class="chevrons" data-s="${k}" transform="${place}">${'<path d="M-8 -7L-1 0L-8 7M1 -7L8 0L1 7"/>'.repeat(2)}</g>`;
      if (l.verrou) dessus += `<g class="serrure" data-v="${k}" transform="translate(${f1((x1 + x2) / 2)} ${f1((y1 + y2) / 2)})"><circle r="12"/><use href="#i-cadenas" x="-9" y="-9.500" width="18" height="18"/></g>`;
    });
    return { fond, dessus };
  };

  /* ---------- cases (repère centré) ---------- */
  const emaux = r => `<circle class="fil" r="${r + 2.2}"/><circle class="fil" r="${r + 7.2}"/>`;
  PT.gouffre = `<circle r="${R + 7}" fill="url(#filet)"/><circle r="${R + 5}" fill="#0b0508"/><circle r="${R + 3}" fill="url(#abime)"/>${[...Array(16)].map((_, a) => `<path d="M-4.200 -${R + 4}Q-1 -${R - 5} 0 -${R - 11}Q1 -${R - 5} 4.200 -${R + 4}Z" fill="${a % 2 ? '#a07632' : '#e2bd72'}" transform="rotate(${a * 22.5})"/>`).join('')}<path d="M-13 -4Q-7 -5 -3 1.500Q-9 3 -13 -4ZM13 -4Q7 -5 3 1.500Q9 3 13 -4Z" fill="#ff5a3c"/>`;
  PT.roue = `<circle class="puits" r="${R + 2}"/><g class="rayons">${[...Array(8)].map((_, a) => `<path d="M0 -11V-${R}" transform="rotate(${a * 45})"/>`).join('')}<circle r="${R - 3}"/><circle r="11"/></g><circle class="fil" r="${R + 2}"/><g class="bouchon"><circle r="${R + 1}"/><path d="M-10 -10L10 10M10 -10L-10 10"/></g>`;
  PT.insigneCle = `<g class="insigne" transform="translate(-24 -24)"><circle r="11.500"/><use href="#i-cle" x="-9" y="-9" width="18" height="18"/></g>`;
  PT.puits = but => but ? `<circle class="puits" r="${R + 2}"/><g class="fantome">${PT.jeton(but, 0, 0, R - 2)}</g><circle class="email" r="${R + 4.700}" stroke="${PT.PIERRES[but][but === 'blanc' ? 0 : but === 'noir' ? 2 : 1]}"/>${emaux(R)}` : `<circle class="puits" r="${R + 2}"/><circle class="fil" r="${R + 2.200}"/>`;
  PT.dessinerCase = (pl, k, but) => k === pl.monstre ? PT.gouffre : pl.rds.includes(k) ? PT.roue : PT.puits(but);

  /* modèle à retrouver, en petit */
  PT.miniature = (pl, but) => {
    const cache = k => pl.rds.includes(k) || k === pl.monstre, ronds = Object.fromEntries(Object.entries(pl.ronds).filter(e => !cache(e[0]))), b = PT.boite({ ronds }, R + 4);
    const l = pl.liens.map(PT.lireLien).filter(x => !cache(x.a) && !cache(x.b)).map(x => `M${f1(ronds[x.a][0] * U)} ${f1(ronds[x.a][1] * U)}L${f1(ronds[x.b][0] * U)} ${f1(ronds[x.b][1] * U)}`).join('');
    return [b.join(' '), `<path class="trame" d="${l}"/>` + Object.keys(ronds).map(k => { const [x, y] = ronds[k].map(v => v * U); return but[k] ? PT.jeton(but[k], x, y, R + 3) : `<circle class="trou" cx="${f1(x)}" cy="${f1(y)}" r="${R - 3}"/>`; }).join('')];
  };
  /* silhouette d'une forme : points d'or reliés */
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
  PT.astre = m => `<svg class="astre" viewBox="0 0 24 24" aria-hidden="true">${PT.etoile(12, 12.8, 9.8, m)}</svg>`;
})(window.PT = window.PT || {});
