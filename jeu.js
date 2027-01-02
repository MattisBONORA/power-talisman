/* Power Talisman — accueil, partie, tutoriel, sauvegarde. */
{
  const $ = id => document.getElementById(id), { U, R } = PT, CLE = 'power-talisman' + (PT.profil = (/^[2-4]$/.exec(new URLSearchParams(location.search).get('joueur') || '') || []).map(x => '-' + x).join('')), MONDES = PT.UNIVERS.length, GRANDS = PT.GRANDS, NIVEAUX = 25, ANCIENS = PT.MODELES.length;      // la saga : 12 mondes de 25 niveaux, et un treizième tout en haut, à mériter ; les 10 anciens mondes servent encore à l'infini, au versus et au défi du jour
  $('symboles').innerHTML = PT.definitions() + PT.definitionsGuide();   // intro.js en a déjà posé une partie pour le dragon

  /* mode : 'saga' (monde sm, niveau si), 'epreuve' (l'infini : épreuve sn, monde atteint sw), 'jour', 'code' (code reçu), 'test' (niveau de l'atelier), 'versus' (duel en ligne).
     bonus : combien de chaque bonus le joueur possède ; poses : ceux qu'il a posés sur un niveau, jusqu'à ce qu'il le gagne ; coffre : où en est le prochain. plus : coups ajoutés à cette partie (indices, modèle revu) ; gratuits : indices offerts qui restent. peine : essais ratés sur les niveaux du début pas encore gagnés ; mains : indices que Jade a offerts dessus et qui restent.
     Les champs m, i, n, monde et les records 'M-I' sont ceux de la version à dix mondes : on n'y touche pas, elle les retrouve intacts. Les records de la saga s'écrivent 'sM-I'. */
  const NEUF = () => ({ v: 3, mode: 'saga', sm: 0, si: 0, sn: 1, sw: 5, m: 0, i: 0, n: 1, temps: 0, parti: false, aide: false, son: true, musique: true, records: {}, vus: [], coups: [], code: null, jour: '', miens: [], brouillon: null, tout: false, vue: null, symboles: null, cases: null, trait: false, guide: true, tourne: false, monde: 5, pseudo: '', defi: null, compte: null, quand: 0, bonus: {}, poses: {}, coffre: 0, plus: 0, gratuits: 0, peine: {}, mains: {}, ronde: { n: 0, jour: '', faux: 0 }, quetes: { jour: '', l: [] }, coffres: {}, defait: false, refait: 8 });
  let etat = NEUF();
  let niv, jeu, choisi, suite = null, calcul = 0, route = new Map(), ecran = '', deplie = 0, essai = null, seche = '', chasse = 0, recul = 0, tenace = '', forme = null, taille = [0, 0], duel = null, solo = null, page = 'menu', etape = 0, depuis = 0;   // route : position connue -> coups qui mènent au modèle ; etape : 1 quand on en est au deuxième modèle, commencé au coup `depuis`

  /* pendant un versus, c'est la partie mise de côté qui est enregistrée */
  const PARTIE = ['mode', 'sm', 'si', 'sn', 'sw', 'm', 'i', 'n', 'coups', 'temps', 'parti', 'plus', 'gratuits', 'gagne', 'jour', 'code', 'monde'], part = () => Object.fromEntries(PARTIE.map(k => [k, etat[k]])), separer = s => ['saga', 'epreuve'].includes(s.mode) ? { ...s, saga: Object.fromEntries(EN_COURS.map(k => [k, s[k]])), mode: 'modele', coups: [], temps: 0, parti: false, gagne: false } : { ...s, saga: null };
  /* la partie de saga en cours est rangée à part (champ saga) : la version à dix mondes, qui partage la même sauvegarde, ne la prend pas pour la sienne */
  const EN_COURS = ['mode', 'coups', 'temps', 'parti', 'plus', 'gratuits', 'gagne'], aGarder = () => separer(solo ? { ...etat, ...solo } : etat);
  const garder = () => { etat.quand = Date.now(); try { localStorage.setItem(CLE, JSON.stringify(aGarder())); } catch { } if (PT.compte) PT.compte.change(); };
  const bruit = (...a) => etat.son && PT.bruit(...a);
  /* un record : [meilleur nombre de coups, meilleur temps en secondes, réussites]. Seuls les coups font l'étoile ; le temps est là pour information. Réussites : 1 = fini, 2, 4 et 8 en plus pour l'argent, l'or et le cristal (la version à dix mondes lit encore ce nombre). */
  const cleSaga = (m, i) => `s${m + 1}-${i + 1}`, rec = (m, i) => etat.records[cleSaga(m, i)], NOM = m => PT.MATIERES[m], deNom = m => (/^[aeiou]/.test(NOM(m)) ? 'd\'' : 'de ') + NOM(m), etoile = m => m ? 'étoile ' + deNom(m) : 'sans étoile';   // 1 bronze, 2 argent, 3 or, 4 cristal
  const numero = (m, i) => m === GRANDS ? i + 1 : m * NIVEAUX + i + 1;      // les cases sont numérotées de 1 à 300 ; le paradis a les siennes, de 1 à 25
  const secondes = () => Math.floor(etat.temps / 1000), duree = s => `${s / 60 | 0}:${deuxieme(s % 60)}`;
  const LIBRE = ['localhost', '127.0.0.1'].includes(location.hostname), libre = () => LIBRE || createur || etat.tout;      // sur l'ordinateur où on fabrique le jeu, ou avec le compte d'un créateur, tout est ouvert, sans toucher à la sauvegarde
  let createur = false;
  const mondeOuvert = m => libre() || m === 0 || (m === GRANDS ? paradis() : !!rec(m - 1, NIVEAUX - 1)) || [...Array(NIVEAUX).keys()].some(i => rec(m, i)), atteint = () => { let m = GRANDS; while (m > 1 && !mondeOuvert(m - 1)) m--; return m; };
  /* ce qui s'ouvre en route : le défi du jour après le monde 1, le versus en arrivant au monde 3, l'infini après le paradis. L'atelier est réservé au premium : rien n'est en vente pour l'instant, seuls les créateurs l'ont. */
  const defiOuvert = () => libre() || !!rec(0, NIVEAUX - 1), versusOuvert = () => mondeOuvert(2), infiniOuvert = () => libre() || !!rec(GRANDS, NIVEAUX - 1), premium = () => LIBRE || createur;
  const niveauOuvert = (m, i) => libre() || i === 0 || !!rec(m, i - 1) || !!rec(m, i);
  /* le cristal se gagne dans un monde fini : il faut le but, pile, sans bonus. Un parcours parfait réussi avant est retenu, son étoile devient cristal quand le monde se termine. */
  const mondeFini = m => faits(m) === NIVEAUX, etoileDe = (m, i) => { const r = rec(m, i); return !r ? 0 : r[0] === null ? 1 : Math.min(PT.etoilePour(r[0], PT.butSaga(m, i)), mondeFini(m) ? 4 : 3); }, cristaux = m => mondeFini(m) ? RANGS.filter(i => etoileDe(m, i) === 4).length : 0;
  const medailleDe = m => mondeFini(m) ? Math.min(...RANGS.map(i => etoileDe(m, i))) : 0;      // la matière d'un monde fini est celle de son étoile la plus faible
  const MERITES = [...Array(GRANDS).keys()], tousCristaux = () => MERITES.reduce((s, m) => s + cristaux(m), 0), paradis = () => tousCristaux() === GRANDS * NIVEAUX;      // le treizième monde s'ouvre quand les douze autres sont entièrement en cristal
  const auCristal = () => etat.mode === 'saga' && mondeFini(etat.sm);
  /* après une victoire dans la saga : le niveau suivant, ou dans un monde déjà fini, le prochain qui n'est pas en cristal ; null quand il n'y a plus rien */
  function apres(sm, si) {
    const neuf = m => !RANGS.some(i => rec(m, i)); if (!mondeFini(sm) && si < NIVEAUX - 1) return { sm, si: si + 1 };
    if (si === NIVEAUX - 1 && sm < MONDES - 1 && mondeOuvert(sm + 1) && neuf(sm + 1)) return { sm: sm + 1, si: 0 };
    if (!mondeFini(sm)) return sm < GRANDS - 1 ? { sm: sm + 1, si: 0 } : null;
    const reste = RANGS.filter(i => etoileDe(sm, i) < 4); if (reste.length) { const i = reste.find(i => i > si); return { sm, si: i === undefined ? reste[0] : i, cristal: true }; }
    const m = MERITES.find(m => !mondeFini(m) || cristaux(m) < NIVEAUX); return m !== undefined ? { sm: m, si: etapeDe(m, true), cristal: mondeFini(m) } : null;
  }
  const deuxieme = v => String(v).padStart(2, '0');
  const aujourdhui = () => { const d = new Date(); return `${d.getFullYear()}-${deuxieme(d.getMonth() + 1)}-${deuxieme(d.getDate())}`; };
  const numeroJour = j => { const [a, m, d] = j.split('-').map(Number); return Math.round((Date.UTC(a, m - 1, d) - Date.UTC(2026, 0, 1)) / 864e5); };
  const cleNiveau = () => ({ saga: cleSaga(etat.sm, etat.si), epreuve: `sinf-${etat.sn}+${etat.sw}`, jour: 'jour-' + etat.jour, code: etat.code && 'code-' + etat.code.id })[etat.mode];
  /* les bonus posés sur ce niveau, et les coups qui comptent : ceux qu'on a joués, plus les indices et les regards sur un modèle caché, moins les coups offerts */
  const poses = (cle = cleNiveau()) => (etat.poses || {})[cle] || [], offerts = () => poses().includes('coups') ? PT.BONUS_COUPS : 0, compte = () => Math.max(0, etat.coups.length + etat.plus - offerts());
  const illimite = () => LIBRE || createur, possede = b => illimite() ? Infinity : etat.bonus[b] | 0;
  /* au début du jeu, celui qui bloque n'est pas laissé seul : Jade compte ses essais ratés, donne un conseil au deuxième, puis offre des indices, de plus en plus.
     Ses indices ne coûtent qu'un coup en tout par partie : ils ouvrent la suite, mais jamais le cristal. */
  const DEBUTS = 3, aAider = () => !duel && etat.mode === 'saga' && etat.sm < DEBUTS && !rec(etat.sm, etat.si), mains = () => aAider() ? etat.mains[cleNiveau()] | 0 : 0;
  const rater = (n = 1) => { if (aAider()) { const k = cleNiveau(); etat.peine[k] = Math.min(99, (etat.peine[k] | 0) + n); etat.peine['?'] = 1; } };
  function secourir() {
    if (!aAider() || !etat.peine['?']) return; delete etat.peine['?']; const k = cleNiveau(), n = etat.peine[k], M = PT.MOTS.secours, don = n < 3 || mains() ? 0 : n < 6 ? n : Math.min(40, n * 3), l = [];
    if (n === 2) l.push({ texte: M.conseils[(etat.sm * NIVEAUX + etat.si) % M.conseils.length] });
    else if (don) { etat.mains[k] = don; l.push({ texte: (n <= 4 ? etat.si === NIVEAUX - 1 ? M.monstre : M.premier : M.encore) + ' ' + M.don(don) }); if (!etat.vus.includes('g:secours')) l.push({ texte: M.regle, cle: 'g:secours' }); }
    garder(); rafraichir(); if (!l.length) return; if (etat.guide) raconter(l); else if (don) dire(`${don} indices offerts : touche Indice.`);
  }
  /* un bonus s'ouvre quand on arrive à son niveau, et ne sert jamais sur les niveaux d'avant */
  const bonusOuvert = b => { const n = PT.BONUS[b].des - 1, m = n / NIVEAUX | 0; return mondeOuvert(m) && niveauOuvert(m, n % NIVEAUX); }, desBonus = () => Object.keys(PT.BONUS).some(bonusOuvert);
  const fini = () => PT.reussi(niv.plateau, jeu, niv.but) && (!niv.but2 || etape === 1);

  /* ---------- règles : le même tableau sert au tutoriel et à la page Règles ---------- */
  const vue = s => `<svg viewBox="-62 -34 124 68" aria-hidden="true">${s}</svg>`, en = (x, s, z = .72) => `<g transform="translate(${x} 0) scale(${z})">${s}</g>`;
  const trait = (c = '', a = -34, b = 34) => `<g class="lien libre ${c}"><path class="sillon" d="M${a} 0H${b}"/><path class="or" d="M${a} 0H${b}"/></g>`;
  const chevron = x => `<g class="chevrons" transform="translate(${x}) scale(.9)">${'<path d="M-4 -7L3 0L-4 7"/>'.repeat(2)}</g>`;
  const planches = n => PT.dessinerTraits({ ronds: { a: [-2.6, 0], b: [2.6, 0] }, liens: ['a~b'] }).fond.replace(/class="planche" data-i="(\d)"/g, (t, i) => +i >= n ? 'class="planche tombe"' : t).replace('class="lien pont"', `class="lien pont${n ? '' : ' coupe'}"`);
  const coche = PT.coche;
  const aLien = (n, t) => n.plateau.liens.some(l => PT.lireLien(l)[t]);
  const SERRURE = '<g class="serrure" transform="translate(-19 0)"><circle r="10"/><use href="#i-cadenas" x="-7.500" y="-8" width="15" height="15"/></g>';
  const REGLES = [
    ['deplacer', 'Déplacer', 'Touche un jeton relié à une case vide, ou tire-le du doigt. Il suit le trait jusqu\'à la case.', trait() + en(34, PT.puits()) + PT.jeton('dragon', -34, 0, 22), () => true],
    ['modele', 'Le modèle', 'Tu gagnes quand chaque jeton est à sa place du modèle. La couleur autour d\'une case et le petit symbole dans son coin disent qui y va. Une coche confirme.', en(-30, PT.puits('serpent'), .78) + en(30, PT.puits('serpent') + PT.jeton('serpent') + PT.voulu('serpent', true), .78), () => true],
    ['matieres', 'Les quatre étoiles', 'Seuls les coups comptent, jamais le temps. Le but est le plus petit nombre de coups possible. Bronze : 4 fois le but au plus. Argent : 2,5 fois. Or : 1,5 fois. Cristal : le but, pile, quand tout le monde est fini.', [[-27, -14], [27, -14], [-27, 18], [27, 18]].map(([x, y], i) => PT.etoile(x, y, 16, i + 1)).join(''), () => true],
    ['blanc', 'Le jeton blanc', `${PT.REGLES.blanc} déplacements maximum par niveau : le chiffre indique ce qu'il lui reste. Garde-les pour quand il le faut.`, trait() + en(34, PT.puits()) + PT.jeton('blanc', -34, 0, 22) + `<text class="reste" x="-34" y="8" style="font-size:22px">${PT.REGLES.blanc}</text>`, n => Object.values(n.but).includes('blanc')],
    ['pont2', 'Le pont fragile', `Il a ${PT.REGLES.pont} planches. Chaque jeton qui passe en fait tomber une. Sans planche, le pont est coupé. Le jeton noir n'y a pas droit.`, `<g transform="translate(0 -17) scale(.78)">${planches(3)}${en(-52, PT.puits(), .5)}${en(52, PT.puits(), .5)}</g><g transform="translate(0 17) scale(.78)">${planches(1)}${en(-52, PT.puits(), .5)}${en(52, PT.puits(), .5)}</g>`, n => aLien(n, 'pont')],
    ['noir', 'Le jeton noir', 'Il ne bouge pas : c\'est un obstacle. Il faut faire avec, et passer autour.', PT.jeton('noir', 0, 0, 27), n => Object.values(n.but).includes('noir')],
    ['rds', 'RDS, la roue de secours', 'Une case en plus qui ne sert qu\'une fois : un jeton y entre, en ressort, puis elle se ferme. Le jeton blanc n\'y a pas droit.', trait() + PT.jeton('chien', -34, 0, 22) + en(34, PT.roue, .8), n => n.plateau.rds.length > 0],
    ['rouge', 'Le trait rouge', 'Le seul chemin où le jeton noir peut glisser. Personne d\'autre ne peut y passer.', trait('rouge') + en(34, PT.puits()) + PT.jeton('noir', -34, 0, 22), n => aLien(n, 'rouge')],
    ['fleche', 'La RDS fléchée', 'Même règle que la RDS, mais dans un seul sens : on entre et on sort en suivant les flèches.', trait('', -46, 46) + PT.jeton('serpent', -46, 0, 14) + en(0, PT.roue, .62) + en(48, PT.puits(), .42) + chevron(-25) + chevron(27), n => n.plateau.liens.some(s => { const l = PT.lireLien(s); return l.sens && n.plateau.rds.includes(l.b); })],
    ['echange', 'Le jeton d\'échange', 'Il glisse comme un animal. En plus, une seule fois par niveau, il peut prendre la place d\'un animal voisin.', trait() + PT.jeton('echange', -34, 0, 22) + PT.jeton('lapin', 34, 0, 22), n => Object.values(n.but).includes('echange')],
    ['monstre', 'La case monstre', 'Une place en plus, utilisable autant de fois que tu veux. Interdite aux jetons blanc et noir.', trait('', -40, 40) + PT.jeton('boeuf', -42, 0, 17) + en(0, PT.gouffre, .8) + PT.jeton('chien', 42, 0, 17), n => !!n.plateau.monstre],
    ['sens', 'Le sens unique', 'On ne passe que dans le sens des flèches, jamais dans l\'autre.', trait('', -36, 36) + PT.jeton('coq', -36, 0, 21) + en(36, PT.puits(), .7) + chevron(-3) + chevron(6), n => n.plateau.liens.some(s => { const l = PT.lireLien(s); return l.sens && !n.plateau.rds.includes(l.a) && !n.plateau.rds.includes(l.b); })],
    ['cle', 'La clé et la porte', 'Un animal porte la clé : elle est accrochée à son jeton. Lui seul peut ouvrir une porte, en y passant. Une fois ouverte, elle reste ouverte pour tout le monde.', '<g class="lien verrou"><path class="sillon" d="M-46 0H46"/><path class="or" d="M-46 0H46"/></g>' + `<g transform="translate(-40 4) scale(.72)">${PT.jeton('rat')}${PT.porteCle}</g><g class="huis" transform="translate(4 0) scale(.95)">${PT.huis}</g><g class="huis ecusson" transform="translate(4 0) scale(.95)">${PT.ecusson}</g>` + en(44, PT.puits(), .56), n => !!n.plateau.porteur],
    ['trouvee', 'La clé à ramasser', 'La clé attend sur une case vide. Le premier animal qui s\'arrête dessus la prend et la garde : lui seul pourra ouvrir les portes. Choisis bien lequel !', '<g class="lien verrou"><path class="sillon" d="M-46 0H46"/><path class="or" d="M-46 0H46"/></g>' + PT.jeton('tigre', -46, 0, 17) + en(-6, PT.puits() + PT.cleTerre, .62) + `<g class="huis" transform="translate(34 0) scale(.8)">${PT.huis}</g><g class="huis ecusson" transform="translate(34 0) scale(.8)">${PT.ecusson}</g>`, n => !!n.plateau.posee],
    ['plaque', 'La plaque d\'un animal', 'Elle ne réagit qu\'à un seul animal, dessiné en bleu dans la case. Tant qu\'il est posé sur sa plaque, toutes les grilles sont ouvertes. Dès qu\'il s\'en va, elles se referment.', '<g class="lien grillage"><path class="sillon" d="M-46 -16H46"/><path class="or" d="M-46 -16H46"/></g>' + PT.jeton('tigre', -46, -16, 13) + `<g class="huis herse" transform="translate(0 -14) scale(.68)">${PT.herse}</g>` + en(46, '<g transform="translate(0 -38)">' + PT.puits() + '</g>', .42) + `<g transform="translate(24 14) scale(.44)">${PT.dalle}${PT.puits()}${PT.gravure('coq')}</g>`, n => !!n.plateau.plaque],
    ['faces', 'Le jeton à deux faces', 'Un seul jeton, deux animaux : il se retourne à chaque pas. L\'animal caché est montré en petit. Il doit arriver à sa place du bon côté : compte ses pas.', trait('', -36, 36) + `<g transform="translate(-36 0) scale(.66)">${PT.deuxFaces(['coq', 'serpent'])}</g><g transform="translate(36 0) scale(.66)">${PT.deuxFaces(['coq', 'serpent'], true)}</g>` + chevron(0), n => !!n.plateau.faces],
    ['cordon', 'Le cordon', 'Deux animaux sont attachés. Quand l\'un avance, l\'autre le suit et prend sa place. Ils restent toujours côte à côte.', trait('', -44, 46) + `<g class="brin">${PT.cordonDe([-44, 0], [-4, 0])}</g>` + [['singe', -44], ['tigre', -4]].map(([p, x]) => `<g transform="translate(${x} 0) scale(.5)">${PT.jeton(p)}${PT.attache}</g>`).join('') + chevron(22) + en(46, PT.puits(), .5), n => !!n.plateau.cordon],
    ['jumeaux', 'Les jumeaux', 'Deux animaux avec le même anneau blanc bougent ensemble : quand l\'un fait un pas, l\'autre fait le même pas, dans la même direction, si la voie est libre. Sinon, il reste sur place.', [['rat', -17], ['mouton', 17]].map(([p, y]) => `<g transform="translate(0 ${y})">${trait('', -34, 36)}<g transform="translate(-34 0) scale(.42)">${PT.jeton(p)}${PT.jumeau}</g>${chevron(4)}${en(36, PT.puits(), .42)}</g>`).join(''), n => !!n.plateau.jumeaux],
    ['cadenas', 'La clé simple', 'Dans certains défis et niveaux reçus. Un trait à cadenas est fermé. Dès qu\'un jeton arrive sur la case à la clé, tous les cadenas s\'ouvrent, et pour de bon.', '<g class="lien verrou"><path class="sillon" d="M-46 0H8"/><path class="or" d="M-46 0H8"/></g>' + PT.jeton('tigre', -44, 0, 17) + en(6, PT.puits(), .5) + SERRURE + en(44, PT.puits() + PT.insigneCle, .68), n => aLien(n, 'verrou') && !n.plateau.gardien && !n.plateau.porteur && !n.plateau.posee],
    ['gardien', 'Le gardien de la clé', 'Un trait à cadenas est fermé. Il s\'ouvre seulement tant que l\'animal gravé dans la case à la clé reste dessus. S\'il s\'en va, tout se referme : fais passer les autres avant !', '<g class="lien verrou"><path class="sillon" d="M-46 0H8"/><path class="or" d="M-46 0H8"/></g>' + PT.jeton('tigre', -46, 0, 15) + en(4, PT.puits(), .46) + SERRURE + en(42, PT.puits() + PT.gravure('dragon', '#e2bd72') + PT.insigneGarde(), .66), n => !!n.plateau.gardien],
    ['rivaux', 'Les rivaux', 'Deux animaux avec le même anneau et le même signe sont ennemis : ils ne peuvent jamais se retrouver sur deux cases reliées par un trait. Tiens-les à distance.', trait('', -44, 44) + PT.jeton('rat', -44, 0, 17) + `<g transform="translate(-44 0) scale(${17 / R})">${PT.signeClan(0)}</g>` + en(0, PT.puits(), .5) + '<path class="interdit-signe" d="M-8 -8L8 8M8 -8L-8 8"/>' + PT.jeton('cheval', 44, 0, 17) + `<g transform="translate(44 0) scale(${17 / R})">${PT.signeClan(0)}</g>`, n => !!(n.plateau.rivaux || []).length],
    ['porte', 'Les portes et le levier', 'Une porte fermée bloque le passage. Chaque fois qu\'un jeton arrive sur la case au levier, toutes les portes changent : les fermées s\'ouvrent, les ouvertes se ferment.', trait('', -44, 34) + PT.jeton('rat', -42, 0, 19) + `<g class="battants ferme" transform="translate(-6 0) scale(1.150)">${PT.battants}</g>` + en(35, PT.puits() + PT.insigneLevier, .86), n => aLien(n, 'porte')],
    ['memoire', 'Le modèle caché', 'Un niveau surprise, de temps en temps : le modèle s\'affiche quelques secondes, puis disparaît. Une coche confirme chaque jeton bien placé. «\u00a0Revoir\u00a0» le remontre 5 secondes, mais ajoute 5 coups.', en(-34, PT.puits() + PT.jeton('dragon'), .7) + '<path class="oeil" d="M10 0Q34 -26 58 0Q34 26 10 0Z"/><circle class="oeil" cx="34" r="8"/><path class="oeil" d="M16 20L52 -20"/>', n => !!n.memoire],
    ['volume', 'Le plateau en 3D', 'Tire le fond avec le doigt ou la souris pour faire tourner la forme et voir ce qui se cache derrière. Les flèches du clavier marchent aussi. Le modèle compte dans tous les sens : si tes jetons forment le même dessin une fois la forme tournée, c\'est gagné.', '<g class="cube"><path d="M-34 -10L-4 -24L26 -12L-4 4ZM-34 -10V18L-4 32V4M26 -12V16L-4 32"/></g><path class="tourne" d="M32 24A40 20 0 0 0 52 -6M44 -4L52 -8L57 0"/>', n => !!n.plateau.volume],
    ['portail', 'Les portails', 'Deux cases de la même couleur et du même signe communiquent : un jeton posé sur l\'une passe à l\'autre d\'un seul coup, si elle est vide.', [-34, 34].map(x => `<g transform="translate(${x} 3) scale(.62)" style="--c:${PT.PORTAILS[0][0]}">${PT.puits()}<g class="portail">${PT.arche}</g>${PT.sceau(0)}</g>`).join('') + PT.jeton('rat', -34, 3, 16) + '<path class="tourne" d="M-6 3H6M2 -2L7 3L2 8"/>', n => aLien(n, 'portail')],
    ['glace', 'La glace', 'Sur une case gelée, un jeton ne s\'arrête pas : il file tout droit jusqu\'à une case normale, un autre jeton ou le bord. Pour l\'arrêter au milieu, place d\'abord un autre jeton comme butoir.', '<g class="lien gele"><path class="sillon" d="M-46 0H46"/><path class="or" d="M-46 0H46"/></g>' + en(-4, PT.gele(), .5) + en(46, PT.puits(), .5) + PT.jeton('cochon', -46, 0, 15) + chevron(21), n => !!n.plateau.glace],
    ['rouage', 'Les rouages', 'Touche une roue : tous les jetons de son anneau avancent d\'un cran, dans le sens de la flèche. C\'est un seul coup, et elle emporte même le jeton noir.', '<circle class="piste" r="24" style="stroke-width:14"/><g class="rouage" transform="scale(.42)">' + PT.moyeu(30, 1) + '</g>' + [['rat', 0], ['coq', 120], ['noir', 240]].map(([p, a]) => PT.jeton(p, 24 * Math.sin(a * Math.PI / 180), -24 * Math.cos(a * Math.PI / 180), 9)).join(''), n => !!n.plateau.roues],
    ['enclos', 'L\'enclos', 'Une case entourée d\'une barrière est réservée à un seul animal, celui qui est dessiné dedans. Personne d\'autre ne peut y entrer.', trait('', -38, 34) + PT.jeton('cochon', -42, 0, 18) + en(26, PT.barriere('cochon') + PT.puits() + PT.gravure('cochon', PT.PIERRES.cochon[0]), .68), n => !!n.plateau.enclos],
    ['saut', 'Le saut du lapin', 'Le lapin a un pouvoir : il saute par-dessus un jeton voisin et retombe sur la case d\'après, si elle est vide et tout droit. Il peut sauter aussi souvent qu\'il veut.', trait('', -44, 44) + PT.jeton('lapin', -44, 6, 16) + PT.jeton('chien', 0, 6, 16) + en(44, '<g transform="translate(0 11)">' + PT.puits() + '</g>', .52) + '<path class="tourne" d="M-38 -14Q0 -44 36 -14M27 -15L38 -11L39 -23"/>', n => PT.pouvoir(n.plateau, 'lapin')],
    ['astre', 'Le jour et la nuit', 'À chaque coup que tu joues, le jour et la nuit s\'échangent. Un trait marqué d\'un soleil ne s\'ouvre que le jour, un trait marqué d\'une lune que la nuit. On commence toujours de jour.', ['jour', 'nuit clos'].map((c, i) => `<g transform="translate(0 ${i ? 17 : -17})"><g class="lien astral ${c}"><path class="sillon" d="M-40 0H40"/><path class="or" d="M-40 0H40"/></g>${en(-46, PT.puits(), .42)}${en(46, PT.puits(), .42)}<g class="signal${i ? ' clos' : ''}" transform="scale(.95)">${i ? PT.lune : PT.soleil}</g></g>`).join(''), n => aLien(n, 'astre')],
    ['liane', 'Les lianes', 'On ne passe que par une liane tendue. Dès qu\'un jeton passe par une liane, elles changent toutes : les tendues se lâchent, les lâchées se tendent.', [0, 1].map(i => `<g transform="translate(0 ${i ? 17 : -17})"><g class="liane${i ? ' clos' : ''}">${PT.dessinerLiane(116, 27)}</g>${en(-46, PT.puits(), .42)}${en(46, PT.puits(), .42)}</g>`).join(''), n => aLien(n, 'liane')],
    ['pousse', 'La force du bœuf', 'Le bœuf a un pouvoir : il pousse un jeton voisin d\'une case, tout droit, si la case d\'après est vide. Il peut même pousser le jeton noir.', trait('', -44, 44) + PT.jeton('boeuf', -42, 0, 18) + PT.jeton('noir', -4, 0, 16) + en(44, PT.puits(), .5) + chevron(23), n => PT.pouvoir(n.plateau, 'boeuf')],
    ['vol', 'Le vol du dragon', 'Une seule fois par niveau, le dragon peut s\'envoler et se poser sur n\'importe quelle case vide, même très loin. Le reste du temps, il glisse comme les autres.', PT.jeton('dragon', -36, 4, 20) + en(40, '<g transform="translate(0 8)">' + PT.puits() + '</g>', .62) + '<path class="tourne vole" d="M-24 -16Q6 -42 34 -16M24 -18L36 -13L38 -25"/>', n => PT.pouvoir(n.plateau, 'dragon')],
    ['traces', 'Les pas du tigre', 'Le tigre ne revient jamais sur ses pas : chaque case qu\'il quitte garde ses griffes, et il ne peut plus y retourner. Les autres jetons, eux, y passent librement. Prévois tout son chemin !', trait('', -44, 44) + en(-44, PT.puits() + PT.griffes, .56) + PT.jeton('tigre', 0, 0, 18) + en(44, PT.puits(), .56) + chevron(23), n => PT.pouvoir(n.plateau, 'tigre')],
    ['passage', 'Le passage', 'Ici, seuls les jetons en couleur comptent : ce sont ceux du modèle. Les pierres grises peuvent finir n\'importe où, pousse-les hors du chemin.', en(-36, PT.puits('tigre') + PT.jeton('tigre'), .62) + [['rat', 6, -14], ['coq', 38, -12], ['chien', 22, 16]].map(([p, x, y]) => `<g transform="translate(${x} ${y})">${PT.caillou(p, 13)}</g>`).join(''), n => !!n.passage],
    ['photo', 'Photo', 'Les jetons attendent dehors. Touche la file : ils entrent un par un, par la porte. Place-les comme sur le modèle, et la photo est prise. Ensuite, ils ressortent par la même porte, dans le même ordre : le premier entré sort le premier.', '<path class="rail" d="M-60 -17H-26M-60 17H-26"/>' + PT.jeton('lapin', -46, 0, 12) + en(-14, PT.puits(), .5) + '<g class="cliche"><rect x="12" y="-26" width="46" height="46" rx="3"/></g>' + [['coq', 24, -14], ['lapin', 46, -14], ['rat', 24, 8], ['singe', 46, 8]].map(([p, x, y]) => PT.jeton(p, x, y, 9)).join(''), n => !!n.plateau.file],
    ['miroir', 'Le miroir', 'Le modèle est montré dans un miroir : la gauche est à droite. Construis son reflet. Une coche confirme chaque jeton bien placé.', '<path class="glace-miroir" d="M0 -30V30"/>' + PT.jeton('dragon', -46, 0, 13) + PT.jeton('rat', -18, 0, 13) + PT.jeton('rat', 18, 0, 13) + PT.jeton('dragon', 46, 0, 13), n => !!n.miroir],
    ['double', 'Deux modèles', 'Ce niveau a deux modèles à réussir l\'un après l\'autre, sans tout recommencer. Entre les deux, les ponts, les roues de secours et les jetons spéciaux sont remis à neuf.', [-34, 34].map((x, i) => `<g transform="translate(${x} 0)">${PT.jeton(i ? 'coq' : 'singe', 0, -13, 12)}${PT.jeton(i ? 'singe' : 'tigre', -14, 12, 12)}${PT.jeton(i ? 'tigre' : 'coq', 14, 12, 12)}</g>`).join('') + '<path class="tourne" d="M-7 0H6M1 -5L7 0L1 5"/>', n => !!n.but2]
  ];
  /* le nom de chaque nouveauté de la saga, et la règle qui l'explique */
  const REGLE = { pont: 'pont2', verrou: 'cle', roue: 'rouage' }, regleDe = o => REGLES.find(r => r[0] === (REGLE[o] || o));
  function regles(l, titre, bouton) {
    $('tr').textContent = titre; $('jouer').textContent = bouton; $('jouer').hidden = !bouton;
    $('liste').innerHTML = l.map(r => `<li>${vue(r[3])}<div><h3>${r[1]}</h3>${PT.typo(r[2])}</div></li>`).join('');
    if (!$('regles').open) $('regles').showModal(); feuille = 0; relier();
  }
  /* trop de règles pour l'écran : on les range en pages, pour ne jamais faire défiler */
  let feuilles = [], feuille = 0;
  function relier() {
    const d = $('regles'), L = $('liste'), li = [...L.children]; if (!d.open) return; d.style.zoom = '';
    li.forEach(e => e.hidden = false); L.style.minHeight = ''; $('tourne').hidden = true; feuilles = [li];
    if (d.scrollHeight > d.clientHeight + 2) {
      $('tourne').hidden = false; const place = L.offsetHeight - (d.scrollHeight - d.clientHeight), trou = parseFloat(getComputedStyle(L).rowGap) || 0, H = li.map(e => e.offsetHeight); let h = Infinity; feuilles = [];
      li.forEach((e, i) => { if (h + trou + H[i] > place) { feuilles.push([]); h = -trou; } feuilles[feuilles.length - 1].push(e); h += trou + H[i]; });
      if (feuilles.length < 2) $('tourne').hidden = true; else L.style.minHeight = Math.max(...feuilles.map(f => f.reduce((s, e) => s + e.offsetHeight + trou, -trou))) + 'px';
    }
    feuilleterRegles(0);
  }
  function feuilleterRegles(d) {
    feuille = Math.min(feuilles.length - 1, Math.max(0, feuille + d)); const F = feuilles[feuille];
    for (const e of $('liste').children) e.hidden = !F.includes(e);
    $('tourne').querySelector('b').textContent = `${feuille + 1} sur ${feuilles.length}`; $('tourne').querySelectorAll('button').forEach(b => b.disabled = +b.dataset.tourne < 0 ? !feuille : feuille === feuilles.length - 1); $('regles').scrollTop = 0;
  }
  /* les leçons : ce qu'on explique avant chacune, en plus des règles du jeu */
  const REGLAGE = `<g transform="translate(-34 0)"><circle r="21" fill="#0a2625" stroke="#dcb264" stroke-width="1.500"/><g transform="translate(-12 -12)" fill="none" stroke="#f7e2a4" stroke-width="2" stroke-linecap="round"><path d="M4 7H13M18 7H20M4 17H6M11 17H20"/><circle cx="15.500" cy="7" r="2.500"/><circle cx="8.500" cy="17" r="2.500"/></g></g>` + PT.jeton('rat', 32, 0, 20) + `<g transform="translate(47 14)"><circle r="10" fill="#04191a" stroke="#f7e2a4" stroke-width="1.500"/>${PT.jeton('coq', 0, 0, 8.500)}</g>`;
  const FLECHE = (x, d) => `<g transform="translate(${x} 0)"><circle r="17" fill="#0a2625" stroke="#dcb264" stroke-width="1.500"/><path d="${d}" fill="none" stroke="#f7e2a4" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  const EN_PLUS = {
    boutons: ['boutons', 'Les boutons', `Annuler revient d'un coup. Recommencer remet tout à zéro. Indice te montre le bon coup, mais il en compte ${PT.INDICE} de plus.`, FLECHE(-40, 'M-3 -6L-7 -2L-3 2M-7 -2H3A4 4 0 0 1 3 7H0') + FLECHE(0, 'M6 -3A7 7 0 1 0 7 2M7 -7V-3H3') + FLECHE(40, 'M-3 3A6 6 0 1 1 3 3V6H-3ZM-2 9H2')],
    reglages: ['reglages', 'Tes réglages', 'Ce bouton, en haut à droite, règle l\'affichage : le plateau en plein écran ou le modèle à côté, le petit symbole qui dit quel jeton est attendu, le trait à suivre, la musique et les sons.<button type="button" class="lien-seul" data-ouvre="options">Voir les réglages</button>', REGLAGE],
    bonus: ['bonus', 'Les bonus', `Le premier arrive au niveau ${PT.BONUS.coups.des}, les autres un par un. Tu en gagnes en jouant : le coffre se remplit avec tes étoiles. Ils se posent avant de jouer. Pour le cristal, il faut jouer sans.`, ['roue', 'coups', 'indice'].map((b, i) => `<g class="vignette bonus" transform="translate(${(i - 1) * 40 - 17} -17) scale(.85)">${PT.BONUS[b].dessin.replace(/<\/?svg[^>]*>/g, '')}</g>`).join('')]
  };
  const PYRAMIDE = (() => { const P = [[0, -27], [-15, -9], [15, -9], [-30, 9], [0, 9], [30, 9], [-45, 27], [-15, 27], [15, 27], [45, 27]]; return `<path d="M0 -27L-45 27H45ZM-15 -9H15M-30 9H30M-15 -9L15 27M15 -9L-15 27M-30 9L-15 27M30 9L15 27" fill="none" stroke="#dcb264" stroke-width="2.200"/>` + P.map(([x, y], i) => i === 4 ? `<g transform="translate(${x} ${y}) scale(.15)">${PT.puits()}</g>` : PT.jeton(['dragon', 'rat', 'lapin', 'tigre', '', 'coq', 'boeuf', 'serpent', 'chien', 'cheval'][i], x, y, 7.5)).join(''); })();
  /* les premiers niveaux du monde 1 apprennent à jouer, un sujet à la fois */
  const LECON = [['deplacer', 'modele'], ['boutons'], ['matieres'], ['reglages']], leconDe = (m, i) => m ? [] : (LECON[i] || []).map(x => EN_PLUS[x] || REGLES.find(r => r[0] === x));
  /* les règles de ce qu'il y a sur ce plateau, et rien d'autre */
  const objets = n => REGLES.slice(3).filter(r => r[4](n)), reglesDe = n => [REGLES[0], REGLES[1], ...objets(n)];
  /* toutes les règles, dans l'ordre où la saga les fait découvrir */
  const toutesRegles = () => { const o = PT.UNIVERS.flatMap(u => Object.values(u.neuf)).map(n => REGLE[n] || n), rang = r => o.includes(r[0]) ? o.indexOf(r[0]) + 1 : r[0] === 'memoire' ? 98 : r[0] === 'cadenas' || r[0] === 'gardien' ? 99 : 0; return REGLES.filter(r => !['astre', 'liane', 'cadenas', 'gardien', 'miroir', 'double'].includes(r[0])).sort((a, b) => rang(a) - rang(b)); };
  const retenirRegles = n => { etat.vus.push(...reglesDe(n).map(r => r[0]).filter(x => !etat.vus.includes(x))); garder(); };
  /* dans la saga et l'infini, la fiche du niveau a déjà tout expliqué. Ailleurs, on explique au début les objets jamais rencontrés. */
  function tutoriel() {
    if (['saga', 'epreuve'].includes(etat.mode)) return; const l = reglesDe(niv).filter(r => !etat.vus.includes(r[0])); if (!l.length) return; const debut = !etat.vus.length; retenirRegles(niv);
    regles(l, debut ? 'Comment jouer' : l.length > 1 ? 'Nouvelles règles' : 'Nouvelle règle', 'Jouer');
  }
  /* pendant une partie, la page Règles ne parle que de ce plateau */
  const pageRegles = tout => ecran === 'partie' && niv && !tout ? regles(reglesDe(niv), 'Les règles d\'ici', 'Toutes les règles') : regles(toutesRegles(), 'Les règles', 'Compris');

  /* ce que lance le bouton Jouer : la partie en cours, ou le niveau d'après si elle est gagnée */
  const prochaine = () => etat.sn + (etat.mode === 'epreuve' && etat.gagne ? 1 : 0);      // l'épreuve infinie qui attend le joueur
  function reprise() {
    const { mode, sm, si, sn, sw, coups, temps, gagne } = etat;
    const perdu = mode === 'test' || (mode === 'jour' && etat.jour !== aujourdhui()) || (gagne && (mode === 'jour' || mode === 'code'));
    if (perdu) return { mode: 'saga', sm, si, coups: [] };
    if (!gagne) return { mode, sm, si, sn, sw, coups, temps };
    if (mode === 'epreuve') return { mode, sn: sn + 1, coups: [] };
    const q = apres(sm, si); return q ? { mode, sm: q.sm, si: q.si, coups: [] } : { mode: 'epreuve', sn, coups: [] };
  }

  /* ---------- accueil ---------- */
  const RANGS = [...Array(NIVEAUX).keys()], faits = m => RANGS.filter(i => rec(m, i)).length;
  const rang = m => m === GRANDS ? 'Le dernier monde' : `Monde ${m + 1}`;
  const duBete = a => (a === 'chimere' ? 'de la ' : 'du ') + PT.NOMS[a].toLowerCase(), pionCase = (a, c) => `<svg class="medaille" viewBox="-51 -51 102 102" aria-hidden="true">${PT.pionCase(a, c)}</svg>`, medaille = (a, c = '') => `<svg class="medaille ${c}" viewBox="-32 -32 64 64" aria-hidden="true">${PT.jeton(a, 0, 0, 30)}</svg>`;
  const cadenas = '<svg class="cadenas" viewBox="-12 -12 24 24" aria-hidden="true"><use href="#i-cadenas" x="-12" y="-12" width="24" height="24"/></svg>', icone = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;

  /* ---------- l'univers d'un monde : ses couleurs partout, son décor derrière la carte et la partie ---------- */
  let teinte = '', vuDecor = '';
  /* hors de la saga aussi, on voyage : chaque épreuve, chaque jour, chaque niveau d'un ami a son paysage et sa musique */
  const contree = () => etat.mode === 'saga' && !duel ? etat.sm : etat.mode === 'epreuve' ? (etat.sn * 5 + 2) % PT.UNIVERS.length : etat.mode === 'jour' ? ((numeroJour(etat.jour) * 5) % 13 + 13) % 13 : niv ? [...String(niv.but)].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 9973, 7) % PT.UNIVERS.length : null;
  function univers(m, plat, menu) {
    const d = document.documentElement, D = $('decor'), v = m === null ? null : PT.UNIVERS[m], l = innerWidth, h = innerHeight, cle = v ? m + (l > h ? 'c' : 'd') + Math.round(l / h * 8) + '-' + Math.round(Math.min(l, h) / 160) + (plat ? 'p' : menu ? 'm' : '') : ''; if (cle === teinte) return; teinte = cle;
    ['--nuit', '--laque2', '--laque', '--creux'].forEach((n, i) => v ? d.style.setProperty(n, v.laque[i]) : d.style.removeProperty(n)); d.classList.toggle('monde', !!v); D.hidden = !v || !!plat; if (v && !plat && vuDecor !== m + 'x' + l + 'x' + h) { const I = new Image(), avant = D.firstChild; vuDecor = m + 'x' + l + 'x' + h; I.alt = ''; I.src = PT.image(PT.fresque(m, l, h), l, h); D.replaceChildren(I); if (avant && avant.src) URL.revokeObjectURL(avant.src); } if (PT.ambiance) PT.ambiance(v && !menu ? m : null);
  }

  /* ---------- la carte d'un monde ---------- */
  let carte = null, marche = 0;
  /* où en est le joueur dans ce monde : le niveau qui l'attend, sinon le premier pas encore réussi */
  const etapeDe = (m, seul) => { const q = seul ? {} : reprise(); if (q.mode === 'saga' && q.sm === m) return q.si; const i = RANGS.find(i => !rec(m, i)), j = i === undefined ? RANGS.find(i => etoileDe(m, i) < 4) : i; return j === undefined ? NIVEAUX - 1 : j; };
  const petit = t => t.toLowerCase().replace('3d', '3D').replace(/^rds/, 'RDS');
  const annonce = (m, i) => { if (mondeFini(m) && etoileDe(m, i) < 4) { return `Cristal : ${PT.butSaga(m, i)} coups, sans bonus`; } if (i === NIVEAUX - 1) return m === GRANDS ? 'Le niveau le plus dur du jeu' : 'Niveau monstre : très dur à finir'; if (PT.retourSaga(m, i)) return 'Retour aux bases : très dur'; const dur = durete(m, i) ? 'Dur : ' : '', n = PT.UNIVERS[m].neuf[i + 1]; if (n) return 'Nouveauté : ' + petit(regleDe(n)[1]); const l = [...PT.objetsDe(PT.nivSaga(m, i))].map(o => regleDe(o)[1]).sort((a, b) => /^Le jeton/.test(a) - /^Le jeton/.test(b)).map(t => t.replace(/^RDS, .*/, 'roue de secours').replace(/^(Les? |La |L')/, '').replace(/^jour et la nuit/, 'jour et nuit')); let s = ''; for (const t of l) if ((dur + s + t).length < 38) s += (s ? ', ' : '') + (/^RDS/.test(t) ? t : petit(t)); return s ? dur + (dur ? s : s[0].toUpperCase() + s.slice(1)) : dur + (dur ? 'rien que des talismans' : 'Rien que des talismans'); };
  /* la grande carte : trois couches (terres, cordon, étapes) dans une vue qui défile du premier monde, en bas, au dernier, tout en haut */
  let toile = null, moiG = 0, couches = {}, regard = 0;
  const teintes = {}, couleur = (m, i) => { const c = m * NIVEAUX + i; if (c in teintes) return teintes[c]; return teintes[c] = i === NIVEAUX - 1 ? 'dur' : PT.UNIVERS[m].neuf[i + 1] ? 'nouveau' : PT.memoireSaga(m, i) ? 'memo' : durete(m, i) ? 'dur' : ''; };      // la couleur d'une case dit ce qui attend, dans tous les mondes : bleu, jaune = nouveauté, violet = mémoire, rouge = difficile. Elle ne change pas quand le niveau est fini.
  const durete = (m, i) => Math.max(0, PT.forceSaga(m, i) - 3);      // 1 = dur, 2 = extrême : une tête de mort le dit partout
  const suiviDe = m => { let k = 0; while (k < NIVEAUX && rec(m, k)) k++; return k; };
  /* où se tient le joueur : son niveau de saga en cours, sinon le premier pas encore réussi du plus haut monde commencé */
  const ouSuisJe = () => { const q = reprise(); if (q.mode === 'saga') return q.sm * NIVEAUX + q.si; let m = 0; while (m < MONDES - 1 && rec(m, NIVEAUX - 1) && mondeOuvert(m + 1)) m++; return m * NIVEAUX + etapeDe(m); };
  /* même écran, même carte : les paysages déjà dessinés sont gardés */
  function dessinerCarte(ici) {
    const Z = $('niveaux'); marche++; Z.innerHTML = `<div id="vue" tabindex="-1"><div id="sol"><div id="terres"></div><div id="brumes"></div><div id="cordons"></div><div id="nuees"></div><div id="etapes"></div><div id="heros"></div></div></div><div id="vie" aria-hidden="true"></div>
      <header class="haut trajet"><button class="rond" data-page="menu" aria-label="Retour au menu">${icone('M15 5L8 12L15 19')}</button><button class="saute" data-monde="" aria-label="Monde précédent">${icone('M15 6L9 12L15 18')}</button><div><h2></h2><small></small></div><button class="saute" data-monde="" aria-label="Monde suivant">${icone('M9 6L15 12L9 18')}</button><button class="rond" data-page="mondes" aria-label="Voir tous les mondes">${icone('M5 5H10V10H5ZM14 5H19V10H14ZM5 14H10V19H5ZM14 14H19V19H14Z')}</button></header>
      <div id="bas"><button class="jade" data-jade aria-label="Jade : ce qu'il y a à débloquer">${PT.guide.medaillon()}</button><div id="lance"></div><button id="retrouver" class="rond" aria-label="Revenir à mon niveau" hidden>${medaille('rat')}</button></div>`;
    toile = $('vue'); { const c = toile.clientWidth + 'x' + toile.clientHeight; if (!carte || carte.cle !== c) carte = Object.assign(PT.grandeCarte(toile.clientWidth, toile.clientHeight), { cle: c, pays: {} }); } couches = {}; $('sol').style.height = carte.h + 'px'; Z.style.setProperty('--n', carte.pion.toFixed(1) + 'px');
    moiG = ici === undefined ? ouSuisJe() : deplie * NIVEAUX + ici;
    const chez = (moiG / NIVEAUX | 0) === deplie ? moiG : deplie * NIVEAUX + etapeDe(deplie); toile.scrollTop = hauteurDe(chez); regard = 0; toile.onscroll = () => { if (!regard) regard = requestAnimationFrame(regarder); }; placerHeros(moiG); regarder(true);
  }
  const hauteurDe = g => Math.max(0, carte.au(g)[1] - toile.clientHeight * .56), monter = g => toile.scrollTo({ top: hauteurDe(g), behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  /* ce qui est visible est dessiné, ce qui est loin est retiré ; le titre et le bouton suivent le monde qu'on regarde */
  function regarder(force) {
    regard = 0; if (!toile || !toile.isConnected) return; const a = toile.scrollTop, h = toile.clientHeight, milieu = a + h * .52; let m = deplie, faits1 = 0;
    for (const M of carte.mondes) { const vu = M.bas + 60 > a && M.haut - 60 < a + h, pres = M.bas + 60 > a - h * 1.1 && M.haut - 60 < a + h * 2.1; if (pres && !couches[M.w]) { if (vu || !faits1++) peindre(M.w); else setTimeout(regarder, 60); } else if (!pres && couches[M.w] && (M.bas < a - h * 2.5 || M.haut > a + h * 3.5)) { couches[M.w].forEach(e => e.remove()); delete couches[M.w]; delete carte.pays[M.w]; } if (milieu <= M.bas && milieu > M.haut) m = M.w; }
    const y = carte.au(moiG)[1]; $('retrouver').hidden = y > a + 70 && y < a + h - 100; if (m !== deplie || force === true) { deplie = m; entete(); }
  }
  /* un texte d'une ligne rétrécit juste ce qu'il faut pour tenir dans sa place */
  const serrer = e => { e.style.fontSize = ''; const r = document.createRange(); r.selectNodeContents(e); for (let i = 0; i < 4; i++) { const k = e.getBoundingClientRect().width / r.getBoundingClientRect().width; if (!(k < 1)) return; e.style.fontSize = Math.floor(parseFloat(getComputedStyle(e).fontSize) * k * 10) / 10 + 'px'; } };
  function entete() {
    const m = deplie, v = PT.UNIVERS[m], n = faits(m), la = etapeDe(m), Z = $('niveaux'), q = reprise(), [av, ap] = Z.querySelectorAll('.saute'); univers(m, true); animer(m);
    const t = Z.querySelector('h2'); t.textContent = v.titre; serrer(t); const e = Z.querySelector('.trajet small'), ou = n < NIVEAUX ? `${n} sur ${NIVEAUX}` : cristaux(m) < NIVEAUX ? `cristal ${cristaux(m)} sur ${NIVEAUX}` : 'tout en cristal'; e.textContent = `${rang(m)}, ${ou}`; if (e.scrollWidth > e.clientWidth) e.textContent = ou[0].toUpperCase() + ou.slice(1); av.dataset.monde = m - 1; ap.dataset.monde = m + 1; av.disabled = !m; ap.disabled = m === MONDES - 1;
    $('lance').innerHTML = mondeOuvert(m) ? `<button id="bAller" class="or"><b>${q.coups.length && q.mode === 'saga' && q.sm === m ? 'Reprendre' : 'Jouer'} le niveau ${numero(m, la)}${durete(m, la) ? PT.crane(durete(m, la)) : ''}</b><span>${annonce(m, la)}</span></button>` : `<p id="ferme">${m === GRANDS ? PT.astre(4) : cadenas}<span>${m === GRANDS ? `Il faut les douze mondes tout en cristal : ${tousCristaux()} étoile${tousCristaux() > 1 ? 's' : ''} sur ${GRANDS * NIVEAUX}.` : `Gagne le talisman ${duBete(PT.UNIVERS[m - 1].animal)} pour ouvrir ce monde.`}</span></p>`; for (const x of $('lance').querySelectorAll('#bAller>*')) serrer(x);
  }
  /* ce qui vole au-dessus du monde qu'on regarde : [allure, mouvement, deux couleurs, combien, taille, durée] */
  const AIRS = [['feu', 'monte', '#fff6c8', '#ffcf6a', 12, 9, 13], ['petale', 'passe', '#ffffff', '#ffe27a', 7, 9, 17], ['petale', '', '#ffd8e2', '#ff8fae', 11, 12, 12], ['eclat', 'brille', '#fffbe0', '', 14, 15, 4], ['petale', '', '#d8f08a', '#8fcb52', 7, 11, 13], ['petale', '', '#fff0f2', '#ffa8bc', 14, 12, 11], ['trait', 'passe', '#fffbe0', '', 9, 13, 5], ['feu', 'erre', '#ffffff', '#c8ff9a', 11, 13, 7], ['feu', 'erre', '#fbffc8', '#b8ff5a', 13, 14, 6], ['trait', 'passe', '#fff0c0', '', 11, 10, 4], ['rond', '', '#ffffff', '', 20, 7, 10], ['feu', 'monte', '#fff0b0', '#ff9a4a', 13, 15, 12], ['eclat', 'brille', '#ffffff', '', 14, 16, 5]];
  const animer = m => { const e = $('vie'); if (!e || e.dataset.m === String(m)) return; e.dataset.m = m; const [c, a, c1, c2, n, t, d] = AIRS[m], h = () => Math.random(); e.innerHTML = matchMedia('(prefers-reduced-motion:reduce)').matches ? '' : Array.from({ length: n }, (_, i) => `<i class="${c} ${a}" style="--x:${((i + h()) / n * 100).toFixed(1)}%;--y:${a === '' ? 0 : a === 'monte' ? (55 + h() * 40).toFixed(0) : (10 + h() * 75).toFixed(0)}%;--t:${(t * (.6 + h() * .8)).toFixed(1)}px;--d:${(d * (.75 + h() * .6)).toFixed(1)}s;--r:${(-h() * d).toFixed(1)}s;--v:${((h() - .5) * 120).toFixed(0)}px;--a:${c1};--b:${c2 || c1}"></i>`).join(''); };
  function peindre(m) {
    const M = carte.mondes[m], U1 = PT.UNIVERS[m], ouvert = mondeOuvert(m), k = suiviDe(m), boite = `viewBox="0 ${M.haut} ${carte.l} ${M.h}" style="top:${M.haut}px;height:${M.h}px" aria-hidden="true"`, el = (ou, html) => { const d = document.createElement('div'); d.className = 'pays' + (ouvert ? '' : ' clos'); d.dataset.w = m; d.style.zIndex = m; d.innerHTML = html; $(ou).append(d); return d; };
    const med = medailleDe(m), avant = m && (m === GRANDS ? ouvert : !!rec(m - 1, NIVEAUX - 1)), N = m && PT.nuages(carte, m), nue = c => `<svg viewBox="0 ${N.haut} ${carte.l} ${N.h}" style="top:${N.haut}px;height:${N.h}px" aria-hidden="true">${c}</svg>`;
    couches[m] = [el('terres', ''), el('cordons', `<svg ${boite}>${PT.cordon(carte, m, k ? Math.min(k, NIVEAUX - 1) : avant || !m ? 0 : -2)}</svg>`),
      el('etapes', (m ? `<div class="enseigne" style="top:${(M.y1 + carte.porte * .5).toFixed(1)}px">${medaille(U1.animal, ouvert ? '' : 'terne')}<small>${rang(m)}</small><b>${U1.titre}</b>${ouvert ? med ? PT.astre(med) : '' : cadenas}</div>` : `<div class="enseigne depart" style="top:${(M.y1 + carte.pion * 1.62).toFixed(1)}px">${medaille(U1.animal)}<small>Monde 1</small><b>${U1.titre}</b>${med ? PT.astre(med) : ''}</div>`) + (ouvert ? PT.ronde.malleCarte(m, M, carte) : '') + M.etapes.map(([x, y], i) => {
        const o = ouvert && niveauOuvert(m, i), r = rec(m, i), fin = i === NIVEAUX - 1, neuf = U1.neuf[i + 1], la = i === etapeDe(m) && ouvert;
        return `<button data-i="${i}" data-m="${m}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px" ${o ? '' : 'disabled'} class="pas ${couleur(m, i)}${r ? ' fait' : ''}${fin ? ' sommet' : ''}${la ? ' attend' : ''}" aria-label="Niveau ${numero(m, i)}${fin ? `, le talisman ${duBete(U1.animal)}` : ''}${['', ', dur', ', extrême'][durete(m, i)]}${neuf ? ', nouveauté : ' + regleDe(neuf)[1].toLowerCase() : ''}${couleur(m, i) === 'memo' ? ', modèle à retenir' : ''}${r ? `, ${etoile(etoileDe(m, i))}${r[0] === null ? '' : `, ${r[0]} coups`}` : o ? '' : ', verrouillé'}">${fin ? pionCase(U1.animal, 'dur') + `<i class="numero">${numero(m, i)}</i>` : `<span>${numero(m, i)}</span>`}${r ? PT.astre(etoileDe(m, i)) : ''}${durete(m, i) ? PT.crane(durete(m, i)) : ''}${neuf && !r ? '<i class="neuf">Nouveauté</i>' : ''}</button>`;
      }).join('')), ...(m ? [el('brumes', nue(N.fond)), el('nuees', nue(`<g class="banc" style="--d:${N.ecart.toFixed(0)}px">${N.gauche}</g><g class="banc" style="--d:-${N.ecart.toFixed(0)}px">${N.droite}</g>`))] : [])]; if ((moiG / NIVEAUX | 0) === m) marquer(); couches[m][0].append(...paysage(m));
  }
  /* le paysage d'un monde : dessiné une seule fois, puis gardé en image, pour que la carte défile sans effort même sur un petit téléphone. Ce qui bouge est posé dessus. */
  function paysage(m) {
    const ouvert = mondeOuvert(m); if (carte.pays[m] && carte.pays[m].ouvert === ouvert) return carte.pays[m]; const M = carte.mondes[m], { svg, vit, teinte } = PT.paysage(carte, m), T = document.createElement('canvas'), sol = document.createElement('i'), pose = `top:${M.haut}px;height:${M.h}px`, k = Math.min(Math.max(1, devicePixelRatio || 1), 2, Math.sqrt(9e6 / (carte.l * M.h))), l = Math.round(carte.l * k), h = Math.round(M.h * k), I = new Image();
    T.width = l; T.height = h; T.className = 'peinture'; T.style.cssText = pose; sol.className = 'peinture pret'; sol.style.cssText = `${pose};background:${ouvert ? '' : 'linear-gradient(rgb(12 14 46/.46) 0 0),'}${teinte}`; const pret = () => { try { const x = T.getContext('2d'); x.drawImage(I, 0, 0, l, h); if (!ouvert) { x.fillStyle = 'rgb(12 14 46/.46)'; x.fillRect(0, 0, l, h); } T.classList.add('pret'); } catch { I.className = 'peinture pret'; I.style.cssText = pose; T.replaceWith(I); } setTimeout(() => URL.revokeObjectURL(I.src), 4000); };
    I.src = PT.image(svg, l, h, `0 ${M.haut} ${carte.l} ${M.h}`); I.decode().then(pret, pret);
    const e = document.createElement('div'); e.innerHTML = vit.map(v => `<svg class="vit ${v.genre}" viewBox="-50 -50 100 100" style="left:${(v.x - v.t / 2).toFixed(1)}px;top:${(v.y - v.t / 2).toFixed(1)}px;width:${v.t.toFixed(1)}px;height:${v.t.toFixed(1)}px" aria-hidden="true">${v.dessin}</svg>`).join(''); return carte.pays[m] = Object.assign([sol, T, ...e.children], { ouvert });
  }
  const marquer = () => { for (const b of $('etapes').querySelectorAll('.pas')) b.classList.toggle('la', +b.dataset.m * NIVEAUX + +b.dataset.i === moiG); };
  const poserHeros = g => { const [x, y] = carte.au(g); $('heros').style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; };
  /* le jeton du joueur : son animal, sur un fond de la couleur de la case où il se tient */
  const placerHeros = g => {
    const e = $('heros'), m = g / NIVEAUX | 0, i = g % NIVEAUX, a = PT.UNIVERS[m].animal, c = couleur(m, i); if (!e) return; moiG = g;
    if (e.dataset.a !== a + c) { e.dataset.a = a + c; e.innerHTML = pionCase(a, c) + '<i></i><em></em>'; $('retrouver').innerHTML = pionCase(a, c); }
    poserHeros(g); e.querySelector('i').textContent = numero(m, i); e.querySelector('em').innerHTML = (rec(m, i) ? PT.astre(etoileDe(m, i)) : '') + (durete(m, i) ? PT.crane(durete(m, i)) : ''); marquer();
  };
  /* le monde suivant s'ouvre : ses nuages, encore fermés, s'écartent devant le jeton */
  function ecarter(m) {
    if (!couches[m]) peindre(m); const n = $('nuees').querySelector(`[data-w="${m}"]`); if (!n) return; const B = [...n.querySelectorAll('.banc')];
    B.forEach(b => b.style.transition = 'none'); n.classList.add('clos'); n.getBoundingClientRect(); setTimeout(() => { B.forEach(b => b.style.transition = ''); n.classList.remove('clos'); bruit(196, .9, .05); bruit(294, .9, .05, .25); }, 380);
  }
  /* le jeton du joueur avance le long du cordon jusqu'au niveau suivant. Rien ne se lance : c'est au joueur de toucher Jouer. */
  function marcher(a, b, puis = () => { }) {
    const e = $('heros'), moi = ++marche; clearTimeout(veille); if (!e) return puis(); placerHeros(a); const long = b % NIVEAUX ? 760 : 2100, fin = () => { if (moi !== marche || ecran !== 'accueil' || page !== 'niveaux') return; placerHeros(b); bruit(587, .2, .09); bruit(880, .3, .07, .1); setTimeout(() => { if (moi === marche && ecran === 'accueil' && page === 'niveaux' && !document.querySelector('dialog[open]')) puis(); }, 520); };
    monter(b); if (a < b && !(b % NIVEAUX)) ecarter(b / NIVEAUX); if (!matchMedia('(prefers-reduced-motion:reduce)').matches) { poserHeros(b); e.animate(carte.entre(a, b).filter((_, i, T) => i % 2 === 0 || i === T.length - 1).map(([x, y]) => ({ transform: `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)` })), { duration: long, delay: 260, easing: 'cubic-bezier(.4,0,.3,1)', fill: 'backwards' }); } setTimeout(fin, long + 260);
  }
  /* ---------- Jade : elle raconte chaque nouveauté une seule fois (etat.vus, clés « g:… » et « m:… »), sur la carte ou en touchant un niveau, jamais pendant une partie ---------- */
  const FORMES = '<path class="tourne" d="M-40 -20L-24 -9L-30 10H-50L-56 -9ZM-10 -17H10L20 0L10 17H-10L-20 0ZM30 16V-4L43 -20L56 -4V16Z"/>', apercu = o => { const r = regleDe(o); return { dessin: vue(r[3]), titre: r[1] }; };
  /* les modes qui s'ouvrent en route : à partir de quelle case, et s'ils sont vraiment ouverts */
  const MODES = [['jour', 'Défi du jour', NIVEAUX, () => defiOuvert(), 'defi'], ['versus', 'Versus', 2 * NIVEAUX, () => versusOuvert(), 'versus'], ['infini', 'Mode infini', (GRANDS + 1) * NIVEAUX, () => infiniOuvert(), 'infini']], dessinMode = k => `<svg class="bonus" viewBox="0 0 40 40" aria-hidden="true">${(k === 'versus' ? $('bVersus') : document.querySelector(`#modes [data-mode=${k}]`)).querySelector('svg').innerHTML}</svg>`;
  const seuils = () => [...Object.entries(PT.BONUS).map(([b, B]) => ({ g: B.des - 1, cle: 'g:b:' + b, titre: B.nom, dit: 'Nouveau bonus', dessin: B.dessin, texte: PT.MOTS.bonus, ouvert: () => bonusOuvert(b) })), ...MODES.map(([k, titre, g, ouvert, mot]) => ({ g, cle: 'g:' + mot, titre, dit: 'Nouveau mode', dessin: dessinMode(k), texte: PT.MOTS[mot], ouvert })), { g: PT.ronde.DES, cle: 'g:ronde', titre: 'La ronde des douze', dit: 'Chaque jour', dessin: PT.ronde.dessin(), texte: PT.MOTS.ronde, ouvert: () => PT.ronde.ouverte() }, { g: 12, cle: 'g:malle', titre: 'Le coffre du monde', dit: 'Dix étoiles d\'or', dessin: PT.ronde.dessinMalle(), texte: PT.MOTS.malle, ouvert: () => true }];
  /* ce qu'elle a à dire à un joueur arrivé à la case g ; seul : rien que sur ce niveau-là */
  function nouvelles(g, seul) {
    const m = Math.min(GRANDS, g / NIVEAUX | 0), i = g % NIVEAUX, U1 = PT.UNIVERS[m], n = U1.neuf[i + 1], M = PT.MOTS, l = [], dire = (cle, texte, ...liste) => { if (!etat.vus.includes(cle)) l.push({ cle, texte, liste }); };
    if (!seul) {
      if (infiniOuvert() && rec(GRANDS, NIVEAUX - 1)) dire('g:infini', M.infini, { ...seuils().find(x => x.cle === 'g:infini') });
      if (m) dire('m:' + m, M.mondes[m], ...(m === GRANDS ? [] : Object.entries(U1.neuf).map(([k, o]) => ({ ...apercu(o), dit: 'Niveau ' + numero(m, k - 1) }))));
      if (m === GRANDS && PT.enquete.resolue()) dire('g:radeau', M.radeau, { dessin: medaille('chimere'), titre: 'La chimère', dit: 'Le mystère du radeau' });
      for (const x of seuils()) if (x.cle !== 'g:infini' && g >= x.g && x.ouvert()) dire(x.cle, x.texte, x);
    }
    if (m === 0 && i === 19) dire('g:formes', M.formes, { dessin: vue(FORMES), titre: 'D\'autres formes', dit: 'Niveaux 20 à 24' });
    if (n) dire('g:' + n, M.objets[n], { ...apercu(n), dit: 'Nouveauté' });
    if (PT.memoireSaga(m, i)) dire('g:memo', M.memo, { ...apercu('memoire'), dit: 'Niveau ' + numero(m, i) });
    if (PT.retourSaga(m, i)) dire('g:retour', M.retour, { dessin: vue(PYRAMIDE), titre: 'Retour aux bases', dit: 'Niveau ' + numero(m, i) });
    else if (durete(m, i) && !n) dire('g:crane', M.crane, { dessin: PT.crane(1), titre: 'Niveau difficile', dit: 'Niveau ' + numero(m, i) });
    return l;
  }
  function raconter(l, puis) { if (!l.length) return puis && puis(); const neufs = l.map(p => p.cle).filter(c => c && !etat.vus.includes(c)); if (neufs.length) { etat.vus.push(...neufs); garder(); } signaler(); bruit(494, .25, .06); bruit(740, .35, .05, .1); PT.guide.dire(l, puis); }
  /* la première rencontre : à quelqu'un qui a déjà bien avancé, elle ne raconte pas tout ce qui est passé */
  function aDire() {
    const g = ouSuisJe(); if (etat.vus.includes('g:bonjour')) return nouvelles(g).slice(0, 4); const vieux = Object.keys(etat.records).length > 0, mots = PT.MOTS[vieux ? 'retrouve' : 'bonjour'].map((texte, i) => ({ texte, cle: i ? '' : 'g:bonjour' })); if (!vieux) return mots;
    const passe = [...seuils().filter(x => x.g < g).map(x => x.cle), ...RANGS.slice(1, GRANDS + 1).filter(m => m * NIVEAUX < g).map(m => 'm:' + m)].filter(c => !etat.vus.includes(c)); mots[0].passe = passe; return [...mots, ...nouvelles(g).filter(p => !passe.includes(p.cle)).slice(0, 2)];
  }
  const parler = () => { if (!etat.guide || ecran !== 'accueil' || page !== 'niveaux' || document.querySelector('dialog[open]') || Math.min(GRANDS, ouSuisJe() / NIVEAUX | 0) !== deplie) return; const l = aDire(); if (l[0] && l[0].passe) etat.vus.push(...l[0].passe); raconter(l); };
  let veille = 0;
  /* une pastille sur son portrait : elle a quelque chose à dire, et les conseils automatiques sont coupés */
  const signaler = () => { const neuf = !etat.guide && aDire().length > 0; document.querySelectorAll('[data-jade]').forEach(b => b.classList.toggle('neuf', neuf)); };
  /* ce qui s'ouvre dans la saga, dans l'ordre des cases */
  const jalons = () => [...PT.UNIVERS.flatMap((v, m) => [...(m ? [{ g: m * NIVEAUX, dessin: medaille(v.animal), titre: v.titre, genre: m === GRANDS ? 'Tous les mondes en cristal' : 'Nouveau monde' }] : []), ...Object.entries(v.neuf).map(([k, o]) => ({ g: m * NIVEAUX + +k - 1, ...apercu(o), genre: 'Nouveauté' }))]), { g: 19, dessin: vue(FORMES), titre: 'D\'autres formes', genre: 'Nouveauté' }, ...seuils().map(x => ({ g: x.g, titre: x.titre, dessin: x.dessin, genre: x.cle === 'g:infini' ? 'Après le paradis' : x.dit.replace('Nouveau b', 'B').replace('Nouveau m', 'M') }))].sort((a, b) => a.g - b.g);
  /* on touche son portrait : ce qui est nouveau d'abord, puis ce qu'il y a à débloquer, et ce qui l'est déjà */
  function bavarder() {
    let k = 0; while (k < GRANDS * NIVEAUX && rec(k / NIVEAUX | 0, k % NIVEAUX)) k++; const la = Math.max(k - (k === GRANDS * NIVEAUX && !paradis() ? 1 : 0), ouSuisJe()), J = jalons(), dit = x => ({ dessin: x.dessin, titre: x.titre, dit: x.genre + (x.g < GRANDS * NIVEAUX ? `, niveau ${x.g + 1}` : '') }), reste = J.filter(x => x.g > la), acquis = J.filter(x => x.g <= la).reverse(), l = aDire(); if (l[0] && l[0].passe) etat.vus.push(...l[0].passe);
    const loin = reste.length ? reste[0].g - la : 0; if (reste.length) l.push({ texte: reste[0].g === GRANDS * NIVEAUX ? `Il ne reste que le paradis. Il s'ouvre quand les douze mondes sont tout en cristal : tu as ${tousCristaux()} étoile${tousCristaux() > 1 ? 's' : ''} sur ${GRANDS * NIVEAUX}.` : reste[0].g > GRANDS * NIVEAUX ? 'Finis le paradis, et il ne restera plus rien à ouvrir.' : `${loin === 1 ? 'La prochaine surprise est au niveau suivant.' : `Prochaine surprise dans ${loin} niveaux.`} Voici ce que tu vas débloquer.`, liste: reste.slice(0, 4).map(dit) }); else l.push({ texte: 'Tu as tout débloqué. Il n\'y a plus de secret pour toi !' });
    if (acquis.length) l.push({ texte: `Et voici ce que tu as débloqué ${acquis.length > 4 ? 'en dernier' : 'jusqu\'ici'}.`, liste: acquis.slice(0, 4).map(dit) }); raconter(l);
  }

  let vignettes = null;
  function accueil(ici) {
    const q = reprise();
    for (const p of ['menu', 'mondes', 'niveaux']) $(p).hidden = p !== page; univers(page === 'niveaux' ? deplie : Math.min(GRANDS, ouSuisJe() / NIVEAUX | 0), page === 'niveaux', page !== 'niveaux');
    if (page === 'niveaux') return dessinerCarte(ici);
    /* le menu */
    PT.ronde.majBouton();
    $('continuer').querySelector('span').textContent = { epreuve: `Épreuve infinie ${q.sn}`, jour: 'Défi du jour', code: 'Niveau reçu' }[q.mode] || (q.sm === GRANDS ? 'Le paradis, niveau ' : 'Niveau ') + numero(q.sm, q.si);
    const texte = (mode, t, ferme) => { const b = document.querySelector(`#modes [data-mode=${mode}]`); b.lastElementChild.textContent = t; b.disabled = !!ferme; };
    const gagnes = MERITES.filter(m => rec(m, NIVEAUX - 1)).length; texte('mondes', paradis() ? `Paradis\u00a0: ${faits(GRANDS)} sur ${NIVEAUX}` : gagnes === GRANDS ? `Cristal, ${tousCristaux()} sur ${GRANDS * NIVEAUX}` : gagnes ? `${gagnes} talisman${gagnes > 1 ? 's' : ''} sur ${GRANDS}` : `${faits(0)} niveau${faits(0) > 1 ? 'x' : ''} sur ${GRANDS * NIVEAUX}`); texte('infini', infiniOuvert() ? `Épreuve ${prochaine()}` : 'Après le paradis', !infiniOuvert());
    texte('atelier', premium() ? 'Crée ton niveau' : 'Premium'); $('bVersus').disabled = !versusOuvert(); $('bVersus').lastElementChild.textContent = versusOuvert() ? 'Classé, entre amis' : 'Au monde\u00a03';
    const j = etat.records['jour-' + aujourdhui()]; texte('jour', !defiOuvert() ? 'Après le monde\u00a01' : !j ? 'Chaque jour' : j[1] === null ? 'Réussi' : `${j[0]} coups, ${duree(j[1])}`, !defiOuvert());
    /* tous les mondes */
    if (page !== 'mondes') return; vignettes = vignettes || PT.UNIVERS.map((_, m) => { const l = m === GRANDS ? 720 : 300, h = m === GRANDS ? 190 : 250; return `<img class="vue" src="${PT.image(PT.fresque(m, l, h, true), l, h)}" alt="">`; });
    $('lesMondes').innerHTML = PT.UNIVERS.map((M, m) => { const o = mondeOuvert(m), n = faits(m), t = !!rec(m, NIVEAUX - 1), c = cristaux(m), med = medailleDe(m); return `<button data-monde="${m}" class="${m === GRANDS ? 'treize ' : ''}${o ? '' : 'ferme'}${q.mode === 'saga' && q.sm === m ? ' ici' : ''}" aria-label="Monde ${m + 1}, ${M.titre} : ${M.dit}. ${o ? `${n} niveaux sur ${NIVEAUX}${t ? ', talisman gagné' : ''}${med ? `, monde ${deNom(med).replace(/^de |^d'/, 'en ')}, ${c} étoiles de cristal` : ''}` : 'Verrouillé'}">${vignettes[m]}<span class="rang">${m + 1}</span>${medaille(M.animal, t ? 'gagne' : 'terne')}<b>${M.titre}</b><small>${!o ? m === GRANDS ? `${PT.astre(4)}${tousCristaux()} sur ${GRANDS * NIVEAUX}` : cadenas : n < NIVEAUX ? `${n} sur ${NIVEAUX}` : `${PT.astre(4)}${c} sur ${NIVEAUX}`}</small>${med ? `<i class="med">${PT.astre(med)}</i>` : ''}</button>`; }).join('');
  }
  /* les jetons de l'accueil : ils glissent, et chacun mène à son monde */
  const manege = PT.manege($('embleme'), { ouvert: m => mondeOuvert(m), bruit, aller: m => feuilleter(m), appris: oui => { if (oui && !etat.tourne) { etat.tourne = true; garder(); } return etat.tourne; } });

  function aller(e, p, ici) {
    if (e === 'accueil') page = p || (ecran === 'accueil' ? page : 'menu'); oublier();
    ecran = e; for (const x of ['accueil', 'partie', 'atelier']) $(x).hidden = x !== e; PT.poserMusique(e === 'partie');
    if (e === 'accueil') { calcul++; const q = reprise(); if (page === 'menu' && q.mode === 'saga') deplie = q.sm; accueil(ici); if (page === 'menu') manege.base(); tenir(); }
    scrollTo(0, 0); clearTimeout(veille); if (e === 'accueil') { signaler(); if (page === 'niveaux') veille = setTimeout(parler, 450); }
  }
  /* l'accueil ne défile jamais : si la fenêtre est vraiment trop petite, il rétrécit */
  function tenir() { const a = $(page); a.style.zoom = ''; if (page === 'niveaux') return; for (let z = 1, k = 0; k < 8 && z > .45 && (a.scrollHeight > a.clientHeight + 2 || a.scrollWidth > a.clientWidth + 2); k++) a.style.zoom = z *= .92; }
  let large = innerWidth, haute = innerHeight; addEventListener('resize', () => { if (ecran === 'partie') return univers(contree()); if (ecran !== 'accueil') return; if (page === 'niveaux' && Math.abs(innerWidth - large) + Math.abs(innerHeight - haute) < 3) return; large = innerWidth; haute = innerHeight; if (page === 'niveaux') accueil(); tenir(); });

  /* ---------- dessin de la partie ---------- */
  const TEL = PT.TEL;                              // l'affichage du téléphone est à part ; celui de l'ordinateur et de la tablette ne change pas
  let trace = null, lieux = {}, tourne3 = null, tournes = [], angles = {};      // où est chaque case à l'écran ; rotation du plateau en 3D ; le modèle vu de chaque côté ; angle de chaque rouage
  const lieu = k => { const [x, y, s] = lieux[k]; return `translate(${x}px,${y}px)` + (s === 1 ? '' : ` scale(${s})`); };
  const voile = '<circle class="voile" r="' + (R + 1) + '"/>';
  const secret = () => niv.memoire || niv.miroir, montre1 = () => { const b = niv.but, m = niv.reflet; return niv.miroir && m ? Object.fromEntries(Object.keys(b).map(k => [m[k], b[k]])) : b; };      // secret : le plateau ne montre pas la solution ; montre1 : le modèle tel qu'on le montre, à l'envers quand il est vu dans un miroir
  const habit = k => PT.dessinerCase(niv.plateau, k, secret() ? undefined : niv.but[k]) + (niv.plateau.volume ? voile : '') + '<path class="nono" d="M-11 -11L11 11M11 -11L-11 11"/>' + `<circle class="appel" r="${R}"/>`, copies = () => laisse() + Object.entries(montre1()).map(([k, p]) => `<g class="copie" data-s="${k}" style="transform:${lieu(k)}">${PT.jeton(p)}${PT.compagnon(niv.plateau.cordon, p) ? PT.attache : ''}</g>`).join('');
  /* le cordon du modèle : il relie les deux animaux là où ils doivent finir, d'un bord à l'autre, sans passer sur leurs têtes */
  const laisse = () => {
    const M = montre1(), k = (niv.plateau.cordon || []).map(p => Object.keys(M).find(c => M[c] === p)); if (k.length < 2 || !k.every(Boolean)) return '';
    const [[x, y, s = 1], [u, v, t = 1]] = k.map(c => lieux[c]), L = Math.hypot(u - x, v - y) || 1, i = (u - x) / L, j = (v - y) / L, r = R + 1; return `<g class="laisse">${PT.cordonDe([x + i * r * s, y + j * r * s], [u - i * r * t, v - j * r * t])}</g>`;
  };
  function dessiner() {
    const svg = $('plateau'), portes = aLien(niv, 'portail'), marge = R + (niv.plateau.gardien ? 21 : niv.plateau.plaque ? 20 : portes || niv.plateau.enclos ? 17 : R > 30 ? 10 : 9); trace = niv; taille = [svg.clientWidth, svg.clientHeight]; forme = forme || niv.plateau;
    niv.plateau = taille[0] > 50 && taille[1] > 50 ? PT.ajuster(forme, ...taille, marge) : forme;
    const pl = niv.plateau, b = PT.boite(pl, marge), ordre = pl.file ? pl.file.concat(Object.values(niv.depart)).map(p => [ou(p) || '+', p]) : Object.keys(jeu.pos).filter(k => jeu.pos[k]).map(k => [k, jeu.pos[k]]); lieux = PT.lieux(pl, tourne3 || undefined); if (pl.file) lieux['+'] = PT.dehors(pl, lieux);      // la case « + » : dehors
    svg.setAttribute('viewBox', b.join(' ')); svg.classList.remove('fini'); svg.classList.toggle('volume', !!pl.volume);
    const { fond, dessus } = PT.dessinerTraits(pl, lieux), place = k => `style="transform:${lieu(k)}"`;
    svg.innerHTML = PT.rosace(b) + PT.dessinerRoues(pl, lieux) + fond + (pl.file ? PT.portique(pl, lieux[pl.porte]) : '')
      + Object.keys(pl.ronds).map(k => `<g class="case" data-r="${k}" ${place(k)}>${habit(k)}</g>`).join('')
      + copies()
      + (PT.pouvoir(pl, 'tigre') ? '<g id="pas"></g>' : '') + '<g id="visee"></g>' + (pl.cordon ? `<g id="cordon">${PT.cordonDe(...pl.cordon.map(p => lieux[ou(p)]))}</g>` : '') + ordre.map(([k, p], i) => { return `<g class="pion${Object.values(niv.but).some(x => x === p || x === PT.dos(pl, p)) ? '' : ' passant'}" data-p="${p}" tabindex="0" role="button" style="--i:${i};transform:${lieu(k)}"><g class="corps"><circle class="ombre" cx="1" cy="4" r="${R}"/>${pl.faces && pl.faces.includes(p) ? PT.deuxFaces(pl.faces, p === pl.faces[1]) : niv.passage && PT.estAnimal(p) && !Object.values(niv.but).includes(p) ? PT.caillou(p) : PT.jeton(p)}${niv.passage && !PT.estAnimal(p) ? `<circle class="grise" r="${R * .94}"/>` : ''}${PT.compagnon(pl.cordon, p) ? PT.attache : PT.compagnon(pl.jumeaux, p) ? PT.jumeau : ''}${p === 'blanc' ? '<text class="reste" y="9.500"></text>' : ''}${PT.pouvoir(pl, p) ? PT.marque(p) : ''}${PT.clan(pl, p)}${pl.volume ? voile : ''}${p === pl.porteur ? PT.porteCle : pl.posee && PT.estAnimal(p) ? `<g class="a-prendre">${PT.porteCle}</g>` : ''}<circle class="tour" r="${R + 4}"/>${coche}<g class="attendu"></g></g></g>`; }).join('')
      + dessus + (pl.posee ? `<g data-lieu="${pl.posee}" transform="${PT.surCase(lieux, pl.posee)}">${PT.cleTerre}</g>` : '') + (pl.cle && !pl.porteur ? `<g data-lieu="${pl.cle}" transform="${PT.surCase(lieux, pl.cle)}">${PT.insigneDe(pl)}</g>` : '') + '<g id="arrivee"></g>'; svg.classList.toggle('garde', !!pl.gardien);
    for (const g of svg.querySelectorAll('.rouage')) g.querySelector('.dent').style.transform = `rotate(${angles[g.dataset.g] || 0}deg)`;
    miniature(); profondeur();
  }
  function miniature() {
    const m = $('mini'), l = m.clientWidth, h = m.clientHeight; const grand = TEL || document.documentElement.classList.contains('tab'); if (grand && (l < 20 || h < 20)) return;
    const [boite, dessin] = niv.memoire ? ['0 0 100 100', '<path class="oeil" d="M14 40Q50 2 86 40Q50 78 14 40Z"/><circle class="oeil" cx="50" cy="40" r="11"/><text x="50" y="92" text-anchor="middle">Revoir</text>'] : grand ? PT.modeleGros(niv.plateau, montre1(), l, h, lieux) : PT.miniature(niv.plateau, montre1(), lieux);
    m.setAttribute('viewBox', boite); m.innerHTML = dessin; $('cible').dataset.genre = $('partie').dataset.genre = genre(); comparer();
  }
  /* dans le modèle, ce qui est déjà bien placé s'efface : il ne reste à regarder que ce qui manque */
  const genre = () => niv.memoire ? '' : niv.miroir ? 'Miroir' : niv.but2 ? `Modèle ${etape + 1} sur 2` : niv.passage ? 'Le passage' : jeu.photo ? 'La photo' : '';      // la petite étiquette posée sur le modèle
  const comparer = () => { const M = niv.miroir ? montre1() : niv.but; for (const e of $('mini').querySelectorAll('.vu')) { const p = M[e.dataset.m]; e.classList.toggle('ok', niv.but[ou(p)] === p && !jeu.photo); e.classList.toggle('vise', vise === p); } };
  /* en 3D : ce qui est loin est plus sombre et passe derrière */
  function profondeur() {
    if (!niv.plateau.volume) return;
    const svg = $('plateau'), z = k => lieux[k][3], l = [];
    for (const e of svg.querySelectorAll('.lien')) { const x = PT.lireLien(niv.plateau.liens[e.dataset.k]), m = (z(x.a) + z(x.b)) / 2; e.style.opacity = (.62 + m * .38).toFixed(2); l.push([Math.min(z(x.a), z(x.b)) - .01, e]); }   // un trait passe toujours sous les jetons de ses deux bouts
    for (const [sel, plus] of [['.case', 0], ['.copie', .01], ['.pion', .02]]) for (const e of svg.querySelectorAll(sel)) { const k = e.dataset.r || e.dataset.s || ou(e.dataset.p), v = e.querySelector('.voile'); if (v) v.style.opacity = Math.max(0, (.25 - z(k)) * .42).toFixed(2); l.push([z(k) + plus, e]); }
    if (niv.plateau.cordon) l.push([Math.min(...niv.plateau.cordon.map(p => z(ou(p)))) - .003, $('cordon')]);
    for (const e of svg.querySelectorAll('[data-pose]')) { const x = PT.lireLien(niv.plateau.liens[e.dataset.pose]); l.push([Math.min(z(x.a), z(x.b)) - .005, e]); } for (const e of svg.querySelectorAll('[data-lieu]')) l.push([z(e.dataset.lieu) + .03, e]);
    l.push([9, $('arrivee')]);
    l.sort((a, b) => a[0] - b[0]); const actuel = [...svg.children].slice(-l.length); if (l.some(([, e], i) => actuel[i] !== e)) { const f = document.activeElement; svg.append(...l.map(x => x[1])); if (f && f !== document.activeElement && svg.contains(f)) f.focus({ preventScroll: true }); }
  }
  /* En 3D, le même arrangement vu d'un autre côté est le même modèle : on suit le côté que le joueur construit. */
  function viserBut(b) {
    if (b === niv.but) return; niv.but = b; if (trace !== niv) return; const svg = $('plateau'); for (const e of svg.querySelectorAll('.case')) e.innerHTML = habit(e.dataset.r);
    svg.querySelectorAll('.copie,.laisse').forEach(e => e.remove()); const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.innerHTML = copies(); svg.append(...g.children); profondeur(); miniature();
  }
  function orienter() {
    if (tournes.length < 2) return false; const compte = b => Object.keys(b).filter(k => jeu.pos[k] === b[k]).length, n = Object.keys(niv.but).length, ici = compte(niv.but); let top = niv.but, max = ici;
    for (const b of tournes) { const c = compte(b); if (c > max) { max = c; top = b; } }
    if (top === niv.but || (max < n && (max < ici + 2 || max * 2 < n))) return false; viserBut(top); return max < n;
  }
  function pivoter(a, b) {
    if (!niv || !niv.plateau.volume) return;
    tourne3 = PT.pivoter(tourne3, a, b); lieux = PT.lieux(niv.plateau, tourne3); const svg = $('plateau');
    for (const e of svg.querySelectorAll('.case')) e.style.transform = lieu(e.dataset.r); for (const e of svg.querySelectorAll('.copie')) e.style.transform = lieu(e.dataset.s); for (const e of svg.querySelectorAll('.laisse')) e.outerHTML = laisse();
    for (const e of svg.querySelectorAll('.pion:not(.tire)')) e.style.transform = lieu(ou(e.dataset.p));
    for (const e of svg.querySelectorAll('.lien')) { const x = PT.lireLien(niv.plateau.liens[e.dataset.k]), t = `M${lieux[x.a][0]} ${lieux[x.a][1]}L${lieux[x.b][0]} ${lieux[x.b][1]}`; for (const p of e.children) p.setAttribute('d', t); }
    for (const e of svg.querySelectorAll('[data-pose]')) e.setAttribute('transform', PT.surTrait(lieux, PT.lireLien(niv.plateau.liens[e.dataset.pose]), e.dataset.droit)); for (const e of svg.querySelectorAll('[data-lieu]')) e.setAttribute('transform', PT.surCase(lieux, e.dataset.lieu));
    profondeur(); miniature(); tracer(); nouer();
  }
  /* le cordon entre deux animaux attachés : il reste tendu entre les deux jetons pendant qu'ils bougent */
  let noeud = 0, finNoeud = 0;
  function nouer(ms = 0) {
    finNoeud = Math.max(finNoeud, performance.now() + ms);
    const tendre = () => { noeud = 0; const c = $('cordon'), P = niv && niv.plateau.cordon; if (!c || !P || ecran !== 'partie') return; const [a, b] = P.map(p => { const m = new DOMMatrix(getComputedStyle(elPion(p)).transform); return `${m.m41.toFixed(1)} ${m.m42.toFixed(1)}`; }); for (const e of c.children) e.setAttribute('d', `M${a}L${b}`); if (geste || performance.now() < finNoeud) noeud = requestAnimationFrame(tendre); };
    if (!noeud) tendre();
  }
  /* un petit tour en arrivant, pour montrer que la forme est en volume */
  let tour3 = 0;
  function saluer() {
    clearInterval(tour3); if (!niv.plateau.volume || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    const svg = $('plateau'), t0 = performance.now(); let fait = 0; svg.classList.add('pivote');
    tour3 = setInterval(() => { const t = Math.min(1, (performance.now() - t0) / 1300), v = 1 - (1 - t) ** 3; pivoter((v - fait) * 2 * Math.PI, 0); fait = v; if (t === 1 || ecran !== 'partie') { clearInterval(tour3); svg.classList.remove('pivote'); } }, 16);
  }
  /* écran tourné ou fenêtre agrandie : on redessine à la bonne taille */
  new ResizeObserver(() => { const s = $('plateau'); if (ecran !== 'partie' || !niv || geste || (Math.abs(s.clientWidth - taille[0]) < 4 && Math.abs(s.clientHeight - taille[1]) < 4)) return; dessiner(); rafraichir(); if (fini()) s.classList.add('fini'); }).observe($('plateau'));
  const elPion = p => $('plateau').querySelector(`.pion[data-p="${p}"]`), elCase = k => $('plateau').querySelector(`[data-r="${k}"]`), elRoue = g => $('plateau').querySelector(`[data-g="${g}"]`), estRoue = k => !!(niv.plateau.roues && niv.plateau.roues[k]);
  const ou = p => Object.keys(jeu.pos).find(k => jeu.pos[k] === p), cases = k => PT.destinations(niv.plateau, jeu, k);

  /* ---------- sur téléphone, le bouton Modèle ouvre ou range un volet au-dessus du plateau ; il reste ouvert pendant qu'on joue ---------- */
  let volet = false;
  /* pendant la partie : le plateau sur tout l'écran, ou le modèle toujours à côté. Au départ, plein écran sur téléphone. */
  document.documentElement.classList.toggle('tel', TEL);
  /* tablette : le modèle est à droite, en grand. Un écran tactile, ou un écran debout. L'ordinateur ne change pas. */
  const poserTablette = () => document.documentElement.classList.toggle('tab', !TEL && (matchMedia('(pointer:coarse)').matches || innerHeight > innerWidth && innerWidth >= 600)); poserTablette(); addEventListener('resize', poserTablette);
  const neuves = () => etat.cases !== false;      // chaque case montre, en petit, le jeton qu'elle attend, même vide ; réglable dans les options
  const symboles = () => neuves() || (etat.symboles ?? TEL);     // les petits symboles en bas à droite des jetons mal placés : au départ, seulement sur téléphone
  const vueDe = () => etat.vue || (PT.TEL ? 'plein' : 'modele');
  function poserVue() {
    const d = document.documentElement.dataset, cache = TEL && !!(niv && niv.memoire), range = TEL && vueDe() === 'plein'; d.vue = cache || (vueDe() === 'plein' && !(range && volet)) ? 'plein' : 'modele'; d.volet = !cache && range && volet ? 'oui' : 'non';
    $('bModele').textContent = cache ? 'Revoir' : 'Modèle'; $('bModele').setAttribute('aria-pressed', d.volet === 'oui');
  }
  function changerVue() { poserVue(); if (ecran !== 'partie') return; dessiner(); rafraichir(); if (fini()) $('plateau').classList.add('fini'); }

  /* ---------- où va ce jeton ? un trait pointillé jusqu'à sa case du modèle ---------- */
  let vise = null, finVise = 0;
  function viserJeton(p, bref) { if (!etat.trait) p = null; clearTimeout(finVise); vise = p || null; tracer(); if (vise && bref) finVise = setTimeout(viserJeton, 2800); }
  function tracer() {
    comparer(); const trait = $('visee'), rond = $('arrivee'); if (!trait) return; const de = vise && !secret() && !jeu.photo && ou(vise), k = de && Object.keys(niv.but).find(x => niv.but[x] === vise); trait.innerHTML = rond.innerHTML = ''; if (!k || k === de) return;
    const [x1, y1, s1] = lieux[de], [x2, y2, s2] = lieux[k], L = Math.hypot(x2 - x1, y2 - y1), cx = (x1 + x2) / 2 - (y2 - y1) * .14, cy = (y1 + y2) / 2 + (x2 - x1) * .14, bout = (x, y, r) => { const q = r / Math.hypot(cx - x, cy - y); return `${x + (cx - x) * q} ${y + (cy - y) * q}`; };
    if (L > 2.6 * R) trait.innerHTML = ['ombre', 'fil-vise'].map(c => `<path class="${c}" d="M${bout(x1, y1, (R + 4) * s1)}Q${cx} ${cy} ${bout(x2, y2, (R + 11) * s2)}"/>`).join('');
    rond.innerHTML = `<g transform="translate(${x2} ${y2}) scale(${s2})"><circle class="ombre" r="${R + 9}"/><circle class="fil-vise" r="${R + 9}"/></g>`;
  }

  /* ---------- le modèle posé sur le plateau : les jetons laissent la place à ceux de la solution ---------- */
  let souvenir = null, revue = 0;                  // souvenir : pendant qu'on retient le modèle ; revue : fin d'un « Revoir »
  const montre = () => $('plateau').classList.contains('montre');
  function montrer(o) {
    clearTimeout(revue); revue = 0; if (souvenir) return;
    $('plateau').classList.toggle('montre', o); if (!TEL) $('bModele').setAttribute('aria-pressed', o); $('cible').classList.toggle('actif', o); dire(o && !niv.memoire ? niv.miroir ? 'Voilà le modèle, vu dans un miroir. Touche pour revenir.' : 'Voilà le modèle. Touche pour revenir à ta partie.' : '');
  }
  function revoir() {                              // modèle caché : cinq secondes, contre cinq coups
    if (revue || souvenir || fini()) return; etat.plus += PT.REVOIR; garder(); viser();
    montrer(true); dire(`Regarde bien ! (+${PT.REVOIR}\u00a0coups)`); revue = setTimeout(() => { revue = 0; montrer(false); }, 5000);
  }
  const voirModele = () => niv.memoire ? revoir() : montrer(!montre()), ouvrirVolet = () => { if (montre()) montrer(false); volet = !volet; changerVue(); };
  function retenir() {                             // au départ d'un niveau à modèle caché : le modèle, un compte à rebours, puis les jetons s'envolent à leur place de départ
    oublier(); if (!niv.memoire) return; let reste = niv.memoire; const svg = $('plateau'); $('commandes').hidden = true; $('retenir').hidden = false; $('sablier').textContent = reste; svg.classList.add('retiens'); dire('');
    const pas = () => { const pause = document.hidden || !!document.querySelector('dialog[open]'); svg.classList.toggle('montre', !pause); if (!pause && (reste -= .25) <= 0) return commencer(); $('sablier').textContent = Math.ceil(reste); souvenir = setTimeout(pas, 250); };
    souvenir = 1; pas();
  }
  function oublier() { clearTimeout(souvenir); clearTimeout(revue); souvenir = null; revue = 0; $('plateau').classList.remove('montre', 'retiens'); $('bModele').setAttribute('aria-pressed', document.documentElement.dataset.volet === 'oui'); $('cible').classList.remove('actif'); $('commandes').hidden = false; $('retenir').hidden = true; }
  function commencer() {
    const svg = $('plateau'); oublier();
    for (const g of svg.querySelectorAll('.pion')) { g.style.transition = 'none'; const k = Object.keys(niv.but).find(k => niv.but[k] === g.dataset.p); if (k) g.style.transform = lieu(k); }
    svg.getBoundingClientRect(); svg.classList.add('vole'); for (const g of svg.querySelectorAll('.pion')) g.style.transition = ''; rafraichir(); setTimeout(() => svg.classList.remove('vole'), 800); bruit(392, .2);
  }

  /* cette porte à clé, cette grille est-elle ouverte à tous en ce moment ? */
  const passable = s => s in jeu.portes ? jeu.portes[s] : s.includes('#') ? jeu.pos[niv.plateau.plaque] === niv.plateau.poseur : jeu.ouvert;
  /* le petit symbole « attendu » se met dans le coin où il ne cache ni un trait spécial, ni une autre marque */
  function coin(k, p) {
    const pl = niv.plateau, pris = [[1, -1, PT.clan(pl, p) || (pl.liens.some(s => s.includes('@') && Object.values(PT.lireLien(s)).includes(k)))], [-1, 1, PT.pouvoir(pl, p) || (pl.faces && pl.faces.includes(p))], [-1, -1, (p && (p === pl.porteur || p === jeu.porteur)) || k === pl.posee || PT.compagnon(pl.jumeaux, p) || (pl.leviers || []).includes(k) || (pl.cle === k && !pl.porteur)]].filter(c => c[2]), [x, y] = lieux[k];
    const gene = pl.volume ? [] : pl.liens.map(PT.lireLien).filter(l => !l.simple && !l.portail && (l.a === k || l.b === k)).map(l => { const [u, v] = lieux[l.a === k ? l.b : l.a], d = Math.hypot(u - x, v - y) || 1; return [(u - x) / d, (v - y) / d, l.sens]; });
    const C = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([a, b]) => [a, b, (pris.some(c => c[0] === a && c[1] === b) ? 2 : 0) + Math.max(0, ...gene.map(g => (g[0] * a + g[1] * b) / Math.SQRT2 > .8 ? 1 : g[2] && (g[0] * a + g[1] * b) / Math.SQRT2 > .45 ? .5 : 0))]); return C.reduce((m, c) => c[2] < m[2] ? c : m);
  }
  function rafraichir() {
    const pl = niv.plateau, svg = $('plateau'), utiles = new Set(); let bons = 0;
    for (const e of svg.querySelectorAll('.offert')) offrir(e, false); for (const e of svg.querySelectorAll('.interdit')) e.classList.remove('interdit');
    if (pl.file) aligner();
    for (const g of svg.querySelectorAll('.pion')) {
      if (pl.file) { const la = !!ou(g.dataset.p); g.classList.toggle('dehors', !la && g.dataset.p !== partant); if (!la) { g.style.transform = lieu(g.dataset.p === partant ? pl.porte : '+'); g.classList.remove('ok', 'choisi', 'aide', 'tire', 'non'); g.querySelector('.attendu').innerHTML = g.querySelector('.attendu').dataset.attend = ''; continue; } }
      if (!ou(g.dataset.p)) { const f = g.querySelector('.faces'); g.dataset.p = PT.dos(pl, g.dataset.p); f.classList.toggle('dos', g.dataset.p === pl.faces[1]); g.classList.remove('retourne'); g.getBoundingClientRect(); g.classList.add('retourne'); setTimeout(() => g.classList.remove('retourne'), 340); }      // le jeton à deux faces s'est retourné
      const p = g.dataset.p, k = ou(p), ok = niv.but[k] === p && !jeu.photo, d = cases(k); bons += ok;
      d.forEach(x => { if (x.echange) return; utiles.add(x.lien); for (let i = 1; i < x.via.length; i++) utiles.add(pl.liens.find(s => { const l = PT.lireLien(s); return (l.a === x.via[i - 1] && l.b === x.via[i]) || (l.b === x.via[i - 1] && l.a === x.via[i]); })); });
      g.style.transform = lieu(k); g.classList.toggle('ok', ok); { const a = symboles() && (neuves() || !ok) && !jeu.photo && !secret() && !(pl.faces && pl.faces.includes(p)) && niv.but[k] || '', b = g.querySelector('.attendu'); if (a) { const [u, v] = coin(k, p); b.setAttribute('transform', `translate(${u * R * .7} ${v * R * .7})`); } const c = a && (neuves() ? 'n' : '') + a + (ok ? '+' : ''); if (b.dataset.attend !== c) { b.dataset.attend = c; b.innerHTML = a && (neuves() ? PT.sigle(a, ok) : `<circle r="${R * .54}"/>${PT.jeton(a, 0, 0, R * .47)}`); } g.classList.toggle('sigle', !!a && neuves()); } g.classList.remove('choisi', 'aide', 'tire', 'non', 'fache', 'suit');
      g.classList.toggle('use', (p === 'echange' && !jeu.echange) || (p === 'dragon' && !jeu.vol && PT.pouvoir(pl, p)));
      if (p === 'blanc') g.querySelector('.reste').textContent = jeu.blanc;
      g.setAttribute('aria-label', PT.NOMS[p] + (PT.dos(pl, p) !== p ? `, ${PT.NOMS[PT.dos(pl, p)].toLowerCase()} de l'autre côté` : '') + (PT.compagnon(pl.cordon, p) ? `, attaché à ${PT.NOMS[PT.compagnon(pl.cordon, p)].toLowerCase()}` : PT.compagnon(pl.jumeaux, p) ? `, jumeau de ${PT.NOMS[PT.compagnon(pl.jumeaux, p)].toLowerCase()}` : '') + (p === 'blanc' ? `, ${jeu.blanc} déplacements restants` : '') + (ok ? ', bien placé' : '') + (d.length ? ', peut bouger' : ', bloqué'));
    }
    for (const e of svg.querySelectorAll('.lien,.portail')) {
      const s = pl.liens[e.dataset.k]; e.classList.toggle('libre', utiles.has(s)); e.classList.toggle('coupe', jeu.ponts[s] === 0); e.classList.toggle('ouvert', passable(s));
      if (s in jeu.ponts) for (const q of e.querySelectorAll('.planche')) q.classList.toggle('tombe', +q.dataset.i >= jeu.ponts[s]);
    }
    for (const e of svg.querySelectorAll('.rouage')) e.classList.remove('aide');
    for (const e of svg.querySelectorAll('.battants')) { const o = PT.passe(PT.lireLien(pl.liens[e.dataset.d]), jeu); e.classList.toggle('ferme', !o); svg.querySelector(`[data-k="${e.dataset.d}"]`).classList.toggle('clos', !o); }
    for (const e of svg.querySelectorAll('.lien.astral,.lien.enliane')) { const o = PT.passe(PT.lireLien(pl.liens[e.dataset.k]), jeu); e.classList.toggle('clos', !o); svg.querySelector(`.signal[data-pose="${e.dataset.k}"],.liane[data-pose="${e.dataset.k}"]`).classList.toggle('clos', !o); }
    svg.classList.toggle('nuit', !!jeu.cycle);
    for (const e of svg.querySelectorAll('.levier')) e.classList.toggle('bascule', !!jeu.bascule);
    for (const e of svg.querySelectorAll('.huis')) e.classList.toggle('ouvert', passable(pl.liens[e.dataset.h])); if (pl.plaque) elCase(pl.plaque).classList.toggle('pressee', jeu.pos[pl.plaque] === pl.poseur);
    for (const e of svg.querySelectorAll('.serrure')) e.classList.toggle('ouvert', jeu.ouvert); { const c = svg.querySelector('.garde-cle'); if (c) c.classList.toggle('tenue', jeu.ouvert); }
    if (pl.posee) { const t = svg.querySelector('.cle-terre'); t.classList.toggle('prise', !!jeu.porteur); t.classList.toggle('dessous', !!jeu.pos[pl.posee]); for (const e of svg.querySelectorAll('.pion')) e.classList.toggle('tient', e.dataset.p === jeu.porteur); }
    for (const e of svg.querySelectorAll('.case .voulu')) { const k = e.closest('.case').dataset.r, [u, v] = coin(k); e.parentNode.classList.toggle('occupe', !!jeu.pos[k]); if (neuves()) e.setAttribute('transform', `translate(${u * R * .7} ${v * R * .7})`); }
    for (const k of pl.rds) elCase(k).classList.toggle('ferme', !!jeu.ferme[k]);
    { const t = $('pas'), q = t && Object.keys(jeu.traces); if (t && t.dataset.t !== q.join()) { const avant = (t.dataset.t || '').split(','); t.dataset.t = q.join(); t.innerHTML = q.map(k => `<g class="trace${avant.includes(k) ? '' : ' neuve'}" data-lieu="${k}" transform="${PT.surCase(lieux, k)}">${PT.griffes}</g>`).join(''); } }
    choisi = null; profondeur();
    tracer(); if (pl.cordon) nouer(650);
    if (duel) arbitre().avance(bons); viser();
    proposer(0); if (etat.coups.length) passees = []; $('annuler').disabled = !(etat.coups.length || passees.length) || !!(duel && fini()); $('passer').disabled = fini(); $('refaire').disabled = !!duel && $('annuler').disabled; $('indice').disabled = fini(); { const n = duel || fini() ? 0 : (etat.gratuits | 0) + mains(); if (n) $('indice').dataset.offerts = n; else delete $('indice').dataset.offerts; $('indice').setAttribute('aria-label', n ? `Indice, ${n} offert${n > 1 ? 's' : ''}` : duel ? 'Abandonner' : 'Indice'); } $('bModele').disabled = fini() && !(TEL && !niv.memoire); $('cible').dataset.genre = $('partie').dataset.genre = genre();
  }
  /* combien de coups on peut jouer en gardant une étoile, et ce qu'il en reste ; pas de limite quand on essaie son propre niveau */
  const maxi = () => niv.par && etat.mode !== 'test' ? PT.objectifs(niv.par).max - etat.plus + offerts() : Infinity, reste = () => maxi() - etat.coups.length;
  /* l'étoile qu'on aurait en finissant maintenant : seuls les coups comptent. Pas de cristal avant que le monde soit fini, ni avec un bonus. */
  const plafond = () => poses().length || (etat.mode === 'saga' && !auCristal()) ? 3 : 4, enjeu = (c = compte()) => niv.par ? Math.min(PT.etoilePour(c, niv.par), plafond()) : 1,
    espoir = () => etat.gagne || poses().length || !niv.par ? compte() : Math.max(compte(), niv.par + etat.plus);      // le mieux qu'on puisse encore faire : il reste au moins le but à jouer, aides en plus
  let averti = false;                              // le maximum est dépassé : on ne le dit qu'une fois
  function viser() {
    const par = !duel && niv.par, m = par ? enjeu(espoir()) : 0, c = duel ? etat.coups.length : compte(), bord = m ? PT.paliers(par)[m] : 0;
    $('oTemps').textContent = ''; $('oCoups').textContent = !par ? '' : m ? 'pour ' + { 1: 'le bronze', 2: 'l\'argent', 3: 'l\'or', 4: 'le cristal' }[m] : 'sans étoile'; $('oCoups').classList.toggle('passe', !!par && !m);
    $('temps').textContent = duree(secondes()); $('coups').textContent = c; $('maxi').textContent = m ? `/${bord}` : ''; $('coups').classList.toggle('presque', !!m && bord - c <= 2);
    const b = $('enjeu'); b.hidden = !par; if (b.dataset.m !== String(m)) { b.dataset.m = m; b.innerHTML = PT.astre(m); b.setAttribute('aria-label', `${m ? 'Étoile ' + deNom(m) : 'Pas d\'étoile'} en jeu : voir les quatre étoiles`); }
  }
  /* ce qu'il faut faire pour chaque étoile de ce niveau */
  const conditions = (par = niv.par, saga = etat.mode === 'saga', fin = auCristal()) => { const p = PT.paliers(par), au = n => `${n} coups au plus.`; return ['', au(p[1]), au(p[2]), au(p[3]), `${p[4]} coups, le but, sans bonus${saga && !fin ? ', quand tout ce monde est fini' : ''}.`]; };
  function paliers() { const c = conditions(); $('lPaliers').innerHTML = [4, 3, 2, 1].map(m => `<li>${PT.astre(m)}<div><h3>${NOM(m)[0].toUpperCase() + NOM(m).slice(1)}</h3>${c[m]}</div></li>`).join(''); $('paliers').showModal(); }
  /* le chrono : il part dès que le niveau s'affiche et s'arrête dans les menus, les fenêtres et quand la page est cachée. En versus, il ne s'arrête jamais. */
  let tic = performance.now();
  setInterval(() => {
    const t = performance.now(), passe = Math.min(1000, t - tic); tic = t;
    if (duel) { if (ecran === 'partie' && !etat.gagne) { etat.temps = Date.now() - duel.debut; viser(); } return; }
    if (ecran !== 'partie' || !etat.parti || etat.gagne || souvenir || document.hidden || document.querySelector('dialog[open]')) return;
    const avant = secondes(); etat.temps += passe; if (secondes() !== avant) viser();
  }, 200);
  addEventListener('pagehide', () => garder()); document.addEventListener('visibilitychange', () => { if (document.hidden) garder(); });
  function offrir(e, oui) {
    e.classList.toggle('offert', oui); if (e.dataset.p) return;
    if (oui) { e.setAttribute('tabindex', 0); e.setAttribute('role', 'button'); e.setAttribute('aria-label', 'Aller sur cette case'); } else ['tabindex', 'role', 'aria-label'].forEach(a => e.removeAttribute(a));
  }
  const cibleDe = d => d.echange || d.pousse ? elPion(jeu.pos[d.vers]) : elCase(d.vers);
  let effacer = 0; const rappel = () => ecran !== 'partie' || !niv || fini() ? '' : niv.miroir ? 'Modèle vu dans un miroir : construis son reflet.' : niv.but2 ? etape ? 'Deuxième modèle : tout est remis à neuf.' : 'Premier modèle, il y en a deux.' : niv.passage ? 'Seuls les jetons en couleur comptent.' : '';
  const dire = (t, bref) => { clearTimeout(effacer); $('message').textContent = PT.typo(t || rappel()); if (bref) effacer = setTimeout(dire, 2600, ''); };

  /* ---------- partie ---------- */
  /* Rejoue des coups depuis le début. Dans un niveau à deux modèles, le deuxième commence dès que le premier est réussi, avec des compteurs neufs. voir(position, étape, nombre de coups) est appelé après chacun. */
  const suivante = pos => ({ plateau: niv.plateau, depart: Object.fromEntries(Object.entries(pos).filter(e => e[1])) }), reussi1 = pos => PT.modelesTournes(niv.plateau, niv.but1).some(b => PT.gagne(pos, b));
  function rejouer(coups, voir) {
    let j = PT.debut(niv), e = 0, d = 0, n = 0;
    for (const [a, b] of coups) { if (!PT.appliquer(niv.plateau, j, a, b)) break; n++; if (niv.but2 && !e && reussi1(j.pos)) { e = 1; d = n; j = PT.debut(suivante(j.pos)); } if (voir) voir(j, e, n); }
    return { j, e, d, n };
  }
  function remettre(coups) {
    const r = rejouer(coups); jeu = r.j; etat.coups = coups.slice(0, r.n).map(m => [...m]); etat.gagne = false; averti = reste() <= 0; depuis = r.d; if (niv.but2) changerEtape(r.e);
  }
  /* ---------- Photo : la file au-dessus du plateau. Avant la photo, ceux qui doivent encore entrer ; après, ceux qui doivent encore sortir, dans le même ordre ---------- */
  let partant = null;                              // celui qui est à la porte et va disparaître
  const peutEntrer = () => !fini() && cases(niv.plateau.porte).some(d => d.entre);
  function aligner() {
    const q = $('quai'), l = niv.plateau.file.slice(jeu.file), noms = l.map(p => PT.NOMS[p].toLowerCase()).join(', '); q.classList.toggle('pret', peutEntrer()); q.classList.remove('aide'); $('plateau').classList.toggle('sortie', jeu.photo);
    q.innerHTML = `<b>${fini() ? 'Tous dehors' : jeu.photo ? 'Ils sortent' : l.length ? 'Ils entrent' : 'Tous entrés'}</b><span>${l.map(p => `<svg viewBox="-32 -32 64 64" aria-hidden="true">${PT.jeton(p, 0, 0, 31)}${p === 'blanc' ? `<text class="reste" y="10">${jeu.blanc}</text>` : ''}</svg>`).join('')}</span>`;
    q.setAttribute('aria-label', !l.length ? 'La file est vide' : jeu.photo ? 'Ordre de sortie : ' + noms : 'Faire entrer le suivant. Dans la file : ' + noms);
  }
  function entrer() {
    const pl = niv.plateau, p = jeu.photo ? pl.file[jeu.file] : jeu.pos[pl.porte]; if (fini() || souvenir) return; if (montre()) montrer(false); if (peutEntrer()) return jouer(pl.porte, pl.porte); rafraichir();
    if (!jeu.photo && jeu.file >= pl.file.length) return dire('Tout le monde est entré : place-les comme sur le modèle.');
    const g = elPion(p); g.getBoundingClientRect(); g.classList.add('non'); bruit(120, .1, .06); dire(jeu.photo ? `C'est au tour ${duBete(p)} : amène-le à la porte.` : `La porte est prise : déplace d'abord ${leNom(p)}.`);
  }
  $('quai').onclick = entrer;
  /* après un coup : la photo vient-elle d'être prise, quelqu'un vient-il de sortir ? rend ce qu'il faut dire */
  function defiler(avant) {
    partant = null; if (!jeu.photo) return ''; const F = niv.plateau.file, prise = !avant.photo, sorti = F.slice(prise ? 0 : avant.file, jeu.file)[0], ici = niv;
    if (prise) { const e = $('eclair'); e.classList.remove('flash'); e.getBoundingClientRect(); e.classList.add('flash'); bruit(1568, .05, .08); bruit(1047, .07, .08, .09); }
    if (sorti) { partant = sorti; setTimeout(() => { if (partant !== sorti || ici !== niv) return; partant = null; const g = elPion(sorti); if (!g || ou(sorti)) return; g.classList.add('dehors'); g.style.transform = lieu('+'); bruit(659, .1, .06); bruit(880, .16, .06, .07); }, prise ? 620 : 210); }
    return fini() ? '' : prise ? `Photo ! Maintenant ils sortent : ${leNom(F[jeu.file])} d'abord.` : sorti ? `Au tour ${duBete(F[jeu.file])}.` : '';
  }
  /* passe au premier ou au deuxième modèle : le but, ses vues en 3D et la solution connue changent ensemble */
  function changerEtape(e) {
    if (etape === e && niv.pret) return; niv.pret = true; etape = e; const b = e ? niv.but2 : niv.but1; tournes = PT.modelesTournes(niv.plateau, b); route = new Map();
    if (e) baliser(PT.debut(suivante(niv.but1)), niv.solution2 || []); else baliser(PT.debut(niv), niv.solution); viserBut(b);
  }
  function jouer(de, vers) {
    if (fini() || souvenir) return; const etape0 = etape; if (montre()) montrer(false);
    const d = cases(de).find(x => x.vers === vers), p = d && d.entre ? niv.plateau.file[jeu.file] : jeu.pos[de], q = estRoue(de) ? null : jeu.pos[vers], avant = { photo: jeu.photo, file: jeu.file }, ouvert = jeu.ouvert, bascule = jeu.bascule, liane = jeu.liane, plaque = niv.plateau.plaque, tenue = () => !!plaque && jeu.pos[plaque] === niv.plateau.poseur, appui = tenue(), fermee = d && jeu.portes[d.lien] === false, sansCle = !!niv.plateau.posee && !jeu.porteur; calcul++;
    if (!PT.appliquer(niv.plateau, jeu, de, vers)) return rafraichir();
    suite = suite && suite.length && suite[0][0] === de && suite[0][1] === vers ? suite.slice(1) : null;
    etat.coups.push([de, vers]); etat.parti = true; garder(); const annonce1 = niv.plateau.file ? defiler(avant) : '';
    if (d.tour) tournerRoue(de); if (d.lien.includes('@')) traverser(p); if (d.saut || d.vol) voler(p); orienter();
    if (niv.but2 && !etape && PT.gagne(jeu.pos, niv.but)) { depuis = etat.coups.length; jeu = PT.debut(suivante(jeu.pos)); suite = null; changerEtape(1); orienter(); }
    rafraichir(); viserJeton(etape === etape0 ? ou(p) ? p : PT.dos(niv.plateau, p) : null, true); if (etape !== etape0) return entracte();
    const r = d.lien in jeu.ponts ? jeu.ponts[d.lien] : null, verrous = aLien(niv, 'verrou');
    if (sansCle && jeu.porteur) { bruit(587, .1, .09); bruit(784, .1, .09, .08); bruit(1047, .22, .09, .16); }
    dire(annonce1 ? annonce1 : sansCle && jeu.porteur ? `${leNom(jeu.porteur, true)} a pris la clé : lui seul peut maintenant ouvrir les portes.` : d.pousse ? `Poussé d'une case : ${PT.NOMS[q].toLowerCase()}.` : q ? `Échange fait avec : ${PT.NOMS[q].toLowerCase()}.` : d.vol ? 'Le dragon a fait son vol. Il glisse maintenant comme les autres.' : liane !== jeu.liane ? 'Les lianes ont changé de côté.' : fermee ? `Clac ! ${leNom(p, true)} a ouvert la porte : elle reste ouverte pour tous.` : tenue() !== appui ? appui ? `${leNom(niv.plateau.poseur, true)} a quitté sa plaque : les grilles se referment.` : `${leNom(niv.plateau.poseur, true)} est sur sa plaque : les grilles sont ouvertes.` : verrous && jeu.ouvert !== ouvert ? niv.plateau.gardien ? jeu.ouvert ? `Clic ! ${leNom(niv.plateau.gardien, true)} tient la clé : les cadenas sont ouverts.` : `Clac ! ${leNom(niv.plateau.gardien, true)} a quitté la clé : les cadenas sont refermés.` : 'Clic ! Les cadenas sont ouverts.' : bascule !== jeu.bascule ? 'Clac ! Toutes les portes ont changé.' : r === 0 ? 'Dernière planche tombée : le pont est coupé.' : r ? `Une planche est tombée : encore ${r} passage${r > 1 ? 's' : ''}.` : p === 'blanc' && !jeu.blanc ? 'Le jeton blanc ne peut plus bouger.' : niv.plateau.rds.includes(de) ? 'Cette RDS est maintenant fermée.' : '');
    if (fermee) { bruit(392, .09, .09); bruit(587, .16, .1, .08); } if (tenue() !== appui) { bruit(appui ? 175 : 131, .1, .13); bruit(appui ? 131 : 262, .16, .1, .08); }
    if (niv.plateau.gardien && jeu.ouvert !== ouvert) { bruit(jeu.ouvert ? 392 : 262, .09, .09); bruit(jeu.ouvert ? 587 : 175, .16, .09, .08); }
    if (bascule !== jeu.bascule) { bruit(196, .09, .1); bruit(147, .14, .1, .08); }
    const bienPlace = !jeu.photo && Object.keys(niv.but).filter(k => niv.but[k] === jeu.pos[k]).length * +(!d.tour && niv.but[vers] === jeu.pos[vers]); if (bienPlace) feterJeton(vers, bienPlace);
    if (r !== null) bruit(130, .16, .12); if (d.tour) { bruit(165, .1, .1); bruit(220, .1, .08, .09); } else if (d.vol) [330, 440, 587, 740].forEach((f, i) => bruit(f, .2, .06, i * .06)); else if (d.saut) { bruit(330, .1, .09); bruit(494, .14, .09, .08); } else if (d.pousse) { bruit(110, .2, .14); bruit(196, .12, .08, .1); } else if (liane !== jeu.liane) { bruit(262, .1, .08); bruit(349, .16, .07, .07); } else if (d.via && d.via.length > 1) { bruit(880, .1, .05); bruit(1175, .14, .05, .07); } else if (d.lien.includes('@')) { bruit(440, .12, .07); bruit(880, .2, .07, .1); } else { if (!bienPlace) bruit(294, .12, .09); if (niv.plateau.faces && niv.plateau.faces.includes(p)) bruit(740, .09, .05, .1); if (d.duo) bruit(niv.plateau.cordon ? 196 : 370, .12, .06, .07); }
    if (!duel && ['saga', 'epreuve', 'jour'].includes(etat.mode)) { const q = PT.ronde.noter('coup'); if (q.lignes.length) { finies.push(...q.lignes); const dons = gemmes(q.gemmes); garder(); dire(`Quête du jour finie ! ${dons.length ? `Coffre plein : tu gagnes ${PT.BONUS[dons[0][0]].nom}.` : 'Une gemme de plus dans ton coffre.'}`); bruit(784, .25, .07); bruit(1175, .4, .07, .12); } }
    if (fini()) return gagner();
    if (!duel && reste() <= 0 && !averti) { averti = true; return plein(); }      // prévenu une seule fois, sans être bloqué
    if (aAider() && reste() < 0 && reste() % PT.objectifs(niv.par).max === 0) { rater(); secourir(); }      // il s'acharne : Jade repasse
    if (!niv.plateau.roues && !Object.keys(jeu.pos).some(k => cases(k).length)) dire('Plus aucun coup possible : annule ou recommence.');
    else if ([20, 10, 5].includes(reste())) dire(`Plus que ${reste()} coups pour garder une étoile.`);
  }
  /* entre les deux modèles d'un même niveau : le plateau brille, le nouveau modèle s'affiche */
  function entracte() {
    const s = $('plateau'); [294, 440, 587].forEach((f, i) => bruit(f, .4, .1, i * .1)); s.classList.add('relais'); setTimeout(() => s.classList.remove('relais'), 900); dire('Premier modèle réussi ! Voici le deuxième.');
    if (vueDe() === 'plein' && !volet) { const ici = niv, n = etat.coups.length; setTimeout(() => { if (ici === niv && ecran === 'partie' && etat.coups.length === n && !montre()) { montrer(true); dire('Voici le deuxième modèle. Touche pour jouer.'); } }, 700); }
  }
  /* un jeton arrive à sa place : un rond d'or s'ouvre, et la note est plus haute à chaque jeton placé. On entend qu'on approche du but. */
  function feterJeton(k, n) {
    bruit(392 * 2 ** (Math.min(10, n) / 5), .3, .085); const g = elPion(jeu.pos[k]); if (!g || calme()) return; const o = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); o.setAttribute('r', R); o.setAttribute('class', 'onde-or'); g.append(o); setTimeout(() => o.remove(), 620);
  }
  const calme = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  /* la victoire : des feuilles d'or tombent devant le plateau, de la couleur de l'étoile gagnée */
  const FEUILLES = [['#ffe7a8', '#d89a3c'], ['#f8c9a0', '#b8703e'], ['#ffffff', '#a9b9c8'], ['#fff0b0', '#f0b23c'], ['#f0fcff', '#7fd0f5']];
  function pluie(m) {
    if (calme()) return; const e = $('pluie'), h = Math.random, [a, b] = FEUILLES[m]; e.innerHTML = Array.from({ length: 26 + m * 7 }, (_, i) => `<i class="${i % 3 ? '' : 'losange'}" style="--x:${(h() * 100).toFixed(1)}%;--t:${(9 + h() * 12).toFixed(1)}px;--d:${(1.3 + h() * 1.1).toFixed(2)}s;--r:${(h() * .7).toFixed(2)}s;--v:${((h() - .5) * 150).toFixed(0)}px;--a:${i % 4 === 1 ? '#fffdf0' : a};--b:${b}"></i>`).join(''); setTimeout(() => e.replaceChildren(), 3400);
  }
  /* un saut ou un vol : le jeton passe par-dessus les autres */
  function voler(p) { const c = elPion(p); if (!niv.plateau.volume) c.parentNode.insertBefore(c, $('arrivee')); c.classList.remove('envol'); c.getBoundingClientRect(); c.classList.add('envol'); setTimeout(() => c.classList.remove('envol'), 480); }
  /* un jeton qui prend un portail rapetisse d'un côté et ressort de l'autre */
  function traverser(p) { const c = elPion(p); c.classList.remove('passe'); c.getBoundingClientRect(); c.classList.add('passe'); setTimeout(() => c.classList.remove('passe'), 360); }
  function tournerRoue(g) { const e = elRoue(g); angles[g] = (angles[g] || 0) + e.dataset.sens * 360 / e.dataset.n; e.querySelector('.dent').style.transform = `rotate(${angles[g]}deg)`; $('plateau').classList.add('roule'); setTimeout(() => $('plateau').classList.remove('roule'), 420); }
  function plein() { rater(2); rafraichir(); dire(''); $('tplein').textContent = 'Plus d\'étoile en jeu'; $('pTexte').textContent = `Tu as dépassé ${PT.paliers(niv.par)[1]} coups, quatre fois le but. Tu peux finir quand même et ouvrir la suite, ou revenir un peu en arrière.`; if (!$('plein').open) $('plein').showModal(); }
  let finies = [];                                 // les quêtes du jour finies pendant la partie, rappelées à la victoire
  let feteDe = null;                               // le monde qu'on vient de finir en entier
  let suivantEst = null;                           // où mène le bouton de la fenêtre de victoire
  /* ---------- les bonus gagnés : chaque étoile remplit le coffre, cinq crans donnent un bonus au hasard ---------- */
  const CRANS = 5, VALEUR = [0, 1, 1, 2, 3];
  const donner = (b, n = 1) => { etat.bonus[b] = (etat.bonus[b] | 0) + n; return [b, n]; };
  const montrerDons = l => l.map(([b, n]) => `<li>${PT.BONUS[b].dessin}<span><b>${PT.BONUS[b].nom}${n > 1 ? ` ×${n}` : ''}</b>${PT.BONUS[b].dit}</span></li>`).join('');
  /* n gemmes de plus. Avant l'ouverture du premier bonus, le coffre se remplit déjà, et il attend une fois plein. */
  const gemmes = n => { const dons = []; etat.coffre += n; if (!desBonus()) etat.coffre = Math.min(CRANS, etat.coffre); else while (etat.coffre >= CRANS) { etat.coffre -= CRANS; dons.push(donner(PT.tirerBonus(bonusOuvert))); } return dons; };
  function remplir(avant, m, talisman, jour, quetes = 0) {
    if (!desBonus()) { gemmes(quetes); return null; } const crans = quetes + (jour ? 0 : Math.max(0, VALEUR[m] - VALEUR[avant])), dons = gemmes(crans);
    if (jour) dons.push(donner(PT.tirerBonus(bonusOuvert))); if (talisman) dons.push(bonusOuvert('roue') ? donner('roue') : donner('coups', 2)); return { crans, dons };
  }
  function gagner() {
    if (duel) { etat.temps = Date.now() - duel.debut; etat.gagne = true; rafraichir(); $('plateau').classList.add('fini'); if (etat.son) PT.fanfare(3); pluie(3); return arbitre().fini(etat.temps); }
    const c = compte(), t = secondes(), par = niv.par, quetes = PT.ronde.ouverte(), saga = etat.mode === 'saga', inf = etat.mode === 'epreuve', jour = etat.mode === 'jour', aide = poses().length > 0, ciel = paradis(), cle = cleNiveau(), avant = cle && etat.records[cle], mieux = (a, b) => a === null || a === undefined ? b : Math.min(a, b), dernier = saga && etat.si === NIVEAUX - 1, nouveau = dernier && !avant, deja = saga && mondeFini(etat.sm), eut = avant ? saga ? etoileDe(etat.sm, etat.si) : inf && avant[0] !== null && par ? PT.etoilePour(avant[0], par) : 1 : 0, m = enjeu(), pile = par && c <= par && !aide;
    if (cle) etat.records[cle] = [mieux(avant && avant[0], aide && par ? Math.max(c, par + 1) : c), mieux(avant && avant[1], t), [1, 1, 3, 7, 15][m] | (avant ? avant[2] : 0)];      // avec un bonus, jamais de cristal : on retient au mieux un coup de plus que le but
    etat.gagne = true; if (saga && !deja && mondeFini(etat.sm)) feteDe = etat.sm; const quete = quetes && (saga || inf || jour) ? PT.ronde.noter('gagne', { mode: etat.mode, sm: etat.sm, m, eut, avant: !!avant, aide: aide || etat.plus > 0, defait: etat.defait, dur: saga && durete(etat.sm, etat.si) > 0 }) : { lignes: [], gemmes: 0 }, avancees = [...finies, ...quete.lignes]; finies = [];
    const gain = saga || inf || (jour && !avant) ? remplir(eut, m, nouveau, jour, quete.gemmes) : quete.gemmes ? { crans: quete.gemmes, dons: gemmes(quete.gemmes) } : null; if (etat.poses && cle) delete etat.poses[cle]; if (cle) { delete etat.peine[cle]; delete etat.mains[cle]; delete etat.peine['?']; }
    garder(); if (jour) PT.defi.reussi(etat.jour, etat.temps, etat.coups.length); $('plateau').classList.add('fini'); if (etat.son) PT.fanfare(m, nouveau); pluie(m);
    if (essai) essai.reussi(etat.coups.slice());
    const ouvreCiel = saga && !ciel && paradis(), cond = par && conditions(), calcul1 = [etat.coups.length + '\u00a0joués', etat.plus && '+\u00a0' + etat.plus + '\u00a0d\'aide', aide && c < etat.coups.length + etat.plus && '−\u00a0' + (etat.coups.length + etat.plus - c) + '\u00a0offerts'].filter(Boolean);
    $('tg').textContent = m ? `Étoile ${deNom(m)}` : 'Niveau fini'; $('trio').innerHTML = (m ? '<i class="rayons" aria-hidden="true"></i>' : '') + PT.astre(m).replace('class="astre"', `class="astre grande g${m}"`);
    $('mesures').innerHTML = `<li class="${m ? 'oui' : 'non'}"><span>Coups</span><b>${c}</b><small>${calcul1.length > 1 ? calcul1.join(' ') : par ? `but ${par}` : ''}</small></li><li><span>Temps</span><b>${duree(t)}</b><small>pour info</small></li>`;
    $('bilan').textContent = pile && saga && !auCristal() ? 'Parcours parfait ! Cette étoile passera en cristal quand le monde sera fini.' : m === 4 ? 'Parfait : aucune solution plus courte n\'est connue.' : avant && avant[0] !== null && etat.records[cle][0] < avant[0] ? 'Nouveau record de coups !' : !cond ? '' : m === 3 ? aide ? 'Avec un bonus, c\'est la plus belle étoile possible.' : saga && !auCristal() ? 'Le cristal s\'ouvrira quand tout ce monde sera fini.' : `Pour le cristal : ${par} coups, sans bonus.` : m ? `Pour l'étoile ${deNom(m + 1)} : ${cond[m + 1]}` : `Plus de quatre fois le but : pas d'étoile cette fois. Pour le bronze : ${cond[1]}`;
    $('cadeau').hidden = !nouveau && !ouvreCiel; if (ouvreCiel) $('cadeau').innerHTML = medaille('chimere') + '<span><b>Le paradis s\'ouvre !</b>Les douze mondes sont en cristal. La chimère t\'attend au-dessus des nuages.</span>'; else if (nouveau) $('cadeau').innerHTML = medaille(PT.UNIVERS[etat.sm].animal) + `<span><b>Talisman ${duBete(PT.UNIVERS[etat.sm].animal)} gagné !</b>${etat.sm < GRANDS - 1 ? `Monde ${etat.sm + 2} ouvert : ${PT.UNIVERS[etat.sm + 1].titre}${['. Le défi du jour aussi', '. Le versus aussi'][etat.sm] || ''}.` : etat.sm < GRANDS ? 'Tu as réuni les douze talismans ! Passe-les tous en cristal pour ouvrir un dernier monde.' : 'Tu as fini le monde le plus dur du jeu. L\'infini est ouvert !'}</span>`;
    $('avance').hidden = !avancees.length; $('avance').innerHTML = avancees.slice(0, 3).map(q => `<li class="${q.fini ? 'fini' : ''}">${q.dessin}<span>${q.texte}</span><b>${q.fini ? 'Finie !' : `${q.fait} sur ${q.but}`}</b></li>`).join('');
    $('gain').hidden = !gain; if (gain) $('gain').innerHTML = (jour && !quete.gemmes ? '' : `<p class="coffre" aria-label="Ton coffre : ${etat.coffre} gemmes sur ${CRANS}"><span>${gain.dons.length ? 'Bonus gagné !' : 'Ton coffre'}</span>${RANGS.slice(0, CRANS).map(i => `<i class="${i < etat.coffre ? 'plein' : ''}"></i>`).join('')}</p>`) + (gain.dons.length ? `<ul>${montrerDons(gain.dons)}</ul>` : '');
    const q = saga && (ouvreCiel ? { sm: GRANDS, si: 0 } : apres(etat.sm, etat.si)); suivantEst = q;
    $('suivant').textContent = { saga: 'Continuer', epreuve: 'Continuer', ...(PT.defi.enLigne ? { jour: 'Voir le classement' } : {}), test: 'Retour à l\'atelier' }[etat.mode] || 'Retour au menu'; $('sortir').hidden = !inf;
    const ici = niv; setTimeout(() => { if (ici === niv && ecran === 'partie' && fini() && !$('gagne').open) $('gagne').showModal(); }, 1100);
  }
  function obtenir() {
    if (duel) return { ...duel.niv, solution: [], par: 0 };
    if (etat.mode === 'epreuve') return PT.poserBonus(PT.infini(etat.sn, etat.sw), poses());
    if (etat.mode === 'jour' && numeroJour(etat.jour) % 2 === 0) return PT.nouvelle(numeroJour(etat.jour) / 2, ANCIENS, true);      // le même défi pour tout le monde, avec les objets de tous les mondes : ceux qu'on n'a jamais vus sont expliqués au début
    if (etat.mode === 'jour') return PT.lirePret(PT.JOURS[((numeroJour(etat.jour) % PT.JOURS.length) + PT.JOURS.length) % PT.JOURS.length]);
    if (etat.mode === 'code') { const q = PT.decoder(etat.code.code); return q && { ...q, ...PT.partager(q, PT.lireCoups(etat.code.sol || '', q)), par: 0 }; }
    if (etat.mode === 'test') return essai && { ...essai.niv, ...PT.partager(essai.niv, essai.solution || []), par: 0 };
    return PT.poserBonus(PT.nivSaga(etat.sm, etat.si), poses());
  }
  let passees = [];                                // les épreuves infinies qu'on vient de passer : tant qu'on n'a pas joué, Annuler y ramène
  function charger(coups = [], temps = 0, avant = [], plus = 0, gratuits = null) {
    etat.plus = plus | 0; etat.gratuits = gratuits ?? (['saga', 'epreuve'].includes(etat.mode) && poses().includes('indice') ? PT.BONUS_INDICES : 0);
    passees = avant; const inf = etat.mode === 'epreuve'; $('passer').hidden = !inf; document.documentElement.dataset.infini = inf ? 'oui' : 'non';
    calcul++; suite = null; tenace = ''; finies = []; if (!coups.length) etat.defait = false; if (etat.mode !== 'test') essai = null;
    niv = obtenir(); if (!niv) { etat.mode = 'saga'; etat.code = null; niv = obtenir(); coups = []; temps = 0; }
    if (niv.solution.length) niv.par = niv.solution.length + (niv.solution2 || []).length;
    $('quai').hidden = !niv.plateau.file; partant = null; $('plateau').classList.remove('sortie'); niv = { ...niv, but1: niv.but, pret: false, reflet: niv.miroir ? PT.reflet(niv.plateau) : null }; if (!niv.reflet) niv.miroir = false; etape = depuis = 0; trace = null; forme = null; univers(contree()); tourne3 = niv.plateau.volume ? PT.belleVue(niv.plateau) : null; tournes = PT.modelesTournes(niv.plateau, niv.but); angles = {}; route = new Map(); baliser(PT.debut(niv), niv.solution);
    const M = PT.UNIVERS[etat.sm], fin = etat.si === NIVEAUX - 1;
    [$('t1').textContent, $('t2').textContent] = { saga: [`Niveau ${numero(etat.sm, etat.si)}`, fin ? `Le talisman ${duBete(M.animal)}` : etat.sm === GRANDS ? M.titre : `Monde ${etat.sm + 1}, ${M.titre}`], epreuve: [`Épreuve ${etat.sn}`, niv.nom], jour: ['Défi du jour', etat.jour.split('-').reverse().join('/')], code: [niv.nom || 'Niveau reçu', etat.code && etat.code.id.length < 14 ? etat.code.id : 'Code complet'], test: [niv.nom || 'Mon niveau', 'Essai'], versus: ['Versus', duel && duel.titre] }[etat.mode]; if (etat.mode === 'saga' && durete(etat.sm, etat.si)) $('t1').insertAdjacentHTML('beforeend', PT.crane(durete(etat.sm, etat.si)));
    vise = null; poserVue(); remettre(coups); etat.temps = temps; etat.parti = true; $('indice').textContent = duel ? 'Abandonner' : 'Indice'; $('indice').classList.toggle('quitter', !!duel); $('rivaux').hidden = !duel; garder(); aller('partie'); dessiner(); orienter(); rafraichir(); dire(''); if (duel) return; if (!etat.coups.length && etat.mode === 'saga' && !rappel()) dire(`${M.titre}, niveau ${numero(etat.sm, etat.si)}${niv.nom ? ' : ' + niv.nom.toLowerCase() : ''}`, true); tutoriel(); saluer(); retenir();
    if (!niv.solution.length && !niv.but2) { const ici = niv; chercher(PT.debut(niv), c => { if (ici !== niv || !c) return; baliser(PT.debut(niv), c); if (!niv.par || c.length < niv.par) { niv.par = c.length; viser(); } }, true); }
  }

  /* ---------- solveur en tâche de fond ---------- */
  function chercher(depart, fin, libre, essais, limite = Infinity, muet = false) {
    const moi = libre ? null : ++calcul, ici = niv, copie = JSON.stringify(depart), n = b => Object.keys(b).filter(k => depart.pos[k] === b[k]).length;
    /* en 3D, si le côté visé est hors d'atteinte, on essaie les autres */
    const but0 = niv.but, buts = [niv.but, ...(libre || muet ? [] : tournes.filter(b => b !== niv.but).sort((a, b) => n(b) - n(a)))], entier = tournes.length < 2 || buts.length > 1; let i = 0, sur = true, recherche = PT.trouver(niv.plateau, JSON.parse(copie), buts[0], essais, limite), lent = false;
    const pas = () => {
      if (ici !== niv || (moi !== null && moi !== calcul) || (libre && but0 !== niv.but)) return;
      const t = performance.now(); let r;
      do r = recherche.next(); while (!r.done && performance.now() - t < 14);
      if (r.done) {
        if (r.value.coups) { if (buts[i] !== niv.but && !libre) viserBut(buts[i]); return fin(r.value.coups, true); }
        sur = sur && r.value.sur; if (++i >= buts.length) return fin(null, sur && entier); recherche = PT.trouver(niv.plateau, JSON.parse(copie), buts[i], [[2.5, 15000], [0, 40000, 500]], limite);
      }
      if (!libre && !muet && !lent && r.value && r.value[2]) { lent = true; dire('Je cherche un chemin plus long…'); }
      setTimeout(pas);
    };
    setTimeout(pas);
  }
  const baliser = (depart, c) => { const j = JSON.parse(JSON.stringify(depart)); c.forEach((m, i) => { const k = PT.empreinte(j), r = route.get(k); if (!r || r.length > c.length - i) route.set(k, c.slice(i)); PT.appliquer(niv.plateau, j, ...m); }); };
  /* combien de coups annuler pour retrouver une position dont on connaît la solution */
  function reculer() { let bon = depuis; rejouer(etat.coups, (j, e, n) => { const r = e === etape && route.get(PT.empreinte(j)); if (r && n + r.length <= maxi()) bon = n; }); return etat.coups.length - bon; }
  /* Le plus petit retour en arrière qui laisse assez de coups pour finir. Si annuler k coups suffit, en annuler plus suffit aussi : on coupe en deux à chaque essai. */
  function remonter(fin) {
    const total = etat.coups.length, place = maxi() - total; let bas = Math.max(1, 1 - place), haut = reculer();
    const pas = () => {
      if (haut <= bas) { chasse = 0; return fin(haut); }
      const k = bas + haut >> 1, { j } = rejouer(etat.coups.slice(0, total - k));
      chercher(j, c => { if (c) { baliser(j, c); haut = k; } else bas = k + 1; pas(); }, false, [[2.5, 40000], [0, 40000, 500]], place + k, true); chasse = calcul;
    };
    pas();
  }
  /* le bouton Annuler propose de revenir d'un coup là où c'est encore faisable */
  function proposer(n) { recul = n > 1 ? n : 0; $('annuler').textContent = recul ? `Annuler ${recul}` : 'Annuler'; $('annuler').classList.toggle('or', !!recul); $('indice').classList.toggle('or', !recul && !duel); }
  /* L'indice regarde aussi loin que le maximum de coups à partir d'ici, même au-delà de ce qu'il reste : trouvé, trouvé mais trop loin, ou pas trouvé. */
  const INDICE_TEMPS = 10;                         // au défi du jour, qui se classe au temps, un indice coûte aussi dix secondes
  const payer = () => { etat.parti = true; if (etat.gratuits > 0) { etat.gratuits--; garder(); return etat.gratuits ? `offert, encore ${etat.gratuits}` : 'offert, c\'était le dernier'; } if (mains()) { const n = --etat.mains[cleNiveau()]; etat.plus = Math.max(1, etat.plus); garder(); return n ? `offert par Jade, encore ${n}` : 'offert par Jade, c\'était le dernier'; } etat.plus += PT.INDICE; if (etat.mode === 'jour') etat.temps += INDICE_TEMPS * 1000; garder(); return `+${PT.INDICE}\u00a0coups${etat.mode === 'jour' ? `, +${INDICE_TEMPS}\u00a0s` : ''}`; };
  function indice() {
    if (!(suite && suite.length)) suite = route.get(PT.empreinte(jeu)) || null;
    if (souvenir) return; if (montre()) montrer(false);
    const ici = PT.empreinte(jeu); if (ici === tenace) tenace = '*';       // deuxième appui après « trop loin » : on montre quand même
    let loin = null; if (tenace !== '*' && suite && suite.length > reste()) { loin = suite; suite = null; }
    if (suite && suite.length) {
      const [a, b] = suite[0], roue = estRoue(a), p = jeu.pos[a], entree = !!niv.plateau.file && a === b, g = entree ? $('quai') : roue ? elRoue(a) : elPion(p);
      if (g.classList.contains('aide')) return jouer(a, b);
      const prix = payer(); rafraichir(); g.classList.add('aide'); viserJeton(); if (roue) return dire(`Tourne cette roue d'un cran. (${prix})`); if (entree) return dire(`Fais entrer le suivant. (${prix})`); choisi = a; offrir(cibleDe({ vers: b, echange: !!jeu.pos[b] }), true);
      const D = cases(a).find(x => x.vers === b) || {}; return dire((D.pousse ? 'Pousse ce jeton d\'une case.' : D.vol ? 'Le dragon s\'envole : pose-le sur la case qui clignote.' : D.saut ? 'Le lapin saute jusqu\'à la case qui clignote.' : jeu.pos[b] ? 'Échange ces deux jetons.' : `${PT.NOMS[p]} : va vers la case qui clignote.`) + ` (${prix})`);
    }
    if (chasse && chasse === calcul) return;       // déjà en train de chercher
    const encore = ici === seche, essais = encore ? PT.ESSAIS_LONGS : PT.ESSAIS; seche = ''; dire('Je cherche…');
    const bilan = (c, sur) => {
      chasse = 0;
      if (c && c.length) { baliser(jeu, c); suite = c; return indice(); }
      if (!sur && !encore) seche = ici; if (!etat.coups.length) return conclure(0, sur); dire(loin ? 'Trouvé, mais trop loin. Je cherche où revenir…' : 'Pas trouvé. Je cherche où revenir…'); remonter(n => conclure(n, sur));
    };
    const conclure = (n, sur) => {
      const annule = `annule ${n} coup${n > 1 ? 's' : ''}`; proposer(n);
      if (loin) { tenace = ici; suite = loin; dire(`Trouvé, mais trop loin : ${loin.length} coups, ${reste() > 0 ? `il t'en reste ${reste()}` : 'maximum dépassé'}. ${annule[0].toUpperCase() + annule.slice(1)}, ou retouche Indice pour continuer.`); }
      else if (sur) dire(n ? `Pas de solution d'ici${maxi() < Infinity ? `, même en ${maxi()} coups` : ''} : ${annule}.` : 'Ce niveau n\'a pas de solution.');
      else dire((encore ? 'Je n\'ai toujours pas trouvé.' : 'Pas trouvé. Retouche Indice pour chercher plus loin') + (encore ? (n ? ` Le plus sûr : ${annule}.` : '') : n ? `, ou ${annule}.` : '.'));
    };
    const serrer = () => { chercher(jeu, bilan, false, essais, reste()); chasse = calcul; };     // un chemin trop long est connu : en existe-t-il un qui tient dans ce qu'il reste ?
    const trop = c => { loin = c; baliser(jeu, c); if (reste() > 0) serrer(); else bilan(null, true); };
    if (loin) return trop(loin);
    chercher(jeu, (c, sur) => c && c.length > reste() && tenace !== '*' ? trop(c) : bilan(c, sur), false, essais, maxi()); chasse = calcul;
  }

  /* ---------- les rivaux : montrer où ce jeton n'a pas le droit d'aller, et à cause de qui ---------- */
  const leNom = (p, debut) => (debut ? 'Le ' : 'le ') + PT.NOMS[p].toLowerCase();
  const refus = k => PT.refus(niv.plateau, jeu, k).filter((r, i, T) => T.findIndex(x => x.vers === r.vers) === i && !cases(k).some(d => d.vers === r.vers));
  function interdire(l, parler) { for (const r of l) { const c = elCase(r.vers); if (c && !jeu.pos[r.vers]) c.classList.add('interdit'); for (const p of r.betes) elPion(p).classList.add('fache'); } if (parler && l.length) { bruit(120, .1, .06); dire(`${leNom(l[0].betes[0], true)} et ${leNom(l[0].betes[1])} sont rivaux : jamais côte à côte.`); } }

  /* ---------- gestes ---------- */
  function toucher(p) {
    const k = ou(p), g = elPion(p); if (fini() || souvenir) return;
    if (choisi && g.classList.contains('offert')) return jouer(choisi, k);
    const d = cases(k);
    if (choisi === k && !g.classList.contains('aide')) { rafraichir(); viserJeton(); return dire(''); }
    const non = refus(k); if (d.length === 1 && !non.length && !d[0].echange && !d[0].vol && !d[0].pousse) return jouer(k, d[0].vers);
    rafraichir(); viserJeton(p, !d.length);
    if (!d.length) {
      g.getBoundingClientRect(); g.classList.add('non'); if (non.length) return interdire(non, true); bruit(120, .1, .06); if (PT.traces(niv.plateau, jeu, k).length) return dire('Le tigre ne revient jamais sur ses pas : fais-lui libérer une autre case.'); { const pl = niv.plateau, s = pl.liens.find(s => { const l = PT.lireLien(s); return (l.verrou || l.grille) && (l.a === k || l.b === k) && !jeu.pos[l.a === k ? l.b : l.a] && !passable(s); }); if (s && !s.includes('#') && pl.posee && !jeu.porteur) return dire('Porte fermée : un animal doit d\'abord prendre la clé.'); if (s && (s.includes('#') || pl.porteur || jeu.porteur)) return dire(s.includes('#') ? `Grille fermée : il faut ${leNom(pl.poseur)} sur sa plaque.` : `Porte fermée : seul ${leNom(pl.porteur || jeu.porteur)} a la clé.`); }
      if (jeu.photo && k === niv.plateau.porte) return dire(`Pas encore : c'est au tour ${duBete(niv.plateau.file[jeu.file])}.`);
      return dire(p === 'noir' ? niv.plateau.roues ? 'Seule une roue peut emporter le jeton noir.' : aLien(niv, 'rouge') ? 'Le jeton noir ne bouge que sur les traits rouges.' : PT.pouvoir(niv.plateau, 'boeuf') ? 'Seul le bœuf peut pousser le jeton noir.' : 'Le jeton noir ne bouge pas : contourne-le.' : p === 'blanc' && !jeu.blanc ? 'Le jeton blanc a déjà fait tous ses déplacements.' : 'Aucune case libre à côté de ce jeton.');
    }
    choisi = k; g.classList.add('choisi'); accompagner(p, d); d.forEach(v => offrir(cibleDe(v), true)); interdire(non); dire(non.length ? 'Croix rouge : ce serait à côté de son rival.' : d.some(v => v.vol) ? 'Glisse à côté, ou envole-toi vers une case qui clignote.' : d.some(v => v.pousse) ? d.length > 1 ? 'Choisis une case, ou le jeton à pousser.' : 'Touche le jeton à pousser.' : d.some(v => v.echange) ? 'Choisis une case, ou l\'animal avec qui échanger.' : 'Choisis la case où aller.');
  }
  /* un jeton d'une paire est choisi : l'autre bat en même temps, et on voit où les jumeaux iraient */
  function accompagner(p, d) {
    const pl = niv.plateau, q = PT.compagnon(pl.cordon, p) || PT.compagnon(pl.jumeaux, p); if (!q || !ou(q)) return; elPion(q).classList.add('suit'); if (!pl.jumeaux) return;
    $('visee').innerHTML += d.filter(x => x.duo).map(({ duo }) => { const [a, b, s] = lieux[duo.de], [u, v, z] = lieux[duo.vers], L = Math.hypot(u - a, v - b), i = (u - a) / L, j = (v - b) / L, x = u - i * (R + 6) * z, y = v - j * (R + 6) * z; return `<path class="echo fil" d="M${a + i * (R + 8) * s} ${b + j * (R + 8) * s}L${x} ${y}"/><path class="echo" d="M${x - i * 11 - j * 9} ${y - j * 11 + i * 9}L${x} ${y}L${x - i * 11 + j * 9} ${y - j * 11 - i * 9}"/>`; }).join('');
  }
  const g0 = { dataset: {} }; let geste = null, glisse3 = null; const plateau = $('plateau');
  const pointSvg = e => new DOMPoint(e.clientX, e.clientY).matrixTransform(plateau.getScreenCTM().inverse());
  plateau.addEventListener('pointerdown', e => {
    if (e.button || geste || glisse3) return; const g = e.target.closest('.pion'), r = e.target.closest('.case.offert'), vol = niv.plateau.volume;
    if (montre() && !vol) { if (!souvenir && !revue) montrer(false); return; }
    if (r && choisi && !montre()) return jouer(choisi, r.dataset.r);
    if (choisi && !montre() && e.target.closest('.case.interdit')) { const k = e.target.closest('.case').dataset.r; return interdire(refus(choisi).filter(x => x.vers === k), true); }
    if (vol && (!g || montre())) { clearInterval(tour3); plateau.classList.add('pivote'); glisse3 = { id: e.pointerId, x: e.clientX, y: e.clientY, n: 0 }; try { plateau.setPointerCapture(e.pointerId); } catch { } return; }
    if (!g && niv.plateau.file && !fini() && (e.target.closest('.portique') || (e.target.closest('.case') || g0).dataset.r === niv.plateau.porte)) return entrer();
    if (!g) return;
    const k = ou(g.dataset.p);
    if (!fini()) viserJeton(g.dataset.p, true);
    geste = { g, k, p: g.dataset.p, o: pointSvg(e), id: e.pointerId, d: fini() ? [] : cases(k), non: fini() ? [] : refus(k), v: null, t: 0, x: e.clientX, y: e.clientY };
    try { g.setPointerCapture(e.pointerId); } catch { } if (niv.plateau.cordon) nouer(100);
  });
  plateau.addEventListener('pointermove', e => {
    if (glisse3 && e.pointerId === glisse3.id) { const dx = e.clientX - glisse3.x, dy = e.clientY - glisse3.y, k = 3.2 / Math.min(plateau.clientWidth, plateau.clientHeight); glisse3.x = e.clientX; glisse3.y = e.clientY; glisse3.n += Math.abs(dx) + Math.abs(dy); return pivoter(dx * k, -dy * k); }
    if (!geste || e.pointerId !== geste.id) return;
    const q = pointSvg(e), dx = q.x - geste.o.x, dy = q.y - geste.o.y;
    if (Math.hypot(dx, dy) < 7 && !geste.bouge) return;
    geste.bouge = true;
    if (niv.plateau.volume && !geste.d.length) { const q = geste; geste = null; plateau.classList.add('pivote'); glisse3 = { id: q.id, x: e.clientX, y: e.clientY, n: 9 }; return; }   // un jeton bloqué ne retient pas la forme
    const [x, y] = lieux[geste.k], taille1 = lieux[geste.k][2]; let m = null;
    const pose = geste.d.some(x => x.vol) && geste.d.map(({ vers }) => [vers, Math.hypot(lieux[vers][0] - x - dx, lieux[vers][1] - y - dy)]).sort((a, b) => a[1] - b[1])[0];
    if (pose && pose[1] < R * 1.3) { geste.v = pose[0]; geste.t = 1; geste.g.classList.add('tire'); geste.g.style.transform = `translate(${x + dx}px,${y + dy}px) scale(${taille1})`; return; }      // le dragon qui peut voler suit le doigt jusqu'à la case
    for (const { vers, lien, vol } of geste.d) {
      if (vol || lien.includes('@')) continue; const [a, b, s] = lieux[vers], L = Math.hypot(a - x, b - y), pr = (dx * (a - x) + dy * (b - y)) / L;
      if (!m || pr > m.pr) m = { vers, pr, t: Math.max(0, Math.min(1, pr / L)), a, b, s };
    }
    /* tiré vers une case interdite : le jeton reste sur place, son rival se montre */
    for (const x of geste.non) { const c = lieux[x.vers], a = c[0] - lieux[geste.k][0], b = c[1] - lieux[geste.k][1], pr = (dx * a + dy * b) / Math.hypot(a, b); if (pr > 12 && (!m || pr > m.pr)) { if (geste.vu !== x.vers) { geste.vu = x.vers; interdire([x], true); } geste.v = null; geste.g.style.transform = lieu(geste.k); return; } }
    if (!m) { if (pose) { geste.v = null; geste.g.classList.add('tire'); geste.g.style.transform = `translate(${x + dx}px,${y + dy}px) scale(${taille1})`; } return; }
    geste.v = m.vers; geste.t = m.t; geste.g.classList.add('tire');
    geste.g.style.transform = `translate(${x + (m.a - x) * m.t}px,${y + (m.b - y) * m.t}px) scale(${taille1 + (m.s - taille1) * m.t})`;
  });
  const lacher = (e, annule) => {
    if (glisse3 && e.pointerId === glisse3.id) { const n = glisse3.n; glisse3 = null; plateau.classList.remove('pivote'); if (n < 6 && montre() && !souvenir && !revue) montrer(false); return; }
    if (!geste || e.pointerId !== geste.id) return;
    const q = geste; geste = null; q.g.classList.remove('tire');
    if (annule) return rafraichir();
    if (!q.bouge) return toucher(q.p);
    if (q.v && q.t > (jeu.pos[q.v] ? .55 : .3)) return jouer(q.k, q.v);
    q.d.length && !q.d.some(x => x.vol || x.lien.includes('@')) ? rafraichir() : toucher(q.p);
  };
  plateau.addEventListener('click', e => { const w = e.target.closest('.rouage'); if (w && !montre()) jouer(w.dataset.g, w.dataset.g); });
  plateau.addEventListener('pointerup', e => lacher(e)); plateau.addEventListener('pointercancel', e => lacher(e, true));
  plateau.addEventListener('keydown', e => {
    const g = e.target.closest('.pion'), r = e.target.closest('.case.offert'), w = e.target.closest('.rouage');
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (w) jouer(w.dataset.g, w.dataset.g); else if (r) { const p = jeu.pos[choisi]; jouer(choisi, r.dataset.r); (elPion(p) || elPion(jeu.pos[r.dataset.r]))?.focus(); } else if (g) toucher(g.dataset.p); }
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (dir && g) {
      e.preventDefault(); if (fini()) return;
      const k = ou(g.dataset.p), [x, y] = lieux[k]; let m = null;
      for (const { vers, echange, lien, vol } of cases(k)) { if (echange || vol || lien.includes('@')) continue; const [a, b] = lieux[vers], c = ((a - x) * dir[0] + (b - y) * dir[1]) / Math.hypot(a - x, b - y); if (c > .4 && (!m || c > m[1])) m = [vers, c]; }
      if (m) jouer(k, m[0]);
    }
  });

  /* ---------- boutons ---------- */
  const revenir = c => { etat.defait = c.length > 0; calcul++; if (montre()) montrer(false); vise = null; suite = null; tenace = ''; remettre(c); if (!depuis && !c.length && tournes.length > 1) viserBut(tournes[0]); orienter(); plateau.classList.remove('fini'); garder(); rafraichir(); dire(''); };
  const RATE = 6;                                  // recommencer avant six coups, ce n'est pas un essai raté
  const passer = () => { if (etat.mode !== 'epreuve' || fini()) return; const { sn, sw, coups, temps, plus, gratuits } = etat; Object.assign(etat, { sn: sn + 1, sw: Math.max(5, atteint()) }); charger([], 0, [...passees, { sn, sw, coups, temps, plus, gratuits }]); dire(`Épreuve ${sn} passée. Annuler pour y revenir.`); };
  const depasser = () => { const { coups, temps, plus, gratuits, ...q } = passees.at(-1); Object.assign(etat, q); charger(coups, temps, passees.slice(0, -1), plus, gratuits); };
  const annuler = () => { if (!etat.coups.length && passees.length) return depasser(); const n = recul; if (etat.coups.length) revenir(etat.coups.slice(0, -(n || 1))); if (n) dire('D\'ici, c\'est faisable.'); }, refaire = () => { if (!fini() && etat.coups.length >= RATE) rater(); if (!duel) { etat.temps = etat.plus = 0; etat.gratuits = poses().includes('indice') ? PT.BONUS_INDICES : 0; } revenir([]); retenir(); secourir(); };
  const lancer = (mode, plus = {}) => { if (mode !== 'epreuve') etat.sn = prochaine(); Object.assign(etat, { sw: Math.max(5, atteint()) }, plus, { mode }); charger(); };
  /* reprendre la partie laissée en route */
  const reprendre = q => { const { coups, temps, plus, gratuits, ...x } = q; Object.assign(etat, x); charger(coups, temps, [], plus, gratuits); };

  /* ---------- la fiche d'un niveau : tout ce qu'il faut savoir avant de jouer. Rien ne se lance sans passer par son bouton Jouer. ---------- */
  let fiche = null;                                // { mode, sm, si, sn, sw, cle, base (le niveau tel qu'il est), pris (bonus posés ou choisis), deja, encours }
  const FORCES = ['', 'Facile', 'Moyen', 'Corsé', 'Difficile', 'Extrême'], pastille = (r, i) => `<button type="button" data-objet="${i}"><svg viewBox="-62 -38 124 76" aria-hidden="true">${r[3]}</svg><span>${r[1].replace(/^RDS, .*/, 'Roue de secours')}</span></button>`;
  function ouvrirFiche(mode, q) {
    const f = fiche = { mode, ...q }, saga = mode === 'saga', r = reprise(); f.cle = saga ? cleSaga(f.sm, f.si) : `sinf-${f.sn}+${f.sw}`; f.base = saga ? PT.nivSaga(f.sm, f.si) : PT.infini(f.sn, f.sw);
    f.encours = r.mode === mode && r.coups.length > 0 && (saga ? r.sm === f.sm && r.si === f.si : r.sn === f.sn && r.sw === f.sw) ? r : null; f.deja = [...poses(f.cle)]; f.pris = [...f.deja];
    const n = f.base, par = n.solution.length + (n.solution2 || []).length, U1 = saga && PT.UNIVERS[f.sm], neuf = saga && U1.neuf[f.si + 1], force = saga ? PT.forceSaga(f.sm, f.si) : n.force || 3, lecons = saga ? leconDe(f.sm, f.si) : [], reste = objets(n), rec1 = etat.records[f.cle], m = !rec1 ? -1 : saga ? etoileDe(f.sm, f.si) : rec1[0] === null ? 1 : PT.etoilePour(rec1[0], par), ouvert = !saga || mondeFini(f.sm);
    const une = lecons.length ? lecons : [neuf && regleDe(neuf), n.memoire && regleDe('memoire')].filter(Boolean).slice(0, 1), don = saga && Object.keys(PT.BONUS).find(b => PT.BONUS[b].des === f.sm * NIVEAUX + f.si + 1), deja = saga ? PT.retourSaga(f.sm, f.si) : 0; f.objets = reste.filter(x => !une.includes(x)); f.par = par;
    const c = saga ? couleur(f.sm, f.si) : force > 3 ? 'dur' : ''; $('fiche').dataset.c = c;
    $('hTitre').innerHTML = (saga ? `Niveau ${numero(f.sm, f.si)}` : `Épreuve ${f.sn}`) + (force > 3 ? PT.crane(force - 3) : ''); $('hMonde').textContent = saga ? `${f.sm === GRANDS ? '' : `Monde ${f.sm + 1}, `}${f.si === NIVEAUX - 1 ? `${f.sm === GRANDS ? 'Le' : 'le'} talisman ${duBete(U1.animal)}` : U1.titre}` : `Mode infini${n.nom ? ', ' + n.nom.toLowerCase() : ''}`;
    { const [boite, dessin] = n.memoire ? ['0 0 100 84', '<path class="oeil" d="M14 40Q50 2 86 40Q50 78 14 40Z"/><circle class="oeil" cx="50" cy="40" r="11"/>'] : PT.miniature(n.plateau, n.but, PT.lieux(n.plateau, n.plateau.volume ? PT.belleVue(n.plateau) : undefined)); $('hMini').setAttribute('viewBox', boite); $('hMini').innerHTML = dessin; $('hModele').lastElementChild.textContent = n.memoire ? 'Modèle à retenir' : 'Modèle'; }
    const dit = c === 'nouveau' ? 'Nouveauté' : FORCES[force];      // un niveau jaune s'appelle « Nouveauté » ; les points disent toujours sa difficulté
    $('hDur').innerHTML = `<span>${dit}</span>${[1, 2, 3, 4, 5].map(i => `<i class="${i <= force ? 'plein' : ''}"></i>`).join('')}`; $('hDur').dataset.f = c === 'nouveau' ? 'neuf' : force; $('hDur').setAttribute('aria-label', `${c === 'nouveau' ? 'Nouveauté, difficulté' : 'Difficulté'} : ${FORCES[force].toLowerCase()}, ${force} sur 5`);
    $('hBut').innerHTML = `But : <b>${par} coups</b>${rec1 && rec1[0] !== null ? `<span>ton record : ${rec1[0]}</span>` : ''}`; { const p = PT.paliers(par); $('hEtoiles').innerHTML = [1, 2, 3, 4].map(k => `<li class="${m >= k ? 'eue' : ''}${k === 4 && !ouvert ? ' close' : ''}" aria-label="${NOM(k)} : ${p[k]} coups${k === 4 && !ouvert ? ', quand le monde sera fini' : ''}">${PT.astre(k)}<b>${p[k]}</b>${k === 4 && !ouvert ? cadenas : ''}</li>`).join(''); }
    $('hNeuf').hidden = !une.length; $('hNeuf').className = neuf ? 'nouveau' : n.memoire && !lecons.length ? 'memo' : ''; $('hNeuf').innerHTML = une.map(x => `<li>${vue(x[3])}<div><h3>${neuf ? '<em>Nouveauté</em>' : ''}${x[1]}</h3>${x[2]}</div></li>`).join('')
      + (don ? `<li class="don">${PT.BONUS[don].dessin}<div><h3><em>Nouveau bonus</em>${PT.BONUS[don].nom}</h3>${PT.BONUS[don].dit} ${don === 'coups' ? 'Tu en gagneras d\'autres avec tes étoiles.' : 'Un exemplaire offert.'}</div></li>` : '')
      + (deja ? `<li class="retour">${vue(PYRAMIDE)}<div><h3>Retour aux bases</h3>${deja > 1 ? `Le plateau du niveau ${deja}, mais en bien plus dur.` : 'La pyramide du début, mais en bien plus dur.'}</div></li>` : ''); $('hNeuf').hidden = !$('hNeuf').children.length;
    if (don && !etat.vus.includes('b:' + don)) { etat.vus.push('b:' + don); donner(don); garder(); }      // le premier de chaque bonus est offert avec son explication
    $('hObjets').innerHTML = f.objets.map(pastille).join('') + (saga && !f.sm && !f.si ? '' : `<button type="button" data-objet="-1"><svg viewBox="-62 -38 124 76" aria-hidden="true">${REGLES[0][3]}</svg><span>Les règles d'ici</span></button>`); $('hObjets').hidden = !$('hObjets').children.length;
    $('hJouer').textContent = 'Jouer'; f.dit = ''; choisirBonus(); if (!$('fiche').open) $('fiche').showModal(); $('fiche').scrollTop = 0;
  }
  /* les bonus qui servent sur ce niveau : ceux qu'on possède d'abord, puis ce qu'on pourrait gagner */
  function choisirBonus() {
    const f = fiche, ici = f.mode === 'saga' ? f.sm * NIVEAUX + f.si + 1 : Infinity, u = PT.bonusUtiles(f.base).filter(b => (PT.BONUS[b].des <= ici || f.deja.includes(b)) && (b !== 'memoire' || f.base.memoire)), a = u.filter(b => f.pris.includes(b) || possede(b)), l = [...a, ...u.filter(b => !a.includes(b)).slice(0, Math.max(0, 3 - a.length))];
    $('hBonus').hidden = !l.length; $('hListe').style.setProperty('--b', l.length > 4 ? 3 : l.length); $('hListe').innerHTML = l.map(b => { const mis = f.deja.includes(b), n = possede(b) - (f.pris.includes(b) && !mis ? 1 : 0); return `<button type="button" data-bonus="${b}" aria-pressed="${f.pris.includes(b)}" ${mis || (!possede(b) && !f.pris.includes(b)) ? 'disabled' : ''} aria-label="${PT.BONUS[b].nom}, ${mis ? 'déjà posé' : n === Infinity ? 'illimité' : 'il en reste ' + n}">${PT.BONUS[b].dessin}<b>${mis ? '✓' : n === Infinity ? '∞' : n}</b><span>${PT.BONUS[b].nom}</span></button>`; }).join('');
    $('hDit').textContent = f.dit || (f.pris.length ? 'Bonus posé : la plus belle étoile possible est l\'or.' : 'Touche un bonus pour le poser sur ce niveau.');
    const neuf = f.pris.some(b => !f.deja.includes(b)); $('hJouer').textContent = f.encours && !neuf ? 'Reprendre' : 'Jouer'; $('hZero').hidden = !(f.encours && !neuf);
  }
  function jouerFiche(zero) {
    const f = fiche; if (!f) return; const neufs = f.pris.filter(b => !f.deja.includes(b)); $('fiche').close(); fiche = null;
    if (neufs.length) { if (!illimite()) for (const b of neufs) etat.bonus[b] = Math.max(0, (etat.bonus[b] | 0) - 1); etat.poses[f.cle] = f.pris; }
    etat.vus.push(...reglesDe(f.base).map(r => r[0]).filter(x => !etat.vus.includes(x)));
    if (f.encours && !neufs.length && !zero) return reprendre(f.encours); const abandon = zero && f.encours && f.encours.coups.length >= RATE; lancer(f.mode, f.mode === 'saga' ? { sm: f.sm, si: f.si } : { sn: f.sn, sw: f.sw }); if (abandon) { rater(); secourir(); }
  }
  /* la fiche ne défile jamais : sur un tout petit écran, elle rétrécit */
  /* aucune fenêtre ne défile : sur un petit écran, son contenu rétrécit juste ce qu'il faut, quand elle s'ouvre et chaque fois que son contenu change. Jade se débrouille seule. */
  const CORPS = { fiche: 'hTout', ronde: 'rTout' };
  function caler(d) { if (!d.open || d.id === 'jade') return; const c = $(CORPS[d.id] || d.id); c.style.zoom = ''; for (let z = 1, k = 0; k < 9 && d.scrollHeight > d.clientHeight; k++) c.style.zoom = z *= .94; }
  for (const d of document.querySelectorAll('dialog')) { const montrer = d.showModal; d.showModal = () => { montrer.call(d); caler(d); }; new MutationObserver(() => caler(d)).observe(d, { childList: true, subtree: true, characterData: true }); }
  addEventListener('resize', () => document.querySelectorAll('dialog[open]').forEach(caler));
  $('hObjets').onclick = e => { const b = e.target.closest('[data-objet]'); if (!b) return; const i = +b.dataset.objet; i < 0 ? regles(reglesDe(fiche.base), 'Les règles d\'ici', 'Compris') : regles([fiche.objets[i]], fiche.objets[i][1], 'Compris'); };
  $('hListe').onclick = e => { const b = e.target.closest('[data-bonus]'); if (!b) return; const x = b.dataset.bonus, f = fiche; if (f.deja.includes(x)) return; f.pris = f.pris.includes(x) ? f.pris.filter(y => y !== x) : [...f.pris, x]; f.dit = f.pris.includes(x) ? PT.BONUS[x].dit + (f.encours ? ' Le niveau repart de zéro.' : '') : ''; bruit(f.pris.includes(x) ? 587 : 294, .12, .08); choisirBonus(); $('hListe').querySelector(`[data-bonus="${x}"]`).focus(); };
  $('hJouer').onclick = () => jouerFiche(); $('hZero').onclick = () => jouerFiche(true);
  const jouerSaga = (m, i) => { const l = etat.guide && etat.vus.includes('g:bonjour') && !rec(m, i) ? nouvelles(m * NIVEAUX + i, true) : []; raconter(l, () => ouvrirFiche('saga', { sm: m, si: i })); }, jouerInfini = () => { const q = reprise(), sn = prochaine(), w = Math.max(5, atteint()); ouvrirFiche('epreuve', { sn, sw: q.mode === 'epreuve' && q.coups.length ? q.sw : w }); };

  const arbitre = () => PT.classe.actif() ? PT.classe : PT.versus;      // qui suit le duel : une partie entre amis, ou un match classé
  const sortir = () => { if (duel) return arbitre().abandonner(); if (etat.mode === 'test') { aller('atelier'); PT.atelier.revenir(); } else { deplie = etat.sm; aller('accueil', etat.mode === 'saga' ? 'niveaux' : 'menu'); } };
  /* « Modèle » : sur téléphone, il ouvre le volet. Ailleurs, un appui bref pose le modèle sur le plateau et l'y laisse, un appui long le montre le temps de l'appui. */
  if (TEL) $('bModele').onclick = () => niv.memoire ? revoir() : ouvrirVolet();
  else { let appui = 0; $('bModele').addEventListener('pointerdown', () => { appui = montre() || niv.memoire ? 0 : Date.now(); voirModele(); }); for (const x of ['pointerup', 'pointercancel']) $('bModele').addEventListener(x, () => { if (appui && Date.now() - appui > 380 && montre()) montrer(false); appui = 0; }); $('bModele').onclick = e => { if (!e.detail) voirModele(); }; }
  /* toucher le modèle l'affiche en grand sur le plateau */
  $('cible').onclick = () => { if (!fini()) voirModele(); }; $('pret').onclick = commencer; $('annuler').onclick = annuler; $('passer').onclick = passer; $('refaire').onclick = refaire; $('indice').onclick = () => duel ? arbitre().abandonner() : indice(); $('enjeu').onclick = paliers;
  const feuilleter = m => { if (m < 0 || m >= MONDES) return; if (page === 'niveaux' && toile && Math.abs(m - deplie) < 2) return monter((moiG / NIVEAUX | 0) === m ? moiG : m * NIVEAUX + etapeDe(m)); deplie = m; aller('accueil', 'niveaux'); };
  $('accueil').addEventListener('click', e => { const c = e.target.closest('[data-malle]'); if (c) return PT.ronde.toucherMalle(+c.dataset.malle, () => { const m = +c.dataset.malle; c.outerHTML = PT.ronde.malleCarte(m, carte.mondes[m], carte); }); const b = e.target.closest('[data-i]'), a = e.target.closest('[data-monde]'), p = e.target.closest('[data-page]'); if (b) jouerSaga(+b.dataset.m, +b.dataset.i); else if (e.target.closest('[data-jade]')) bavarder(); else if (e.target.closest('#retrouver')) monter(moiG); else if (e.target.closest('#bAller')) jouerSaga(deplie, etapeDe(deplie)); else if (a) feuilleter(+a.dataset.monde); else if (p) aller('accueil', p.dataset.page); });
  $('niveaux').addEventListener('pointerdown', () => { marche++; });      // toucher la carte arrête la marche du jeton
  $('menu').querySelector('[data-jade]').innerHTML = PT.guide.medaillon(); PT.guide.brancher();
  $('continuer').onclick = () => { const q = reprise(); if (q.mode === 'saga') { deplie = q.sm; aller('accueil', 'niveaux'); if (q.coups.length) jouerSaga(q.sm, q.si); return; } if (q.mode === 'epreuve') return infiniOuvert() || q.coups.length ? jouerInfini() : aller('accueil', 'niveaux'); reprendre({ coups: [], temps: 0, ...q }); };
  $('modes').onclick = e => { const b = e.target.closest('[data-mode]'); if (!b) return; ({ mondes: () => aller('accueil', 'mondes'), infini: jouerInfini, jour: () => PT.defi.ouvrir(), atelier: () => { if (!premium()) return $('premium').showModal(); aller('atelier'); PT.atelier.ouvrir(); } })[b.dataset.mode](); }; $('bCode').onclick = $('pmCode').onclick = () => { $('premium').close(); PT.atelier.codes(); };
  /* après une victoire, retour à la carte : le jeton avance jusqu'à la case suivante, et on touche Jouer quand on veut */
  $('suivant').onclick = () => { $('gagne').close(); if (feteDe !== null) return feter(); if (etat.mode === 'epreuve') { aller('accueil', 'menu'); return jouerInfini(); } if (etat.mode === 'jour' && PT.defi.enLigne) { sortir(); return PT.defi.ouvrir(); } if (etat.mode !== 'saga') return sortir(); const { sm, si } = etat, q = suivantEst; if (!q) return sortir();
    const nouveau = !q.cristal && q.sm !== sm, la = q.sm * NIVEAUX + q.si, ici = q.sm === GRANDS && nouveau ? GRANDS * NIVEAUX - 1 : sm * NIVEAUX + si; if (q.cristal && q.sm !== sm) { deplie = q.sm; return aller('accueil', 'niveaux', q.si); }
    deplie = ici / NIVEAUX | 0; aller('accueil', 'niveaux', ici % NIVEAUX); marcher(ici, la, parler); };
  $('pAnnuler').onclick = () => { $('plein').close(); revenir(etat.coups.slice(0, -10)); secourir(); }; $('pRefaire').onclick = () => { $('plein').close(); refaire(); }; $('pContinuer').onclick = () => { $('plein').close(); secourir(); };
  $('encore').onclick = () => { $('gagne').close(); refaire(); }; $('sortir').onclick = $('gFermer').onclick = () => { $('gagne').close(); if (feteDe !== null) return feter(true); sortir(); };
  /* un monde vient d'être fini en entier : on le dit, et on explique que le cristal est ouvert */
  function feter(sortie) {
    const m = feteDe, v = PT.UNIVERS[m], n = cristaux(m), q = suivantEst, va = q && q.sm !== m; feteDe = null; $('fBete').innerHTML = medaille(v.animal); $('fTitre').textContent = m === GRANDS ? 'Le paradis est fini !' : `Monde ${m + 1} fini !`;
    $('fTexte').textContent = `Les ${NIVEAUX} niveaux ${/^Les /.test(v.titre) ? 'des ' + v.titre.slice(4) : /^Le /.test(v.titre) ? 'du ' + v.titre.slice(3) : 'de ' + v.titre[0].toLowerCase() + v.titre.slice(1)} sont réussis.`;
    $('fCristal').textContent = `Refais ces niveaux en atteignant le but, pile, sans bonus, pour les passer en cristal.${n ? ` Tu en as déjà ${n} sur ${NIVEAUX}.` : ''}`; $('fAller').textContent = va ? q.sm === GRANDS ? 'Découvrir le paradis' : `Aller au monde ${q.sm + 1}` : 'Voir la carte'; $('fChasse').hidden = n === NIVEAUX;
    $('fAller').onclick = () => { $('fete').close(); if (sortie || !va) return sortir(); $('suivant').onclick(); }; $('fFermer').onclick = () => { $('fete').close(); sortir(); };
    $('fChasse').onclick = () => { $('fete').close(); deplie = m; aller('accueil', 'niveaux', RANGS.find(i => etoileDe(m, i) < 4) || 0); }; $('fete').showModal(); [392, 494, 587, 784, 988].forEach((f, i) => bruit(f, .7, .09, i * .12));
  }
  $('jouer').onclick = () => { const tout = $('jouer').textContent === 'Toutes les règles'; $('regles').close(); if (tout) pageRegles(true); };
  $('affichage').onclick = e => { const b = e.target.closest('[data-vue]'); if (!b) return; etat.vue = b.dataset.vue; volet = false; majOptions(); garder(); changerVue(); };
  $('oRegles').onclick = () => { $('options').close(); pageRegles(); };
  $('tourne').onclick = e => { const b = e.target.closest('button'); if (b) { bruit('choix'); feuilleterRegles(+b.dataset.tourne); } };
  $('regles').addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); feuilleterRegles(d); } });
  { let x = null, y = 0; const R = $('regles'); R.addEventListener('touchstart', e => { x = e.touches[0].clientX; y = e.touches[0].clientY; }, { passive: true }); R.addEventListener('touchend', e => { if (x === null) return; const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y; x = null; if (Math.abs(dx) > 45 && Math.abs(dx) > 1.5 * Math.abs(dy)) feuilleterRegles(dx < 0 ? 1 : -1); }); }
  addEventListener('resize', () => { if ($('regles').open) { feuille = 0; relier(); } });
  const majOptions = () => { PT.NEUVES = neuves(); poserVue(); for (const b of $('affichage').querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.vue === vueDe()); $('oSymboles').setAttribute('aria-checked', neuves()); $('oTrait').setAttribute('aria-checked', etat.trait); $('oJade').setAttribute('aria-checked', etat.guide); $('oMusique').setAttribute('aria-checked', etat.musique); $('oSon').setAttribute('aria-checked', etat.son); };
  $('oSymboles').onclick = () => { etat.cases = !neuves(); majOptions(); garder(); if (ecran === 'partie') { dessiner(); rafraichir(); } };
  $('oTrait').onclick = () => { etat.trait = !etat.trait; majOptions(); garder(); if (ecran === 'partie') viserJeton(); };
  $('oJade').onclick = () => { etat.guide = !etat.guide; majOptions(); garder(); signaler(); };
  $('oMusique').onclick = () => { etat.musique = !etat.musique; PT.musique(etat.musique); majOptions(); garder(); };
  $('oSon').onclick = () => { etat.son = !etat.son; majOptions(); garder(); bruit(440); };
  document.addEventListener('click', e => {
    const o = e.target.closest('[data-ouvre]'), f = e.target.closest('[data-ferme]');
    if (o) o.dataset.ouvre === 'regles' ? pageRegles() : (majOptions(), $('options').showModal());
    if (f) f.closest('dialog').close();
    if (e.target.closest('[data-retour]')) ecran === 'partie' ? sortir() : aller('accueil', 'menu');
  });
  /* pour les créateurs : cinq touches sur le titre ouvrent ou referment tous les niveaux */
  let touches = [];
  document.querySelector('h1').onclick = () => { const t = Date.now(); touches = touches.filter(x => t - x < 2500).concat(t); if (touches.length < 5) return; touches = []; etat.tout = !etat.tout; garder(); accueil(); $('t1').textContent = ''; bruit(etat.tout ? 587 : 220, .3); };
  addEventListener('keydown', e => {
    if (ecran !== 'partie' || document.querySelector('dialog[open]') || e.altKey) return;
    const k = e.key.toLowerCase(), f = { arrowleft: [-.22, 0], arrowright: [.22, 0], arrowup: [0, .22], arrowdown: [0, -.22] }[k];
    if (f && niv.plateau.volume && !e.target.closest('.pion')) { e.preventDefault(); return pivoter(...f); }
    if (k === 'z' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); annuler(); }
    else if (e.ctrlKey || e.metaKey) return;
    else if (k === 'u') annuler(); else if (k === 'r') refaire(); else if (k === 'p') passer(); else if (k === 'i' && !duel && !$('indice').disabled) indice(); else if (k === 'm') voirModele(); else if (k === 'escape') montre() && !souvenir ? montrer(false) : sortir();
  });
  /* le navigateur n'autorise le son qu'après un premier geste */
  const premier = () => { if (etat.musique) PT.musique(true); removeEventListener('pointerdown', premier, true); removeEventListener('keydown', premier, true); };
  addEventListener('pointerdown', premier, true); addEventListener('keydown', premier, true);

  /* ce que l'atelier utilise */
  PT.jeu = {
    get etat() { return etat; }, garder, aller, coche, atteint: () => { const w = atteint(); return w < 5 ? 5 : w < 10 ? 6 : w < 11 ? 8 : 10; }, jour: aujourdhui, defi: () => lancer('jour', { jour: aujourdhui() }),
    /* ce que le compte utilise : remplacer toute la sauvegarde, ou repartir de zéro (null) */
    get ecran() { return ecran; },
    get garde() { return aGarder(); },
    /* le compte connecté est celui d'un créateur (compte.js) : on redessine l'accueil si ça change */
    ouvrir: oui => { if (oui === createur) return; createur = oui; if (ecran === 'accueil') aller('accueil'); },
    adopter: s => { const la = duel && part(); etat = { ...NEUF(), son: etat.son, musique: etat.musique, vue: etat.vue, symboles: etat.symboles, cases: etat.cases, trait: etat.trait, guide: etat.guide, pseudo: etat.pseudo }; adopter(s); if (la) { solo = part(); Object.assign(etat, la); } garder(); if (ecran === 'accueil') aller('accueil'); },
    /* ce que le versus utilise : jouer un niveau contre la montre, revenir à l'accueil, rappeler les règles spéciales */
    versus: (q, titre, passe = 0) => { if (!solo) solo = part(); duel = { niv: q, titre, debut: Date.now() - passe }; etat.mode = 'versus'; charger(); },
    finVersus: () => { if (solo) Object.assign(etat, solo); duel = solo = null; niv = null; aller('accueil', 'menu'); },
    /* ce qu'un signalement raconte : le niveau en cours (ou celui laissé en route), les coups joués */
    partie: () => { const la = ecran === 'partie' && niv, T = { saga: () => `Niveau ${numero(etat.sm, etat.si)}${etat.sm === GRANDS ? ' du paradis' : ''}`, epreuve: () => `Épreuve ${etat.sn} (force ${etat.sw})`, jour: () => `Défi du ${etat.jour.split('-').reverse().join('/')}`, code: () => `Niveau reçu ${etat.code ? etat.code.id : ''}`, test: () => 'Essai d\'atelier', versus: () => 'Versus' }; return { enCours: !!la, ou: la && T[etat.mode] ? T[etat.mode]() : ecran === 'atelier' ? 'Atelier' : '', coups: la ? `${etat.coups.length} joués, ${etat.plus} d'aide, but ${niv.par || '?'}, étape ${etape + 1}${fini() ? ', fini' : ''}` : '', joues: la ? etat.coups.map(c => c.join('>')).join(' ') : '', bonus: la ? poses().join(', ') : '' }; },
    /* ce que la ronde des jours utilise */
    numeroJour, libre, ouSuisJe, mondeOuvert, defiOuvert, infiniOuvert, desBonus, bonusOuvert, donner, gemmes, dores: m => RANGS.filter(i => etoileDe(m, i) >= 3).length, raconter: (l, puis) => { bruit(494, .25, .06); bruit(740, .35, .05, .1); PT.guide.dire(l, puis); },
    durOuvert: () => PT.UNIVERS.some((_, m) => mondeOuvert(m) && RANGS.some(i => durete(m, i) && niveauOuvert(m, i))), aAmeliorer: () => PT.UNIVERS.reduce((s, _, m) => s + RANGS.filter(i => rec(m, i) && etoileDe(m, i) < (mondeFini(m) ? 4 : 3)).length, 0),
    rappels: q => REGLES.slice(3).filter(r => r[4](q)).map(r => `<li>${vue(r[3])}<div><h3>${r[1]}</h3>${r[2].split(/(?<=[.]) /).slice(...(r[0] === 'echange' ? [1] : [0, 1])).join(' ').replace('En plus, une', 'Une')}</div></li>`).join(''), bruit, dire,
    tester: (q, solution, reussi) => { essai = { niv: q, solution, reussi }; etat.mode = 'test'; charger(); },
    recu: (code, id, sol) => lancer('code', { code: { code, id, sol } })
  };

  /* ---------- démarrage : on reprend les réglages, les étoiles et la partie en cours ---------- */
  /* des niveaux refaits depuis : on garde leurs étoiles, mais pas leurs anciens records, qui n'ont plus de sens */
  PT.actualiser = s => {
    if (!s || !s.records) return s;
    /* la saga entièrement refaite : ce qui était fini le reste, avec une étoile de bronze, mais les records ne valaient que pour les anciens niveaux */
    if ((s.refait | 0) < 4) { for (const k in s.records) if (/^s(\d+-|inf-)/.test(k)) { if (k[1] === 'i') delete s.records[k]; else if (Array.isArray(s.records[k])) s.records[k] = [null, null, 1]; } for (const g of [s, s.saga]) if (g && ['saga', 'epreuve'].includes(g.mode)) { g.coups = []; g.temps = 0; g.gagne = false; } for (const g of [s, s.saga]) if (g && g.mode === 'bases') { g.mode = 'saga'; g.coups = []; g.temps = 0; g.gagne = false; } for (const k of ['sb', 'bases', 'aide']) delete s[k]; }
    /* puis une partie des niveaux seulement (PT.REFAITS, une liste par mise à jour à partir de la 6) : la même chose, pour ceux-là et pour l'infini */
    if ((s.refait | 0) < 8) { const vu = s.refait | 0, liste = PT.REFAITS.filter((_, k) => vu < 6 + k).flat(), neuf = (m, i) => liste.includes(m * NIVEAUX + i); for (const k in s.records) { const x = /^s(\d+)-(\d+)$/.exec(k); if (/^sinf-/.test(k)) delete s.records[k]; else if (x && neuf(x[1] - 1, +x[2]) && Array.isArray(s.records[k])) s.records[k] = [null, null, 1]; } for (const g of [s, s.saga]) if (g && (g.mode === 'epreuve' || g.mode === 'saga' && neuf(g.sm, g.si + 1))) { g.coups = []; g.temps = 0; g.gagne = false; } }
    if ((s.refait | 0) >= 1) { s.refait = 8; return s; } const change = k => /^(6-\d+|7-9|8-9|10-8|inf-.*\+\d+)$/.test(k); s.refait = 8;
    for (const k in s.records) if (change(k) && Array.isArray(s.records[k])) s.records[k] = [null, null, s.records[k][2]];
    if ((s.mode === 'modele' && change(`${s.m + 1}-${s.i + 1}`)) || (s.mode === 'infini' && s.monde > 5)) { s.coups = []; s.temps = 0; s.gagne = false; }
    return s;
  };
  /* reprend une sauvegarde, quelle que soit sa version, et répare ce qui cloche */
  const adopter = s => {
    if (s && s.records && typeof s.records === 'object') {
      if ((s.v || 1) < 2) { if (s.m === 3) { s.m = 0; s.i = 0; s.coups = []; } s.n = 1; for (const k in s.records) if (k.startsWith('inf-')) delete s.records[k]; }   // première version : l'infini a changé
      if (s.v !== 3) {   // avant le chrono : un record valait [coups, étoiles]. Les niveaux refaits gardent l'étoile « fini », les autres aussi celle des coups.
        s.coups = []; s.temps = 0; s.gagne = false;
        for (const k in s.records) { const [m, i] = k.split('-').map(Number), c = s.records[k][0], pareil = m === 1 && ![8, 9].includes(i); s.records[k] = [pareil ? c : null, null, pareil && c <= Math.ceil(PT.niveau(0, i - 1).solution.length * 1.2) ? 3 : 1]; }
      }
      etat = { ...etat, ...PT.actualiser(s), v: 3 }; { const g = etat.saga; delete etat.saga; if (g && ['saga', 'epreuve'].includes(g.mode)) for (const k of EN_COURS) etat[k] = g[k]; }
    }
    const borne = (v, a, b) => Math.min(b, Math.max(a, v | 0));
    etat.sm = borne(etat.sm, 0, MONDES - 1); etat.si = borne(etat.si, 0, NIVEAUX - 1); etat.sn = Math.max(1, etat.sn | 0); etat.sw = borne(etat.sw, 5, GRANDS); etat.m = borne(etat.m, 0, ANCIENS - 1); etat.monde = borne(etat.monde, 5, ANCIENS); etat.pseudo = String(etat.pseudo || ''); { const d = etat.defi; if (!d || typeof d.jour !== 'string' || !(d.temps > 0) || !(d.coups > 0)) etat.defi = null; } if (!['plein', 'modele'].includes(etat.vue)) etat.vue = null; if (typeof etat.symboles !== 'boolean') etat.symboles = null; if (typeof etat.cases !== 'boolean') etat.cases = null; etat.trait = etat.trait === true; etat.guide = etat.guide !== false; etat.tourne = etat.tourne === true; etat.i = borne(etat.i, 0, 9); etat.n = Math.max(1, etat.n | 0); etat.temps = Math.max(0, +etat.temps || 0);
    for (const k of ['vus', 'coups', 'miens']) if (!Array.isArray(etat[k])) etat[k] = [];
    etat.plus = borne(etat.plus, 0, 9999); etat.gratuits = borne(etat.gratuits, 0, PT.BONUS_INDICES); etat.coffre = borne(etat.coffre, 0, CRANS); etat.defait = etat.defait === true;
    { const o = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {}, B = {}, Q = {}; for (const b in PT.BONUS) if (o(etat.bonus)[b] > 0) B[b] = borne(etat.bonus[b], 0, 999); for (const [k, l] of Object.entries(o(etat.poses))) if (Array.isArray(l)) { const v = l.filter(b => PT.BONUS[b]); if (v.length) Q[k] = v; } etat.bonus = B; etat.poses = Q; for (const c of ['peine', 'mains']) etat[c] = Object.fromEntries(Object.entries(o(etat[c])).filter(([k, v]) => /^s\d+-\d+$/.test(k) && v > 0).map(([k, v]) => [k, borne(v, 0, 99)])); }
    { const o = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {}, j = x => /^\d{4}-\d\d-\d\d$/.test(x) ? x : '', r = o(etat.ronde), q = o(etat.quetes), l = (Array.isArray(q.l) ? q.l : []).filter(x => Array.isArray(x) && PT.ronde.connait(x[0])).map(([k, a, b, p]) => [k, borne(a, 0, 999), borne(b, 1, 999), borne(p, 0, GRANDS)]); etat.ronde = { n: borne(r.n, 0, 99999), jour: j(r.jour), faux: borne(r.faux, 0, 99) }; etat.quetes = { jour: j(q.jour), l: l.length === 3 ? l : [] }; etat.coffres = Object.fromEntries(Object.entries(o(etat.coffres)).filter(([m, v]) => v && PT.UNIVERS[m]).map(([m]) => [m, 1])); }
    if (!['saga', 'epreuve', 'jour', 'code'].includes(etat.mode) || (etat.mode === 'code' && !etat.code)) { etat.mode = 'saga'; etat.coups = []; etat.temps = 0; etat.gagne = false; }
    for (const k in etat.records) { const r = etat.records[k], bon = x => x === null || (Number.isFinite(x) && x >= 0); if (!Array.isArray(r) || r.length !== 3 || !bon(r[0]) || !bon(r[1]) || !(r[2] >= 1 && r[2] <= 15)) delete etat.records[k]; }
  };
  const demarrer = d => {
    let s = d && d.records ? d : null;
    if (!s) try { s = JSON.parse(localStorage.getItem(CLE)); } catch { }
    /* la première fois, une copie de la partie de l'ancienne version, au cas où */
    try { const vieux = localStorage.getItem(CLE), cle = 'power-talisman-avant-saga' + PT.profil; if (vieux && !vieux.includes('"sm":') && !localStorage.getItem(cle)) localStorage.setItem(cle, vieux); } catch { }
    adopter(s); majOptions(); aller('accueil');
    PT.atelier.demarrer();
  };
  if (PT.profil) document.title += ' · joueur ' + PT.profil.slice(1); $('cDeux').hidden = !!(PT.profil || window.claude);      // un 2e joueur, dans son propre onglet, avec sa propre sauvegarde
  addEventListener('DOMContentLoaded', () => {
    const h = window.claude && window.claude.hot;
    if (h && h.snapshot) h.snapshot(() => etat);
    if (h && h.ready) h.ready(demarrer); else demarrer(h && h.data);
  });
}
