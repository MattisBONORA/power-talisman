/* Power Talisman — médaillons de pierre cerclés de laiton, emblèmes à facettes. Repère : rayon 50, centre 0,0.
   Chaque emblème est une liste de facettes [ton, "x,y x,y ..."] ; ton 0 = creux, 5 = plein éclat.
   Les emblèmes de face ne décrivent que la moitié gauche : l'autre moitié est son reflet, un ton plus sombre. */
(function (PT) {
  const METAL = ['#1c1206', '#6b4a1a', '#a07632', '#cda256', '#ecd08c', '#fff3cf'];
  /* pierre : [clair, plein, sombre] */
  PT.PIERRES = {
    lapin: ['#a25bbd', '#6d2b86', '#3a1149'], serpent: ['#4a9c5f', '#1c6636', '#0a3419'], mouton: ['#8cc4b0', '#4a8f7c', '#1f5145'],
    boeuf: ['#4f83cf', '#1d4a96', '#0b2453'], cheval: ['#918bdc', '#544cae', '#272166'], dragon: ['#d4504a', '#9c1a1e', '#520609'],
    chien: ['#d9ae2c', '#946a02', '#4a3300'], coq: ['#e08a45', '#b04e10', '#5f2503'], rat: ['#8b97a5', '#4c5866', '#232b35'],
    singe: ['#a57950', '#694222', '#351c09'], tigre: ['#4aa5ae', '#0d6470', '#04333b'], cochon: ['#d48aa3', '#a34566', '#571c33'],
    blanc: ['#ffffff', '#e6e2d8', '#a8a294'], noir: ['#50545a', '#17191c', '#000000'], echange: ['#7fd0c4', '#1f8d84', '#0a4a46'],
    chimere: ['#e4f1ff', '#8fb6e2', '#37598f']      // seulement le talisman du treizième monde : elle ne se joue pas sur un plateau
  };
  PT.NOMS = { lapin: 'Lapin', serpent: 'Serpent', mouton: 'Mouton', boeuf: 'Bœuf', cheval: 'Cheval', dragon: 'Dragon', chien: 'Chien', coq: 'Coq', rat: 'Rat', singe: 'Singe', tigre: 'Tigre', cochon: 'Cochon', blanc: 'Jeton blanc', noir: 'Jeton noir', echange: 'Jeton d\'échange', chimere: 'Chimère' };

  const FACE = {
    chimere: [[1, '0,-32 -16,-26 -28,-15 -33,0 -31,14 -24,26 -12,34 0,38'], [3, '-13,-25 -31,-33 -26,-14'], [2, '-26,-16 -46,-14 -32,0'], [3, '-32,-3 -48,8 -30,13'], [2, '-31,10 -42,27 -23,24'], [3, '-25,21 -28,41 -12,32'], [2, '-14,30 -10,48 0,41 0,34'], [4, '0,-27 -12,-22 -9,-6 0,-9'], [3, '-12,-22 -25,-12 -23,-2 -9,-6'], [5, '0,-9 -9,-6 -7,11 0,11'], [4, '-9,-6 -23,-2 -21,12 -7,11'], [3, '-21,12 -7,11 -12,20 -17,24'], [5, '0,14 -7,11 -13,20 -9,28 0,25'], [3, '0,25 -9,28 -6,36 0,37'], [0, '0,9 -7,9 0,17'], [0, '-21,-5 -9,1 -17,5'], [0, '0,26 -8,28 -3,31 0,31']],
    lapin: [[4, '-3,-14 -13,-18 -21,-42 -15,-48 -6,-36'], [2, '-3,-14 -6,-36 -15,-48 -9,-22'], [4, '0,-16 -13,-18 -20,-4 -7,-4'], [3, '-20,-4 -21,10 -12,22 -7,-4'], [5, '0,-16 -7,-4 -5,16 0,16'], [4, '-7,-4 -12,22 -5,16'], [3, '-5,16 -12,22 -7,32 0,36 0,24'], [2, '-21,10 -17,24 -7,32 -12,22'], [0, '-17,0 -9,4 -15,7'], [0, '0,24 -5,18 0,17']],
    boeuf: [[4, '-9,-24 -24,-24 -38,-32 -43,-48 -28,-37 -11,-34'], [2, '-9,-24 -24,-24 -38,-32 -43,-48 -47,-30 -34,-17 -15,-16'], [2, '-16,-13 -40,-12 -33,-2 -18,-3'], [4, '0,-34 -11,-34 -16,-13 0,-8'], [3, '-16,-13 -18,-3 -13,20 -6,4 0,-8'], [5, '0,-8 -6,4 -8,22 0,22'], [2, '-6,4 -13,20 -8,22'], [4, '0,22 -13,20 -17,29 -12,39 0,43'], [0, '-13,28 -5,30 -9,35'], [0, '-15,-5 -7,0 -14,2']],
    mouton: [[4, '0,-28 -12,-26 -14,-10 0,-14'], [5, '0,-14 -7,-2 -6,20 0,24'], [3, '0,-14 -14,-10 -14,4 -7,-2'], [2, '-14,4 -11,24 -6,20 -7,-2'], [4, '0,24 -6,20 -11,24 -8,35 0,40'], [0, '-13,-3 -7,1 -13,3'], [0, '0,30 -5,27 0,27']],
    dragon: [[4, '-6,-24 -14,-26 -26,-48 -12,-38'], [2, '-14,-26 -26,-48 -27,-34 -18,-21'], [3, '-18,-21 -44,-32 -30,-12 -20,-8'], [2, '-20,-8 -48,-8 -31,4 -20,6'], [1, '-20,6 -42,18 -24,20 -15,18'], [5, '0,-32 -6,-24 -5,-10 0,-4'], [4, '-6,-24 -18,-21 -20,-8 -5,-10'], [3, '-20,-8 -20,6 -9,8 -5,-10'], [4, '0,-4 -5,-10 -9,8 -7,18 0,18'], [3, '-9,8 -20,6 -15,18 -17,27 -7,18'], [5, '0,18 -7,18 -17,27 -8,31 0,28'], [2, '-17,27 -13,37 0,44 0,35 -8,31'], [5, '-13,30 -10,40 -7,32'], [0, '-19,-7 -7,-3 -15,1'], [0, '-10,22 -4,22 -7,26']],
    chien: [[2, '-9,-28 -22,-30 -36,-10 -31,12 -21,-2'], [3, '-9,-28 -22,-30 -26,-14 -18,-10'], [4, '0,-30 -9,-28 -18,-10 -6,-6 0,-12'], [3, '-18,-10 -20,4 -12,16 -6,-6'], [5, '0,-12 -6,-6 -8,18 0,16'], [4, '-6,-6 -12,16 -8,18'], [3, '-8,18 -12,16 -13,28 -6,38 0,40 0,28'], [0, '0,16 -8,18 -5,24 0,27'], [0, '-16,-4 -8,0 -15,3']],
    rat: [[3, '-8,-14 -13,-30 -28,-38 -40,-28 -38,-12 -22,-4'], [1, '-13,-14 -18,-27 -28,-31 -34,-25 -32,-14 -22,-9'], [4, '0,-20 -8,-14 -14,0 -5,0'], [3, '-8,-14 -22,-4 -20,10 -14,0'], [5, '0,-20 -5,0 -5,24 0,26'], [4, '-5,0 -14,0 -20,10 -5,24'], [2, '-20,10 -12,26 -4,34 -5,24'], [0, '0,26 -5,28 -3,34 0,35'], [5, '0,36 -3,35 -3,45 0,45'], [0, '-16,3 -9,5 -14,9'], [3, '-13,20 -40,14 -14,22'], [3, '-12,24 -38,28 -11,26']],
    singe: [[3, '-26,-10 -40,-14 -45,0 -38,12 -26,8'], [1, '-28,-5 -37,-8 -40,0 -36,6 -28,4'], [3, '0,-38 -16,-34 -26,-20 -14,-18 0,-22'], [2, '-26,-20 -27,8 -20,4 -22,-10 -14,-18'], [5, '0,-22 -14,-18 -22,-10 -6,-6 0,-8'], [4, '-22,-10 -20,4 -8,10 -6,-6'], [4, '0,-8 -6,-6 -8,10 0,10'], [5, '0,10 -8,10 -18,16 -16,26 0,20'], [3, '-20,4 -27,8 -20,26 -18,16 -8,10'], [3, '0,24 -16,28 -10,37 0,40'], [0, '-19,-6 -8,-2 -17,2'], [0, '-4,6 0,8 0,11 -5,10'], [0, '0,20 -16,26 -16,28 0,24']],
    tigre: [[3, '-10,-10 -20,8 -20,22 0,28 0,-14'], [3, '-12,-28 -26,-38 -36,-28 -30,-14'], [1, '-17,-27 -26,-32 -31,-27 -27,-18'], [4, '0,-32 -12,-28 -30,-14 -10,-10 0,-14'], [3, '-30,-14 -36,6 -20,8 -10,-10'], [5, '0,-14 -10,-10 -8,10 0,10'], [2, '-36,6 -30,24 -16,34 -20,8'], [5, '-8,10 -20,8 -20,22 -10,28 0,20 0,10'], [3, '-20,22 -16,34 0,39 0,28 -10,28'], [0, '0,10 -7,10 0,18'], [0, '-24,-5 -11,1 -20,4'], [0, '-3,-31 0,-31 0,-18'], [0, '-9,-29 -14,-26 -5,-17'], [0, '-34,-5 -22,-10 -31,1'], [0, '-35,10 -24,10 -32,16'], [0, '-30,22 -21,17 -26,28']],
    cochon: [[3, '-9,-26 -30,-42 -36,-22 -24,-10'], [1, '-15,-25 -28,-35 -31,-22 -24,-15'], [4, '0,-30 -9,-26 -24,-10 -8,-8 0,-14'], [3, '-24,-10 -29,10 -15,8 -8,-8'], [5, '0,-14 -8,-8 -11,6 0,4'], [2, '-29,10 -20,28 -8,36 -14,24 -15,8'], [4, '0,4 -11,6 -17,15 -14,25 0,27'], [2, '-14,25 -8,36 0,38 0,27'], [5, '-17,26 -27,16 -24,31 -15,33'], [0, '-11,11 -4,12 -5,20 -10,20'], [0, '-20,-5 -10,0 -18,3']]
  };
  /* emblèmes de profil : facettes complètes */
  const PROFIL = {
    cheval: [[2, '2,-34 14,-38 30,-20 36,8 32,40 16,40 20,12 14,-8'], [1, '14,-38 26,-34 38,-12 40,10 36,8 30,-20'], [3, '4,-46 2,-34 14,-38'], [4, '-4,-32 2,-34 14,-8 0,-8 -10,-18'], [5, '-4,-32 -10,-18 -28,4 -30,-2 -12,-24'], [4, '-10,-18 0,-8 -10,6 -28,4'], [3, '-28,4 -30,-2 -38,10 -34,20 -24,20 -10,6'], [2, '-34,20 -24,20 -20,24 -28,27'], [3, '14,-8 20,12 2,14 0,-8'], [2, '0,-8 2,14 -8,26 -10,6'], [4, '20,12 16,40 -12,40 -8,26 2,14'], [0, '-9,-19 0,-17 -7,-13'], [0, '-34,10 -29,10 -31,14']],
    coq: [[5, '-6,-26 -14,-34 -10,-46 -4,-38 2,-48 6,-37 16,-42 13,-29 20,-26 8,-22'], [3, '-6,-26 8,-22 4,-38 -4,-38'], [4, '-6,-26 8,-22 4,-8 -12,-10'], [3, '8,-22 18,-8 14,10 4,-8'], [5, '-12,-20 -34,-12 -13,-8'], [2, '-34,-12 -13,-8 -14,-3'], [4, '-13,-3 -20,8 -14,18 -7,8 -8,-5'], [2, '-13,-3 -8,-5 -7,8 -14,18 -12,8'], [4, '-7,-6 4,-8 2,14 -14,34 -8,12'], [3, '4,-8 14,10 10,32 -4,42 2,14'], [2, '18,-8 28,12 34,34 22,40 10,32 14,10'], [5, '2,14 -4,42 -20,40 -14,34'], [4, '10,32 22,40 8,44 -4,42'], [0, '-4,-18 3,-17 -2,-13']]
  };
  const reflet = p => p.split(' ').map(q => { const [x, y] = q.split(','); return -x + ',' + y; }).join(' ');
  const poly = (t, p) => `<polygon points="${p}" fill="${METAL[t]}"/>`;
  function facettes(nom) {
    if (PROFIL[nom]) return PROFIL[nom].map(f => poly(...f)).join('');
    if (nom === 'serpent') {
      const c = 'M20 38C-14 44 -36 34 -30 20C-24 6 26 16 27 0C28 -14 -4 -8 -8 -22';
      return `<g fill="none" stroke-linecap="round"><path d="${c}" stroke="${METAL[1]}" stroke-width="15"/><path d="${c}" stroke="${METAL[3]}" stroke-width="11" transform="translate(-.8 -1)"/><path d="${c}" stroke="${METAL[5]}" stroke-width="3" transform="translate(-2 -3.500)"/><path d="${c}" stroke="${METAL[1]}" stroke-width="10" stroke-dasharray="1.300 6.500" stroke-linecap="butt" opacity=".75"/></g>`
        + [[3, '20,31 40,30 20,45'], [4, '-8,-18 -20,-26 -20,-36 -10,-46'], [3, '-8,-18 4,-26 6,-36 -4,-46 -10,-46'], [5, '-10,-46 -14,-34 -8,-24 -2,-34'], [0, '-17,-34 -12,-32 -16,-28'], [0, '2,-34 -3,-32 1,-28']].map(f => poly(...f)).join('');
    }
    const corne = d => `<g fill="none" stroke-linecap="round"><path d="${d}" stroke="${METAL[1]}" stroke-width="12"/><path d="${d}" stroke="${METAL[3]}" stroke-width="8.500"/><path d="${d}" stroke="${METAL[5]}" stroke-width="2.400" transform="translate(-1 -2)"/><path d="${d}" stroke="${METAL[1]}" stroke-width="8" stroke-dasharray="1.200 5.500" stroke-linecap="butt"/></g>`;
    const cornes = nom === 'mouton' ? corne('M-9 -23C-26 -38 -45 -22 -41 -2C-38 14 -20 14 -20 1C-20 -7 -29 -8 -30 -2') + `<g transform="scale(-1 1)">${corne('M-9 -23C-26 -38 -45 -22 -41 -2C-38 14 -20 14 -20 1C-20 -7 -29 -8 -30 -2')}</g>` : '';
    /* la chimère : deux longues cornes de bouc derrière la crinière, une goutte de cristal au front */
    if (nom === 'chimere') { const c = corne('M-10 -26C-12 -42 -24 -52 -37 -46C-46 -41 -45 -31 -38 -30'); return c + `<g transform="scale(-1 1)">${c}</g>` + FACE[nom].map(([t, p]) => poly(t, p) + poly(t ? Math.max(1, t - 1) : 0, reflet(p))).join('') + '<path d="M0 -27L-6 -18L0 -8Z" fill="#e9fbff"/><path d="M0 -27L6 -18L0 -8Z" fill="#7cc4ec"/>'; }
    return cornes + FACE[nom].map(([t, p]) => poly(t, p) + poly(t ? Math.max(1, t - 1) : 0, reflet(p))).join('');
  }
  PT.relief = facettes;                                // l'animal seul, en facettes d'or : les monuments de la carte
  /* un animal gravé au fond d'une case, tout d'une couleur : celui à qui la case est réservée */
  const teinte = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
  PT.gravure = (nom, c = '#4db8ff') => { const tons = [teinte('#04191a', c, .12), teinte('#04191a', c, .34), teinte('#04191a', c, .52), teinte('#04191a', c, .74), c, teinte(c, '#ffffff', .5)]; return `<g class="gravure" transform="scale(.7)">${facettes(nom).replace(/#[0-9a-f]{6}/g, h => METAL.includes(h) ? tons[METAL.indexOf(h)] : h)}</g>`; };
  const pierre = (nom, r) => { const [a, b, c] = PT.PIERRES[nom]; return `<radialGradient id="g-${nom}" cx=".36" cy=".3" r=".78"><stop stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`; };
  const cercle = (nom, bord) => `<circle r="50" fill="${bord}"/><circle r="47.800" fill="#2a1c08" opacity=".55"/><circle r="46.800" fill="${bord}"/><circle r="42.500" fill="#160e03"/><circle r="41.500" fill="url(#g-${nom})"/>`;
  const jeton = (nom, trait, motif) => `<circle r="50" fill="${PT.PIERRES[nom][2]}"/><circle r="48.500" fill="url(#g-${nom})"/>${[...Array(12)].map((_, k) => `<path d="M-3 -48.500L3 -48.500L1.800 -39L-1.800 -39Z" fill="${trait}" transform="rotate(${k * 30})"/>`).join('')}<circle r="35" fill="none" stroke="${trait}" stroke-width="1.800"/><circle r="31.500" fill="none" stroke="${trait}" stroke-width=".8"/>${motif}`;
  PT.pion = nom => {
    if (nom === 'blanc') return jeton(nom, '#6f6a5d', '');
    if (nom === 'noir') return jeton(nom, '#8d8f92', '<path d="M0 -20L20 0L0 20L-20 0Z" fill="#2b2e32"/><path d="M0 -20L0 20L-20 0Z" fill="#5d6166"/><path d="M0 -9L9 0L0 9L-9 0Z" fill="#0b0c0e"/>');
    if (nom === 'echange') return jeton(nom, '#e9f7f1', '<g fill="none" stroke="#f3fbf7" stroke-width="4.600"><path d="M-19 -3A19 19 0 0 1 15 -12"/><path d="M19 3A19 19 0 0 1 -15 12"/></g><path d="M22 -19L21 -3L8 -11Z M-22 19L-21 3L-8 11Z" fill="#f3fbf7"/>');
    return cercle(nom, 'url(#laiton)') + `<g transform="scale(.8)"><g transform="translate(2 3)" opacity=".5" style="filter:none">${facettes(nom).replace(/(fill|stroke)="#[0-9a-f]+"/g, '$1="#000"')}</g>${facettes(nom)}</g><path d="M-36 -18A40 40 0 0 1 6 -40A46 46 0 0 0 -36 -18Z" fill="#fff" opacity=".28"/>`;
  };
  /* la couleur d'une case de la carte : [clair, plein, sombre]. Bleu = un niveau, rouge = difficile, jaune = nouveauté, violet = mémoire. */
  PT.CASES = { '': ['#5f9fd8', '#23609f', '#0e2c55'], dur: ['#e8776a', '#b02c28', '#570d11'], nouveau: ['#ffe27a', '#e0a818', '#7d5404'], memo: ['#b98ade', '#74409f', '#371554'] };
  /* le même médaillon, mais posé sur la couleur de sa case */
  PT.pionCase = (nom, c = '') => PT.pion(nom).replace(`url(#g-${nom})`, `url(#c-${c || 'bleu'})`);
  PT.symboles = () => Object.entries(PT.CASES).map(([n, [a, b, c]]) => `<radialGradient id="c-${n || 'bleu'}" cx=".36" cy=".3" r=".78"><stop stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`).join('') + `<linearGradient id="laiton" x1=".1" y1=".05" x2=".85" y2=".95"><stop stop-color="#f7e2a6"/><stop offset=".35" stop-color="#c49a4c"/><stop offset=".6" stop-color="#7d5a22"/><stop offset="1" stop-color="#d9b66c"/></linearGradient>` + Object.keys(PT.PIERRES).map(n => pierre(n) + `<symbol id="p-${n}" viewBox="-50 -50 100 100">${PT.pion(n)}</symbol>`).join('');
})(typeof window === 'undefined' ? module.exports : (window.PT = window.PT || {}));
