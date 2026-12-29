/* Power Talisman — bilans : qui gagne contre qui, et le classement du défi du jour. Les droits sont dans firestore.rules. */
(function (PT) {
  const $ = id => document.getElementById(id), F = !window.claude && PT.FIREBASE;
  const el = (t, c, texte) => { const e = document.createElement(t); if (c) e.className = c; if (texte !== undefined) e.textContent = texte; return e; };   // les noms viennent d'autres joueurs : toujours posés comme du texte simple
  const limite = p => Promise.race([p, new Promise((_, non) => setTimeout(non, 12000, new Error('trop long')))]), propre = s => String(s || '').replace(/[^A-Za-z0-9_]/g, '').slice(0, 12) || 'Joueur';
  const temps = ms => { const d = Math.floor(ms / 100); return `${d / 600 | 0}:${String((d / 10 | 0) % 60).padStart(2, '0')},${d % 10}`; }, nombre = n => n.toLocaleString('fr-FR'), rangDe = n => n === 1 ? '1er' : `${nombre(n)}e`;
  PT.outils = { el, limite, propre, temps, nombre, rangDe };

  /* ---------- contre chaque joueur : un seul document pour deux, écrit par celui qui vient de gagner ----------
     faces/{x_y} : qui = [x, y] dans l'ordre, a et b = victoires de x et de y, ta et tb = leurs meilleurs temps, suite = les dix dernières parties, cle = la dernière partie comptée */
  let faces = new Map(), pour = '', arret = null;
  const paire = (x, y) => x < y ? [x, y] : [y, x];
  function couper() { if (arret) arret(); arret = null; pour = ''; faces = new Map(); }
  async function suivre() {
    const q = await PT.amis.acces(false).catch(() => null); if (!q || !q.id) return couper(); if (pour === q.id) return; couper(); pour = q.id; const { C, base } = q;
    arret = C.onSnapshot(C.query(C.collection(base, 'faces'), C.where('qui', 'array-contains', q.id), C.limit(200)), s => {
      if (pour !== q.id) return; faces = new Map(s.docs.map(d => { const v = d.data(); return [v.qui[0] === q.id ? v.qui[1] : v.qui[0], v]; })); PT.amis.peindre(); PT.versus.peindre();
    }, () => { if (pour === q.id) pour = ''; });
  }
  /* mon bilan contre ce joueur, vu de mon côté */
  function contre(id) {
    const v = faces.get(id); if (!v) return null; const moi = v.qui[0] === id ? 'b' : 'a', lui = moi === 'a' ? 'b' : 'a', suite = [...String(v.suite || '')].filter(c => c === 'a' || c === 'b').map(c => c === moi); let serie = 0;
    for (let i = suite.length - 1; i >= 0 && suite[i] === suite.at(-1); i--) serie++;
    return { g: v[moi] | 0, p: v[lui] | 0, mien: +v['t' + moi] || 0, sien: +v['t' + lui] || 0, suite, serie: suite.at(-1) ? serie : -serie };
  }
  /* j'ai gagné contre lui ; `cle` évite de compter deux fois la même partie, `sien` vaut 0 s'il n'a pas fini */
  async function gagner(lui, cle, mien, sien) {
    try {
      const q = await PT.amis.acces(false); if (!q || !q.id || !lui || lui === q.id) return; const { C, base } = q, qui = paire(q.id, lui), d = C.doc(base, 'faces', qui.join('_')), x = qui[0] === q.id ? 'a' : 'b', y = x === 'a' ? 'b' : 'a', mieux = (a, b) => !b ? a || 0 : !a ? b : Math.min(a, b);
      await C.runTransaction(base, async t => {
        const s = await t.get(d), v = s.exists() ? s.data() : { qui, a: 0, b: 0, ta: 0, tb: 0, suite: '', cle: '' }; if (v.cle === cle) return;
        t.set(d, { ...v, [x]: v[x] + 1, ['t' + x]: mieux(v['t' + x], Math.round(mien)), ['t' + y]: mieux(v['t' + y], Math.round(sien)), suite: (v.suite + x).slice(-10), cle, maj: C.serverTimestamp() });
      });
    } catch { }
  }
  const phrase = (id, nom) => { const c = contre(id); return c ? `Toi ${c.g} – ${c.p} ${nom}` : ''; };
  /* la fiche d'un ami : tout le détail */
  function fiche(id, nom) {
    const c = contre(id), n = c ? c.g + c.p : 0, l = (t, v) => { const e = el('li'); e.append(el('b', '', v), el('span', '', t)); return e; }; $('fNomAmi').textContent = nom;
    $('fChiffres').replaceChildren(...(c ? [l('Parties', nombre(n)), l('Gagnées', nombre(c.g)), l('Perdues', nombre(c.p)), l('Victoires', `${Math.round(c.g / n * 100)} %`), l(c.serie < 0 ? 'Défaites de suite' : 'Victoires de suite', String(Math.abs(c.serie))), l('Ton record', c.mien ? temps(c.mien) : '–')] : []));
    $('fSuite').replaceChildren(...(c ? c.suite.map(g => { const e = el('i', g ? 'oui' : 'non', g ? 'G' : 'P'); e.title = g ? 'Gagnée' : 'Perdue'; return e; }) : [])); $('fSuite').hidden = !c; $('fVide').hidden = !!c; $('fVide').textContent = `Aucune partie contre ${nom} pour l'instant. Invite-le pour commencer les comptes !`.replace('Invite-le', 'Lance une partie');
  }
  PT.bilans = { suivre, couper, contre, gagner, phrase, fiche };

  /* ---------- défi du jour : le même niveau pour tout le monde, les trois meilleurs temps, et ma place ---------- */
  let tour = 0;
  const scores = (q, jour) => q.C.collection(q.base, 'jours', jour, 'scores');
  /* mon meilleur temps du jour est gardé dans la sauvegarde : il part dès que j'ai un nom et une connexion */
  async function envoyer(q, jour) {
    const m = PT.jeu.etat.defi; if (!q || !q.id || !m || m.jour !== jour) return; const { C } = q, d = C.doc(scores(q, jour), q.id), s = await C.getDoc(d); if (s.exists() && s.data().temps <= m.temps) return;
    await C.setDoc(d, { nom: q.nom, temps: m.temps, coups: m.coups, quand: C.serverTimestamp() });
  }
  function reussi(jour, ms, coups) {
    const e = PT.jeu.etat, t = Math.round(ms); if (!e.defi || e.defi.jour !== jour || t < e.defi.temps) { e.defi = { jour, temps: t, coups }; PT.jeu.garder(); }
    if (F && e.pseudo) PT.amis.acces(false).then(q => envoyer(q, jour)).catch(() => { });
  }
  async function classement(q, jour) {
    const { C, id } = q, col = scores(q, jour), compte = (...f) => C.getCountFromServer(C.query(col, ...f, C.limit(5000))).then(s => s.data().count);
    await envoyer(q, jour).catch(() => { }); const [haut, mien, total] = await Promise.all([C.getDocs(C.query(col, C.orderBy('temps'), C.limit(3))), id ? C.getDoc(C.doc(col, id)) : null, compte()]), m = mien && mien.exists() ? mien.data() : null;
    return { haut: haut.docs.map(d => ({ id: d.id, nom: propre(d.data().nom), temps: +d.data().temps || 0 })), moi: m && { temps: m.temps, rang: await compte(C.where('temps', '<', m.temps)) + 1 }, total };
  }
  function ligne(k, j, moi) { const e = el('li', j && j.id === moi ? 'moi' : ''), r = el('span', 'rang'); r.innerHTML = PT.astre(3 - k); e.append(r, el('span', 'qui', j ? j.nom : '—'), el('b', '', j ? temps(j.temps) : '')); return e; }
  async function ouvrir() {
    if (!F) return PT.jeu.defi(); const moi = ++tour, jour = PT.jeu.jour(), m = PT.jeu.etat.defi, fait = m && m.jour === jour ? m : null, [a, b, c] = jour.split('-').map(Number), dire = t => { $('dMoi').textContent = t; };
    $('dDate').textContent = new Date(a, b - 1, c).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }); $('dJouer').textContent = fait ? 'Rejouer pour faire mieux' : 'Jouer'; $('dNom').hidden = !!PT.jeu.etat.pseudo;
    $('dHaut').replaceChildren(...[0, 1, 2].map(k => ligne(k, null))); dire('Je charge le classement…'); if (!$('defi').open) $('defi').showModal();
    try {
      const q = await limite(PT.amis.acces(true)), r = await limite(classement(q, jour)); if (moi !== tour) return;
      $('dHaut').replaceChildren(...[0, 1, 2].map(k => ligne(k, r.haut[k], q.id)));
      dire(r.moi ? `Tu es ${rangDe(r.moi.rang)} sur ${nombre(Math.max(r.total, r.moi.rang))}, en ${temps(r.moi.temps)}.` : fait ? `Ton temps : ${temps(fait.temps)}. Choisis un nom de joueur pour entrer dans le classement.` : r.total ? `${nombre(r.total)} joueur${r.total > 1 ? 's ont' : ' a'} déjà réussi. À toi !` : 'Personne n\'a encore réussi : sois le premier !');
    } catch { if (moi === tour) dire(fait ? `Ton temps : ${temps(fait.temps)}. Le classement est injoignable pour le moment.` : 'Le classement est injoignable pour le moment. Tu peux jouer quand même.'); }
  }
  if (F) { $('dJouer').onclick = () => { $('defi').close(); PT.jeu.defi(); }; $('dNom').onclick = () => { $('defi').close(); PT.versus.nommer(); }; }
  PT.defi = { ouvrir, reussi, enLigne: !!F, dates: () => Object.keys(PT.jeu.etat.records).filter(k => /^jour-\d{4}-\d\d-\d\d$/.test(k)).map(k => k.slice(5)) };
})(window.PT = window.PT || {});
