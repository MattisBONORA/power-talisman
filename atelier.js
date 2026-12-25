/* Power Talisman — atelier : dessiner un niveau, le vérifier, le publier avec un code, et jouer ceux des autres. */
{
  const $ = id => document.getElementById(id), { U, R } = PT, PAS = 2.4, COLS = 7, LIGNES = 8, AXE = PAS * (COLS - 1) / 2, MILIEU = PAS * (LIGNES - 1) / 2, ECART = 3.6, ECART_PONT = 4.6, MAX = 24;
  const ETAPES = ['Cases', 'Traits', 'Jetons', 'Départ', 'Publier'];
  const TITRES = ['Place les cases de ton plateau', 'Relie les cases entre elles', 'Compose le modèle à retrouver', 'Mélange pour créer le départ', 'Donne un nom et publie'];
  const neuf = () => ({ nom: '', ronds: {}, types: {}, liens: [], but: {}, depart: null, solution: null, sym: true, etape: 0 });
  let b = neuf(), pile = [], outil = ['case', '-', 'dragon'], choix = null, travail = 0, aVenir = null;   // choix : case touchée en premier

  const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), dire = t => { $('aMessage').textContent = t; };
  const garder = () => { PT.jeu.etat.brouillon = b; PT.jeu.garder(); };
  const photo = () => { pile.push(JSON.stringify(b)); if (pile.length > 80) pile.shift(); };
  const special = k => b.types[k] === 'rds' || b.types[k] === 'monstre';
  const reflet = k => { const [x, y] = b.ronds[k]; return Object.keys(b.ronds).find(q => Math.abs(b.ronds[q][0] - (2 * AXE - x)) < .15 && Math.abs(b.ronds[q][1] - y) < .15); };
  const plateau = () => ({ ronds: b.ronds, liens: b.liens, rds: Object.keys(b.ronds).filter(k => b.types[k] === 'rds'), monstre: Object.keys(b.ronds).find(k => b.types[k] === 'monstre'), cle: Object.keys(b.ronds).find(k => b.types[k] === 'cle') });
  const niveau = () => JSON.parse(JSON.stringify({ nom: b.nom, plateau: plateau(), but: b.but, depart: b.depart || b.but }));
  const perime = () => { b.depart = b.solution = null; travail++; };   // le plateau a changé : le départ est à refaire

  /* ---------- modifications ---------- */
  function ajouterCase(x, y, type) {
    if (Object.keys(b.ronds).length >= MAX) return `${MAX} cases au maximum.`;
    if (Object.values(b.ronds).some(q => dist(q, [x, y]) < ECART)) return 'Trop près d\'une autre case.';
    if (b.liens.some(s => surTrait([x, y], s))) return 'Un trait passe déjà ici.';
    let n = 0; while ('N' + n in b.ronds) n++; const k = 'N' + n; b.ronds[k] = [+x.toFixed(1), +y.toFixed(1)]; typer(k, type);
  }
  function surTrait(q, s, exc = []) { const l = PT.lireLien(s); if (exc.includes(l.a) || exc.includes(l.b)) return false; return passe(q, b.ronds[l.a], b.ronds[l.b]); }
  const passe = (q, u, v) => { const L = dist(u, v), t = ((q[0] - u[0]) * (v[0] - u[0]) + (q[1] - u[1]) * (v[1] - u[1])) / L / L; return t > 0 && t < 1 && dist(q, [u[0] + t * (v[0] - u[0]), u[1] + t * (v[1] - u[1])]) < 1.9; };
  function typer(k, type) {
    if (type === 'monstre' || type === 'cle') for (const q in b.types) if (b.types[q] === type) delete b.types[q];
    if (type === 'case') delete b.types[k]; else b.types[k] = type;
    if (special(k)) delete b.but[k];
  }
  function retirerCase(k) { delete b.ronds[k]; delete b.types[k]; delete b.but[k]; b.liens = b.liens.filter(s => { const l = PT.lireLien(s); return l.a !== k && l.b !== k; }); }
  const trouver = (x, y) => b.liens.findIndex(s => { const l = PT.lireLien(s); return (l.a === x && l.b === y) || (l.a === y && l.b === x); });
  function relier(x, y, t) {                       // crée le trait, ou change sa sorte
    const i = trouver(x, y), s = t === '!' ? `${x}-${y}!` : x + t + y;
    if (t === 'x') { if (i >= 0) b.liens.splice(i, 1); return; }
    const p = b.ronds[x], q = b.ronds[y];
    if (t === '~' && dist(p, q) < ECART_PONT) return 'Trop court pour un pont : écarte les deux cases.';
    if (Object.keys(b.ronds).some(k => k !== x && k !== y && passe(b.ronds[k], p, q))) return 'Une case est sur le chemin.';
    if (i < 0 && b.liens.length >= 60) return '60 traits au maximum.';
    i < 0 ? b.liens.push(s) : b.liens[i] = s;
  }
  function avecReflet(x, y, t) {
    const e = relier(x, y, t), a = b.sym && reflet(x), c = b.sym && reflet(y);
    if (!e && a && c && a !== c && !((a === x && c === y) || (a === y && c === x))) relier(a, c, t);
    return e;
  }
  function voisines() {                            // relie chaque case à ses plus proches, sans croisement ni case traversée
    const ks = Object.keys(b.ronds), l = [], croise = (a, c, d, e) => { const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); return o(a, c, d) * o(a, c, e) < 0 && o(d, e, a) * o(d, e, c) < 0; };
    ks.forEach((x, i) => ks.slice(i + 1).forEach(y => { const d = dist(b.ronds[x], b.ronds[y]); if (d < 7.300) l.push([d, x, y]); }));
    for (const [, x, y] of l.sort((p, q) => p[0] - q[0])) {
      if (trouver(x, y) >= 0 || b.liens.some(s => { const m = PT.lireLien(s); return croise(b.ronds[x], b.ronds[y], b.ronds[m.a], b.ronds[m.b]); })) continue;
      relier(x, y, '-');
    }
  }
  function forme(i) {
    const { p, liens } = PT.tracer(PT.FORMES[i]), y = p.map(q => q[1]), dy = MILIEU - (Math.min(...y) + Math.max(...y)) / 2, garde = { nom: b.nom, sym: b.sym, etape: b.etape };
    b = { ...neuf(), ...garde }; p.forEach((q, k) => b.ronds['N' + k] = [+(q[0] + AXE).toFixed(1), +(q[1] + dy).toFixed(1)]); b.liens = liens.map(([u, v]) => `N${u}-N${v}`);
  }

  /* ---------- touches sur le plateau ---------- */
  function toucherCase(k) {
    const e = b.etape;
    if (e === 0) {
      photo(); const m = b.sym && reflet(k), t = outil[0], deja = b.types[k] || 'case';
      if (t === 'gomme') { retirerCase(k); if (m && m !== k) retirerCase(m); } else { const v = deja === t ? 'case' : t; typer(k, v); if (m && m !== k && v !== 'monstre' && v !== 'cle') typer(m, v); }
      perime(); return fin('');
    }
    if (e === 1) {
      if (!choix) { choix = k; dessiner(); return dire('Touche maintenant l\'autre case.'); }
      if (choix === k) { choix = null; dessiner(); return dire(''); }
      const x = choix; choix = null; return tracer(x, k);
    }
    if (e === 2) {
      if (special(k)) return dire('Pas de jeton ici : cette case doit rester libre au départ.');
      photo(); const p = outil[2], ici = b.but[k];
      if (p === 'gomme' || ici === p) delete b.but[k];
      else { for (const q in b.but) if (b.but[q] === p) delete b.but[q]; b.but[k] = p; const reste = PT.JETONS_CODE.filter(j => !Object.values(b.but).includes(j)); outil[2] = reste.find(j => PT.JETONS_CODE.indexOf(j) > PT.JETONS_CODE.indexOf(p)) || reste[0] || p; }
      perime(); return fin('');
    }
    if (e === 3) {
      if (special(k)) return dire('Cette case reste vide au départ.');
      if (!choix) { choix = k; dessiner(); return dire('Touche la case avec qui échanger.'); }
      const x = choix; choix = null; if (x === k) { dessiner(); return dire(''); }
      photo(); const d = b.depart || (b.depart = { ...b.but }), p = d[x], q = d[k]; delete d[x]; delete d[k]; if (q) d[x] = q; if (p) d[k] = p; b.solution = null;
      fin('Je vérifie que c\'est faisable…'); return verifier();
    }
  }
  function tracer(x, y) { photo(); const e = avecReflet(x, y, outil[1]); if (e) pile.pop(); else perime(); fin(e || ''); }
  function toucherTrait(i) {
    const l = PT.lireLien(b.liens[i]), t = outil[1]; if (b.etape !== 1) return; choix = null;
    l.sens && t === '>' ? tracer(l.b, l.a) : tracer(l.a, l.b);
  }
  function toucherPoint(x, y) {
    if (b.etape !== 0) return; if (outil[0] === 'gomme') return dire('Touche une case pour l\'effacer.');
    photo(); const m = 2 * AXE - x, e = ajouterCase(x, y, outil[0]); if (e) { pile.pop(); return dire(e); }
    if (b.sym && Math.abs(m - x) > .1 && !['monstre', 'cle'].includes(outil[0])) ajouterCase(m, y, outil[0]);
    perime(); fin('');
  }
  const fin = t => { garder(); dessiner(); outils(); dire(t); };

  /* ---------- vérification et mélange ---------- */
  const tranches = (moi, f) => { const pas = () => { if (moi !== travail) return; const t = performance.now(); let r; do r = f(); while (r === undefined && performance.now() - t < 14); if (r === undefined) setTimeout(pas); }; setTimeout(pas); };
  function verifier() {
    const moi = ++travail, niv = niveau(); let e = 0, s = null;
    if (PT.gagne(niv.depart, niv.but)) return dire('Le départ est identique au modèle : mélange les jetons.');
    tranches(moi, () => {
      s = s || PT.solveur(niv.plateau, PT.debut(niv), niv.but, ...PT.ESSAIS[e]); const c = s.avancer(300); if (c === undefined) return;
      if (c === null) { if (s.coupe && ++e < PT.ESSAIS.length) { s = null; return; } outils(); dire(s.coupe ? 'Je n\'ai pas trouvé de solution. Réussis-le toi-même avec « Essayer » pour pouvoir le publier.' : 'Impossible à finir : change le départ ou ajoute des traits.'); return true; }
      b.solution = c; garder(); outils(); dire(`Faisable en ${c.length} coups.`); return true;
    });
  }
  function melanger(vise, nom) {
    const pb = probleme(); if (pb) return dire(pb);
    photo(); const moi = ++travail, base = niveau(), fini = performance.now() + (vise > 30 ? 6000 : 3000); let mieux = null, k = Math.random() * 1e9 | 0, s = null, niv = null;
    dire('Je mélange…'); $('aOutils').querySelectorAll('[data-melange]').forEach(x => x.setAttribute('aria-pressed', x.dataset.melange === nom));
    tranches(moi, () => {
      if (performance.now() > fini || (mieux && Math.abs(mieux[1].length - vise) < 3)) {
        if (!mieux) { dire('Je n\'arrive pas à mélanger ce plateau : ajoute des traits ou libère une case.'); return true; }
        b.depart = Object.fromEntries(Object.entries(mieux[0]).filter(e => e[1])); b.solution = mieux[1]; fin(`Mélangé. Faisable en ${mieux[1].length} coups.`); return true;
      }
      if (!s) { const r = PT.hasard(k++), d = PT.melanger(base.plateau, base.but, vise * 2 + r() * vise * 8 | 0, r); if (!d || PT.gagne(d, base.but)) return; niv = { ...base, depart: d }; s = PT.solveur(niv.plateau, PT.debut(niv), niv.but, 3, 9000); }
      const c = s.avancer(300); if (c === undefined) return; s = null;
      if (c && c.length && (!mieux || Math.abs(c.length - vise) < Math.abs(mieux[1].length - vise))) mieux = [niv.depart, c];
    });
  }
  function probleme() {
    const ks = Object.keys(b.ronds), n = Object.keys(b.but).length;
    if (ks.length < 4) return 'Il faut au moins 4 cases.';
    if (!b.liens.length) return 'Relie d\'abord les cases (étape Traits).';
    const seule = ks.find(k => !b.liens.some(s => { const l = PT.lireLien(s); return l.a === k || l.b === k; })); if (seule) return 'Une case n\'est reliée à rien.';
    if (n < 2 || !Object.values(b.but).some(PT.estAnimal)) return 'Place au moins 2 jetons, dont un animal (étape Jetons).';
    if (n >= ks.length) return 'Laisse au moins une case vide pour pouvoir bouger.';
    if (b.liens.some(s => s.includes('=')) && !b.types[plateau().cle]) return 'Il y a un cadenas mais pas de clé (étape Cases).';
  }

  /* ---------- dessin ---------- */
  function dessiner() {
    const pl = plateau(), e = b.etape, t = $('toile'), coins = { ronds: { ...b.ronds, a: [0, 0], z: [2 * AXE, 2 * MILIEU] } }, bo = PT.boite(e ? (Object.keys(b.ronds).length > 1 ? pl : coins) : coins, R + 12);
    const { fond, dessus } = PT.dessinerTraits(pl), pos = e === 3 ? b.depart || b.but : b.but; let points = '';
    if (e === 0) for (let i = 0; i < COLS; i++) for (let j = 0; j < LIGNES; j++) {
      const x = i * PAS, y = j * PAS; if (Object.values(b.ronds).some(q => dist(q, [x, y]) < ECART)) continue;
      points += `<circle class="point" cx="${x * U}" cy="${y * U}" r="4.500"/><circle class="zone" data-x="${x.toFixed(1)}" data-y="${y.toFixed(1)}" cx="${x * U}" cy="${y * U}" r="23" tabindex="0" role="button" aria-label="Point libre, colonne ${i + 1}, ligne ${j + 1}"/>`;
    }
    const zones = e === 1 ? b.liens.map((s, i) => { const l = PT.lireLien(s), [x1, y1] = b.ronds[l.a], [x2, y2] = b.ronds[l.b]; return `<path d="M${x1 * U} ${y1 * U}L${x2 * U} ${y2 * U}" data-l="${i}" fill="none" stroke="transparent" stroke-width="30" style="cursor:pointer"/>`; }).join('') : '';
    t.setAttribute('viewBox', bo.join(' ')); t.style.touchAction = 'none';
    t.innerHTML = (e ? PT.rosace(bo) : b.sym ? `<path d="M${AXE * U} ${bo[1] + 14}V${bo[1] + bo[3] - 14}" stroke="#dcb264" stroke-opacity=".3" stroke-width="1.500" stroke-dasharray="3 7" fill="none"/>` : '') + points + fond + zones
      + Object.keys(b.ronds).map((k, i) => { const [x, y] = b.ronds[k], p = pos[k], n = p ? PT.NOMS[p] : { rds: 'RDS', monstre: 'Case monstre', cle: 'Case clé' }[b.types[k]] || 'Case vide';
        return `<g class="case-a${choix === k ? ' choisi' : ''}" data-c="${k}" transform="translate(${(x * U).toFixed(1)} ${(y * U).toFixed(1)})" tabindex="0" role="button" aria-label="${n}, case ${i + 1}">${PT.dessinerCase(pl, k, e >= 3 ? b.but[k] : '')}${p ? PT.jeton(p) : ''}${b.types[k] === 'cle' ? PT.insigneCle : ''}<circle class="appel" r="${R + 3}"/></g>`; }).join('') + dessus;
    for (const g of t.querySelectorAll('.lien')) g.classList.add('libre');
    if (aVenir) { const g = t.querySelector(aVenir); if (g) g.focus({ preventScroll: true }); aVenir = null; }
  }

  const bouton = (attr, t, on) => `<button ${attr} aria-pressed="${!!on}">${t}</button>`;
  function outils() {
    const e = b.etape, o = $('aOutils'), vide = !Object.keys(b.ronds).length;
    $('aEtape').textContent = TITRES[e]; $('aAnnuler').disabled = !pile.length; $('aVider').disabled = vide;
    $('aEtapes').innerHTML = ETAPES.map((x, i) => `<button data-e="${i}" ${i === e ? 'aria-current="step"' : ''}>${x}</button>`).join('');
    const suite = `<button class="or" data-suite>${ETAPES[e + 1] ? 'Continuer : ' + ETAPES[e + 1].toLowerCase() : ''}</button>`;
    const defile = o.querySelector('.formes') ? o.querySelector('.formes').scrollLeft : 0;
    o.innerHTML = e === 0 ? `<div class="rangee formes" role="group" aria-label="Partir d'une forme">${PT.FORMES.map((f, i) => { const { p, liens } = PT.tracer(f); return `<button class="vignette" data-forme="${i}" aria-label="${f.nom}" title="${f.nom}">${PT.constellation(p, liens)}</button>`; }).join('')}</div>
      <div class="rangee" role="group" aria-label="Sorte de case">${[['case', 'Case'], ['rds', 'RDS'], ['monstre', 'Monstre'], ['cle', 'Clé'], ['gomme', 'Gomme']].map(([v, n]) => bouton(`data-outil="${v}"`, n, outil[0] === v)).join('')}</div>
      <div class="rangee">${bouton('data-sym', 'Symétrie', b.sym)}${suite}</div>`
      : e === 1 ? `<div class="rangee" role="group" aria-label="Sorte de trait">${[['-', 'Normal'], ['~', 'Pont'], ['>', 'Sens'], ['=', 'Cadenas'], ['!', 'Rouge'], ['x', 'Gomme']].map(([v, n]) => bouton(`data-outil="${v}"`, n, outil[1] === v)).join('')}</div><div class="rangee"><button data-voisines>Tout relier</button>${bouton('data-sym', 'Symétrie', b.sym)}</div>${suite}`
      : e === 2 ? `<div class="jetons" role="group" aria-label="Jetons">${PT.JETONS_CODE.map(p => `<button data-outil="${p}" aria-pressed="${outil[2] === p}" class="${Object.values(b.but).includes(p) ? 'pose' : ''}" aria-label="${PT.NOMS[p]}" title="${PT.NOMS[p]}"><svg viewBox="-28 -28 56 56">${PT.jeton(p)}</svg></button>`).join('')}${`<button data-outil="gomme" aria-pressed="${outil[2] === 'gomme'}" aria-label="Gomme" title="Gomme"><svg viewBox="-28 -28 56 56"><circle r="25" fill="#0a2625" stroke="#dcb264" stroke-width="2"/><path d="M-9 -9L9 9M9 -9L-9 9" stroke="#f7e2a4" stroke-width="4" stroke-linecap="round"/></svg></button>`}</div><div class="rangee"><button data-hasard>Au hasard</button>${suite}</div>`
      : e === 3 ? `<div class="rangee" role="group" aria-label="Mélanger">${[['facile', 'Facile'], ['moyen', 'Moyen'], ['dur', 'Difficile']].map(([v, n]) => `<button data-melange="${v}" aria-pressed="false">${n}</button>`).join('')}</div><div class="rangee"><button data-essai ${b.depart ? '' : 'disabled'}>Essayer</button>${suite}</div>`
      : `<label for="aNom">Nom du niveau</label><input id="aNom" maxlength="24" autocomplete="off" placeholder="Le secret du tigre"><div class="rangee"><button data-essai ${b.depart ? '' : 'disabled'}>Essayer</button><button class="or" data-publier ${b.solution ? '' : 'disabled'}>Publier</button></div>`;
    if (e === 0) o.querySelector('.formes').scrollLeft = defile;
    if (e === 4) { $('aNom').value = b.nom; $('aNom').oninput = x => { b.nom = x.target.value; garder(); }; }
  }
  function etape(e) {
    travail++; choix = null; b.etape = e; garder(); dessiner(); outils(); const pb = e > 2 && probleme();
    dire(pb || ['Touche un point pour poser une case, ou pars d\'une forme.', 'Touche deux cases pour les relier, ou un trait pour le changer.', 'Choisis un jeton, puis touche sa case.', 'Choisis une difficulté, ou échange deux jetons à la main.', b.solution ? `Prêt : ${Object.keys(b.but).length} jetons, faisable en ${b.solution.length} coups.` : 'Il manque un départ vérifié : passe par l\'étape Départ.'][e]);
    if (e === 3 && !b.depart && !pb) melanger(24, 'moyen');
  }

  /* ---------- publication ---------- */
  const NOMS_CODE = ['TIGRE', 'DRAGON', 'LAPIN', 'SERPENT', 'MOUTON', 'BOEUF', 'CHEVAL', 'CHIEN', 'COQ', 'RAT', 'SINGE', 'COCHON'];
  let base = null;                                 // espace partagé du jeu en ligne ; absent hors ligne ou sans compte
  const partage = () => base = base || Promise.race([(async () => { try { return window.claude && window.claude.use ? await window.claude.use('db') : null; } catch { return null; } })(), new Promise(r => setTimeout(r, 10000, null))]).then(d => { if (!d) base = null; return d; });
  const limite = p => Promise.race([p, new Promise((_, r) => setTimeout(r, 10000, new Error('délai')))]);
  async function publier() {
    if (!b.solution) return; const bt = $('aOutils').querySelector('[data-publier]'); bt.disabled = true; dire('Je publie…');
    const niv = niveau(), nom = b.nom.trim(), complet = PT.coder(niv, nom), deja = PT.jeu.etat.miens.find(m => m.code === complet); let id = deja && deja.id, raison = '';
    if (!id) { const db = await partage(); if (!db) raison = 'Le code court n\'est pas disponible ici.'; else try {
      for (let k = 0; k < 6 && !id; k++) {
        const c = NOMS_CODE[Math.random() * 12 | 0] + '-' + (100 + Math.random() * 900 | 0), d = db.doc('niveaux/' + c);
        if (!(await limite(d.get())).exists) { await limite(d.set({ code: complet, nom, coups: b.solution.length, solution: PT.coderCoups(niv, b.solution), date: Date.now() })); id = c; }
      }
    } catch (e) { raison = e && e.code === 'invalid_argument' ? 'Tu n\'as pas le droit d\'enregistrer un code court sur cette page.' : e && e.code === 'quota_exceeded' ? 'Il n\'y a plus de place pour un nouveau code court.' : 'Le code court n\'a pas pu être enregistré.'; } }
    if (!deja) { PT.jeu.etat.miens.unshift({ id, nom, code: complet, coups: b.solution.length }); PT.jeu.etat.miens.length = Math.min(PT.jeu.etat.miens.length, 40); } garder();
    bt.disabled = false; dire(id ? `Publié avec le code ${id}.` : 'Ton niveau est prêt à partager.');
    $('tp').textContent = id ? 'Niveau publié' : 'Niveau prêt'; $('pCourt').hidden = !id; $('pCode').textContent = id || ''; $('pComplet').value = complet; $('pCopier').textContent = 'Copier le code'; $('pCopier2').textContent = 'Copier le code complet';
    $('pNote').textContent = id ? 'Ou ce code complet, qui marche même sans accès aux niveaux publiés :' : `${raison} Envoie ce code complet, il marche partout :`;
    $('publie').showModal(); $('pComplet').scrollTop = 0;
  }
  const copier = (bt, texte, champ) => async () => { try { await navigator.clipboard.writeText(texte()); bt.textContent = 'Copié'; } catch { if (champ) { champ.focus(); champ.select(); } bt.textContent = 'Sélectionne et copie'; } };
  $('pCopier').onclick = copier($('pCopier'), () => $('pCode').textContent); $('pCopier2').onclick = copier($('pCopier2'), () => $('pComplet').value, $('pComplet'));

  /* ---------- jouer un code ---------- */
  const dc = t => { $('cMessage').textContent = t; };
  const empreinte = s => { let h = 5381; for (const c of s) h = Math.imul(h, 33) ^ c.charCodeAt(0); return (h >>> 0).toString(36).padStart(7, '0'); };
  const court = s => { const m = s.trim().toUpperCase().replace(/Œ/g, 'OE').match(/^([A-Z]+)[\s-]*(\d{3})$/); return m && NOMS_CODE.includes(m[1]) ? m[1] + '-' + m[2] : null; };
  const jouerCode = (code, id, coups) => { const q = PT.decoder(code); if (!q) return false; $('codes').close(); PT.jeu.recu(code, id || 'complet-' + empreinte(code), typeof coups === 'string' && /^[0-9a-n]{2,400}$/.test(coups) ? coups : ''); return true; };
  async function lire(s) {
    const c = court(s), mien = c && PT.jeu.etat.miens.find(m => m.id === c);
    if (mien && jouerCode(mien.code, c)) return;
    if (!c) { if (!jouerCode(s.replace(/\s+/g, ''))) dc('Ce code n\'est pas valide. Vérifie qu\'il est entier.'); return; }
    dc('Je cherche ce niveau…'); const db = await partage(); if (!db) return dc('Les codes courts ne sont pas disponibles ici. Demande le code complet.');
    try { const d = await limite(db.doc('niveaux/' + c).get()), v = d.exists && d.data(); if (!v) return dc('Aucun niveau avec ce code.'); if (!jouerCode(v.code, c, v.solution)) dc('Ce niveau est abîmé, je ne peux pas l\'ouvrir.'); } catch { dc('Je n\'arrive pas à lire les niveaux publiés. Réessaie dans un instant.'); }
  }
  function ligne(m, retirable) {                   // noms venus d'autres joueurs : toujours posés comme du texte simple
    const d = document.createElement('button'), n = document.createElement('span'), i = document.createElement('small'); d.type = 'button'; d.className = 'ligne';
    n.textContent = m.nom || 'Sans nom'; i.textContent = (m.id || 'Code complet') + (m.coups ? ` · ${m.coups} coups` : ''); d.append(n, i); d.onclick = () => jouerCode(m.code, m.id, m.solution) || dc('Ce niveau est abîmé, je ne peux pas l\'ouvrir.'); return d;
  }
  function liste(el, titre, l) { el.textContent = ''; if (!l.length) return; const h = document.createElement('h3'); h.textContent = titre; el.append(h, ...l.map(m => ligne(m))); }
  async function codes() {
    dc(''); $('cCode').value = ''; const miens = PT.jeu.etat.miens; liste($('cMiens'), 'Mes niveaux', miens.slice(0, 8)); $('cPublies').textContent = '';
    if (!$('codes').open) $('codes').showModal();
    const db = await partage(); if (!db) return;
    try {
      const s = await limite(db.collection('niveaux').orderBy('date', 'desc').limit(20).get()), l = s.docs.map(d => { const v = d.data() || {}; return { id: d.id, nom: String(v.nom || '').slice(0, 24), code: v.code, solution: v.solution, coups: Math.min(999, v.coups | 0) }; });
      liste($('cPublies'), 'Derniers niveaux publiés', l.filter(m => court(m.id) === m.id && !miens.some(x => x.id === m.id) && PT.decoder(m.code)).slice(0, 12));
    } catch { }
  }
  $('fCode').onsubmit = e => { e.preventDefault(); const v = $('cCode').value; if (!v.trim()) return dc('Écris d\'abord un code.'); lire(v); };

  /* ---------- gestes et boutons ---------- */
  const t = $('toile'); let tire = null, ignore = 0;
  t.addEventListener('pointerdown', e => { const c = e.target.closest('[data-c]'); tire = c && b.etape === 1 ? c.dataset.c : null; });
  t.addEventListener('pointerup', e => { if (!tire) return; const x = tire, v = document.elementFromPoint(e.clientX, e.clientY), c = v && v.closest('#toile [data-c]'); tire = null; if (c && c.dataset.c !== x) { ignore = performance.now(); choix = null; tracer(x, c.dataset.c); } });
  const agir = g => { if (g.dataset.c) toucherCase(g.dataset.c); else if (g.dataset.l) toucherTrait(+g.dataset.l); else if (g.dataset.x) toucherPoint(+g.dataset.x, +g.dataset.y); };
  t.addEventListener('click', e => { if (performance.now() - ignore < 80) return; const g = e.target.closest('[data-c],[data-l],[data-x]'); if (g) agir(g); });
  t.addEventListener('keydown', e => { const g = e.target.closest('[data-c],[data-x]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); aVenir = g.dataset.c ? `[data-c="${g.dataset.c}"]` : `[data-c]`; agir(g); } });
  $('aEtapes').onclick = e => { const x = e.target.closest('[data-e]'); if (x) etape(+x.dataset.e); };
  $('aOutils').onclick = e => {
    const x = e.target.closest('button'); if (!x || x.disabled) return; const d = x.dataset;
    if (d.outil) { outil[b.etape] = d.outil; choix = null; dessiner(); outils(); }
    else if (d.forme) { photo(); forme(+d.forme); fin(PT.FORMES[d.forme].nom + ' : ajoute, enlève ou change des cases.'); }
    else if ('sym' in d) { b.sym = !b.sym; garder(); dessiner(); outils(); dire(b.sym ? 'Tout ce que tu poses est copié de l\'autre côté.' : 'Symétrie coupée.'); }
    else if ('suite' in d) etape(b.etape + 1);
    else if ('voisines' in d) { photo(); voisines(); perime(); fin('Touche un trait pour changer sa sorte.'); }
    else if ('hasard' in d) { photo(); remplir(); perime(); fin('Tu peux encore échanger des jetons.'); }
    else if (d.melange) melanger({ facile: 12, moyen: 24, dur: 42 }[d.melange], d.melange);
    else if ('essai' in d) { travail++; PT.jeu.tester(niveau(), b.solution, c => { if (!b.solution || c.length < b.solution.length) { b.solution = c; garder(); } }); }
    else if ('publier' in d) publier();
  };
  function remplir() {
    const r = Math.random, libres = PT.brasser(Object.keys(b.ronds).filter(k => !special(k)), r), rouge = b.liens.map(PT.lireLien).find(l => l.rouge), n = Math.min(12, libres.length - 1); b.but = {};
    if (rouge) { const k = [rouge.a, rouge.b].find(q => libres.includes(q)); if (k) { b.but[k] = 'noir'; libres.splice(libres.indexOf(k), 1); } }
    const noms = ['blanc', ...(r() < .5 ? ['echange'] : []), ...PT.brasser(PT.ANIMAUX, r)]; libres.slice(0, n - (rouge ? 1 : 0)).forEach((k, i) => b.but[k] = noms[i]);
  }
  $('aAnnuler').onclick = () => { if (!pile.length) return; const e = b.etape; travail++; choix = null; b = JSON.parse(pile.pop()); b.etape = e; fin('Annulé.'); };
  $('aVider').onclick = () => { photo(); b = { ...neuf(), sym: b.sym }; outil[0] = 'case'; etape(0); };

  PT.atelier = {
    ouvrir: () => { const q = PT.jeu.etat.brouillon; if (q && q.ronds) b = { ...neuf(), ...q }; etape(b.etape); },
    revenir: () => etape(b.etape), codes,
    demarrer: () => { const c = court((location.hash || '').slice(1)); if (c) { codes(); $('cCode').value = c; lire(c); } if (window.claude && window.claude.use) partage(); }
  };
}
