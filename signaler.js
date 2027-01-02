/* Power Talisman — signaler un problème, depuis les options : un petit mot, et les informations utiles pour comprendre (le niveau, les coups joués, l'appareil). Jamais de nom ni d'adresse.
   Le message part vers ENVOI, un petit script en ligne qui le transforme en mail (outils/signaler.gs) : l'adresse de celui qui le reçoit n'est donc écrite nulle part ici. Sans connexion, le message attend sur l'appareil et repart au prochain passage. */
(PT => {
  const ENVOI = 'https://script.google.com/macros/s/AKfycbx2phP92HBY0O8u19zhf3KykCHsCT1R3lNw7V8HBu40dFwH7rb6ng1H11b3B4MZdl0P/exec';      // l'adresse du script (outils/signaler.gs) ; vide : rien n'est envoyé, les messages attendent
  const $ = id => document.getElementById(id), CLE = 'power-talisman-avis' + (PT.profil || ''), MAX = 800, GARDES = 12, PAUSE = 20000;
  const TYPES = { bug: ['Ça bugue', 'Qu\'est-ce qui s\'est passé ?', 'M12 8A5 5 0 0 1 17 13V15A5 5 0 0 1 7 15V13A5 5 0 0 1 12 8ZM9 8.500A3 3 0 0 1 15 8.500M12 9V20M7 12L3.500 10M7 15.500H3M8 18.500L5 21M17 12L20.500 10M17 15.500H21M16 18.500L19 21'], niveau: ['Un niveau', 'Qu\'est-ce qui ne va pas dans ce niveau ?', 'M12 4L4 19H20ZM12 4V19M8 11.500H16'], idee: ['Une idée', 'Raconte ton idée.', 'M9 16.500C9 14 6.500 13 6.500 9.500A5.500 5.500 0 0 1 17.500 9.500C17.500 13 15 14 15 16.500ZM9.500 19.500H14.500M11 22H13'], autre: ['Autre', 'Écris ton message.', 'M4 5H20V16H11L6 20V16H4ZM8 9H16M8 12.500H13'] };
  let type = 'bug', dernier = 0, envoi = false;
  const lire = () => { try { const l = JSON.parse(localStorage.getItem(CLE)); return Array.isArray(l) ? l : []; } catch { return []; } }, ranger = l => { try { l.length ? localStorage.setItem(CLE, JSON.stringify(l.slice(-GARDES))) : localStorage.removeItem(CLE); } catch { } };
  const dire = (t, bien) => { $('qEtat').textContent = PT.typo(t); $('qEtat').className = bien ? 'bien' : ''; };
  /* ce qui aide à comprendre : où il en était, et sur quel appareil */
  const version = () => { const s = document.querySelector('script[src*="jeu.js"]'); return (/[?&]v=(\w+)/.exec(s ? s.src : '') || [, 'locale'])[1]; };
  function details() {
    const n = PT.jeu.partie(), a = navigator; return [['Où', n.ou], ['Coups', n.coups], ['Joués', n.joues], ['Bonus', n.bonus], ['Écran', `${innerWidth}×${innerHeight}, ×${devicePixelRatio || 1}${PT.TEL ? ', téléphone' : ''}`], ['Version', `${version()} ${location.pathname}`], ['Appareil', a.userAgent]].filter(x => x[1]).map(([k, v]) => `${k} : ${String(v).slice(0, 420)}`).join('\n');
  }
  async function poster(m) {
    const fin = new AbortController(), t = setTimeout(() => fin.abort(), 15000);
    try { const r = await fetch(ENVOI, { method: 'POST', body: JSON.stringify(m), signal: fin.signal, credentials: 'omit', referrerPolicy: 'no-referrer' }); return r.ok && (await r.json()).ok === true; } catch { return false; } finally { clearTimeout(t); }      // en texte simple : pas de question préalable du navigateur
  }
  /* envoie tout ce qui attend, du plus ancien au plus récent ; rend vrai s'il ne reste rien */
  async function vider() { if (!ENVOI || envoi || navigator.onLine === false) return false; envoi = true; try { for (let l = lire(); l.length; l = lire()) { if (!await poster(l[0])) return false; ranger(lire().slice(1)); } return true; } finally { envoi = false; } }
  function choisir(t) { type = t; for (const b of $('qTypes').children) b.setAttribute('aria-pressed', b.dataset.type === t); $('qTexte').placeholder = PT.typo(TYPES[t][1]); }
  function ouvrir() {
    const n = PT.jeu.partie(); choisir(n.enCours ? 'niveau' : 'bug'); dire(''); $('qTexte').disabled = $('qEnvoi').disabled = false; $('qEnvoi').textContent = 'Envoyer'; $('qJoint').textContent = `On joint ${n.ou ? `« ${n.ou} »` : 'l\'écran où tu es'} et le type d'appareil. Jamais ton nom ni ton adresse.`; $('avis').showModal();
  }
  $('qTypes').innerHTML = Object.entries(TYPES).map(([k, [nom, , d]]) => `<button type="button" data-type="${k}" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg><b>${nom}</b></button>`).join('');
  $('qTypes').onclick = e => { const b = e.target.closest('[data-type]'); if (b) { choisir(b.dataset.type); $('qTexte').focus(); } };
  $('fAvis').onsubmit = async e => {
    e.preventDefault(); const texte = $('qTexte').value.trim().slice(0, MAX); if (envoi || $('qEnvoi').disabled) return; if (texte.length < 3) { dire('Écris d\'abord ton message.'); return $('qTexte').focus(); }
    const reste = Math.ceil((dernier + PAUSE - Date.now()) / 1000); if (reste > 0) return dire(`Encore ${reste} secondes avant le prochain message.`);
    ranger([...lire(), { sujet: TYPES[type][0], texte, details: details() }]); $('qEnvoi').disabled = $('qTexte').disabled = true; dire('Envoi…'); const parti = await vider(); dernier = Date.now(); $('qTexte').value = ''; $('qEnvoi').textContent = parti ? 'Envoyé' : 'Gardé';
    dire(parti ? 'Merci ! Ton message est bien parti.' : ENVOI ? 'Pas encore parti : ton message est gardé, il repartira tout seul.' : 'L\'envoi n\'est pas encore branché. Ton message est gardé sur cet appareil, il partira dès que ce sera prêt.', parti); PT.jeu.bruit(parti ? 587 : 330, .3, .08);
  };
  $('oSignaler').onclick = () => { $('options').close(); ouvrir(); };
  addEventListener('online', vider); addEventListener('load', () => setTimeout(vider, 6000));
  PT.signaler = { ouvrir, vider, attente: () => lire().length };
})(window.PT = window.PT || {});
