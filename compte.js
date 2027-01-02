/* Power Talisman — connexion avec Google et sauvegarde en ligne (Firebase). Sans réglage, le bouton reste caché et le jeu garde tout sur l'appareil. */
(function (PT) {
  /* Configuration du projet Firebase (Paramètres du projet > Vos applications > Web). Ces valeurs sont publiques par nature :
     ce sont les règles de la base (firestore.rules) qui protègent les données. Mettre null pour jouer sans connexion. */
  const CONFIG = {
    apiKey: 'AIzaSyACueFDXoOo3EhLYz0satwhbzND7N-xC_M', authDomain: 'power-talisman.firebaseapp.com', projectId: 'power-talisman',
    storageBucket: 'power-talisman.firebasestorage.app', messagingSenderId: '437836712792', appId: '1:437836712792:web:454b34737af6407268f32d'
  };
  /* Les comptes des créateurs, pour qui tous les mondes sont ouverts : une empreinte de leur adresse, jamais l'adresse elle-même. */
  const CREATEURS = ['32ec2bf14041c8f03ad33dff67f81ebf6502f29f7709a56465b37d02798d4793', 'f9f460ecdfb4336f795086f80ecf680b9734c83be27ba2470520beac027fc96e'];
  const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/'; PT.FIREBASE = CONFIG && { config: CONFIG, sdk: SDK };
  const $ = id => document.getElementById(id), copie = x => JSON.parse(JSON.stringify(x));
  let debut, dedans = null; const pretes = new Promise(r => { debut = r; });              // pretes : on sait enfin si quelqu'un est connecté ; dedans : son compte, pour le versus et les amis
  let svc = null, moi = null, pret = false, minuterie = 0, envoi = Promise.resolve();   // moi : compte connecté ; pret : sa sauvegarde a été lue

  /* ---------- réunir deux sauvegardes : on ne perd jamais une étoile ni un record ---------- */
  const moins = (a, b) => a === null || a === undefined ? b ?? null : b === null || b === undefined ? a : Math.min(a, b);
  PT.reunir = (a, b) => {
    PT.actualiser(a); PT.actualiser(b);
    const recent = (b.quand || 0) > (a.quand || 0) ? b : a, r = {}, codes = new Map();
    for (const s of [a, b]) for (const k in s.records) { const x = s.records[k], y = r[k]; r[k] = y ? [moins(x[0], y[0]), moins(x[1], y[1]), x[2] | y[2]] : x.slice(); }
    for (const s of [a, b]) for (const c of s.miens || []) codes.set(JSON.stringify(c), c);
    const rondes = [a.ronde, b.ronde].filter(Boolean).sort((x, y) => (y.n | 0) - (x.n | 0)), ronde = rondes[0] && { ...rondes[0], faux: Math.max(...rondes.map(x => x.faux | 0)) };      // la ronde la plus avancée, et tous les coffres déjà ouverts
    return { ...recent, ...(ronde ? { ronde } : {}), coffres: { ...a.coffres, ...b.coffres }, records: r, n: Math.max(a.n || 1, b.n || 1), sn: Math.max(a.sn || 1, b.sn || 1), vus: [...new Set([...(a.vus || []), ...(b.vus || [])])], miens: [...codes.values()], defi: [a.defi, b.defi].filter(Boolean).sort((x, y) => x.jour === y.jour ? x.temps - y.temps : x.jour < y.jour ? 1 : -1)[0] || null, refait: Math.max(a.refait || 0, b.refait || 0), tout: !!(a.tout || b.tout) };
  };

  const dire = t => { $('cEtat').textContent = t; };
  function afficher() {
    $('cDehors').hidden = !!moi; $('cDedans').hidden = !moi; $('cNom').textContent = moi ? moi.nom : ''; const b = $('bCompte');
    b.classList.toggle('actif', !!moi); b.setAttribute('aria-label', moi ? 'Mon compte, connecté : ' + moi.nom : 'Se connecter pour sauvegarder');
  }

  /* ---------- lire et écrire ---------- */
  function envoyer() {
    clearTimeout(minuterie); minuterie = 0; if (!moi || !pret) return Promise.resolve(false);
    const { id } = moi, { brouillon, ...s } = copie(PT.jeu.garde);
    return envoi = envoi.catch(() => { }).then(() => svc.ecrire(id, JSON.stringify(s))).then(() => { dire('Progression sauvegardée.'); return true; }, () => { dire('Pas de connexion : ta progression reste sur cet appareil et partira plus tard.'); return false; });
  }
  let vu = null;
  async function reconnaitre(u) {
    vu = u; let oui = false;
    try { if (u && u.mail) for (const a of [u.mail.trim().toLowerCase(), u.mail.trim().toLowerCase().replace(/\.(?=.*@gmail\.com$)/g, '')]) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('power-talisman:' + a)); if (vu === u) oui = oui || CREATEURS.includes([...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('')); } } catch { }
    if (vu === u) PT.jeu.ouvrir(oui);
  }
  async function arriver(u) {
    reconnaitre(u);
    if (!u) { if (moi && PT.amis) PT.amis.changer(); moi = null; pret = false; return afficher(); }
    if (moi && moi.id === u.id) return;
    moi = u; pret = false; afficher(); dire('Je récupère ta progression…'); if (PT.amis) PT.amis.changer();
    let loin = null;
    try { const t = await svc.lire(u.id); loin = t ? JSON.parse(t) : null; } catch { if (moi && moi.id === u.id) dire('Ta sauvegarde en ligne est injoignable pour le moment.'); return moi && moi.id === u.id && (moi = null, afficher()); }
    if (!moi || moi.id !== u.id) return;
    const ici = copie(PT.jeu.garde), autre = ici.compte && ici.compte !== u.id;   // la partie de cet appareil est celle de quelqu'un d'autre : on ne mélange pas
    let s = autre ? loin : loin ? PT.reunir(ici, loin) : ici;
    if (s && !autre && PT.jeu.ecran === 'partie') for (const k of ['mode', 'sm', 'si', 'sn', 'sw', 'm', 'i', 'coups', 'temps', 'parti', 'aide', 'gagne', 'jour', 'code', 'monde', 'saga']) s[k] = ici[k];   // ne pas toucher à la partie en cours
    if (autre && PT.jeu.ecran !== 'accueil' && PT.jeu.etat.mode !== 'versus') PT.jeu.aller('accueil');
    pret = true; PT.jeu.adopter(s && { ...s, brouillon: autre ? null : ici.brouillon }); PT.jeu.etat.compte = u.id; PT.jeu.garder(); await envoyer();
  }

  /* ---------- branchement ---------- */
  PT.brancher = s => { svc = s; $('bCompte').hidden = false; afficher(); s.suivre(arriver); };
  PT.compte = { change: () => { if (moi && pret && !minuterie) minuterie = setTimeout(envoyer, 4000); }, envoyer, google: async () => { await pretes; return dedans && dedans(); } };
  document.addEventListener('visibilitychange', () => { if (document.hidden && minuterie) envoyer(); });
  $('bCompte').onclick = () => { dire(''); $('cpt').showModal(); };
  $('cEntrer').onclick = async () => {
    dire('');
    try { await svc.entrer(); } catch (e) { const c = e && e.code || ''; dire(/closed|cancelled/.test(c) ? 'Connexion annulée.' : /blocked/.test(c) ? 'Ton navigateur a bloqué la fenêtre Google : autorise-la, puis réessaie.' : 'La connexion n\'a pas marché. Réessaie dans un instant.'); }
  };
  $('cSortir').onclick = async () => {
    dire('J\'enregistre avant de partir…');
    if (!await envoyer()) return dire('Je n\'ai pas pu enregistrer ta progression : reconnecte-toi à Internet avant de te déconnecter.');
    await svc.sortir(); moi = null; pret = false; if (PT.amis) PT.amis.changer(); PT.jeu.aller('accueil'); PT.jeu.adopter(null); afficher(); dire('Déconnecté. Ta progression est sur ton compte, cet appareil repart de zéro.');
  };
  let sur = false;
  $('cEffacer').onclick = async () => {
    if (!sur) { sur = true; setTimeout(() => sur = false, 6000); return dire('Touche encore une fois pour effacer ta sauvegarde, ton nom de joueur et tes amis en ligne. La progression de cet appareil reste.'); }
    sur = false; clearTimeout(minuterie); minuterie = 0; pret = false;
    try { await envoi.catch(() => { }); await PT.amis.supprimer(); await svc.effacer(moi.id); await svc.sortir(); moi = null; PT.jeu.etat.compte = null; PT.jeu.garder(); afficher(); dire('Sauvegarde en ligne effacée. Tu es déconnecté.'); } catch { pret = true; dire('Je n\'ai pas pu l\'effacer. Réessaie dans un instant.'); }
  };

  /* ---------- Firebase, chargé seulement s'il est réglé ---------- */
  if (!CONFIG || window.claude) debut(); else addEventListener('load', async () => {
    try {
      const [A, B, C] = await Promise.all(['app', 'auth', 'firestore-lite'].map(f => import(SDK + 'firebase-' + f + '.js'))), app = PT.profil ? A.initializeApp(CONFIG, 'joueur' + PT.profil) : A.initializeApp(CONFIG), auth = B.getAuth(app), base = C.getFirestore(app), fiche = id => C.doc(base, 'sauvegardes', id);
      auth.languageCode = 'fr'; await auth.authStateReady(); dedans = () => auth.currentUser && { app, uid: auth.currentUser.uid }; debut();
      PT.brancher({
        suivre: f => B.onAuthStateChanged(auth, u => f(u && { id: u.uid, nom: u.displayName || 'Joueur', mail: u.emailVerified && u.email || '' })),
        entrer: () => { const g = new B.GoogleAuthProvider(); g.setCustomParameters({ prompt: 'select_account' }); return B.signInWithPopup(auth, g); },
        sortir: () => B.signOut(auth),
        lire: async id => { const d = await C.getDoc(fiche(id)); return d.exists() ? d.data().donnees : null; },
        ecrire: (id, donnees) => C.setDoc(fiche(id), { donnees, maj: C.serverTimestamp() }),
        effacer: id => C.deleteDoc(fiche(id))
      });
    } catch { debut(); /* hors ligne : le jeu continue sans compte */ }
  });
})(window.PT = window.PT || {});
