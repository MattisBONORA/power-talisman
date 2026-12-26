/* Power Talisman — classé : le jeu cherche un adversaire de ton niveau, le premier qui finit gagne, et l'elo des deux joueurs bouge.
   Il n'y a pas de serveur : les deux jeux se parlent par la base, et ce sont ses règles (firestore.rules) qui contrôlent le calcul de l'elo. */
(function (PT) {
  const $ = id => document.getElementById(id), F = !window.claude && PT.FIREBASE, { el, limite, propre, temps, nombre, rangDe } = PT.outils;
  const DEPART = 1000, PLANCHER = 100, BATTEMENT = 15000, FRAIS = 40000, ABSENT = 63000, ELAN = 7000, MAXI = 903000;      // un signe de vie toutes les 15 s ; sans nouvelles pendant une minute, la partie est perdue ; nul au bout d'un quart d'heure
  const RANGS = [[1500, 4, 'Cristal'], [1300, 3, 'Or'], [1100, 2, 'Argent'], [0, 1, 'Bronze']], rang = elo => RANGS.find(r => elo >= r[0]);
  /* la formule des échecs ; les dix premières parties comptent plus, pour trouver vite son niveau */
  const suivant = (moi, lui, parties, s) => Math.max(PLANCHER, Math.round(moi + (parties < 10 ? 60 : 40) * (s - 1 / (1 + 10 ** ((lui - moi) / 400)))));
  PT.elo = { suivant, rang, DEPART };
  let onglet = 'ligne', q = null, moi = null, etape = 'repos', debut = 0, place = null, arrets = [], minuteries = [], file = [], mid = '', match = null, cote = 'a', total = 0, places = 0, envoi = 0, dernier = 0, sur = 0, resultat = null, prepare = '', tentative = 0, clot = false;      // etape : repos, cherche, trouve, joue, fini
  const dire = t => { $('vEtat').textContent = t; }, ms = t => t && t.toMillis ? t.toMillis() : q.heure(), doc = (...c) => q.C.doc(q.base, ...c), heure = () => q.C.serverTimestamp(), autre = () => cote === 'a' ? 'b' : 'a';
  const lacher = () => { arrets.forEach(a => a()); arrets = []; minuteries.forEach(clearInterval); minuteries = []; clearTimeout(envoi); envoi = 0; };
  const MEMOIRE = 'power-talisman-classe' + PT.profil, noter = c => { try { c ? sessionStorage.setItem(MEMOIRE, c) : sessionStorage.removeItem(MEMOIRE); } catch { } };

  /* ---------- mon elo et les meilleurs ---------- */
  const lireFiche = async () => { const s = await q.C.getDoc(doc('classement', q.id)); return s.exists() ? s.data() : null; };
  async function assurer() {                       // ma ligne du classement, créée à la première recherche
    moi = await lireFiche(); if (moi) { if (moi.nom !== q.nom) { await q.C.updateDoc(doc('classement', q.id), { nom: q.nom }); moi.nom = q.nom; } return; }
    const neuf = { nom: q.nom, elo: DEPART, sommet: DEPART, parties: 0, gagnees: 0, nulles: 0, serie: 0, match: '', maj: heure() }; await q.C.setDoc(doc('classement', q.id), neuf); moi = neuf;
  }
  let haut = [], maPlace = 0, inscrits = 0, chargement = 0;
  async function charger() {
    const t = ++chargement; try {
      const a = await limite(PT.amis.acces(false)); if (!a || !a.id || t !== chargement) return peindre(); q = a; const { C, base } = q, col = C.collection(base, 'classement'), compte = (...f) => C.getCountFromServer(C.query(col, ...f, C.limit(5000))).then(s => s.data().count);
      const [f, h, n] = await limite(Promise.all([lireFiche(), C.getDocs(C.query(col, C.orderBy('elo', 'desc'), C.limit(5))), compte()])); if (t !== chargement) return; if (f && f.nom !== q.nom) { f.nom = q.nom; C.updateDoc(doc('classement', q.id), { nom: q.nom }).catch(() => { }); }
      if (etape !== 'joue' && etape !== 'trouve') moi = f; haut = h.docs.map(d => ({ id: d.id, nom: propre(d.data().nom), elo: d.data().elo | 0 })); inscrits = n; maPlace = f ? await limite(compte(C.where('elo', '>', f.elo))) + 1 : 0; if (t !== chargement) return; peindre();
    } catch (e) { if (t === chargement) { peindre(); if (onglet === 'ligne' && $('duel').open && etape === 'repos') dire(e.code === 'permission-denied' ? 'Le classé n\'est pas encore ouvert.' : 'Connexion impossible. Vérifie Internet, puis réessaie.'); } }
  }

  /* ---------- chercher un adversaire ---------- */
  async function chercher() {
    if (!['repos', 'fini'].includes(etape)) return; if (etape === 'fini') terminer(true); if (PT.versus.salle()) return dire('Quitte d\'abord ta partie entre amis.');
    const essai = ++tentative; etape = 'cherche'; debut = Date.now(); file = []; dire(''); peindre();
    try {
      const a = await limite(PT.amis.acces(true)); if (essai !== tentative) return; if (!a.id) { etape = 'repos'; peindre(); return dire('Choisis d\'abord ton nom de joueur.'); } q = a; await limite(assurer()); if (essai !== tentative) return;
      place = doc('file', q.id); await limite(q.C.setDoc(place, { nom: q.nom, elo: moi.elo, monde: PT.jeu.atteint(), quand: heure(), match: '' })); if (essai !== tentative) return q.C.deleteDoc(place).catch(() => { });
      const { C, base } = q, col = C.collection(base, 'file');
      arrets.push(C.onSnapshot(place, s => { if (etape === 'cherche' && s.exists() && s.data().match) rejoindre(s.data().match); }, perdu),
        C.onSnapshot(C.query(col, C.where('quand', '>', C.Timestamp.fromMillis(q.heure() - FRAIS)), C.orderBy('quand', 'desc'), C.limit(20)), s => { file = s.docs.filter(d => d.id !== q.id).map(d => ({ id: d.id, ...d.data() })); regarder(); }, perdu));
      minuteries.push(setInterval(() => C.updateDoc(place, { quand: heure() }).catch(() => { }), BATTEMENT), setInterval(regarder, 1500)); PT.amis.occuper(true);
    } catch (e) { if (essai === tentative) { arreter(); dire(e.code === 'permission-denied' ? 'Le classé n\'est pas encore ouvert.' : 'Connexion impossible. Vérifie Internet, puis réessaie.'); } }
  }
  const perdu = () => { if (etape === 'cherche') { arreter(); dire('Connexion perdue. Réessaie.'); } };
  function arreter() { tentative++; if (etape === 'cherche' || etape === 'trouve') etape = 'repos'; lacher(); const p = place; place = null; if (p) q.C.deleteDoc(p).catch(() => { }); PT.amis.occuper(false); peindre(); }
  /* qui prendre ? le plus proche de mon elo ; l'écart accepté grandit avec l'attente, et au bout de 12 secondes tout le monde convient */
  let occupe = false;
  async function regarder() {
    if (etape !== 'cherche' || occupe || !place) return peindre(); const s = (Date.now() - debut) / 1000, bons = file.filter(j => !j.match && q.heure() - ms(j.quand) < FRAIS && (s > 12 || Math.abs((j.elo | 0) - moi.elo) <= 100 + s * 25)).sort((x, y) => Math.abs(x.elo - moi.elo) - Math.abs(y.elo - moi.elo)); peindre();
    const j = bons[0]; if (!j || (q.id > j.id && s < 5)) return; occupe = true;      // si deux joueurs se voient en même temps, un seul propose
    try {
      const { C, base } = q, m = C.doc(C.collection(base, 'matchs')), a = place, b = doc('file', j.id);
      await C.runTransaction(base, async t => {
        const [x, y] = [await t.get(a), await t.get(b)]; if (!x.exists() || !y.exists() || x.data().match || y.data().match || q.heure() - ms(y.data().quand) > FRAIS) throw new Error('pris'); const u = x.data(), v = y.data();
        t.set(m, { a: q.id, b: j.id, ua: q.uid, ub: '', na: u.nom, nb: v.nom, ea: u.elo, eb: v.elo, monde: Math.min(u.monde, v.monde), etat: 'propose', niveau: '', debut: heure(), pa: 0, pb: 0, va: heure(), vb: heure(), ta: 0, tb: 0, vainqueur: '', raison: '' }); t.update(a, { match: m.id }); t.update(b, { match: m.id });
      });
    } catch { file = file.filter(x => x.id !== j.id); } finally { occupe = false; }
  }

  /* ---------- le match ---------- */
  function rejoindre(id) {
    lacher(); etape = 'trouve'; mid = id; match = null; prepare = ''; clot = false; resultat = null; debut = Date.now(); const moiMeme = tentative; peindre();
    arrets.push(q.C.onSnapshot(doc('matchs', id), s => { if (moiMeme !== tentative || !s.exists()) return; const d = s.data({ serverTimestamps: 'estimate' }); match = d; suivre(d, s.metadata && s.metadata.hasPendingWrites); }, () => { if (etape === 'trouve') relancer(); }));
    minuteries.push(setInterval(surveiller, 3000));
  }
  const maj = d => q.C.updateDoc(doc('matchs', mid), d);
  function relancer() { lacher(); etape = 'repos'; tentative++; place = null; chercher(); }
  async function suivre(d, enRoute) {
    cote = d.a === q.id ? 'a' : 'b';
    if (d.etat === 'annule') { if (etape === 'trouve') { if (cote === 'b') q.C.deleteDoc(doc('matchs', mid)).catch(() => { }); relancer(); } return; }
    if (d.etat === 'propose' && cote === 'b' && prepare !== mid) { prepare = mid; maj({ ub: q.uid, vb: heure(), etat: 'vu' }).catch(() => { if (etape === 'trouve') relancer(); }); }
    if (d.etat === 'vu' && cote === 'a' && prepare !== mid) {      // l'autre est là : je prépare le niveau, d'une difficulté qui suit l'elo des deux
      prepare = mid; const m = (d.ea + d.eb) / 2, id = mid; try { const niveau = await PT.preparerVersus(m < 1100 ? 'facile' : m < 1400 ? 'moyen' : 'dur', d.monde); if (id === mid && etape === 'trouve') await maj({ etat: 'joue', niveau, debut: heure(), va: heure() }); } catch { if (id === mid && etape === 'trouve') maj({ etat: 'annule' }).catch(relancer); }
    }
    if (d.etat === 'joue' && etape === 'trouve' && !enRoute) partir(d);
    if (d.etat === 'clos' && !enRoute && (etape === 'joue' || etape === 'trouve')) finir(d);
    peindre(); rivaux();
  }
  function partir(d) {
    const niv = PT.lireNouveaute(d.niveau) || PT.decoder(d.niveau); etape = 'joue'; if (!niv) return finir({ ...d, vainqueur: null }); places = 0; total = Object.keys(niv.but).length; noter(mid); if (place) q.C.deleteDoc(place).catch(() => { }); place = null;
    minuteries.push(setInterval(() => { if (etape === 'joue' && Date.now() - dernier > BATTEMENT - 1000) battre(); }, 5000));
    PT.rebours(niv, `Contre ${propre(d['n' + autre()])}`, Date.now() + Math.max(1500, Math.min(ELAN, ms(d.debut) + ELAN - q.heure())), () => etape === 'joue' && mid && !clot, () => { const retard = q.heure() - ms(d.debut) - ELAN; PT.jeu.versus(niv, `Classé, contre ${propre(d['n' + autre()])}`, retard > 3000 ? retard : 0); rivaux(); });      // après un rechargement, le chrono reprend où il en était
  }
  const battre = () => { dernier = Date.now(); maj({ ['p' + cote]: places, ['v' + cote]: heure() }).catch(() => { }); };
  function avance(n) { if (etape !== 'joue' || n === places) return; places = n; rivaux(); if (envoi) return; envoi = setTimeout(() => { envoi = 0; if (etape === 'joue') battre(); }, Math.max(0, 2500 - (Date.now() - dernier))); }
  /* l'autre a disparu, ou personne ne finit */
  function surveiller() {
    if (!match) { if (etape === 'trouve' && Date.now() - debut > 15000) relancer(); return; }
    if (etape === 'trouve' && Date.now() - debut > 20000) return maj({ etat: 'annule' }).catch(relancer);
    if (etape !== 'joue' || clot || match.etat !== 'joue') return; const t = q.heure(); if (t - ms(match['v' + autre()]) > ABSENT && t - ms(match.debut) > ABSENT + ELAN) clore(q.id, 'absent'); else if (t - ms(match.debut) > MAXI) clore('', 'temps');
  }
  /* fin du match : le résultat et l'elo des deux joueurs s'écrivent ensemble, ou pas du tout */
  async function clore(vainqueur, raison, duree = 0) {
    clot = true; const id = mid, c = cote;
    for (let essai = 0; essai < 6 && id === mid; essai++) {
      try {
        const { C, base } = q; await C.runTransaction(base, async t => {
          const m = await t.get(doc('matchs', id)); if (!m.exists() || m.data().etat !== 'joue') return; const d = m.data(), A = await t.get(doc('classement', d.a)), B = await t.get(doc('classement', d.b)), x = A.data(), y = B.data();
          const apres = (v, lui, moi) => { const s = !vainqueur ? .5 : vainqueur === moi ? 1 : 0, elo = suivant(v.elo, lui.elo, v.parties, s); return { elo, sommet: Math.max(v.sommet, elo), parties: v.parties + 1, gagnees: v.gagnees + (s === 1 ? 1 : 0), nulles: v.nulles + (s === .5 ? 1 : 0), serie: s === 1 ? v.serie + 1 : 0, match: id, maj: heure() }; };
          t.update(doc('matchs', id), { etat: 'clos', vainqueur, raison, ['t' + c]: Math.round(duree), ['p' + c]: places, ['v' + c]: heure() }); t.update(doc('classement', d.a), apres(x, y, d.a)); t.update(doc('classement', d.b), apres(y, x, d.b));
        }); return;
      } catch (e) { if (essai === 5) break; PT.jeu.dire('J\'envoie le résultat…'); await new Promise(r => setTimeout(r, 1500 * (essai + 1))); }
    }
    if (id === mid) { clot = false; if (etape === 'joue') finir({ ...match, vainqueur: null }); }
  }
  function fini(duree) { places = total; clearTimeout(envoi); envoi = 0; rivaux(); PT.jeu.dire('Fini !'); clore(q.id, 'fini', duree); }
  function abandonner() {
    if (etape === 'fini') return montrer(); if (Date.now() - sur > 4000) { sur = Date.now(); return PT.jeu.dire('Touche encore une fois pour abandonner : tu perdras ce match.'); }
    sur = 0; clore(match[autre()], 'abandon');
  }
  async function finir(d) {
    etape = 'fini'; noter(''); const id = mid, gagne = d.vainqueur === q.id, lui = d[autre()], nom = propre(d['n' + autre()]); lacher(); PT.amis.occuper(false); if (place) q.C.deleteDoc(place).catch(() => { }); place = null; if ($('depart').open) $('depart').close();
    resultat = { gagne, nul: d.vainqueur === '', panne: d.vainqueur === null, nom, lui, raison: d.raison, duree: +d['t' + (gagne ? cote : autre())] || 0, avant: d['e' + cote], apres: null, eux: d['e' + autre()] };
    if (gagne) PT.bilans.gagner(lui, id, d.raison === 'fini' ? resultat.duree : 0, 0); if (!gagne || d.raison === 'absent') setTimeout(() => q.C.deleteDoc(doc('matchs', id)).catch(() => { }), gagne ? 20000 : 8000);      // celui qui n'a pas gagné range la table ; s'il est parti, c'est l'autre
    if (!gagne) PT.jeu.dire(d.vainqueur ? `${nom} a gagné.` : ''); try { moi = await limite(lireFiche()) || moi; if (resultat) resultat.apres = moi.elo; } catch { }
    setTimeout(() => { if (etape === 'fini' && id === mid) { montrer(); charger(); } }, gagne ? 900 : 700);
  }
  /* on quitte l'écran du résultat */
  function terminer(garde) { if (etape !== 'fini') return; etape = 'repos'; mid = ''; match = resultat = null; if (PT.jeu.etat.mode === 'versus') PT.jeu.finVersus(); if (!garde) peindre(); }

  /* ---------- affichage ---------- */
  function rivaux() {
    if (etape !== 'joue' && etape !== 'fini' || !match) return; const p = Math.max(0, Math.min(total, match['p' + autre()] | 0)), e = el('li', etape === 'fini' && match.vainqueur === match[autre()] ? 'fini' : ''); e.style.setProperty('--p', `${Math.round(p / Math.max(1, total) * 100)}%`);
    e.append(el('span', '', `${propre(match['n' + autre()])} (${match['e' + autre()] | 0})`), el('b', '', `${p}/${total}`)); $('rivaux').replaceChildren(e);
  }
  function montrer() { onglet = 'ligne'; dire(''); PT.versus.ouvrir(); peindre(); }
  const accord = (n, s) => `${nombre(n)} ${s}${n > 1 ? 's' : ''}`;
  function peindre() {
    if (!F) return; for (const b of $('vOnglets').querySelectorAll('button')) b.setAttribute('aria-selected', b.dataset.onglet === onglet); if (onglet !== 'ligne') return;
    const r = etape === 'fini' && resultat, f = moi || { elo: DEPART, parties: 0, gagnees: 0, serie: 0 }, elo = r && r.apres !== null ? r.apres : f.elo, g = rang(elo), ecart = r && r.apres !== null ? r.apres - r.avant : 0; $('kAstre').innerHTML = PT.astre(g[1]); $('kElo').textContent = nombre(elo);
    $('kEcart').textContent = !r || r.apres === null ? '' : ecart > 0 ? `+${ecart}` : ecart < 0 ? `−${-ecart}` : '±0'; $('kEcart').className = ecart >= 0 ? 'plus' : 'moins';
    $('kRang').textContent = `${g[2]}${f.parties ? `, ${accord(f.parties, 'partie')}, ${accord(f.gagnees, 'gagnée')}` : ''}${f.serie > 1 ? `, ${f.serie} de suite` : ''}`;
    const s = Math.floor((Date.now() - debut) / 1000), attente = etape === 'cherche', face = r && PT.bilans.phrase(r.lui, r.nom);
    if (!PT.versus.salle()) $('tv').textContent = !r ? 'Versus' : r.panne ? 'Résultat perdu' : r.nul ? 'Match nul' : r.gagne ? 'Tu as gagné !' : `${r.nom} a gagné`;
    $('kTexte').textContent = r ? r.panne ? 'La connexion a coupé avant la fin : ce match ne compte pas.' : { fini: `${r.gagne ? 'Fini' : `${r.nom} a fini`} en ${temps(r.duree)}.`, abandon: r.gagne ? `${r.nom} a abandonné.` : 'Tu as abandonné.', absent: r.gagne ? `${r.nom} a quitté le match.` : 'Tu as quitté le match.', temps: 'Un quart d\'heure sans gagnant.' }[r.raison] + (face ? ` ${face}.` : '')
      : etape === 'trouve' ? match ? `Adversaire trouvé : ${propre(match['n' + autre()])}, ${match['e' + autre()] | 0}. Prépare-toi…` : 'Adversaire trouvé…' : attente ? s < 20 ? `Je cherche un adversaire… ${s} s` : `Personne pour l'instant… ${s} s. Laisse cette fenêtre ouverte : la partie se lance dès que quelqu'un arrive.` : f.parties ? 'Même niveau pour les deux, le premier qui finit gagne.' : 'Tu commences à 1 000. Bats des joueurs plus forts pour monter plus vite. Ton nom et ton elo sont visibles par tous.';
    const b = $('kJouer'); b.textContent = attente ? 'Arrêter de chercher' : etape === 'trouve' ? 'C\'est parti…' : r ? 'Chercher un autre adversaire' : 'Chercher un adversaire'; b.disabled = etape === 'trouve' || etape === 'joue'; b.classList.toggle('or', !attente); $('kMoi').classList.toggle('cherche', attente);
    $('kHaut').replaceChildren(...haut.slice(0, 5).map((j, k) => { const e = el('li', q && j.id === q.id ? 'moi' : ''), n = el('span', 'rang'); if (k < 3) n.innerHTML = PT.astre(3 - k); else n.textContent = k + 1; e.append(n, el('span', 'qui', j.nom), el('b', '', nombre(j.elo))); return e; })); $('kTitre').hidden = !haut.length;
    $('kPlace').textContent = maPlace > 3 ? `Tu es ${rangDe(maPlace)} sur ${nombre(Math.max(inscrits, maPlace))}.` : '';
  }
  const fermer = () => { if (etape === 'cherche') arreter(); else terminer(); };      // la fenêtre se ferme : on arrête de chercher, ou on quitte le résultat
  if (F) {
    $('vOnglets').onclick = e => { const b = e.target.closest('[data-onglet]'); if (b) choisir(b.dataset.onglet); };
    $('kJouer').onclick = () => etape === 'cherche' ? arreter() : chercher();
    $('duel').addEventListener('close', fermer);
    addEventListener('pagehide', () => { if (etape === 'cherche' && place) q.C.deleteDoc(place).catch(() => { }); });
  }
  function choisir(o) { if (etape === 'cherche' && o !== 'ligne') arreter(); if (etape === 'fini' && o !== 'ligne') terminer(); onglet = o; dire(''); PT.amis.peindre(); peindre(); if (o === 'ligne' && PT.amis.nom()) charger(); }
  /* la page a été rechargée en plein match : on y revient tout de suite, le chrono de l'autre tourne */
  async function revenir() {
    let id = ''; try { id = sessionStorage.getItem(MEMOIRE) || ''; } catch { } noter(''); const nav = performance.getEntriesByType('navigation')[0]; if (!F || !id || !nav || nav.type !== 'reload') return;
    try { const a = await limite(PT.amis.acces(false)); if (!a || !a.id) return; q = a; const s = await limite(q.C.getDoc(doc('matchs', id))); if (!s.exists() || !['joue', 'clos'].includes(s.data().etat) || etape !== 'repos') return; moi = await limite(lireFiche()); PT.amis.occuper(true); rejoindre(id); } catch { }
  }
  addEventListener('load', () => setTimeout(revenir, 1200));
  PT.classe = { avance, fini, abandonner, peindre, charger, choisir, fermer, onglet: () => F ? onglet : 'amis', actif: () => etape === 'joue' || (etape === 'fini' && !!mid), occupe: () => etape !== 'repos' };
})(window.PT = window.PT || {});
