/* Power Talisman — la musique et les petits sons, entièrement synthétisés dans la page (aucun fichier audio).
   Un morceau par monde, plus le thème du jeu. Chacun a sa mélodie écrite, ses accords, ses instruments et son rythme.
   Pendant une partie, la mélodie se tait une phrase sur deux : on réfléchit mieux, et on ne s'en lasse pas. */
(function (PT) {
  const { PI, sin, cos, exp, pow, max, min, round, floor, abs } = Math, VOLUME = .9;

  /* ---------- les morceaux ----------
     b : noires par minute ; r : la note du premier degré ; m : la gamme ; s : croches par mesure ; w : balancement.
     Une mélodie : une case par croche. 1 à 7 = les degrés, a à g = les mêmes à l'octave au-dessus, t à z = en dessous, « - » tient la note, « . » = silence.
     A, B : [accords, mélodie] ; Z : les deux dernières mesures de A quand la phrase se referme. v : les deux voix qui se relaient ; k : la voix qui accompagne ;
     arp : [instrument, deux motifs sur les notes de l'accord, octave] ; bas : la basse ; p : les percussions (0 à 9 = la force) ; n : la nappe ; e : ce qu'on entend au loin ; q : la réverbération ; f : la force, pour que tous les morceaux s'entendent autant */
  const GAMMES = { maj: [0, 2, 4, 5, 7, 9, 11], dor: [0, 2, 3, 5, 7, 9, 10], min: [0, 2, 3, 5, 7, 8, 10], mix: [0, 2, 4, 5, 7, 9, 10], lyd: [0, 2, 4, 6, 7, 9, 11], hij: [0, 1, 4, 5, 7, 8, 10] };
  const CHANTS = [
    /* le thème du jeu */ { b: 94, r: 62, m: 'maj', s: 8, w: .06, A: ['1 5 6 3 4 1 2 5', '5-35a-5- 6-5-2--- 3-23a-6- 5---3-5- a-6ac-b- a-5-3--- 6-5-3-2- 5---2---'], Z: ['4/5 1', '6-5-2-3- 1-------'], B: ['6 3 4 1 2 6 4 5', 'c--ba-b- 5---.35- a--65-6- 3---.12- 2-4-6-a- c-b-a-6- 6-a-b-a- b---5---'], v: ['koto', 'flute'], k: 'harpe', arp: ['harpe', '0.2.3.2.', '02343.2.', 0], bas: '1...5...', p: { tambour: '5...3.2.', grelot: '1.3.1.3.', bois: '......2.' }, n: ['cordes', 1], q: .3, f: .58 },
    /* le grenier */ { b: 100, r: 64, m: 'dor', s: 8, w: .2, A: ['1 1 4 1 1 7 4 1', '1.3.5.3. 4.3.1... 4.6.a.6. 5--35... a.a.7.5. 7.5.4.2. 6--54.3. 1.......'], Z: ['4 1', '6--54.3. 1.......'], B: ['4 4 1 1 7 7 5 5', 'a--76-a- b-a-6--- 5--35-7- a---5... b--a7-4- 4-5-7-.. 5-7-b-7- b---5.7.'], v: ['pizz', 'ocarina'], k: 'pizz', arp: ['pizz', '0.2.3.2.', '0..23.2.', -1], bas: '1...5.1.', p: { tic: '4...4...', tac: '..4...4.', claque: '....3...', grelot: '1.2.1.2.' }, n: ['cordes', .7], q: .18, f: .76 },
    /* les collines */ { b: 100, r: 65, m: 'maj', s: 6, w: 0, A: ['1 4 1 5 6 4 5 1', '5-3a-5 6-a6-- 5-35-3 2-35-- 6-5a-6 a-64-- 5-42-3 1-----'], Z: ['5 1', '5-42-3 1-----'], B: ['4 5 3 6 2 5 1 1', 'a--6-- b--5-- 5-67-5 6--3-- 4-56-4 5-67-b a--5-- 3--5--'], v: ['flute', 'harpe'], k: 'harpe', arp: ['harpe', '012321', '0.2343', 0], bas: '1..5..', p: { tambour: '4..2..', grelot: '1.12.1', triangle: '2.....' }, n: ['cordes', 1], e: 'oiseau', q: .3, f: .52 },
    /* le verger */ { b: 112, r: 60, m: 'maj', s: 8, w: .12, A: ['1 4 1 5 1 4 5 1', '5.5.3.5. 6.6.4... 5.5.3.1. 2.3.2... 5.5.3.5. 6.a.6... 4.3.2.x. 1...1...'], Z: ['5 1', '4.3.2.x. 1...a...'], B: ['6 3 4 1 6 3 2 5', 'a-.6a-6. 5-.35--- 6-.46-4. 3-.13--- a-.6a-b. c-.b7--- 6-.46-a. b-..5...'], v: ['marimba', 'ocarina'], k: 'marimba', arp: ['pizz', '0.2.1.2.', '0.232.1.', 0], bas: '1..15.5.', p: { grelot: '2.323.32', tambour: '5...4...', claque: '..3...3.' }, n: ['cordes', .7], e: 'oiseau', q: .16, f: .68 },
    /* la lune */ { b: 66, r: 65, m: 'lyd', s: 8, w: 0, A: ['1 2 1 2 6 3 2 1', '5---7--- 6---4--- 3---5-7- b------- a---6--- 7---5-3- 4---6--- 5-------'], Z: ['2 1', '4---6--- 5-------'], B: ['6 2 6 2 1 3 2 2', 'c-----a- b-----6- a---c--- d---b--- e---c--- 7---5--- 6-4-6-b- b-------'], v: ['celesta', 'ocarina'], k: 'celesta', arp: ['harpe', '0.2.3.4.', '02345432', 0], bas: '1.......', p: { triangle: '2.......' }, n: ['choeur', 1.2], e: 'grillon', q: .5, f: .51 },
    /* la citadelle */ { b: 92, r: 62, m: 'dor', s: 8, w: 0, A: ['1 7 1 5 1 7 4/5 1', '1-5-5-43 4-2-4-5- 3-1-3-4- 5---2--- 1-5-5-67 7-5-4-2- 4-3-2-z- 1-------'], Z: ['4/5 1', '4-3-2-z- 1-------'], B: ['3 7 4 1 3 7 5 5', '7--67-5- 4--57--- a--76-4- 5-----3- 7-a-c-b- b-a-7-4- 5-7-b-a- 7---5---'], v: ['flute', 'oud'], k: 'harpe', arp: ['oud', '0.2.3.2.', '0.232.3.', -1], bas: '1...5...', p: { tambour: '6...3.3.', cymbalette: '..2.3.2.', taiko: '3.......' }, n: ['cordes', 1], q: .26, f: .58 },
    /* l'aurore */ { b: 82, r: 67, m: 'maj', s: 8, w: .04, A: ['1 6 4 5 1 6 2 5', '3---5-6- a-6-3--- 6-5-6-a- b---5--- c-b-a-5- 6---3-5- 6-5-2-3- 2-------'], Z: ['2/5 1', '6-5-2-3- 1-------'], B: ['4 5 3 6 4 5 1 5', 'a--ba-6- b--a5--- 5--65-3- 6------- a--ba-6- b---e--- c-b-a-5- 2---5---'], v: ['koto', 'flute'], k: 'koto', arp: ['koto', '0...2.3.', '0.2.3.4.', -1], bas: '1.......', p: { taiko: '4.....2.', bois: '....2...', triangle: '..1...1.' }, n: ['cordes', 1], e: 'cloche', q: .4, f: .62 },
    /* la steppe */ { b: 114, r: 64, m: 'min', s: 8, w: 0, A: ['1 1 7 7 6 7 1 1', '5---a-7- 5-4-3--- 4---7-5- 4-3-2--- 3---6-5- 4---b-a- 7-5-3-4- 5-------'], Z: ['7 1', '4-3-2-z- 1-------'], B: ['3 7 4 1 6 7 5 5', 'c--b7-5- b--a7-4- a--76-4- 5------- 6-a-c-a- b-7-4-7- 5-7-b--- b-a-7---'], v: ['viele', 'flute'], k: 'oud', arp: ['oud', '0.202.20', '0.232.32', -1], bas: '1..11.5.', p: { tambour: '6.236.23', grelot: '1.121.12', taiko: '4.......' }, n: ['cordes', .9], e: 'vent', q: .28, f: .56 },
    /* les rizières */ { b: 76, r: 65, m: 'maj', s: 8, w: .05, A: ['1 1 6 6 4 5 1 5', '3-----56 5---3--- 6-----a6 5-3----- 6---a-b- b---5-6- 5---3-2- 2-------'], Z: ['5 1', '3-2-x-2- 1-------'], B: ['4 3 4 3 2 5 1 5', 'a-----6- 5---3--- 6---a-c- b-7-5--- 6---4-2- 5---b--- a---5-3- 2---5---'], v: ['viele', 'marimba'], k: 'harpe', arp: ['marimba', '0.2.3.2.', '02.32.3.', 0], bas: '1...5...', p: { bois: '..2...1.', grelot: '1...1.1.', triangle: '2.......' }, n: ['choeur', .9], e: 'goutte', q: .38, f: .65 },
    /* la jungle */ { b: 104, r: 60, m: 'mix', s: 8, w: .08, A: ['1 7 4 1 1 7 4 1', '5.35.a.5 .4.5.4.2 4.64.a.6 .5.3.1.. 5.35.a.b .b.a.7.4 6.4.6.a. a...5.3.'], Z: ['4 1', '6.4.6.a. a.......'], B: ['4 4 1 1 7 7 5 5', 'a--a.6.a b.a.6... 5--5.3.5 a.5.3... 7--7.4.7 b.a.7... 5.7.b.7. b...b.a7'], v: ['marimba', 'flute'], k: 'kalimba', arp: ['kalimba', '0.23.2.3', '02.32.32', 0], bas: '1..5..1.', p: { conga: '5..3..5.', bongo: '..32.3.3', grelot: '32323232', bois: '4..4..4.' }, n: ['cordes', .5], e: 'oiseau', q: .2, f: .66 },
    /* le désert */ { b: 96, r: 62, m: 'hij', s: 8, w: 0, A: ['1 1 2 1 1 4 2 1', '5-4-3-43 2-1-3--- 6-5-4-2- 3-2-1--- 5-6-5-43 4-5-6-a- b-a-6-4- 5-4-3---'], Z: ['2 1', '6-5-4-2- 1-------'], B: ['4 4 1 1 7 2 1 1', 'a--76-4- 6-5-4--- 5--65-3- 1------- 7-a-b-a- 6---4--- 5-4-3-2- 1---5---'], v: ['oud', 'flute'], k: 'oud', arp: ['oud', '0..2..3.', '0.23.23.', -1], bas: '1.....5.', p: { doum: '7..5....', tek: '..4..44.', grelot: '1.1.1.1.' }, n: ['cordes', .8], e: 'vent', q: .3, f: .62 },
    /* le sommet */ { b: 72, r: 67, m: 'min', s: 8, w: 0, A: ['1 6 3 7 4 1 6 7', '5---3-4- 3---1--- 5---7--- 4---2--- 6---4-5- 5---1--- 3---a-7- 7-------'], Z: ['6/7 1', '3---4-2- 1-------'], B: ['6 7 1 1 6 7 3 7', 'c-----a- b---7--- a---5--- 5-7-a--- c---d-c- b---d--- c---7-5- 4---2---'], v: ['celesta', 'viele'], k: 'harpe', arp: ['celesta', '0.2.3.2.', '0.234.3.', 0], bas: '1...1...', p: { taiko: '4.......', triangle: '..1...1.' }, n: ['choeur', 1.1], e: 'vent', q: .48, f: .44 },
    /* le palais céleste */ { b: 88, r: 63, m: 'maj', s: 8, w: .04, A: ['1 5 6 4 1 6 2 5', '5--6a--- b--a5--- 6--ac--- a-b-6-5- c--ba-5- 6--53--- 2--46-5- 5---b---'], Z: ['4/5 1', '6--ab-5- a-------'], B: ['6 6 4 4 2 2 5 5', 'c---c-ba 6---3--- a---a-65 4---1--- 2-4-6-a- b-a-6--- b-5-b-c- e---b---'], v: ['koto', 'viele'], k: 'koto', arp: ['harpe', '0.2.3.2.', '02343432', 0], bas: '1...5.1.', p: { taiko: '6...3.42', bois: '..2...2.', cymbalette: '1...2...', gong: '2.......' }, n: ['cordes', 1.1], e: 'cloche', q: .36, f: .55 },
    /* le paradis */ { b: 96, r: 65, m: 'maj', s: 6, w: 0, A: ['1 3 4 1 2 6 4 5', '5---3- 7---5- a---6- 5----- 4-5-6- a---c- a-b-a- b-----'], Z: ['4/5 1', '6-a-b- a-----'], B: ['6 3 4 1 6 3 2 5', 'c---b- 7---5- a-7-6- 5---3- 6-7-a- c---7- a-6-4- 5---b-'], v: ['harpe', 'celesta'], k: 'celesta', arp: ['harpe', '0.2343', '012345', 0], bas: '1.....', p: { triangle: '2.....', grelot: '..1.1.' }, n: ['choeur', 1.3], e: 'cloche', q: .5, f: .4 }
  ];
  const RANG = c => c === '.' || c === '-' ? null : c >= '1' && c <= '7' ? +c - 1 : c <= 'g' ? c.charCodeAt(0) - 90 : c.charCodeAt(0) - 123;
  /* une phrase lue : pour chaque mesure, ses accords et ses notes [croche, degré, durée] */
  const lire = ([accords, chant]) => { const A = accords.split(' '); return chant.split(' ').map((m, i) => { const N = []; [...m].forEach((c, k) => { if (c === '-') { if (N.length && !N[N.length - 1][3]) N[N.length - 1][2]++; } else if (c === '.') { if (N.length) N[N.length - 1][3] = 1; } else N.push([k, RANG(c), 1]); }); return { accords: A[i].split('/').map(x => +x - 1), notes: N }; }); };
  for (const S of CHANTS) { S.A = lire(S.A); S.B = lire(S.B); S.A2 = [...S.A.slice(0, 6), ...lire(S.Z)]; }
  const degre = (S, d) => S.r + 12 * floor(d / 7) + GAMMES[S.m][((d % 7) + 7) % 7], hz = n => 440 * pow(2, (n - 69) / 12), dans = (n, bas) => bas + ((((n - bas) % 12) + 12) % 12);

  /* ---------- les instruments : chaque son est calculé une fois, puis rejoué plus haut ou plus bas ---------- */
  const alea = PT.hasard(77), bruitBlanc = () => alea() * 2 - 1;
  const caler = b => { let p = 0; for (const v of b) p = max(p, abs(v)); if (p) for (let i = 0; i < b.length; i++) b[i] /= p; const n = b.length, k = min(n, 900); for (let i = 0; i < k; i++) b[n - 1 - i] *= i / k; return b; };
  /* une corde pincée : une onde qui tourne en rond et s'adoucit. clair : l'ongle ou le doigt ; t60 : sa durée ; ou : l'endroit où on pince */
  const corde = (sr, f, sec, clair, t60, ou, s = .5) => {
    const N = max(6, round(sr / f + s)), z = new Float32Array(N), b = new Float32Array(sr * sec | 0), g = exp(-6.9 / (f * t60)); let lp = 0, m = 0, p = 0;
    for (let i = 0; i < N; i++) { lp += clair * (bruitBlanc() - lp); z[i] = lp; } const c = z.slice(), d = round(N * ou); for (let i = 0; i < N; i++) { z[i] = c[i] - .9 * c[(i + N - d) % N]; m += z[i] / N; } for (let i = 0; i < N; i++) z[i] -= m;
    for (let i = 0; i < b.length; i++) { const q = p + 1 === N ? 0 : p + 1, y = z[p]; b[i] = y * min(1, i / 30); z[p] = g * ((1 - s) * y + s * z[q]); p = q; } b.f = sr / (N - s); return b;
  };
  /* une lame ou une cloche : quelques partiels [rapport, force, durée] et le choc du maillet */
  const lame = (sr, f, sec, P, choc) => { const b = new Float32Array(sr * sec | 0); for (const [k, a, t] of P) { const w = 2 * PI * f * k / sr; if (w > 2.6) continue; const c = 2 * cos(w), e = exp(-1 / (sr * t)); let x = 0, y = -sin(w), g = a; for (let i = 0; i < b.length; i++) { b[i] += x * g; const n = c * x - y; y = x; x = n; g *= e; } } let lp = 0; for (let i = 0, n = sr * .012 | 0; i < n; i++) { lp += .35 * (bruitBlanc() - lp); b[i] = b[i] * min(1, i / 24) + lp * choc * (1 - i / n) ** 2; } b.f = f; return b; };
  /* une peau ou un frottement : une note qui tombe, et du souffle filtré */
  const peau = (sr, sec, f1, f2, chute, t, a, souffle, coupe, ts, attaque = 0) => { const b = new Float32Array(sr * sec | 0); let ph = 0, lp = 0, hp = 0; for (let i = 0; i < b.length; i++) { const x = i / sr, f = f2 + (f1 - f2) * exp(-x / chute), n = bruitBlanc(); ph += 2 * PI * f / sr; lp += coupe * (n - lp); hp += .08 * (lp - hp); b[i] = a * sin(ph) * exp(-x / t) * min(1, i / 40) + souffle * (lp - hp) * exp(-x / ts) * (attaque ? min(1, x / attaque) : 1); } return b; };
  const SONS = {
    basse: (r, f) => lame(r, f, 2.4, [[1, 1, 1.1], [2, .55, .55], [3, .3, .3], [4, .16, .16], [5, .08, .09]], .12),
    koto: (r, f) => corde(r, f, 2.1, .75, 3.4, .14, .42), harpe: (r, f) => corde(r, f, 2.4, .2, 4, .32), pizz: (r, f) => corde(r, f, .55, .28, .55, .27),
    oud: (r, f) => { const a = corde(r, f, 1.5, .42, 1.700, .2), b = corde(r, f * 1.004, 1.5, .42, 1.700, .23); for (let i = 0; i < a.length; i++) a[i] += .7 * b[i]; return a; },
    marimba: (r, f) => lame(r, f, 1.1, [[1, 1, .3], [3.93, .26, .07], [9.6, .1, .02]], .22), kalimba: (r, f) => lame(r, f, 1.5, [[1, 1, .42], [2.01, .12, .25], [5.9, .2, .05], [11.2, .07, .02]], .16),
    celesta: (r, f) => lame(r, f, 2.4, [[1, 1, .75], [2, .1, .5], [4.07, .2, .22], [8.3, .06, .07]], .05), cloche: (r, f) => lame(r, f, 4.5, [[.5, .4, 1.9], [1, 1, 1.4], [1.19, .32, 1], [1.5, .2, .8], [2, .45, .7], [2.74, .26, .4], [3.9, .1, .25]], .08),
    taiko: r => peau(r, .9, 120, 54, .05, .24, 1, .5, .09, .03), tambour: r => peau(r, .5, 210, 118, .03, .12, 1, .5, .22, .04), conga: r => peau(r, .5, 262, 196, .02, .13, 1, .5, .3, .02), bongo: r => peau(r, .3, 420, 350, .012, .07, 1, .6, .4, .014),
    doum: r => peau(r, .6, 170, 82, .03, .16, 1, .4, .15, .03), tek: r => peau(r, .16, 640, 520, .008, .02, .35, 1.6, .7, .028), grelot: r => peau(r, .14, 0, 0, 1, 1, 0, 1, .95, .026, .008), claque: r => peau(r, .2, 0, 0, 1, 1, 0, 1, .5, .035, .004), cymbalette: r => { const b = lame(r, 3100, .5, [[1, .5, .1], [1.34, .5, .09], [1.77, .5, .08], [2.2, .4, .07]], .8); return b; },
    bois: r => lame(r, 930, .16, [[1, 1, .025], [1.52, .6, .02], [2.9, .3, .008]], .5), tic: r => lame(r, 1750, .1, [[1, 1, .012], [2.3, .5, .008]], .7), tac: r => lame(r, 1250, .1, [[1, 1, .014], [2.3, .5, .009]], .7), triangle: r => lame(r, 2650, 1.6, [[1, .6, .5], [1.51, .5, .42], [2.17, .4, .3], [2.94, .3, .2]], .1),
    gong: r => lame(r, 92, 5, [[1, 1, 1.700], [1.48, .7, 1.4], [2.09, .7, 1.2], [2.56, .5, 1], [3.39, .5, .8], [4.08, .35, .6], [5.2, .25, .4], [6.4, .2, .3]], .3)
  };
  /* sa place : force, gauche ou droite, part de réverbération */
  const PLACE = { koto: [.34, -.12, 1], harpe: [.26, .28, 1.2], pizz: [.3, -.2, .8], oud: [.27, .16, .9], marimba: [.25, .2, .8], kalimba: [.2, -.3, .9], celesta: [.2, .22, 1.5], cloche: [.13, -.4, 2], flute: [.125, .1, 1.3], ocarina: [.13, .05, 1.3], viele: [.13, -.08, 1.3], nappe: [.056, 0, 1], basse: [.185, 0, .1],
    taiko: [.34, 0, .8], tambour: [.22, -.1, .6], conga: [.22, -.3, .4], bongo: [.2, .3, .4], doum: [.24, 0, .5], tek: [.145, .2, .6], grelot: [.11, .4, .3], claque: [.145, .1, 1], cymbalette: [.077, .35, .8], bois: [.2, -.35, 1], tic: [.11, .4, .5], tac: [.11, .4, .5], triangle: [.045, .5, 1.5], gong: [.12, 0, 1.4], loin: [.75, 0, 1.4] };
  const MENE = { koto: 1.9, oud: 1.6, pizz: 1.7, harpe: 2, celesta: 1.1 };      // les cordes jouent plus fort quand elles portent la mélodie
  const tampons = {};                              // les sons déjà calculés
  const tampon = (c, nom, zone) => { const cle = nom + zone + '@' + c.sampleRate; if (tampons[cle]) return tampons[cle]; const f = zone === '' ? 0 : hz(48 + zone * 5), x = SONS[nom](c.sampleRate, f), b = c.createBuffer(1, x.length, c.sampleRate); caler(x); b.copyToChannel(x, 0); return tampons[cle] = { b, f: x.f || f }; };

  /* ---------- la table de mixage d'un morceau ---------- */

  /* la réverbération : un souffle qui s'éteint en s'assourdissant, calculé une fois ; il n'arrive pas tout à fait pareil aux deux oreilles */
  const echo = c => {
    const n = c.sampleRate * 1.6 | 0, b = c.createBuffer(1, n, c.sampleRate), x = b.getChannelData(0), v = c.createConvolver(), entree = c.createGain(), fin = c.createChannelMerger(2), r = c.createDelay(.05), gauche = c.createGain(), droite = c.createGain(); let lp = 0, e = 0;
    for (let i = 0; i < n; i++) { const t = i / n; lp += (.6 - .48 * t) * (bruitBlanc() - lp); x[i] = lp * exp(-6 * t) * (1 - t) * min(1, i / 500); e += x[i] * x[i]; } e = .84 / Math.sqrt(e); for (let i = 0; i < n; i++) x[i] *= e;
    entree.channelCount = 1; entree.channelCountMode = 'explicit'; v.normalize = false; v.buffer = b; r.delayTime.value = .0113; gauche.gain.value = .65; droite.gain.value = -.65;
    entree.connect(v); v.connect(r); r.connect(gauche); r.connect(droite); v.connect(fin, 0, 0); gauche.connect(fin, 0, 0); v.connect(fin, 0, 1); droite.connect(fin, 0, 1); return { entree, fin };
  };
  /* la salle, commune aux morceaux et aux petits sons ; à la sortie, les crêtes s'arrondissent au lieu de claquer */
  const salles = new WeakMap(), salle = c => { let s = salles.get(c); if (!s) { const r = echo(c), m = c.createWaveShaper(), x = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const v = i / 512 - 1, a = abs(v); x[i] = (v < 0 ? -1 : 1) * (a < .6 ? a : .6 + .38 * Math.tanh((a - .6) / .38)); } m.curve = x; r.fin.connect(m); m.connect(c.destination); salles.set(c, s = { entree: m, env: r.entree }); } return s; };
  function table(c, S, v) { const s = salle(c), T = { S, voies: {}, entree: c.createGain(), env: c.createGain() }; const F = S.f || 1; T.entree.gain.value = v * F; T.env.gain.value = v * F * S.q * 1.3; T.entree.connect(s.entree); T.env.connect(s.env); T.fondre = (v, t, duree) => [[T.entree, F], [T.env, F * S.q * 1.3]].forEach(([g, k]) => { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(v * k, t, duree); }); return T; }
  const voie = (c, T, nom) => { if (T.voies[nom]) return T.voies[nom]; const [v, p, q] = PLACE[nom] || PLACE.loin, g = c.createGain(), e = c.createGain(); g.gain.value = v; e.gain.value = q; let s = g; if (c.createStereoPanner && p) { s = c.createStereoPanner(); s.pan.value = p; g.connect(s); } s.connect(T.entree); s.connect(e); e.connect(T.env); return T.voies[nom] = g; };
  /* frapper ou pincer */
  const frappe = (c, T, nom, n, t, v) => { const z = n === null ? '' : max(0, min(9, round((n - 48) / 5))), { b, f } = tampon(c, nom, z), s = c.createBufferSource(), g = c.createGain(); s.buffer = b; if (n !== null) s.playbackRate.value = hz(n) / f; g.gain.value = v; s.connect(g).connect(voie(c, T, nom)); s.start(max(t, 0)); };
  /* souffler ou frotter : la note tient, elle vibre, et glisse depuis la précédente */
  const FORMES = { flute: [0, 1, .34, .12, .05, .02], ocarina: [0, 1, .06, .05], viele: [0, 1, .62, .5, .34, .26, .18, .13, .09, .06], choeur: [0, 1, .4, .16, .2, .1, .04], cordes: [0, 1, .55, .38, .28, .2, .15, .11, .08, .06, .05] }, ondes = new WeakMap();
  const onde = (c, nom) => { let O = ondes.get(c); if (!O) ondes.set(c, O = {}); const a = FORMES[nom]; return O[nom] = O[nom] || c.createPeriodicWave(new Float32Array(a.length), new Float32Array(a)); };
  const souffle1 = c => { let O = ondes.get(c); if (!O) ondes.set(c, O = {}); if (!O.air) { const n = c.sampleRate * 2, b = c.createBuffer(1, n, c.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = bruitBlanc(); O.air = b; } return O.air; };
  function tenue(c, T, nom, n, t, d, v, avant) {
    const o = c.createOscillator(), g = c.createGain(), l = c.createOscillator(), k = c.createGain(), f = hz(n), att = nom === 'viele' ? .09 : .045, fin = t + max(d, .16); o.setPeriodicWave(onde(c, nom)); o.frequency.setValueAtTime(avant ? hz(avant) : f * .985, t); o.frequency.exponentialRampToValueAtTime(f, t + (avant ? .07 : .05));
    l.frequency.value = nom === 'viele' ? 5.6 : 4.8; k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(d > .5 ? f * (nom === 'viele' ? .009 : .006) : 0, t + min(d, .7)); l.connect(k).connect(o.frequency);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.linearRampToValueAtTime(v * .78, max(t + att + .01, fin - .06)); g.gain.linearRampToValueAtTime(0, fin + .1); o.connect(g).connect(voie(c, T, nom)); o.start(t); l.start(t); o.stop(fin + .15); l.stop(fin + .15);
    if (nom === 'flute') { const s = c.createBufferSource(), q = c.createBiquadFilter(), h = c.createGain(); s.buffer = souffle1(c); s.loop = true; q.type = 'bandpass'; q.frequency.value = min(9000, f * 2); q.Q.value = 1.2; h.gain.setValueAtTime(0, t); h.gain.linearRampToValueAtTime(v * .16, t + .03); h.gain.linearRampToValueAtTime(v * .04, t + .16); h.gain.linearRampToValueAtTime(0, fin + .05); s.connect(q).connect(h).connect(voie(c, T, nom)); s.start(t, alea()); s.stop(fin + .1); }
  }
  const TENUES = { flute: 1, ocarina: 1, viele: 1 };
  const NAPPES = { cordes: [1, .5, .34, .2, .13, .08, .05], choeur: [1, .32, .1, .16, .07, .02] };
  const boucle = (c, nom) => { const cle = 'nappe ' + nom + '@' + c.sampleRate; if (tampons[cle]) return tampons[cle]; const n = c.sampleRate * 2, b = c.createBuffer(2, n, c.sampleRate), f = hz(57); for (let k = 0; k < 2; k++) { const x = b.getChannelData(k); NAPPES[nom].forEach((a, h) => { for (const e of [-.9, .1, 1]) { const w = PI * round(2 * (f * (h + 1) + e * (h + 1) ** .5 * (nom === 'choeur' ? .7 : 1))) / c.sampleRate, q = 2 * cos(w), p = alea() * 6.28; let u = sin(p), z = sin(p - w); for (let i = 0; i < n; i++) { x[i] += u * a; const m = q * u - z; z = u; u = m; } } }); let p = 0; for (const v of x) p = max(p, abs(v)); for (let i = 0; i < n; i++) x[i] /= p; } return tampons[cle] = { b, f }; };
  function nappe(c, T, notes, t, d, v, nom) { const q = c.createBiquadFilter(), g = c.createGain(), { b, f } = boucle(c, nom), doux = nom === 'choeur' ? [900, 1700] : [650, 1350]; q.type = 'lowpass'; q.frequency.setValueAtTime(doux[0], t); q.frequency.linearRampToValueAtTime(doux[1], t + d * .5); q.frequency.linearRampToValueAtTime(doux[0], t + d + .6); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + min(.7, d * .4)); g.gain.setValueAtTime(v, t + d - .05); g.gain.linearRampToValueAtTime(0, t + d + .8); q.connect(g).connect(voie(c, T, 'nappe')); for (const n of notes) { const o = c.createBufferSource(); o.buffer = b; o.loop = true; o.playbackRate.value = hz(n) / f; o.connect(q); o.start(t, alea() * 2); o.stop(t + d + .85); } }
  function basse(c, T, n, t, d, v) { const { b, f } = tampon(c, 'basse', -1), s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = hz(n) / f; g.gain.setValueAtTime(v, t); g.gain.setValueAtTime(v, t + d * .8); g.gain.linearRampToValueAtTime(0, t + d); s.connect(g).connect(voie(c, T, 'basse')); s.start(t); s.stop(t + d + .02); }
  /* au loin, de temps en temps : un oiseau, une goutte, un grillon, le vent, une cloche */
  const glisse = (c, T, f1, f2, t, d, v) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * .25); g.gain.linearRampToValueAtTime(0, t + d); o.connect(g).connect(voie(c, T, 'loin')); o.start(t); o.stop(t + d + .02); };
  const LOIN = {
    oiseau: (c, T, t) => { const f = 2300 + alea() * 1500, n = 2 + alea() * 4 | 0; for (let i = 0; i < n; i++) glisse(c, T, f * (1 + alea() * .25), f * (.8 + alea() * .5), t + i * (.09 + alea() * .05), .07, .02 + alea() * .012); },
    goutte: (c, T, t) => { const f = 520 + alea() * 420; glisse(c, T, f, f * 2.1, t, .07, .05); if (alea() < .5) glisse(c, T, f * 1.3, f * 2.700, t + .16, .06, .028); },
    grillon: (c, T, t) => { for (let k = 0; k < 2; k++) for (let i = 0; i < 4; i++) glisse(c, T, 4300, 4250, t + k * .5 + i * .035, .026, .012); },
    vent: (c, T, t) => { const s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(), f = 380 + alea() * 300; s.buffer = souffle1(c); s.loop = true; q.type = 'bandpass'; q.Q.value = 1.600; q.frequency.setValueAtTime(f, t); q.frequency.linearRampToValueAtTime(f * 1.900, t + 2.500); q.frequency.linearRampToValueAtTime(f * .8, t + 5); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.055, t + 2.400); g.gain.linearRampToValueAtTime(0, t + 5); s.connect(q).connect(g).connect(voie(c, T, 'loin')); s.start(t); s.stop(t + 5.1); },
    cloche: (c, T, t) => frappe(c, T, 'cloche', dans(T.S.r, 55), t, .55)
  };

  /* ---------- le déroulé : [partie, voix, accompagnée, percussions] ---------- */
  const PLEIN = [['i', 0, 0, 0], ['A', 0, 0, .7], ['A2', 0, 1, 1], ['B', 1, 0, 1], ['A2', 1, 1, 1], ['r', 0, 0, .6], ['B', 0, 1, .8], ['A2', 1, 1, 1], ['r', 1, 0, 0]], POSE = [['i', 0, 0, 0], ['A', 0, 0, .4], ['r', 0, 0, .4], ['B', 1, 0, .5], ['r', 1, 0, .3], ['A2', 1, 0, .5], ['r', 0, 0, 0], ['r', 1, 0, .4]];
  const LONG = { i: 2, r: 8 };
  function mesure(c, T, t, P) {                    // joue une mesure et avance ; rend sa durée
    const S = T.S, ordre = P.pose ? POSE : PLEIN, [nom, qui, duo, perc] = ordre[P.rang % ordre.length], croche = 60 / S.b / 2, D = croche * S.s, bloc = { A: S.A, A2: S.A2, B: S.B }[nom] || S.A, X = bloc[P.mes % bloc.length], calme = nom === 'i' || nom === 'r', lent = P.pose ? .82 : 1, voix = S.v[(qui + P.tour) % 2], ton = (k, L) => t + D * k / L + (S.w && L === 8 && k % 2 ? croche * S.w : 0) + alea() * .007;
    const accords = X.accords, dA = D / accords.length;
    accords.forEach((a, i) => { nappe(c, T, [a, a + 2, a + 4].map(d => dans(degre(S, d), 53)).concat(dans(degre(S, a), 48)), t + i * dA, dA, S.n[1] * (calme ? 1.25 : 1), S.n[0]); });
    const accord = k => accords[min(accords.length - 1, floor(k * accords.length))], forts = [0, 2, 4, 7, 9, 11];
    /* la basse, l'arpège */
    if (nom !== 'i') [...S.bas].forEach((x, k, L) => { if (x === '.') return; let e = 1; while (k + e < L.length && L[k + e] === '.') e++; basse(c, T, dans(degre(S, accord(k / L.length) + (x === '5' ? 4 : 0)), 36) + (x === '8' ? 12 : 0), ton(k, L.length), D * e / L.length * .95, k ? .7 : 1); });
    const [ia, m1, m2, oct] = S.arp, motif = nom === 'B' || (calme && P.mes % 2) || P.tour % 2 && nom === 'A2' ? m2 : m1; [...motif].forEach((x, k) => { if (x === '.') return; const a = accord(k / motif.length), base = dans(degre(S, a), 57 + 12 * oct); frappe(c, T, ia, base + degre(S, a + forts[+x]) - degre(S, a), ton(k, motif.length), (k ? .42 : .55) * (calme ? 1.15 : 1) * (.9 + alea() * .2) * lent); });
    /* les percussions */
    if (perc) for (const p in S.p) [...S.p[p]].forEach((x, k, L) => { if (x !== '.' && (p !== 'gong' || !(P.mes % 8))) frappe(c, T, p, null, ton(k, L.length), +x / 7 * perc * (.88 + alea() * .24)); });
    if (nom === 'r' && P.mes === 7) for (let i = 0; i < 4; i++) frappe(c, T, S.p.taiko ? 'taiko' : 'tambour', null, ton(S.s - 4 + i, S.s), .2 + i * .1);
    /* la mélodie, ses ornements, et la seconde voix qui la suit */
    if (!calme) {
      X.notes.forEach(([k, d, e], i) => {
        const n = degre(S, d), q = ton(k, S.s), du = e * croche, v0 = (k % 4 ? .82 : 1) * (.92 + alea() * .14) * lent, v = v0 * (MENE[voix] || 1);
        if (TENUES[voix]) { tenue(c, T, voix, n, q, du * .96, v, voix === 'viele' && P.fin === P.croches + k ? P.hier : 0); P.hier = n; P.fin = P.croches + k + e; }
        else if (nom === 'A2' && e >= 4 && voix === 'koto' && !P.pose) for (let j = 0; j < e * 4 - 2; j++) frappe(c, T, voix, n, q + j * croche / 4 + alea() * .012, v * (j ? .14 + .24 * sin(PI * j / (e * 4)) : .95));
        else { if ((voix === 'koto' || voix === 'oud') && e > 1 && alea() < .22) frappe(c, T, voix, degre(S, d - 1), q - .075, v * .5); frappe(c, T, voix, n, q, v); }
        if (duo && S.k && (e > 1 || i % 2 === 0)) { const a = accord(k / S.s); let h = -99; for (let o = -14; o < 15; o += 7) for (const j of [0, 2, 4]) { const y = degre(S, a + j + o); if (y <= n - 3 && y > h) h = y; } frappe(c, T, S.k, h, q + .012, v0 * .5); }
      });
    } else if (nom === 'r') for (let k = P.mes % 2; k < S.s; k += 2) if (alea() < .24) { const a = accord(k / S.s); frappe(c, T, S.v.concat(S.k).find(x => !TENUES[x]) || 'harpe', dans(degre(S, a + [0, 2, 4, 1][alea() * 4 | 0]), 74), ton(k, S.s), .3 + alea() * .2); }
    if (S.e && alea() < (S.e === 'vent' || S.e === 'cloche' ? .1 : .22)) LOIN[S.e](c, T, t + alea() * D);
    P.croches += S.s; if (++P.mes >= (LONG[nom] || 8)) { P.mes = 0; if (++P.rang % ordre.length === 0) P.tour++; if (P.pose !== P.veut) { P.pose = P.veut; P.rang = 1; } }
    return D;
  }

  /* ---------- la marche ---------- */
  let ctx = null, table1 = null, etat1 = null, minuteur = 0, temps = 0, joue = false, numero = 0, demande = 0, pose = false, effets = null, fete = null;
  function contexte() { if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  function lancer(c, delai) { table1 = table(c, CHANTS[numero], 0); etat1 = { rang: 0, mes: 0, tour: 0, croches: 0, pose, veut: pose }; temps = c.currentTime + delai; table1.fondre(VOLUME, c.currentTime + delai * .8, .5); }
  function eteindre(c, vite) { const T = table1; if (!T) return; table1 = null; T.fondre(0, c.currentTime, vite); setTimeout(() => { T.entree.disconnect(); T.env.disconnect(); }, 5000); }
  /* le morceau d'un monde (rien : le thème du jeu). On attend un peu : en faisant défiler la carte, seul le monde où l'on s'arrête se fait entendre */
  PT.ambiance = m => { const n = m === null || m === undefined ? 0 : 1 + m; clearTimeout(demande); if (!joue) { numero = n; return; } if (n !== numero) demande = setTimeout(() => { numero = n; if (!joue) return; const c = contexte(); eteindre(c, .4); lancer(c, .7); }, 650); };
  /* pendant une partie, la musique laisse de la place */
  PT.poserMusique = oui => { pose = !!oui; if (etat1) etat1.veut = pose; };
  PT.musique = marche => {
    try {
      if (!marche) { joue = false; clearInterval(minuteur); if (ctx) eteindre(ctx, .2); return; }
      const c = contexte(); if (joue) return; joue = true; lancer(c, .15);
      const avance = () => { if (!table1) return; if (c.state !== 'running') { temps = max(temps, c.currentTime + .1); return; } if (temps < c.currentTime) temps = c.currentTime + .06; while (temps < c.currentTime + 1.3) temps += mesure(c, table1, temps, etat1); };
      avance(); minuteur = setInterval(avance, 300);
    } catch { }
  };
  /* ---------- les petits sons du jeu : accordés sur le morceau qui joue ---------- */
  const juste = f => { const S = CHANTS[numero], n = 69 + 12 * Math.log2(f / 440), P = ({ dor: [0, 2, 3, 4, 6], min: [0, 2, 3, 4, 6], hij: [0, 2, 3, 4, 6] }[S.m] || [0, 1, 2, 4, 5]).map(d => GAMMES[S.m][d]); let m = round(n), e = 99; for (let k = round(n) - 3; k <= round(n) + 3; k++) if (P.includes((((k - S.r) % 12) + 12) % 12) && abs(k - n) < e) { e = abs(k - n); m = k; } return m; };
  const sortieSons = c => effets || (effets = table(c, { q: .2 }, 1)), sortieFete = c => fete || (fete = table(c, { q: .3 }, .55));
  PT.bruit = (f, d = .08, v = .1, quand = 0) => {
    try {
      const c = contexte(), t = c.currentTime + quand, T = sortieSons(c); if (f >= 240) return frappe(c, T, d > .24 ? 'celesta' : 'marimba', juste(f), t, v * (d > .24 ? 10 : 9));
      const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .75, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(c.destination); o.start(t); o.stop(t + d);
    } catch { }
  };
  /* un niveau fini : une montée de harpe, puis un accord ; plus l'étoile est belle, plus il brille */
  PT.fanfare = (rang = 0, grande) => {
    try {
      const c = contexte(), T = sortieFete(c), t = c.currentTime + .02, S = CHANTS[numero], P = { dor: [0, 2, 3, 4, 6], min: [0, 2, 3, 4, 6], hij: [0, 2, 3, 4, 6] }[S.m] || [0, 1, 2, 4, 5], b = dans(S.r, 60), haut = i => b - S.r + degre(S, P[i % 5] + 7 * floor(i / 5)), n = 6 + rang + (grande ? 3 : 0);
      if (table1) { table1.fondre(VOLUME * .35, c.currentTime, .08); table1.fondre(VOLUME, c.currentTime + 1.9, .7); }
      for (let i = 0; i < n; i++) frappe(c, T, 'harpe', haut(i), t + i * .062, .7 + i * .03); const q = t + n * .062 + .04; [0, 2, 4, 7].forEach((d, i) => { frappe(c, T, 'koto', b - S.r + degre(S, d), q + i * .012, .85); if (rang > 1) frappe(c, T, 'celesta', b - S.r + degre(S, d + 7), q + .02 + i * .03, .9); }); frappe(c, T, 'taiko', null, q, .9); frappe(c, T, 'cymbalette', null, q, 1.2);
      if (rang > 2 || grande) for (let i = 0; i < 7; i++) frappe(c, T, 'celesta', haut(8 + (alea() * 7 | 0)), q + .28 + i * .1, .5 - i * .04); if (grande) { frappe(c, T, 'gong', null, q, .9); frappe(c, T, 'taiko', null, q + .24, .6); frappe(c, T, 'taiko', null, q + .36, .8); }
    } catch { }
  };
  /* pour les essais : rend n secondes d'un morceau hors ligne, et mesure son niveau */
  PT.mesurerMusique = async (n, chant = numero, calme = false, rendre = false) => {
    const d0 = performance.now(), c = new OfflineAudioContext(2, 44100 * n, 44100), T = table(c, CHANTS[chant], VOLUME), P = { rang: 0, mes: 0, tour: 0, croches: 0, pose: calme, veut: calme }; let t = .05, travail = 0; const suite = () => { const k = performance.now(); t += mesure(c, T, t, P); travail += performance.now() - k; if (t < n - .5) c.suspend(max(.01, t - .2)).then(() => { suite(); c.resume(); }); }; suite();
    const d1 = performance.now(), R = await c.startRendering(), d2 = performance.now(), x = R.getChannelData(0), y = R.getChannelData(1); let pic = 0, e = 0; for (let i = 0; i < x.length; i++) { pic = max(pic, abs(x[i]), abs(y[i])); e += (x[i] * x[i] + y[i] * y[i]) / 2; }
    return { pic: +pic.toFixed(3), moyen: +Math.sqrt(e / x.length).toFixed(4), prepare: round(travail), rendu: round(d2 - d1), ...(rendre ? { son: R } : {}) };
  };
  PT.CHANTS = CHANTS;
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
})(window.PT = window.PT || {});
