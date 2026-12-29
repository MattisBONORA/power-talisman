/* Power Talisman — versus : une partie se rejoint avec un code, tout le monde reçoit le même niveau, le plus rapide gagne.
   Chaque joueur a sa fiche dans la partie (Firebase, sans compte à créer) ; son chrono part de son propre écran, donc une connexion lente ne pénalise pas. */
(function (PT) {
  const $ = id => document.getElementById(id), F = !window.claude && PT.FIREBASE, LIEN = 'https://mattisbonora.github.io/power-talisman/';
  const LETTRES = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', FORCES = { facile: ['Facile', 11, 2], moyen: ['Moyen', 17, 3], dur: ['Difficile', 27, 4] }, PLACES = 8, ABSENT = 80000;
  let force = 'facile', C = null, moi = null, code = '', salle = null, fiche = null, arrets = [], infos = null, joueurs = new Map(), signes = new Map();   // signes : dernière fois qu'on a eu des nouvelles d'un joueur
  let manche = 0, phase = 'attente', places = 0, total = 0, victoires = 0, comptee = 0, adverses = new Map(), notees = new Set(), monTemps = 0, fin1 = 0, annonce = '', battement = 0, envoi = 0, dernier = 0, sur = 0, travail = 0, decompte = 0;   // phase : attente, prepare, depart, joue, fini, abandon

  const dire = t => { $('vEtat').textContent = t; }, limite = p => Promise.race([p, new Promise((_, non) => setTimeout(non, 12000, new Error('trop long')))]);
  const temps = ms => { const d = Math.floor(ms / 100); return `${d / 600 | 0}:${String((d / 10 | 0) % 60).padStart(2, '0')},${d % 10}`; };
  const propre = s => String(s || '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e]/g, '').trim().slice(0, 12);
  const el = (t, c, texte) => { const e = document.createElement(t); if (c) e.className = c; if (texte !== undefined) e.textContent = texte; return e; };   // les surnoms viennent d'autres joueurs : toujours posés comme du texte simple

  const ouvrir = async () => { const i = await PT.amis.identite(true); C = i.C; moi = i.uid; return i.base; };                 // le compte Google s'il est connecté, sinon une connexion anonyme (voir amis.js)
  /* Le code d'une partie ne reste jamais dans l'adresse : sinon le navigateur rouvre le versus à chaque lancement du jeu. Il est gardé à part, juste pour revenir après un rechargement en pleine partie. */
  const SOUVENIR = 'power-talisman-partie' + PT.profil, VUES = 'power-talisman-invitations' + PT.profil, noter = c => { try { c ? sessionStorage.setItem(SOUVENIR, JSON.stringify([c, Date.now()])) : sessionStorage.removeItem(SOUVENIR); } catch { } };
  const ecrire = d => fiche && C.updateDoc(fiche, { ...d, vu: C.serverTimestamp() }).catch(() => { });

  /* ---------- le niveau : un plateau connu, d'autres animaux, un mélange neuf à chaque manche ---------- */
  function preparer(f, monde = PT.jeu.atteint()) {
    const r = Math.random, un = l => l[r() * l.length | 0], [, vise, marge] = FORCES[f];
    if (r() < .45) { const l = PT.nouveautes(vise - marge * 1.5, vise + marge * 1.5, monde); if (l.length) return Promise.resolve(PT.coderNouveaute(un(l), r)); }      // presque une manche sur deux, avec les objets que celui qui lance a débloqués
    const echange = PT.brasser(PT.ANIMAUX, r), autre = p => PT.estAnimal(p) ? echange[PT.ANIMAUX.indexOf(p)] : p, moiMeme = ++travail;
    const base = () => {
      const [m, i] = f === 'facile' ? [r() * 5 | 0, 0] : f === 'moyen' ? un([[0, 3], [0, 4], [0, 5], [0, 6], [0, 7], [1, 0], [1, 1], [1, 2], [1, 3], [2, 0], [2, 1], [2, 2], [3, 0], [3, 1]]) : [1 + r() * 4 | 0, 3 + r() * 7 | 0], q = PT.niveau(m, i), pl = q.plateau;
      const but = Object.fromEntries(Object.entries(q.but).filter(([, p]) => f !== 'facile' || (p !== 'noir' && p !== 'echange')).map(([k, p]) => [k, autre(p)]));
      return { nom: '', but, plateau: f !== 'facile' && pl.cle ? { ...pl, cle: undefined, liens: pl.liens.map(s => s.replace('=', '-')) } : f === 'facile' ? { ronds: PT.MODELES[m].ronds, liens: PT.MODELES[m].liens.split(' '), rds: [] } : pl };
    };
    return new Promise((oui, non) => {
      const arret = performance.now() + 3500; let b = base(), n = 0, s = null, q = null, mieux = null;
      const pas = () => {
        if (moiMeme !== travail) return non(new Error('annulé')); const t = performance.now();
        while (performance.now() - t < 14) {
          if ((mieux && Math.abs(mieux[1] - vise) <= marge) || (mieux && performance.now() > arret)) return oui(PT.coder(mieux[0]));
          if (!s) { if (++n % 12 === 0) b = base(); const d = PT.melanger(b.plateau, b.but, vise * 2 + r() * vise * 8 | 0, r); if (!d || PT.gagne(d, b.but)) continue; q = { ...b, depart: Object.fromEntries(Object.entries(d).filter(e => e[1])) }; s = PT.solveur(q.plateau, PT.debut(q), q.but, 2, 9000); }
          const c = s.avancer(300); if (c === undefined) continue; s = null;
          if (c && c.length && (!mieux || Math.abs(c.length - vise) < Math.abs(mieux[1] - vise))) mieux = [q, c.length];
        }
        setTimeout(pas);
      };
      pas();
    });
  }
  PT.preparerVersus = preparer;

  /* ---------- entrer, inviter, partir ---------- */
  async function entrer(c, creer) {
    if (PT.classe.actif()) return dire('Finis d\'abord ton match classé.'); if (salle) quitter(); const nom = PT.amis.nom() || propre($('vNom').value); if (!nom) { $('vNom').focus(); return dire('Écris d\'abord ton surnom.'); }
    if (!PT.amis.nom()) { PT.jeu.etat.surnom = nom; PT.jeu.garder(); } dire('Connexion…'); const boutons = [$('vCreer'), $('fDuel').querySelector('button')]; boutons.forEach(b => b.disabled = true);
    try {
      const base = await limite(ouvrir()), heure = C.serverTimestamp();
      for (let essai = 0; ; essai++) {
        if (creer) c = [...Array(5)].map(() => LETTRES[Math.random() * LETTRES.length | 0]).join('');
        salle = C.doc(base, 'duels', c); fiche = C.doc(salle, 'joueurs', moi);
        if (!creer) break;
        try { await limite(C.setDoc(salle, { hote: moi, manche: 0, force, niveau: '', cree: heure, maj: heure })); break; } catch (e) { if (essai > 2 || e.code !== 'permission-denied') throw e; }   // code déjà pris : on en tire un autre
      }
      if (!creer && !(await limite(C.getDoc(salle))).exists()) { salle = fiche = null; return dire('Aucune partie avec ce code. Vérifie-le avec ton ami.'); }
      const la = await limite(C.getDocs(C.collection(salle, 'joueurs'))), avant = la.docs.find(d => d.id === moi); if (!avant && la.size >= PLACES) { salle = fiche = null; return dire(`Cette partie est complète (${PLACES} joueurs).`); }
      victoires = avant ? Math.min(999, avant.data().victoires | 0) : 0; await limite(C.setDoc(fiche, { nom, manche: 0, etat: 'attente', places: 0, temps: 0, victoires, vu: C.serverTimestamp(), ...(PT.amis.id() ? { qui: PT.amis.id() } : {}) }));
      code = c; manche = -1; phase = 'attente'; infos = null; joueurs = new Map(); signes = new Map(); adverses = new Map(); notees = new Set(); fin1 = 0; dire(''); PT.bilans.suivre();
      arrets = [C.onSnapshot(salle, s => { if (!s.exists()) return quitter('La partie est fermée.'); infos = s.data(); if (manche < 0) manche = infos.manche; else if (infos.manche > manche) { compter(true); partir(); } peindre(); }, () => quitter('Connexion perdue.')),
        C.onSnapshot(C.collection(salle, 'joueurs'), nouvelles, () => { })];
      clearInterval(battement); battement = setInterval(() => { if (!document.hidden) ecrire({}); noter(code); peindre(); }, 30000);
      noter(code); PT.amis.occuper(true); peindre();
    } catch (e) { salle = fiche = null; dire(e.code === 'permission-denied' ? 'Le versus n\'est pas disponible pour le moment.' : 'Connexion impossible. Vérifie Internet, puis réessaie.'); } finally { boutons.forEach(b => b.disabled = false); }
  }
  function nouvelles(s) {
    s.docChanges().forEach(c => { if (c.type === 'removed') signes.delete(c.doc.id); else signes.set(c.doc.id, Date.now()); });
    s.docChanges().forEach(c => { const v = c.doc.data(), id = c.doc.id; if (id === moi || typeof v.qui !== 'string') return; const parti = c.type === 'removed'; adverses.set(v.qui, { manche: v.manche | 0, etat: parti && v.etat === 'joue' ? 'abandon' : v.etat, temps: +v.temps || 0 }); });
    const avant = joueurs; joueurs = new Map(s.docs.map(d => { const v = d.data(); return [d.id, { nom: propre(v.nom) || 'Joueur', manche: v.manche | 0, etat: v.etat, places: Math.max(0, Math.min(24, v.places | 0)), temps: Math.max(0, +v.temps || 0), victoires: Math.max(0, Math.min(999, v.victoires | 0)), qui: typeof v.qui === 'string' ? v.qui : '' }]; })); compter(false);
    for (const [id, j] of joueurs) {               // en pleine partie : on annonce qui vient de finir ou d'abandonner
      const v = avant.get(id); if (id === moi || j.manche !== manche || !v || v.etat === j.etat) continue;
      if (j.etat === 'fini') { if (!fin1) fin1 = Date.now(); if (phase === 'joue') PT.jeu.dire(`${j.nom} a fini en ${temps(j.temps)} !`); } else if (j.etat === 'abandon' && phase === 'joue') PT.jeu.dire(`${j.nom} a abandonné.`);
    }
    peindre();
  }
  /* les comptes contre chaque adversaire : c'est le gagnant qui les écrit, une fois par manche. `fin` : la manche s'arrête, ceux qui jouaient encore ont perdu. */
  function compter(fin) {
    const a = PT.amis.id(); if (!a || phase !== 'fini') return;
    for (const [id, j] of adverses) { const cle = `${code}-${manche}`; if (j.manche !== manche || notees.has(cle + id)) continue; if (!(j.etat === 'abandon' || (j.etat === 'fini' && (j.temps > monTemps || (j.temps === monTemps && a < id))) || (fin && j.etat === 'joue'))) continue; notees.add(cle + id); PT.bilans.gagner(id, cle, monTemps, j.etat === 'fini' ? j.temps : 0); }
  }
  function quitter(raison = '') {
    if (salle) compter(true);
    const s = salle, f = fiche, seul = infos && infos.hote === moi && ![...joueurs.keys()].some(id => id !== moi); travail++; clearTimeout(decompte); clearTimeout(envoi); clearInterval(battement); arrets.forEach(a => a()); arrets = []; envoi = 0;
    if (f) C.deleteDoc(f).then(() => seul && C.deleteDoc(s)).catch(() => { });
    salle = fiche = infos = null; joueurs = new Map(); phase = 'attente'; manche = 0; noter(''); PT.amis.annuler(); PT.amis.occuper(false); if ($('depart').open) $('depart').close();
    if (PT.jeu.etat.mode === 'versus') PT.jeu.finVersus(); peindre(); dire(raison); if (raison && !$('duel').open) $('duel').showModal();
  }
  async function inviter() {
    const url = location.origin + location.pathname + '?partie=' + code, b = $('vPartager');
    if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title: 'Power Talisman', text: `Rejoins-moi en versus, code ${code}`, url }); } catch { } return; }
    try { await navigator.clipboard.writeText(url); b.textContent = 'Lien copié'; } catch { b.textContent = url; } setTimeout(() => { b.textContent = 'Envoyer le lien'; }, 4000);
  }

  /* ---------- une manche ---------- */
  async function lancer() {
    if (phase === 'prepare') return; const avant = phase, vise = manche; phase = 'prepare'; peindre(); dire('Je prépare le niveau…');
    try { const niveau = await preparer(force); if (!salle || manche !== vise) return; await limite(C.updateDoc(salle, { manche: vise + 1, force, niveau, maj: C.serverTimestamp() })); }
    catch { if (phase === 'prepare') { phase = avant; dire('Je n\'ai pas pu lancer. Réessaie.'); peindre(); } }     // un autre joueur a pu lancer juste avant : dans ce cas la manche arrive toute seule
  }
  function partir() {
    const niv = PT.lireNouveaute(infos.niveau) || PT.decoder(infos.niveau); manche = infos.manche; travail++; clearTimeout(envoi); envoi = 0; if (!niv) { phase = 'attente'; return dire('Ce niveau est abîmé : relancez une manche.'); }
    if (FORCES[infos.force]) force = infos.force; phase = 'depart'; places = 0; total = Object.keys(niv.but).length; fin1 = 0; sur = 0; annonce = ''; dire(''); ecrire({ manche, etat: 'joue', places: 0, temps: 0 }); const moment = manche; rebours(niv, manche > 1 ? `Manche ${manche}` : 'Prêts ?', Date.now() + (force === 'facile' ? 4000 : 7000), () => salle && manche === moment, () => { phase = 'joue'; PT.jeu.versus(niv, `Partie ${code}, manche ${manche}`); peindre(); });
  }
  /* le compte à rebours, avec le rappel des objets du niveau ; sert aussi au classé */
  function rebours(niv, titre, but, encore, puis) {
    clearTimeout(decompte); document.querySelectorAll('dialog[open]').forEach(d => d.close()); $('rappels').innerHTML = PT.jeu.rappels(niv); $('tdp').textContent = titre; $('depart').showModal(); let vu = 0;
    const pas = () => {
      if (!encore()) return; const s = Math.ceil((but - Date.now()) / 1000);
      if (s > 0) { if (s !== vu) { $('rebours').textContent = vu = s; if (s <= 3) PT.jeu.bruit(330, .15, .12); } decompte = setTimeout(pas, 60); return; }
      $('depart').close(); PT.jeu.bruit(660, .35, .14); puis();
    };
    pas();
  }
  PT.rebours = rebours;
  /* où j'en suis : une écriture toutes les 1,5 s au plus */
  function avance(n) {
    if (phase !== 'joue' || n === places) return; places = n; peindre(); if (envoi) return;
    envoi = setTimeout(() => { envoi = 0; dernier = Date.now(); if (phase === 'joue') ecrire({ places }); }, Math.max(0, 1500 - (Date.now() - dernier)));
  }
  function arreter(etat, ms) { phase = etat; clearTimeout(envoi); envoi = 0; PT.jeu.dire(''); const m = manche; ecrire({ etat, places, temps: Math.round(ms) }); joueurs.set(moi, { ...joueurs.get(moi), manche, etat, places, temps: ms }); peindre(); setTimeout(() => { if (salle && manche === m && phase === etat && !$('duel').open) { dire(''); $('duel').showModal(); peindre(); } }, etat === 'fini' ? 1000 : 0); }
  function finir(ms) { places = total; monTemps = Math.round(ms); if (!fin1) fin1 = Date.now(); arreter('fini', ms); compter(false); const m = manche; setTimeout(() => { if (salle && manche === m && premier() === moi && comptee !== m) { comptee = m; ecrire({ victoires: ++victoires }); } }, 1800); }
  function abandonner() {
    if (phase !== 'joue') { if (salle && !$('duel').open) { $('duel').showModal(); peindre(); } return; }
    if (Date.now() - sur > 4000) { sur = Date.now(); return PT.jeu.dire('Touche encore une fois pour abandonner cette manche.'); }
    arreter('abandon', 0);
  }

  /* ---------- affichage ---------- */
  const present = id => id === moi || Date.now() - (signes.get(id) || 0) < ABSENT, dans = j => manche > 0 && j.manche === manche;
  const rang = j => !dans(j) ? 3 : j.etat === 'fini' ? 0 : j.etat === 'joue' ? 1 : 2;
  const classer = () => [...joueurs].sort(([, a], [, b]) => rang(a) - rang(b) || (rang(a) === 0 ? a.temps - b.temps : rang(a) === 1 ? b.places - a.places : 0) || a.nom.localeCompare(b.nom));
  const premier = () => { const t = classer()[0]; return t && rang(t[1]) === 0 ? t[0] : null; };
  function peindre() {
    const ouvert = !!salle && !!infos; $('vEntree').hidden = ouvert; $('vSalon').hidden = !ouvert; if (!ouvert) { $('tv').textContent = 'Versus'; return PT.classe.peindre(); }
    const l = classer(), gagnant = premier(), autres = l.filter(([id]) => id !== moi && present(id)), joue = l.filter(([id, j]) => present(id) && rang(j) === 1 && id !== moi).length, repos = ['attente', 'fini', 'abandon', 'prepare'].includes(phase);
    $('tv').textContent = manche && gagnant ? gagnant === moi ? 'Tu as gagné !' : `${joueurs.get(gagnant).nom} a gagné` : manche && joue ? 'Manche en cours' : manche && phase !== 'attente' ? 'Personne n\'a fini' : 'Partie prête'; $('vLettres').textContent = code; $('vInvite').classList.toggle('petit', manche > 0);
    PT.amis.peindre(); $('vJoueurs').replaceChildren(...l.map(([id, j], k) => {
      const e = el('li', (id === moi ? 'moi ' : '') + (present(id) ? '' : 'absent ') + (id === gagnant ? 'premier' : '')), r = rang(j);
      const place = el('b', 'rang', r === 0 ? k + 1 : '–'); if (r === 0 && k < 3) { place.innerHTML = PT.astre(3 - k); place.setAttribute('aria-label', `${k + 1}`); }   // or, argent, bronze
      e.append(place, el('span', 'qui', j.nom + (id === moi ? ' (toi)' : '')), el('small', '', j.victoires ? `${j.victoires} victoire${j.victoires > 1 ? 's' : ''}` : ''), el('span', 'quoi', !present(id) ? 'absent' : r === 0 ? temps(j.temps) : r === 1 ? `${j.places} placés` : r === 2 ? 'abandon' : 'prêt')); return e;
    }));
    const face = l.map(([id, j]) => id !== moi && j.qui && PT.bilans.phrase(j.qui, j.nom)).filter(Boolean); $('vFace').textContent = face.length ? `Depuis le début : ${face.slice(0, 3).join(', ')}` : '';
    /* celui qui a créé la partie lance la première manche ; ensuite, n'importe qui relance */
    const hote = infos.hote === moi || !joueurs.has(infos.hote) || !present(infos.hote) || manche > 0, attente = joue && fin1 ? Math.max(0, 30 - Math.floor((Date.now() - fin1) / 1000)) : joue ? -1 : 0, b = $('vLancer');
    b.hidden = $('vForce').hidden = !hote || !repos; b.disabled = !autres.length || !!attente || phase === 'prepare'; b.textContent = phase === 'prepare' ? 'Je prépare…' : !autres.length ? 'En attente d\'un ami…' : attente > 0 ? `Revanche dans ${attente} s` : attente ? 'Les autres jouent encore…' : manche ? 'Revanche' : 'Lancer la partie';
    $('vForce').replaceChildren(...Object.entries(FORCES).map(([k, [n]]) => { const x = el('button', '', n); x.type = 'button'; x.setAttribute('aria-pressed', k === force); x.onclick = () => { force = k; peindre(); }; return x; }));
    if (!hote && phase === 'attente') dire(`${joueurs.get(infos.hote).nom} va lancer la partie.`);
    if (attente > 0) { clearTimeout(peindre.t); peindre.t = setTimeout(peindre, 1000); }
    $('rivaux').replaceChildren(...l.filter(([id, j]) => id !== moi && dans(j)).slice(0, 7).map(([id, j]) => { const r = rang(j), e = el('li', r === 0 ? 'fini' : r === 2 || !present(id) ? 'absent' : ''); e.style.setProperty('--p', `${r === 0 ? 100 : Math.round(j.places / Math.max(1, total) * 100)}%`); e.append(el('span', '', j.nom), el('b', '', r === 0 ? temps(j.temps) : r === 2 ? 'abandon' : `${j.places}/${total}`)); return e; }));
  }

  /* ---------- boutons ---------- */
  function montrer() { if ($('vNom') && !$('vNom').value) $('vNom').value = propre(PT.jeu.etat.surnom); peindre(); dire(''); if (F) { PT.amis.ouvrir(); PT.bilans.suivre(); if (!salle && PT.classe.onglet() === 'ligne') PT.classe.charger(); } else { $('vEntree').innerHTML = `<p>Le versus se joue sur le lien public du jeu, ouvert dans ton navigateur.</p><a class="or bouton" target="_blank" rel="noopener" href="${LIEN}">Ouvrir le jeu</a>`; } if (!$('duel').open) $('duel').showModal(); }
  $('bVersus').onclick = montrer; $('vCreer').onclick = () => entrer('', true); $('vPartager').onclick = inviter; $('vLancer').onclick = lancer; const fuir = () => { quitter(); $('duel').close(); }; let croix = 0; $('vQuitter').onclick = fuir;
  $('vFermer').onclick = () => { if (salle && Date.now() - croix > 4000) { croix = Date.now(); return dire('Touche encore la croix pour quitter la partie.'); } croix = 0; if (salle) return fuir(); $('duel').close(); PT.classe.fermer(); };   // on ne quitte pas une partie par mégarde
  $('fDuel').onsubmit = e => { e.preventDefault(); const c = $('vCode').value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length !== 5) return dire('Le code a cinq lettres ou chiffres.'); entrer(c, false); };
  for (const id of ['duel', 'depart']) $(id).addEventListener('cancel', e => { if (salle) e.preventDefault(); });   // Échap ne fait pas quitter la partie par surprise
  document.addEventListener('visibilitychange', () => { if (!document.hidden && salle) { ecrire({}); peindre(); } });
  PT.versus = {
    avance, fini: finir, abandonner, peindre, ouvrir: montrer, nommer: () => { montrer(); $('aNom').focus(); }, salle: () => salle && code, avec: nom => !!salle && [...joueurs].some(([id, j]) => j.nom === nom && present(id)),
    creer: async () => { await entrer('', true); return salle && code; }, rejoindre: async c => { if (PT.classe.actif()) return; if (salle && code === c) return montrer(); PT.classe.choisir('amis'); montrer(); await entrer(c, false); }
  };
  /* le versus ne s'ouvre tout seul que dans deux cas : on vient de suivre une invitation, ou on a rechargé la page en pleine partie */
  function arriver() {
    const q = new URLSearchParams(location.search), bon = c => /^[A-Z2-9]{5}$/.test(c), lien = (q.get('partie') || '').toUpperCase(), lire = (s, k) => { try { return JSON.parse(s.getItem(k)); } catch { return null; } };
    if (q.has('partie') || q.has('duel')) { q.delete('partie'); q.delete('duel'); history.replaceState(null, '', location.pathname + (String(q) ? '?' + q : '') + location.hash); }
    const vues = lire(localStorage, VUES) || {}, nav = performance.getEntriesByType('navigation')[0], avant = lire(sessionStorage, SOUVENIR); noter(''); let c = '', retour = false;
    if (bon(lien) && !(Date.now() - vues[lien] > 36e5)) { c = lien; try { localStorage.setItem(VUES, JSON.stringify({ ...Object.fromEntries(Object.entries(vues).slice(-9)), [c]: vues[c] || Date.now() })); } catch { } }      // une vieille invitation retrouvée dans l'historique ne compte plus
    else if (nav && nav.type === 'reload' && Array.isArray(avant) && bon(avant[0]) && Date.now() - avant[1] < 90000) { c = avant[0]; retour = true; }
    if (!c || !F) return; PT.classe.choisir('amis'); $('vCodes').hidden = false; montrer(); $('vCode').value = c; dire(retour ? `Tu étais dans la partie ${c}. Touche Rejoindre pour y revenir.` : `Touche Rejoindre pour entrer dans la partie ${c}.`); if (!$('vNom').value && !PT.jeu.etat.pseudo) $('vNom').focus();
  }
  addEventListener('DOMContentLoaded', () => setTimeout(arriver, 0));
})(window.PT = window.PT || {});
