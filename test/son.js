/* Power Talisman — petits sons et musique de fond, entièrement synthétisés (aucun fichier audio). */
(function (PT) {
  let ctx = null, bus = null, echo = null, minuteur = 0, temps = 0, pas = 0, hasard = null, melodie = 7, joue = false;
  const VOLUME = 1.1, TEMPO = 74, BASE = 60 / TEMPO / 2;
  /* chaque monde a son ambiance : la hauteur, l'allure et le timbre des cordes ; le reste du jeu garde celle de départ */
  let hauteur = 0, CROCHE = BASE, timbre = 'triangle';
  PT.ambiance = ton => {
    const [h, v, s] = ton || [0, 1, 'triangle']; if (h === hauteur && s === timbre && CROCHE === BASE / v) return;
    hauteur = h; CROCHE = BASE / v; timbre = s; if (!bus) return;
    const vieux = bus, c = ctx; vieux.gain.cancelScheduledValues(c.currentTime); vieux.gain.setTargetAtTime(0, c.currentTime, .45); setTimeout(() => vieux.disconnect(), 4000);      // l'ancienne s'éteint, la nouvelle entre : jamais deux tonalités mêlées
    monter(c); if (joue) { temps = c.currentTime + .7; pas = 0; bus.gain.setTargetAtTime(VOLUME, c.currentTime + .5, 1); }
  };
  const hz = n => 440 * 2 ** ((n + hauteur - 69) / 12);
  function contexte() {
    if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  PT.bruit = (f, d = .08, v = .1, quand = 0) => {
    try {
      const c = contexte(), o = c.createOscillator(), g = c.createGain(), t = c.currentTime + quand;
      o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .75, t + d);
      g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(c.destination); o.start(t); o.stop(t + d);
    } catch { }
  };

  /* ---------- musique : accords doux, basse ronde, cordes pincées en gamme pentatonique, balai léger ---------- */
  const ACCORDS = [[50, [57, 60, 64, 65]], [46, [57, 58, 62, 65]], [41, [57, 60, 64, 67]], [48, [55, 58, 62, 64]], [50, [57, 60, 64, 65]], [43, [58, 62, 65, 69]], [46, [58, 60, 65, 69]], [45, [55, 60, 62, 67]]];
  const GAMME = [62, 65, 67, 69, 72, 74, 77, 79, 81, 84];
  function monter(c) {                            // sortie : volume général, filtre doux, écho
    bus = c.createGain(); bus.gain.value = 0; const doux = c.createBiquadFilter(); doux.type = 'lowpass'; doux.frequency.value = 3400;
    echo = c.createGain(); echo.gain.value = .34; const ret = c.createDelay(1.5), rep = c.createGain(), ton = c.createBiquadFilter();
    ret.delayTime.value = CROCHE * 3; rep.gain.value = .42; ton.type = 'lowpass'; ton.frequency.value = 1700;
    echo.connect(ret); ret.connect(ton); ton.connect(rep); rep.connect(ret); ton.connect(doux); bus.entree = doux; doux.connect(bus); bus.connect(c.destination);
  }
  function note(c, f, t, d, v, type, coupe, attaque = .01, versEcho = false) {
    const o = c.createOscillator(), g = c.createGain(), q = c.createBiquadFilter();
    o.type = type; o.frequency.value = f; q.type = 'lowpass'; q.frequency.setValueAtTime(coupe, t); q.frequency.exponentialRampToValueAtTime(Math.max(180, coupe * .3), t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + attaque); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(q).connect(g); g.connect(bus.entree); if (versEcho) g.connect(echo); o.start(t); o.stop(t + d + .05);
  }
  function souffle(c, t, d, v, f) {
    const n = c.sampleRate * d | 0, b = c.createBuffer(1, n, c.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (hasard() * 2 - 1) * (1 - i / n) ** 2;
    const s = c.createBufferSource(), g = c.createGain(), q = c.createBiquadFilter(); s.buffer = b; q.type = 'bandpass'; q.frequency.value = f; q.Q.value = .8; g.gain.value = v; s.connect(q).connect(g).connect(bus.entree); s.start(t);
  }
  function croche(c, t, k) {                      // une croche de musique ; 8 par mesure
    const m = (k / 8 | 0) % 8, p = k % 8, [basse, acc] = ACCORDS[m], swing = p % 2 ? CROCHE * .16 : 0; t += swing;
    if (p === 0) acc.forEach((n, i) => { note(c, hz(n), t + i * .025, CROCHE * 8.5, .032, 'triangle', 900, .35); note(c, hz(n) * 1.003, t + i * .025, CROCHE * 8, .012, 'sawtooth', 520, .5); });
    if (p === 0 || p === 5) note(c, hz(basse - (basse > 45 ? 12 : 0)), t, CROCHE * (p ? 2 : 4), p ? .11 : .16, 'sine', 500, .02);
    if (p === 0 || (p === 5 && m % 2)) { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(105, t); o.frequency.exponentialRampToValueAtTime(42, t + .12); g.gain.setValueAtTime(.2, t); g.gain.exponentialRampToValueAtTime(.001, t + .2); o.connect(g).connect(bus.entree); o.start(t); o.stop(t + .22); }
    if (p === 4) souffle(c, t, .16, .07, 1900); if (p % 2) souffle(c, t, .05, .022, 7000);
    const envie = [.75, .15, .5, .3, .55, .2, .5, .25][p] * ((k / 32 | 0) % 4 === 3 ? .45 : 1);   // une phrase sur quatre respire
    if (hasard() < envie) {
      melodie = Math.max(0, Math.min(GAMME.length - 1, melodie + [-2, -1, -1, 0, 1, 1, 2][hasard() * 7 | 0]));
      const f = hz(GAMME[melodie]), v = .05 + hasard() * .025; note(c, f, t, .9, timbre === 'sine' ? v * 1.3 : timbre === 'triangle' ? v : v * .42, timbre, timbre === 'triangle' ? 2600 : 2000, .004, true); note(c, f * 2, t, .25, v * .3, 'sine', 4000, .002, true);
    }
  }
  PT.musique = marche => {
    try {
      if (!marche) { joue = false; clearInterval(minuteur); if (bus) bus.gain.setTargetAtTime(0, ctx.currentTime, .25); return; }
      const c = contexte(); if (joue) return; joue = true; if (!bus) monter(c);
      hasard = hasard || PT.hasard(Date.now() & 65535); temps = c.currentTime + .1; bus.gain.cancelScheduledValues(c.currentTime); bus.gain.setTargetAtTime(VOLUME, c.currentTime, 1.2);
      const avance = () => { if (c.state !== 'running') { temps = Math.max(temps, c.currentTime + .1); return; } if (temps < c.currentTime) temps = c.currentTime + .05; while (temps < c.currentTime + 1.4) { croche(c, temps, pas++); temps += CROCHE; } };
      avance(); minuteur = setInterval(avance, 300);
    } catch { }
  };
  /* pour les tests : rend n secondes de musique hors ligne et mesure le niveau */
  PT.mesurerMusique = async n => {
    const c = new OfflineAudioContext(1, 44100 * n, 44100), garde = [bus, echo, hasard]; monter(c); bus.gain.value = VOLUME; hasard = PT.hasard(4);
    for (let t = .05, k = 0; t < n; t += CROCHE, k++) croche(c, t, k);
    [bus, echo, hasard] = garde; const x = (await c.startRendering()).getChannelData(0); let pic = 0, e = 0; for (const v of x) { pic = Math.max(pic, Math.abs(v)); e += v * v; }
    return { pic: +pic.toFixed(3), moyen: +Math.sqrt(e / x.length).toFixed(4) };
  };
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
})(window.PT = window.PT || {});
