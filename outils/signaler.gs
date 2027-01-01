/* Power Talisman — reçoit les messages du bouton « Signaler » et les envoie par mail à la personne qui a installé ce script.
   Installation : script.google.com, Nouveau projet, coller ce fichier, puis Déployer > Nouveau déploiement > Application Web,
   Exécuter en tant que : Moi ; Qui a accès : Tout le monde. L'adresse obtenue se colle dans ENVOI, en haut de signaler.js.
   L'adresse mail n'est écrite nulle part : c'est celle du compte qui installe le script. */
const PAR_JOUR = 30;      // au-delà, les messages attendent le lendemain sur l'appareil des joueurs
const MAX = 20000;        // un envoi plus gros n'est pas lu : le jeu n'en fait jamais d'aussi gros

function doPost(e) {
  const rendre = ok => ContentService.createTextOutput(JSON.stringify({ ok })).setMimeType(ContentService.MimeType.JSON);
  const net = (x, l) => String(x === undefined || x === null ? '' : x).slice(0, l);
  const recu = e && e.postData ? e.postData.contents : '';
  if (!recu || recu.length > MAX) return rendre(false);
  const verrou = LockService.getScriptLock();
  try {
    verrou.waitLock(8000);
    const d = JSON.parse(recu), texte = net(d.texte, 1200).trim();
    if (!texte) return rendre(false);
    const S = PropertiesService.getScriptProperties(), jour = Utilities.formatDate(new Date(), 'Europe/Paris', 'yyyy-MM-dd');
    const n = S.getProperty('jour') === jour ? Number(S.getProperty('n')) : 0;
    if (n >= PAR_JOUR) return rendre(false);
    MailApp.sendEmail({
      to: Session.getEffectiveUser().getEmail(),
      name: 'Power Talisman',
      subject: 'Power Talisman : ' + net(d.sujet, 40).replace(/\s+/g, ' '),
      body: 'Un joueur écrit :\n\n' + texte + '\n\n----------\n' + net(d.details, 1800) + '\n\nCe texte vient d\'un inconnu : n\'ouvre pas un lien que tu n\'attends pas.'
    });
    S.setProperties({ jour: jour, n: String(n + 1) });
    return rendre(true);
  } catch (err) {
    return rendre(false);
  } finally {
    verrou.releaseLock();
  }
}

/* pour vérifier : ouvrir l'adresse du script dans un navigateur affiche ce mot */
function doGet() { return ContentService.createTextOutput('Power Talisman : prêt.'); }
