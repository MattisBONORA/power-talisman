/* Power Talisman — formes géométriques, codes de niveau, épreuves tirées au sort. */
(function (PT) {
  const rangs = (pas, haut, ...n) => n.flatMap((k, i) => [...Array(k).keys()].map(j => [(j - (k - 1) / 2) * pas, i * haut]));
  const anneau = (r, n, a0 = 0, cy = 0) => [...Array(n).keys()].map(k => { const a = (a0 + k * 360 / n) * Math.PI / 180; return [r * Math.sin(a), cy - r * Math.cos(a)]; });
  /* p : cases (x compté depuis l'axe de symétrie) ; d : deux cases plus proches que d sont reliées ; sans : traits retirés */
  const loin = p => Math.max(Math.abs(p[0]), Math.abs(p[1])), ecart = (f, a, b) => Math.hypot(f[a][0] - f[b][0], f[a][1] - f[b][1]);
  PT.FORMES = [
    { nom: 'Triangle', p: rangs(5, 4.3, 1, 2, 3, 4), d: 5.1 },
    { nom: 'Étoile à six branches', p: [[0, 0], ...anneau(5, 6, 30), ...anneau(8.66, 6)], d: 5.1 },
    { nom: 'Carré', p: [[-7.4, -7.4], [0, -7.4], [7.4, -7.4], [-7.4, 0], [0, 0], [7.4, 0], [-7.4, 7.4], [0, 7.4], [7.4, 7.4], [-3.7, -3.7], [3.7, -3.7], [-3.7, 3.7], [3.7, 3.7]], d: 7.5, sans: (a, b, f) => ecart(f, a, b) > 6 && !(loin(f[a]) > 7 && loin(f[b]) > 7) },
    { nom: 'Cœur', p: [[-4.7, 0], [4.7, 0], ...rangs(4.7, 4.1, 4, 3, 2, 1).map(([x, y]) => [x, y + 4.1])], d: 4.8 },
    { nom: 'Roue', p: [[0, 0], ...anneau(4.5, 6), ...anneau(9, 6)], d: 9.1, sans: (a, b, f) => ecart(f, a, b) > 4.7 && !(Math.hypot(...f[a]) > 8 && Math.hypot(...f[b]) > 8) },
    { nom: 'Losange', p: rangs(5.6, 3.5, 1, 2, 3, 4, 3, 2, 1), d: 5.7 },
    { nom: 'Étoile à cinq branches', p: [[0, 0], ...anneau(4.4, 5, 36), ...anneau(8.8, 5)], d: 6.1 },
    { nom: 'Sablier', p: rangs(4.8, 4.2, 4, 3, 2, 3, 4), d: 4.9 },
    { nom: 'Octogone', p: [...anneau(8.4, 8, 22.5), ...anneau(4.3, 4)], d: 6.6 },
    { nom: 'Hexagone', p: rangs(4.8, 4.2, 2, 3, 4, 3, 2), d: 4.9 },
    { nom: 'Diamant', p: rangs(4.8, 4.2, 3, 4, 3, 2, 1), d: 4.9 },
    { nom: 'Huit', p: [[0, 0], ...anneau(4.5, 6), ...anneau(4.5, 6, 0, 9).slice(1), [0, 9]], d: 4.6 },
    { nom: 'Double anneau', p: [...anneau(4, 5), ...anneau(8.5, 10)], d: 5.4 },
    { nom: 'Grand sceau', p: [[-2.4, 0], [2.4, 0], ...rangs(4.8, 4.8, 4, 4, 4).map(([x, y]) => [x, y + 4.8]), [-2.4, 19.2], [2.4, 19.2]], d: 6.9, sans: (a, b, f) => ecart(f, a, b) > 5 && !(Math.abs(f[a][0]) + Math.abs(f[b][0]) > 9 && (f[a][1] < 1 || f[b][1] > 19)) }
  ];
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  PT.tracer = f => {
    const p = f.p.map(q => q.map(v => Math.round(v * 10) / 10)), liens = [];
    for (let a = 0; a < p.length; a++) for (let b = a + 1; b < p.length; b++) if (dist(p[a], p[b]) <= f.d && !(f.sans && f.sans(a, b, f.p))) liens.push([a, b]);
    return { p, liens };
  };

  /* ---------- code d'un niveau : cases, traits, modèle et départ, tassés dans une suite de lettres ---------- */
  const TOUS = PT.JETONS_CODE = ['lapin', 'serpent', 'mouton', 'boeuf', 'cheval', 'dragon', 'chien', 'coq', 'rat', 'singe', 'tigre', 'cochon', 'blanc', 'noir', 'echange'];
  const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', TYPES = ['-', '!', '~', '>', '=', '@', '|', '/', '+', '*', '{', '}', '#'], MODES = ['', 'miroir', 'double', 'passage'], PUISSANTS = ['lapin', 'boeuf', 'dragon'];
  /* Cinq écritures, de la plus ancienne à la plus récente, pour que tous les vieux codes marchent encore : 1 = premiers objets ; 2 = glace, portes, portails, roues, 3D, modèle caché ; 3 = jour et nuit, lianes, enclos, pouvoirs des animaux, modèle en miroir, double ou partiel ; 4 = la même que 3, avec les rivaux et le gardien de la clé ; 5 = la même que 4, avec le porteur de la clé, la plaque d'un animal et ses grilles, le jeton à deux faces, le cordon et les jumeaux ; 6 = la même que 5, avec les pas du tigre ; 7 = la même que 1, avec la file et la porte d'une photo. */
  PT.coder = (niv, nom = '') => {
    const pl = niv.plateau, ids = Object.keys(pl.ronds), x0 = Math.min(...ids.map(k => pl.ronds[k][0])), y0 = Math.min(...ids.map(k => pl.ronds[k][1])), roues = Object.values(pl.roues || {}), dans = (l, k) => !!l && l.includes(k); let b = '';
    const duo = pl.cordon || pl.jumeaux, six = PT.pouvoir(pl, 'tigre'), cinq = six || !!(pl.porteur || pl.posee || pl.plaque || pl.faces || duo), quatre = cinq || !!(pl.gardien || (pl.rivaux || []).length), trois = quatre || !!(pl.enclos || (pl.pouvoirs || []).length || niv.miroir || niv.but2 || niv.passage || pl.liens.some(s => /[+*{}]/.test(s)) || (pl.volume && (pl.rds.length || pl.cle || pl.leviers || pl.liens.some(s => !/-[^!]*$/.test(s))))), neuf = trois || !!(pl.volume || niv.memoire || pl.glace || pl.leviers || roues.length || pl.liens.some(s => /[@|/]/.test(s)));
    const ecrire = (v, n) => b += Math.max(0, Math.min(2 ** n - 1, Math.round(v))).toString(2).padStart(n, '0');
    ecrire(pl.file ? 7 : six ? 6 : cinq ? 5 : quatre ? 4 : trois ? 3 : neuf ? 2 : 1, 3); ecrire(ids.length, 5); if (pl.file) { ecrire(ids.indexOf(pl.porte), 5); ecrire(pl.file.length, 4); pl.file.forEach(p => ecrire(TOUS.indexOf(p) + 1, 4)); } if (neuf) { ecrire(pl.volume ? 1 : 0, 1); ecrire(niv.memoire || 0, 4); ecrire(roues.length, 3); } if (trois) { ecrire(niv.miroir ? 1 : niv.but2 ? 2 : niv.passage ? 3 : 0, 2); for (const p of PUISSANTS) ecrire(PT.pouvoir(pl, p) ? 1 : 0, 1); }
    if (quatre) { PT.RIVAUX.forEach((_, i) => ecrire(dans(pl.rivaux, i) ? 1 : 0, 1)); ecrire(TOUS.indexOf(pl.gardien) + 1, 4); } if (cinq) { ecrire(pl.posee ? 13 : TOUS.indexOf(pl.porteur) + 1, 4); ecrire(TOUS.indexOf(pl.poseur) + 1, 4); ecrire(pl.faces ? 1 : 0, 1); if (pl.faces) pl.faces.forEach(p => ecrire(TOUS.indexOf(p) + 1, 4)); ecrire(pl.cordon ? 1 : pl.jumeaux ? 2 : 0, 2); if (duo) duo.forEach(p => ecrire(TOUS.indexOf(p) + 1, 4)); }
    for (const k of ids) {
      if (pl.volume) pl.ronds[k].forEach(v => ecrire((v + 10.24) * 100, 11)); else { ecrire((pl.ronds[k][0] - x0) * 10, neuf ? 9 : 8); ecrire((pl.ronds[k][1] - y0) * 10, neuf ? 9 : 8); }
      ecrire(pl.rds.includes(k) ? 1 : k === pl.monstre ? 2 : k === pl.cle || k === pl.posee ? 3 : dans(pl.leviers, k) ? 4 : dans(pl.glace, k) ? 5 : pl.enclos && pl.enclos[k] ? 6 : k === pl.plaque ? 7 : 0, neuf ? 3 : 2); ecrire(TOUS.indexOf(niv.but[k]) + 1, 4); ecrire(TOUS.indexOf(niv.depart[k]) + 1, 4);
      if (pl.enclos && pl.enclos[k]) ecrire(TOUS.indexOf(pl.enclos[k]) + 1, 4); if (niv.but2) ecrire(TOUS.indexOf(niv.but2[k]) + 1, 4);
    }
    ecrire(pl.liens.length, 6);
    for (const s of pl.liens) { const l = PT.lireLien(s); ecrire(ids.indexOf(l.a), 5); ecrire(ids.indexOf(l.b), 5); ecrire(l.rouge ? 1 : l.pont ? 2 : l.sens ? 3 : l.verrou ? 4 : l.portail ? 5 : l.porte ? 5 + l.porte : l.astre ? 7 + l.astre : l.liane ? 9 + l.liane : l.grille ? 12 : 0, neuf ? 4 : 3); }
    for (const t of roues) { ecrire(t.length, 4); t.forEach(k => ecrire(ids.indexOf(k), 5)); }
    const t = [...nom].slice(0, 24).map(c => c.charCodeAt(0)).filter(c => c > 31 && c < 1024); ecrire(t.length, 5); t.forEach(c => ecrire(c, 10));
    return b.match(/.{1,6}/g).map(x => ALPHA[parseInt(x.padEnd(6, '0'), 2)]).join('');
  };
  /* Lit un code venu de n'importe où : tout est contrôlé, null si quelque chose cloche. */
  PT.decoder = code => {
    if (typeof code !== 'string' || code.length > 600 || /[^\w-]/.test(code)) return null;
    const b = [...code].map(c => ALPHA.indexOf(c).toString(2).padStart(6, '0')).join(''); let i = 0, court = false;
    const lire = n => { if (i + n > b.length) court = true; const v = parseInt(b.slice(i, i + n) || '0', 2); i += n; return v; };
    const forme = lire(3), six = forme === 6, cinq = six || forme === 5, quatre = cinq || forme === 4, trois = quatre || forme === 3, neuf = trois || forme === 2, photo = forme === 7; if (forme !== 1 && !neuf && !photo) return null;
    const n = lire(5), pl = { ronds: {}, liens: [], rds: [] }, but = {}, but2 = {}, depart = {}, id = k => 'N' + k; if (photo) { pl.porte = id(lire(5)); pl.file = [...Array(lire(4))].map(() => TOUS[lire(4) - 1]); pl.cliche = but; }
    const volume = neuf && lire(1) === 1, memoire = neuf ? lire(4) : 0, nr = neuf ? lire(3) : 0, simples = new Set(), mode = trois ? MODES[lire(2)] : '', pouvoirs = trois ? PUISSANTS.filter(() => lire(1)) : [];
    if (n < 3 || n > 25 || (memoire && memoire < 3) || nr > 4) return null; if (volume) pl.volume = true; if (six) pouvoirs.push('tigre'); if (pouvoirs.length) pl.pouvoirs = pouvoirs;
    if (quatre) { const rivaux = PT.RIVAUX.map((_, i) => i).filter(() => lire(1)), g = lire(4); if (g > 12) return null; if (rivaux.length) pl.rivaux = rivaux; if (g) pl.gardien = TOUS[g - 1]; }
    let auSol = false;      // la clé est par terre, sur la case de type 3
    if (cinq) {
      const g = lire(4), h = lire(4), paire = () => { const a = lire(4), b = lire(4); return a && b && a <= 12 && b <= 12 && a !== b ? [TOUS[a - 1], TOUS[b - 1]] : null; }; if (g > 13 || h > 12) return null; if (g === 13) auSol = true; else if (g) pl.porteur = TOUS[g - 1]; if (h) pl.poseur = TOUS[h - 1];
      if (lire(1) && !(pl.faces = paire())) return null; const t = lire(2); if (t > 2 || (t && !(pl[t === 1 ? 'cordon' : 'jumeaux'] = paire()))) return null;
    }
    for (let k = 0; k < n; k++) {
      const c = neuf ? 9 : 8; pl.ronds[id(k)] = volume ? [0, 0, 0].map(() => Math.round(lire(11) - 1024) / 100) : [lire(c) / 10, lire(c) / 10]; const g = lire(neuf ? 3 : 2), p = lire(4), q = lire(4);
      if (g > (cinq ? 7 : trois ? 6 : 5) || (volume && g && g !== 2 && !trois) || (volume && g === 5)) return null; if (!g) simples.add(k); if (g === 4) (pl.leviers = pl.leviers || []).push(id(k)); if (g === 5) (pl.glace = pl.glace || []).push(id(k));
      if (g === 1) pl.rds.push(id(k)); else if (g === 2) { if (pl.monstre) return null; pl.monstre = id(k); } else if (g === 3) { if (pl.cle) return null; pl.cle = id(k); } else if (g === 7) { if (pl.plaque) return null; pl.plaque = id(k); }
      if (g === 1 || g === 2) { if (p || q) return null; }
      if (g === 6) { const e = lire(4); if (!e || e > 12) return null; (pl.enclos = pl.enclos || {})[id(k)] = TOUS[e - 1]; }
      if (mode === 'double') { const e = lire(4); if (e && (g === 1 || g === 2)) return null; if (e) but2[id(k)] = TOUS[e - 1]; }
      if (p) but[id(k)] = TOUS[p - 1]; if (q) depart[id(k)] = TOUS[q - 1];
    }
    const vus = new Set(), portails = [];
    for (let k = lire(6); k > 0; k--) { const a = lire(5), c = lire(5), t = lire(neuf ? 4 : 3); if (t === 5) portails.push(a, c); if (a >= n || c >= n || a === c || t > (cinq ? 12 : trois ? 11 : neuf ? 7 : 4) || (volume && t && !trois) || vus.has(a + c * 32) || vus.has(c + a * 32)) return null; vus.add(a + c * 32); pl.liens.push(t === 1 ? id(a) + '-' + id(c) + '!' : id(a) + TYPES[t] + id(c)); }
    if (portails.length > 8 || new Set(portails).size < portails.length) return null;
    for (let r = 1; r <= nr; r++) {      // une roue : des cases simples, toutes à la même distance du centre
      const t = [...Array(Math.min(8, lire(4)))].map(() => lire(5)); if (volume || t.length < 3 || new Set(t).size < t.length || t.some(k => !simples.has(k))) return null;
      const P = t.map(k => pl.ronds[id(k)]), c = [0, 1].map(i => P.reduce((s, p) => s + p[i], 0) / P.length), d = P.map(p => dist(p, c)); if (Math.max(...d) - Math.min(...d) > .5 || d[0] < 2.5 || d[0] > 8) return null; (pl.roues = pl.roues || {})['G' + r] = t.map(id);
    }
    let nom = ''; for (let k = lire(5); k > 0; k--) nom += String.fromCharCode(lire(10));
    const face = p => pl.faces && p === pl.faces[1] ? pl.faces[0] : p, A = Object.values(but).map(face).sort(), B = Object.values(depart).concat(pl.file || []).map(face).sort(), C = Object.values(but2).map(face).sort(), P = Object.values(pl.ronds), partiel = mode === 'passage';
    if (court || B.length < 2 || !A.length || (partiel ? A.some(p => !B.includes(p)) : A.join() !== B.join()) || (mode === 'double' && C.join() !== B.join()) || new Set(B).size !== B.length || new Set(A).size !== A.length || !A.some(PT.estAnimal)) return null;
    if (photo && (n > 16 || !pl.ronds[pl.porte] || pl.file.some(p => !p || p === 'noir') || Object.values(depart).some(p => p !== 'noir') || depart[pl.porte] || simples.size < n || pl.liens.some(s => !/[-~>]/.test(s) || /[=@|/+*{}#]/.test(s)))) return null;      // une photo reste simple : traits, ponts, sens uniques et traits rouges
    if (six && (!B.includes('tigre') || pl.roues || pl.glace || PT.pouvoir(pl, 'boeuf'))) return null;      // les pas du tigre restent simples à lire : rien ne le pousse ni ne l'emporte
    if (pl.enclos && [but, but2, depart].some(o => Object.keys(o).some(k => pl.enclos[k] && pl.enclos[k] !== o[k]))) return null;
    if (auSol) { pl.posee = pl.cle; delete pl.cle; if (!pl.posee || pl.gardien || pl.faces || depart[pl.posee] || !pl.liens.some(s => s.includes('='))) return null; }
    if (pl.gardien && (!pl.cle || !B.includes(pl.gardien))) return null;
    if (pl.porteur && (pl.cle || pl.gardien || !B.includes(pl.porteur) || !pl.liens.some(s => s.includes('=')))) return null; if (!!pl.plaque !== pl.liens.some(s => s.includes('#')) || !!pl.plaque !== !!pl.poseur || (pl.poseur && !B.includes(pl.poseur))) return null;
    if (pl.faces || pl.cordon || pl.jumeaux) {      // ces trois-là ne se mélangent pas avec tout : chaque règle doit rester claire
      const duo = pl.cordon || pl.jumeaux || [], pris = [pl.gardien, pl.porteur, pl.poseur, ...PT.couples(pl).flat(), ...Object.values(pl.enclos || {})], fort = p => PT.pouvoir(pl, p), voisins = o => { const [a, b] = duo.map(p => Object.keys(o).find(k => o[k] === p)); return !a || !b || pl.liens.some(s => { const l = PT.lireLien(s); return !l.portail && !l.rouge && ((l.a === a && l.b === b) || (l.a === b && l.b === a)); }); };
      if (pl.roues || (pl.faces && (!B.includes(pl.faces[0]) || fort('boeuf') || pl.faces.some(p => pris.includes(p) || duo.includes(p) || fort(p))))) return null;
      if (duo.length && (pl.glace || pl.cle || pl.liens.some(s => /[{}]/.test(s)) || duo.some(p => !B.includes(p) || fort(p)))) return null;
      if (pl.cordon && ![depart, but, but2].every(voisins)) return null;
    }
    if (pl.rivaux && (PT.couples(pl).flat().some(p => !B.includes(p)) || [but, but2, depart].some(o => PT.querelle(pl, o)))) return null;
    if (P.some((p, x) => P.some((q, y) => y > x && Math.hypot(...p.map((v, i) => v - q[i])) < 3))) return null; PT.preparer(pl);
    return { nom: nom.replace(/[\u0000-\u001f\u007f-\u009f]/g, ''), memoire: memoire || undefined, ...(mode === 'miroir' ? { miroir: true } : mode === 'double' ? { but2 } : partiel ? { passage: true } : {}), plateau: pl, but, depart };
  };
  const B36 = '0123456789abcdefghijklmnopqrstuvwxyz';
  PT.coderCoups = (niv, c) => { const ids = Object.keys(niv.plateau.ronds).concat(Object.keys(niv.plateau.roues || {})); return c.map(m => m.map(k => B36[ids.indexOf(k)]).join('')).join(''); };
  PT.lireCoups = (s, niv) => { const n = niv ? Object.keys(niv.plateau.ronds).length : 99; return (s.match(/../g) || []).map(m => [...m].map(c => { const i = B36.indexOf(c); return i < n ? 'N' + i : 'G' + (i - n + 1); })); };      // après les cases viennent les roues

  /* ---------- composer un plateau : toujours symétrique, toujours une forme reconnaissable ---------- */
  function solide(n, sauf, liens) {               // reste relié même si on retire n'importe quelle case
    for (let sans = -1; sans < n; sans++) {
      const reste = [...Array(n).keys()].filter(k => k !== sans && k !== sauf), vu = new Set([reste[0]]), f = [reste[0]];
      for (const k of f) for (const [a, b] of liens) { const v = a === k ? b : b === k ? a : -1; if (v >= 0 && v !== sans && v !== sauf && !vu.has(v)) { vu.add(v); f.push(v); } }
      if (vu.size < reste.length) return false;
    }
    return true;
  }
  function impair(n, sauf, liens) {               // il faut un cycle impair, sinon la moitié des dispositions sont impossibles
    const c = Array(n).fill(-1), d = sauf === 0 ? 1 : 0, f = [d]; c[d] = 0;
    for (const k of f) for (const [a, b] of liens) { const v = a === k ? b : b === k ? a : -1; if (v < 0 || v === sauf) continue; if (c[v] < 0) { c[v] = 1 - c[k]; f.push(v); } else if (c[v] === c[k]) return true; }
    return false;
  }
  /* o = { forme, vides, noir, echange, ponts, rouge, rds, sens, verrou, monstre, serre } */
  PT.composer = function (o, r) {
    const { p, liens: tous } = PT.tracer(PT.FORMES[o.forme]), n = p.length, miroir = p.map(a => p.findIndex(b => Math.abs(a[0] + b[0]) < .15 && Math.abs(a[1] - b[1]) < .15));
    const cleL = (a, b) => a < b ? a + ',' + b : b + ',' + a, vu = new Set(), paires = [];   // chaque trait avec son reflet
    for (const [a, b] of tous) { if (vu.has(cleL(a, b))) continue; const m = [miroir[a], miroir[b]], g = [[a, b]]; vu.add(cleL(a, b)); if (!vu.has(cleL(...m))) { vu.add(cleL(...m)); g.push(m); } paires.push(g); }
    const axe = [...Array(n).keys()].filter(k => miroir[k] === k), noir = o.noir ? PT.brasser(axe.length ? axe : [...Array(n).keys()], r).find(k => { const l = tous.filter(x => !x.includes(k)); return solide(n, k, l) && impair(n, k, l); }) : -1;
    if (noir === undefined) return null;
    if (!impair(n, noir, tous.filter(l => !l.includes(noir)))) return null;
    let garde = PT.brasser(paires, r); const libres = g => g.flat().filter(l => !l.includes(noir));
    const cx = [0, p.reduce((x, q) => x + q[1], 0) / n], bord = g => dist([(p[g[0][0]][0] + p[g[0][1]][0]) / 2, (p[g[0][0]][1] + p[g[0][1]][1]) / 2], cx) + r() * 3, rang = new Map(garde.map(g => [g, bord(g)]));
    for (const g of garde.slice().sort((a, b) => rang.get(a) - rang.get(b))) {   // l'intérieur d'abord, pour garder le contour ; on allège par paires de traits pour durcir, sans jamais casser la symétrie
      if (libres(garde).length <= (n - (noir >= 0)) * (o.serre || 1.3)) break;
      const t = garde.filter(x => x !== g), l = libres(t);
      if (p.every((_, k) => t.flat().filter(x => x.includes(k)).length > 1) && solide(n, noir, l) && impair(n, noir, l)) garde = t;
    }
    const type = new Map(), choisir = (nb, t, ok) => { for (const g of PT.brasser(garde, r)) { if (nb <= 0) break; if (type.has(g) || !ok(g)) continue; type.set(g, t); nb--; } };
    const loin = g => g.every(l => !l.includes(noir));
    if (o.rouge && noir >= 0) choisir(1, 'rouge', g => g.some(l => l.includes(noir)));
    const reste = () => garde.filter(g => !type.has(g) || type.get(g) === 'pont').flat().filter(l => !l.includes(noir));
    choisir(o.verrou || 0, 'verrou', g => loin(g) && solide(n, noir, reste().filter(l => !g.includes(l))) && impair(n, noir, reste().filter(l => !g.includes(l))));
    choisir(o.sens || 0, 'sens', loin); choisir(o.ponts || 0, 'pont', loin);
    const N = k => 'N' + k, ronds = {}, pl = { ronds, liens: [], rds: [] }; p.forEach((q, k) => ronds[N(k)] = q);
    for (const g of garde) { const t = type.get(g), inv = r() < .5; for (const [a, b] of g) { const [x, y] = inv && t === 'sens' ? [b, a] : [a, b]; pl.liens.push(N(x) + (t === 'pont' ? '~' : t === 'sens' ? '>' : t === 'verrou' ? '=' : '-') + N(y) + (t === 'rouge' ? '!' : '')); } }
    let num = n; const jeu = k => k !== noir, surTrait = (q, [a, b]) => { const u = p[a], v = p[b], L = dist(u, v), t = ((q[0] - u[0]) * (v[0] - u[0]) + (q[1] - u[1]) * (v[1] - u[1])) / L / L; return t > 0 && t < 1 && dist(q, [u[0] + t * (v[0] - u[0]), u[1] + t * (v[1] - u[1])]) < 2; };
    const libre = q => Object.values(ronds).every(z => dist(z, q) > 3.75) && !garde.flat().some(l => surTrait(q, l));
    const accroche = (bas, fleche) => {           // une case en plus, au-dessus ou au-dessous, sur l'axe ou en double de chaque côté
      const s = bas ? 1 : -1, c = [];
      for (let k = 0; k < n; k++) { const m = miroir[k]; if (!jeu(k) || p[k][0] > .1) continue; const q = [p[k][0], p[k][1] + s * 4.2];
        if (m === k && !fleche && libre(q)) c.push([[q, [k]]]);
        else if (m !== k && jeu(m)) { const y = Math.abs(p[k][0]), e = [0, p[k][1] + s * Math.max(2.4, Math.sqrt(Math.max(0, 18 - y * y)))]; if (y < 5.2 && libre(e)) c.push([[e, [k, m]]]); if (!fleche && !bas && libre(q)) c.push([[q, [k]], [[-q[0], q[1]], [m]]]); } }
      return c.length ? c[r() * c.length | 0] : null;
    };
    if (o.rds) { const c = accroche(false, o.rds === 2) || accroche(true, o.rds === 2); if (!c) return null; for (const [q, l] of c) { const k = N(num++); ronds[k] = q.map(v => Math.round(v * 10) / 10); pl.rds.push(k); if (o.rds === 2) { const inv = r() < .5 ? l : l.slice().reverse(); pl.liens.push(N(inv[0]) + '>' + k, k + '>' + N(inv[1])); } else l.forEach(x => pl.liens.push(N(x) + '-' + k)); } }
    if (o.monstre) { const c = accroche(true, false); if (!c) return null; const [q, l] = c[0], k = N(num++); ronds[k] = q.map(v => Math.round(v * 10) / 10); pl.monstre = k; l.forEach(x => pl.liens.push(N(x) + '-' + k)); }
    if ([...type.values()].includes('verrou')) pl.cle = N(PT.brasser([...Array(n).keys()].filter(jeu), r)[0]);
    const places = PT.brasser([...Array(n).keys()].filter(jeu), r).slice(o.vides || 1), sorte = ['blanc'].concat(o.echange ? 'echange' : []), but = {};
    if (noir >= 0) but[N(noir)] = 'noir';
    const noms = sorte.concat(PT.brasser(TOUS.slice(0, 12), r)); places.slice(0, noms.length).forEach((k, i) => but[N(k)] = noms[i]);
    const x0 = Math.min(...Object.values(ronds).map(q => q[0])), y0 = Math.min(...Object.values(ronds).map(q => q[1])); for (const k in ronds) ronds[k] = [+(ronds[k][0] - x0).toFixed(1), +(ronds[k][1] - y0).toFixed(1)];
    return { nom: PT.FORMES[o.forme].nom, plateau: pl, but };
  };

  /* ---------- mode infini et défi du jour : épreuves composées et résolues d'avance (PT.EPREUVES, PT.JOURS) ---------- */
  PT.lirePret = ([code, coups, forme]) => ({ ...PT.decoder(code), nom: PT.FORMES[forme].nom, solution: PT.lireCoups(coups) });
  /* Après la dernière épreuve prête, on reprend les plus dures, retournées et avec d'autres animaux : elles ne finissent jamais. */
  PT.epreuve = (n, monde = 5) => {
    if (monde > 5 && n % 2 === 0) return PT.nouvelle(n / 2 - 1, monde);        // une sur deux ajoute les objets des mondes 6 à 10 que le joueur a déjà ouverts
    const L = PT.EPREUVES, N = L.length; if (n <= N) return PT.lirePret(L[n - 1]);
    const tour = (n - N - 1) / (N >> 1) | 0, q = PT.lirePret(L[(N >> 1) + (n - N - 1) % (N - (N >> 1))]), r = PT.hasard(n * 7919), betes = TOUS.slice(0, 12), autre = PT.brasser(betes, r);
    const change = o => Object.fromEntries(Object.entries(o).map(([k, p]) => [k, PT.estAnimal(p) ? autre[betes.indexOf(p)] : p])), haut = Math.max(...Object.values(q.plateau.ronds).map(p => p[1])), droite = Math.max(...Object.values(q.plateau.ronds).map(p => p[0]));
    for (const k in q.plateau.ronds) { const p = q.plateau.ronds[k]; q.plateau.ronds[k] = tour % 2 ? [p[0], +(haut - p[1]).toFixed(1)] : [+(droite - p[0]).toFixed(1), p[1]]; }
    return { ...q, but: change(q.but), depart: change(q.depart) };
  };
})(typeof window === 'undefined' ? module.exports : (window.PT = window.PT || {}));
