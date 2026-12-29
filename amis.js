/* Power Talisman — amis : un nom de joueur, une liste d'amis, qui est en ligne, et les invitations en versus.
   Le nom suit le compte Google s'il y en a un, sinon il reste sur cet appareil. Les droits de lecture et d'écriture sont dans firestore.rules. */
(function (PT) {
  const $ = id => document.getElementById(id), F = !window.claude && PT.FIREBASE, APP = 'versus' + PT.profil;
  const RYTHME = 60000, FRAIS = 150000, APPEL = 120000, MAX = 50;      // un signe de vie par minute ; en ligne si le dernier a moins de 2 min 30 ; une invitation dure 2 minutes
  let mods = null, ici = null, moi = null, tour = 0, ecart = 0, pouls = 0, arrets = [], amis = new Map(), presences = new Map(), appels = new Map(), envoyes = new Map(), passes = new Set(), sur = '', occupe = false, branche = null, vue = '';

  const el = (t, c, texte) => { const e = document.createElement(t); if (c) e.className = c; if (texte !== undefined) e.textContent = texte; return e; };   // les noms viennent d'autres joueurs : toujours posés comme du texte simple
  const limite = p => Promise.race([p, new Promise((_, non) => setTimeout(non, 12000, new Error('trop long')))]), dire = t => { $('vEtat').textContent = t; };
  const nettoyer = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\s-]+/g, '_').replace(/[^A-Za-z0-9_]/g, '').slice(0, 12), bon = n => /^[A-Za-z0-9_]{3,12}$/.test(n);
  const fiche = (...c) => ici.C.doc(ici.base, ...c), heure = () => Date.now() + ecart, ms = t => t && t.toMillis ? t.toMillis() : heure();
  const panne = e => e && e.code === 'permission-denied' ? 'Ce n\'est pas possible pour le moment.' : 'Connexion impossible. Vérifie Internet, puis réessaie.';

  /* ---------- qui suis-je : le compte Google s'il est connecté, sinon une connexion anonyme propre à cet appareil ---------- */
  const charger = () => mods = mods || Promise.all(['app', 'auth', 'firestore'].map(f => import(F.sdk + 'firebase-' + f + '.js'))).catch(e => { mods = null; throw e; });
  async function anonyme(creer) {
    const [A, B] = await charger(), app = A.getApps().find(a => a.name === APP) || A.initializeApp(F.config, APP), auth = B.getAuth(app); await auth.authStateReady();
    const u = auth.currentUser || (creer ? (await B.signInAnonymously(auth)).user : null); return u && { app, uid: u.uid };
  }
  async function identite(creer = true) {
    const [, , C] = await charger(), g = await PT.compte.google(), q = g || await anonyme(creer); return q && { C, base: C.getFirestore(q.app), uid: q.uid, google: !!g };
  }
  /* un nom choisi avant de se connecter à Google passe sur le compte */
  async function reprendre(i) {
    const a = await anonyme(false); if (!a) return null; const { C } = i, base = C.getFirestore(a.app), c = await C.getDoc(C.doc(base, 'comptes', a.uid)); if (!c.exists()) return null;
    const id = c.data().id; await C.updateDoc(C.doc(base, 'joueurs', id), { uid: i.uid }).catch(() => { }); await C.setDoc(C.doc(i.base, 'comptes', i.uid), { id }); C.deleteDoc(C.doc(base, 'comptes', a.uid)).catch(() => { }); return id;
  }
  const connecter = () => branche = arriver();
  async function arriver() {
    if (!F) return; const t = ++tour; couper(); moi = null; PT.bilans.couper();
    try {
      const i = await limite(identite(false)); if (t !== tour) return; ici = i;
      if (i) {
        const c = await limite(i.C.getDoc(fiche('comptes', i.uid))); let id = c.exists() ? c.data().id : null; if (!id && i.google) id = await limite(reprendre(i));
        const j = id && await limite(i.C.getDoc(fiche('joueurs', id))); if (t !== tour) return; if (j && j.exists()) moi = { id, nom: j.data().nom };
      }
      PT.jeu.etat.pseudo = moi ? moi.nom : ''; PT.jeu.garder(); if (moi) await ecouter(t); if (moi && $('duel').open) { PT.bilans.suivre(); PT.classe.charger(); }
    } catch (e) { if (t === tour && $('duel').open) dire(panne(e)); }
    if (t === tour) peindre();
  }

  /* pour le classé, les bilans et le défi du jour : la base, et qui je suis (id vide tant qu'on n'a pas de nom). `creer` : ouvrir une connexion anonyme s'il n'y en a pas. */
  async function acces(creer) {
    if (!F) return null; if (!branche && !moi && PT.jeu.etat.pseudo) connecter(); if (branche) await branche.catch(() => { });
    if (!ici) ici = await limite(identite(creer)); return ici && { C: ici.C, base: ici.base, uid: ici.uid, id: moi ? moi.id : '', nom: moi ? moi.nom : '', heure };
  }

  /* ---------- écouter : mes amis, leur présence, les invitations ---------- */
  function couper() { clearInterval(pouls); arrets.forEach(a => a()); arrets = []; for (const p of presences.values()) p.stop(); presences = new Map(); amis = new Map(); appels = new Map(); for (const e of envoyes.values()) e.stop(); envoyes = new Map(); crier(); }
  const signe = () => moi && !document.hidden ? ici.C.updateDoc(fiche('joueurs', moi.id), { vu: ici.C.serverTimestamp(), ou: occupe ? 'versus' : '' }).catch(() => { }) : null;
  async function ecouter(t) {
    const { C } = ici, k = moi.id; await signe(); const m = await C.getDocFromServer(fiche('joueurs', k)).catch(() => null); if (t !== tour) return; if (m && m.exists() && m.data().vu) ecart = m.data().vu.toMillis() - Date.now();
    let premier = true;
    arrets = [C.onSnapshot(C.query(C.collection(ici.base, 'joueurs', k, 'amis'), C.limit(MAX)), s => {
      const avant = amis; amis = new Map(s.docs.map(d => [d.id, { etat: d.data().etat, nom: nettoyer(d.data().nom) || 'Joueur' }]));
      for (const [id, a] of amis) {
        if (a.etat === 'amis' && !presences.has(id)) guetter(id);
        if (!premier && a.etat === 'recue' && !avant.has(id)) PT.jeu.bruit(523, .2, .08);
        if (!premier && a.etat === 'amis' && avant.has(id) && avant.get(id).etat === 'envoyee') dire(`${a.nom} est maintenant ton ami.`);
      }
      for (const [id, p] of presences) if (!amis.has(id) || amis.get(id).etat !== 'amis') { p.stop(); presences.delete(id); }
      premier = false; peindre(); crier();
    }, () => { }), C.onSnapshot(C.collection(ici.base, 'joueurs', k, 'invitations'), s => {
      const neuf = new Map(); for (const d of s.docs) { const v = d.data(), q = ms(v.quand); if (/^[A-Z2-9]{5}$/.test(v.code) && heure() - q < APPEL) neuf.set(d.id, { code: v.code, quand: q }); }
      if ([...neuf].some(([id, v]) => !appels.has(id) || appels.get(id).quand !== v.quand)) { PT.jeu.bruit(659, .25, .12); PT.jeu.bruit(880, .35, .12, .16); if (navigator.vibrate) navigator.vibrate(200); }
      appels = neuf; crier();
    }, () => { })];
    pouls = setInterval(() => { signe(); peindre(); crier(); }, RYTHME);
  }
  /* la présence d'un ami ; juste après l'accord, la base peut encore refuser : on redemande un peu plus tard avant de conclure qu'il n'existe plus */
  function guetter(id, essai = 0) {
    const p = { vu: 0, ou: '', stop: () => { } }, encore = () => presences.get(id) === p; presences.set(id, p);
    const non = () => { if (!encore()) return; if (essai > 2) { p.parti = true; return peindre(); } const m = setTimeout(() => { if (encore()) guetter(id, essai + 1); }, 1500 * (essai + 1)); p.stop = () => clearTimeout(m); };
    p.stop = ici.C.onSnapshot(fiche('joueurs', id), d => { if (!encore()) return; if (d.exists()) { p.vu = ms(d.data().vu); p.ou = d.data().ou; p.nom = nettoyer(d.data().nom); } else p.parti = true; peindre(); }, non);
  }
  const enLigne = id => { const p = presences.get(id); return !!p && !p.parti && heure() - p.vu < FRAIS; }, nomDe = id => (presences.get(id) || {}).nom || (amis.get(id) || {}).nom || 'Un ami';

  /* ---------- mon nom ---------- */
  async function nommer(voulu) {
    const nom = nettoyer(voulu), cle = nom.toLowerCase(); if (!bon(nom)) return dire('De 3 à 12 lettres ou chiffres, sans espace.');
    if (moi && nom === moi.nom) { $('vNommer').dataset.ouvert = ''; dire(''); return peindre(); }
    dire('Je vérifie…'); $('fNom').querySelector('button').disabled = true;
    try {
      if (!ici) ici = await limite(identite(true)); const { C, base, uid } = ici, pris = await limite(C.getDoc(fiche('pseudos', cle)));
      if (pris.exists() && !(moi && pris.data().id === moi.id)) return dire(`${nom} est déjà pris. Essaie un autre nom.`);
      const l = C.writeBatch(base);
      if (moi) { l.update(fiche('joueurs', moi.id), { nom }); if (cle !== moi.nom.toLowerCase()) { l.set(fiche('pseudos', cle), { id: moi.id }); l.delete(fiche('pseudos', moi.nom.toLowerCase())); } }
      else { const id = C.doc(C.collection(base, 'joueurs')).id; l.set(fiche('joueurs', id), { uid, nom, vu: C.serverTimestamp(), ou: '' }); l.set(fiche('pseudos', cle), { id }); l.set(fiche('comptes', uid), { id }); }
      await limite(l.commit()); $('vNommer').dataset.ouvert = ''; dire(''); await connecter(); const d = PT.jeu.etat.defi; if (d && d.jour === PT.jeu.jour()) PT.defi.reussi(d.jour, d.temps, d.coups);
    } catch (e) { dire(e.code === 'permission-denied' ? `${nom} n'est pas disponible. Essaie un autre nom.` : panne(e)); } finally { $('fNom').querySelector('button').disabled = false; }
  }
  async function supprimer() {                     // efface mon nom, et mes liens d'amitié des deux côtés
    if (!moi) return; const { C, base, uid } = ici, k = moi.id, cle = moi.nom.toLowerCase(), ids = [...amis.keys()]; couper();
    for (const a of ids) await delier(a, k); for (const d of (await C.getDocs(C.collection(base, 'joueurs', k, 'invitations'))).docs) await C.deleteDoc(d.ref);
    await Promise.all([C.getDocs(C.query(C.collection(base, 'faces'), C.where('qui', 'array-contains', k), C.limit(200))).then(s => Promise.all(s.docs.map(d => C.deleteDoc(d.ref)))), C.deleteDoc(fiche('file', k)), ...PT.defi.dates().map(j => C.deleteDoc(fiche('jours', j, 'scores', k)))].map(p => p.catch(() => { })));      // mes bilans, mes temps du défi
    const l = C.writeBatch(base); l.delete(fiche('classement', k)); l.delete(fiche('pseudos', cle)); l.delete(fiche('comptes', uid)); l.delete(fiche('joueurs', k)); await l.commit(); moi = null; PT.jeu.etat.pseudo = ''; PT.jeu.garder(); peindre();
  }

  /* ---------- demander, accepter, retirer ---------- */
  async function ajouter(voulu) {
    const nom = nettoyer(voulu), cle = nom.toLowerCase(); if (!bon(nom)) return dire('Écris le nom de joueur de ton ami.'); if (cle === moi.nom.toLowerCase()) return dire('C\'est ton propre nom !');
    if (amis.size >= MAX) return dire(`Tu as déjà ${MAX} amis, c'est le maximum.`);
    dire('Je cherche…');
    try {
      const { C, base } = ici, p = await limite(C.getDoc(fiche('pseudos', cle))); if (!p.exists()) return dire(`Personne ne s'appelle ${nom}. Vérifie avec ton ami.`);
      const id = p.data().id, deja = amis.get(id); $('aAmi').value = '';
      if (deja) return deja.etat === 'recue' ? accepter(id) : dire(deja.etat === 'amis' ? `${nom} est déjà ton ami.` : `Ta demande à ${nom} est déjà partie.`);
      const quand = C.serverTimestamp(), l = C.writeBatch(base); l.set(fiche('joueurs', moi.id, 'amis', id), { etat: 'envoyee', nom, quand }); l.set(fiche('joueurs', id, 'amis', moi.id), { etat: 'recue', nom: moi.nom, quand });
      await limite(l.commit()); dire(`Demande envoyée à ${nom}.`);
    } catch (e) { dire(panne(e)); }
  }
  async function accepter(id) {
    const nom = nomDe(id), l = ici.C.writeBatch(ici.base); l.update(fiche('joueurs', moi.id, 'amis', id), { etat: 'amis' }); l.update(fiche('joueurs', id, 'amis', moi.id), { etat: 'amis' });
    try { await limite(l.commit()); dire(`${nom} est maintenant ton ami.`); } catch (e) { dire(panne(e)); }
  }
  const delier = (id, k = moi.id) => { const l = ici.C.writeBatch(ici.base); l.delete(fiche('joueurs', k, 'amis', id)); l.delete(fiche('joueurs', id, 'amis', k)); return l.commit().catch(() => ici.C.deleteDoc(fiche('joueurs', k, 'amis', id)).catch(() => { })); };
  function retirer(id) {
    const a = amis.get(id); if (!a) return;
    if (a.etat === 'amis' && sur !== id) { sur = id; setTimeout(() => { if (sur === id) sur = ''; }, 4000); return dire(`Touche encore la croix pour retirer ${nomDe(id)}.`); }
    sur = ''; dire(''); delier(id);
  }

  /* ---------- inviter en versus, et répondre ---------- */
  async function inviter(id) {
    const nom = nomDe(id); dire(`J'invite ${nom}…`);
    try {
      const code = PT.versus.salle() || await PT.versus.creer(); if (!code) return; const { C } = ici, d = fiche('joueurs', id, 'invitations', moi.id);
      await limite(C.setDoc(d, { code, quand: C.serverTimestamp() })); if (envoyes.has(id)) envoyes.get(id).stop();
      const e = { quand: Date.now(), stop: () => { } }; envoyes.set(id, e); dire(`Invitation envoyée à ${nom}.`);
      e.stop = C.onSnapshot(d, s => { if (s.exists() || envoyes.get(id) !== e) return; e.stop(); envoyes.delete(id); peindre(); setTimeout(() => { if (PT.versus.salle() === code) dire(PT.versus.avec(nom) ? `${nom} est là.` : `${nom} ne peut pas jouer maintenant.`); }, 5000); }, () => { });
      setTimeout(() => { if (envoyes.get(id) === e) { e.stop(); envoyes.delete(id); C.deleteDoc(d).catch(() => { }); peindre(); } }, APPEL); peindre();
    } catch (e) { dire(panne(e)); }
  }
  /* je quitte la partie : mes invitations en attente ne servent plus à rien */
  function annuler() { for (const [id, e] of envoyes) { e.stop(); ici.C.deleteDoc(fiche('joueurs', id, 'invitations', moi.id)).catch(() => { }); } envoyes = new Map(); }
  function repondre(id, oui) { const a = appels.get(id); appels.delete(id); crier(); ici.C.deleteDoc(fiche('joueurs', moi.id, 'invitations', id)).catch(() => { }); if (oui && a) PT.versus.rejoindre(a.code); }

  /* ---------- bandeau : une invitation ou une demande d'ami, où que l'on soit dans le jeu ---------- */
  function crier() {
    const b = $('appel'); for (const [id, a] of appels) if (heure() - a.quand > APPEL) appels.delete(id);
    const i = [...appels].sort((x, y) => y[1].quand - x[1].quand)[0], d = i ? null : [...amis].find(([id, a]) => a.etat === 'recue' && !passes.has(id)), id = i ? i[0] : d && d[0], cle = i ? 'i' + id + i[1].quand : d ? 'd' + id : '';
    if (b.dataset.cle === cle) return; b.dataset.cle = cle; b.hidden = !cle; if (!cle) return;
    const oui = el('button', 'or', i ? 'Jouer' : 'Accepter'), non = el('button', '', i ? 'Non' : 'Plus tard'); b.replaceChildren(el('p', '', `${i ? nomDe(id) : d[1].nom} ${i ? 't\'invite en versus' : 'veut être ton ami'}`), oui, non);
    oui.onclick = () => { if (i) repondre(id, true); else { passes.add(id); accepter(id); crier(); } }; non.onclick = () => { if (i) repondre(id, false); else { passes.add(id); crier(); } }; placer();
  }
  /* une fenêtre ouverte bloque tout ce qui est derrière elle : le bandeau se pose donc dedans */
  function placer() { const b = $('appel'); if (b.hidden) return; const f = [...document.querySelectorAll('dialog[open]')].pop() || document.body; if (b.parentNode !== f) f.append(b); }
  new MutationObserver(placer).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });

  /* ---------- affichage ---------- */
  function ligne([id, a]) {
    const e = el('li', 'ami'), ligne1 = enLigne(id), p = presences.get(id) || {}, nom = a.etat === 'amis' ? nomDe(id) : a.nom, b = el('button', a.etat === 'recue' || ligne1 ? 'or' : ''), x = el('button', 'retirer', '×'); if (ligne1) e.classList.add('la');
    const bilan = a.etat === 'amis' && PT.bilans.contre(id), qui = el(a.etat === 'amis' ? 'button' : 'span', 'qui', nom); if (a.etat === 'amis') { qui.type = 'button'; qui.setAttribute('aria-label', `${nom} : voir le bilan de vos parties`); qui.onclick = () => { vue = id; dire(''); peindre(); }; if (bilan) qui.append(el('b', 'score', `${bilan.g} – ${bilan.p}`)); }
    e.append(el('i', 'point'), qui, el('small', '', a.etat === 'recue' ? 'veut être ton ami' : a.etat === 'envoyee' ? 'demande envoyée' : p.parti ? 'n\'existe plus' : ligne1 ? p.ou === 'versus' ? 'en versus' : 'en ligne' : 'hors ligne'));
    if (a.etat === 'recue') { b.textContent = 'Accepter'; b.onclick = () => { passes.add(id); accepter(id); }; e.append(b); } else if (ligne1) { const parti = envoyes.has(id); b.textContent = parti ? 'Invité…' : 'Inviter'; b.disabled = parti; b.onclick = () => { b.disabled = true; inviter(id).finally(peindre); }; e.append(b); }
    x.type = b.type = 'button'; x.setAttribute('aria-label', a.etat === 'recue' ? `Refuser ${nom}` : a.etat === 'envoyee' ? `Annuler la demande à ${nom}` : `Retirer ${nom}`); x.onclick = () => { passes.add(id); retirer(id); }; e.append(x); return e;
  }
  function peindre() {
    if (!F) return;
    const libre = moi && !$('vNommer').dataset.ouvert, rang = ([id, a]) => a.etat === 'recue' ? 0 : a.etat === 'amis' ? enLigne(id) ? 1 : 2 : 3, tri = [...amis].sort((a, b) => rang(a) - rang(b) || nomDe(a[0]).localeCompare(nomDe(b[0]))), la = tri.filter(x => rang(x) === 1), demandes = tri.filter(x => !rang(x)).length;
    const codes = !$('vCodes').hidden; $('vAvecCode').textContent = codes ? moi ? 'Voir mes amis' : 'Choisir un nom de joueur' : 'Jouer avec un code'; $('vAvecCode').setAttribute('aria-expanded', codes);      // une chose à la fois : les amis, ou les codes
    const ligne1 = PT.classe.onglet() === 'ligne', fiche1 = !ligne1 && !codes && !!libre && amis.has(vue); if (!fiche1) vue = '';
    $('vNommer').hidden = (codes && !ligne1) || !!libre; $('vAmis').hidden = ligne1 || codes || !libre || fiche1; $('vLigne').hidden = !ligne1 || !libre; $('vFiche').hidden = !fiche1; $('vCodes').classList.toggle('cache', ligne1); $('vAvecCode').hidden = ligne1 || fiche1;
    if (fiche1) { PT.bilans.fiche(vue, nomDe(vue)); const la1 = enLigne(vue), k = vue; $('fInviter').hidden = !la1; $('fInviter').disabled = envoyes.has(k); $('fInviter').onclick = () => { $('fInviter').disabled = true; inviter(k).finally(peindre); }; }
     $('aEffacer').hidden = $('aRetour').hidden = !moi; $('vSurnom').hidden = !!moi; if (moi) $('aMoi').textContent = moi.nom;
    $('aListe').replaceChildren(...tri.map(ligne)); $('aVide').hidden = !!tri.length;
    $('vPresents').replaceChildren(...la.filter(([id]) => !PT.versus.avec(nomDe(id))).map(([id]) => { const b = el('button', '', envoyes.has(id) ? `${nomDe(id)} : invité…` : `Inviter ${nomDe(id)}`); b.type = 'button'; b.disabled = envoyes.has(id); b.onclick = () => { b.disabled = true; inviter(id).finally(peindre); }; return b; }));
    const s = $('bVersus').querySelector('span'); if (!$('bVersus').disabled) s.textContent = demandes ? `${demandes} demande${demandes > 1 ? 's' : ''} d'ami` : la.length ? `${la.length} ami${la.length > 1 ? 's' : ''} en ligne` : 'Classé, entre amis'; $('bVersus').classList.toggle('neuf', !!demandes);
  }

  /* ---------- boutons ---------- */
  $('fNom').onsubmit = e => { e.preventDefault(); nommer($('aNom').value); }; $('fAmi').onsubmit = e => { e.preventDefault(); ajouter($('aAmi').value); };
  $('aChanger').onclick = () => { $('vNommer').dataset.ouvert = '1'; $('aNom').value = moi.nom; dire(''); peindre(); $('aNom').focus(); }; $('aRetour').onclick = () => { $('vNommer').dataset.ouvert = ''; dire(''); peindre(); };
  $('aEffacer').onclick = async () => { if (sur !== '*') { sur = '*'; setTimeout(() => { if (sur === '*') sur = ''; }, 6000); return dire('Touche encore une fois pour effacer ton nom et ta liste d\'amis.'); } sur = ''; try { await supprimer(); $('vNommer').dataset.ouvert = ''; $('aNom').value = ''; dire('Ton nom et ta liste d\'amis sont effacés.'); } catch (e) { dire(panne(e)); connecter(); } };
  $('fRetour').onclick = () => { vue = ''; dire(''); peindre(); };
  $('vAvecCode').onclick = () => { $('vCodes').hidden = !$('vCodes').hidden; dire(''); peindre(); };

  PT.amis = {
    identite, supprimer, annuler, peindre, changer: connecter, nom: () => moi ? moi.nom : '', id: () => moi ? moi.id : '', acces, ouvrir: () => { if (!$('aNom').value) $('aNom').value = nettoyer(PT.jeu.etat.surnom); peindre(); if (F && !moi) connecter(); },
    occuper: o => { if (occupe !== o) { occupe = o; signe(); } }
  };
  /* si l'on revient dans le jeu, on redevient « en ligne » tout de suite ; si l'on s'absente, on arrête d'écouter au bout de deux minutes */
  let veille = 0; document.addEventListener('visibilitychange', () => { clearTimeout(veille); if (!moi && !veille) return; if (document.hidden) { if (moi && !occupe) ici.C.updateDoc(fiche('joueurs', moi.id), { vu: ici.C.Timestamp.fromMillis(0) }).catch(() => { }); veille = setTimeout(() => { if (document.hidden && !occupe) { couper(); moi = null; } }, APPEL); } else moi ? signe() : connecter(); });
  if (F) addEventListener('load', () => setTimeout(async () => { if (PT.jeu.etat.pseudo || await PT.compte.google()) connecter(); }, 900));
})(window.PT = window.PT || {});
