/* Power Talisman — la carte d'un monde : un chemin de 25 étapes qui monte à travers le décor.
   Le tracé est calculé pour la taille de l'écran : les étapes sont toujours à la même distance l'une de l'autre et ne se touchent jamais. */
(function (PT) {
  const NB = 25, { sin, cos, PI, abs, sign, hypot, min, max } = Math;
  /* une route qui serpente : n virages, p = forme des virages (petit : longues lignes droites, 1 : douce), e = largeur en haut et en bas, o = petites ondulations */
  const route = (n, p, sens = 1, e = [1, 1], o = 0) => t => { const c = cos(PI * n * t), l = e[0] + (e[1] - e[0]) * t; return [.5 + sens * .5 * l * sign(c) * abs(c) ** p, 1 - t - o * sin(PI * n * t * 2) / n]; };
  const spirale = (tours, a0, sens = 1) => t => { const r = .5 * (1 - t * (1 - .1 / tours)), a = a0 + sens * t * tours * 2 * PI; return [.5 + r * cos(a), .5 + r * sin(a)]; };
  const couche = f => t => { const [x, y] = f(t); return [1 - y, x]; };      // la même route, de gauche à droite
  /* pour chaque monde : le tracé debout, puis le tracé couché */
  const TRACES = [
    [route(5, .62), couche(route(6, .7))], [route(6, .85, -1), route(3, .55, -1)], [route(6, .5), couche(route(7, .8, -1))], [route(5, .8, -1, [1, .8]), couche(route(6, .55))],
    [route(6, .42, -1), route(3, .42)], [spirale(2.35, PI / 2), couche(route(6, .9, -1))], [route(5, .55, 1, [1, 1], .12), couche(route(5, .6, 1, [1, 1], .1))], [route(6, .4), route(3, .4, -1)],
    [route(7, .9, -1), couche(route(7, .75))], [spirale(2.4, PI / 2, -1), route(3, .6)], [route(6, .7, 1, [1, .62]), couche(route(7, .9, -1, [1, .8]))], [route(5, .7, -1, [1, 1], .1), couche(route(6, .75, 1))]
  ];
  /* Les 25 étapes [x, y] dans une zone de l × h, le trait du chemin, et la taille des étapes. On part du tracé, puis les étapes trop proches s'écartent un peu : elles sont plus faciles à toucher sur un petit écran. */
  PT.chemin = (w, l, h) => {
    const f = TRACES[w][l > h * 1.15 ? 1 : 0], N = 700, ideal = min(110, Math.sqrt(l * h / NB) * .9), m = max(24, min(58, ideal * .42)), P = [], L = [0];
    for (let k = 0; k <= N; k++) { const [x, y] = f(k / N); P.push([m + x * (l - 2 * m), m + max(0, min(1, y)) * (h - 2 * m)]); if (k) L.push(L[k - 1] + hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1])); }
    let Q = [], k = 0; for (let i = 0; i < NB; i++) { const v = L[N] * i / (NB - 1); while (k < N && L[k] < v) k++; Q.push(P[k].slice()); }
    const borne = (v, a, i) => { const q = i === NB - 1 ? m * 1.22 : m; return max(q, min(a - q, v)); };      // le talisman, au bout, est plus gros
    for (let t = 0; t < 160; t++) {
      const F = Q.map(() => [0, 0]);
      for (let a = 0; a < NB; a++) for (let b = 0; b < a; b++) { const dx = Q[a][0] - Q[b][0], dy = Q[a][1] - Q[b][1], d = hypot(dx, dy) || 1, e = ideal - d; if (e > 0) { const z = e * .22 / d; F[a][0] += dx * z; F[a][1] += dy * z; F[b][0] -= dx * z; F[b][1] -= dy * z; } }
      for (let a = 1; a < NB; a++) { const dx = Q[a][0] - Q[a - 1][0], dy = Q[a][1] - Q[a - 1][1], d = hypot(dx, dy) || 1, e = d - ideal * 1.12; if (e > 0) { const z = e * .2 / d; F[a][0] -= dx * z; F[a][1] -= dy * z; F[a - 1][0] += dx * z; F[a - 1][1] += dy * z; } }
      Q = Q.map((q, i) => [borne(q[0] + F[i][0], l, i), borne(q[1] + F[i][1], h, i)]);
    }
    let pas = 1e9; for (let a = 0; a < NB; a++) for (let b = 0; b < a; b++) pas = min(pas, hypot(Q[a][0] - Q[b][0], Q[a][1] - Q[b][1]));
    /* une courbe douce qui passe par toutes les étapes */
    const point = (i, t) => { const a = Q[max(0, i - 1)], b = Q[i], c = Q[min(NB - 1, i + 1)], d = Q[min(NB - 1, i + 2)]; return [0, 1].map(z => { const u = (c[z] - a[z]) * .42, v = (d[z] - b[z]) * .42, t2 = t * t, t3 = t2 * t; return b[z] * (2 * t3 - 3 * t2 + 1) + u * (t3 - 2 * t2 + t) + c[z] * (3 * t2 - 2 * t3) + v * (t3 - t2); }); };
    const suite = (a, b) => { const r = [Q[a]]; for (let i = a; i < b; i++) for (let t = 1; t <= 8; t++) r.push(point(i, t / 8)); return r; };
    return { etapes: Q, taille: min(74, pas * .76), pas, trait: n => 'M' + suite(0, max(0, min(NB - 1, n))).map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L'), entre: (a, b) => a < b ? suite(a, b) : suite(b, a).reverse() };
  };
})(window.PT = window.PT || {});
