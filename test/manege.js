/* Power Talisman — les jetons de l'accueil : le dragon au milieu, et les treize mondes qui défilent quand on les fait glisser.
   Toucher un jeton ouvre la carte à son monde. Au doigt, à la souris, à la molette, aux flèches du clavier. */
(function (PT) {
  const U = PT.UNIVERS, N = U.length, BASE = Math.max(0, U.findIndex(u => u.animal === 'dragon')), { abs, min, max, round, sign, sin, PI } = Math;
  /* la place d'un jeton selon sa distance au milieu : de côté, hauteur, rayon, opacité. Le dessin fait 330 sur 132. */
  const PLACES = [[0, -4, 52, 1], [78, -2, 34, 1], [128, 10, 25, 1], [156, 20, 17, 0]];
  const fleche = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;

  PT.manege = (E, { ouvert, cadenas, bruit, aller, appris }) => {
    E.innerHTML = `<div class="jetons"><svg class="rosace" viewBox="-165 -66 330 132" aria-hidden="true">${PT.rosace([-66, -66, 132, 132])}</svg>${U.map((u, m) => `<button data-jeton="${m}"><svg viewBox="-52 -52 104 104" aria-hidden="true"><circle cx="1" cy="5" r="52" fill="#020b0a" opacity=".45"/>${PT.jeton(u.animal, 0, 0, 52)}</svg></button>`).join('')}<p class="ou" hidden></p><button class="tour" data-tour="-1" aria-label="Monde précédent">${fleche('M15 5L8 12L15 19')}</button><button class="tour" data-tour="1" aria-label="Monde suivant">${fleche('M9 5L16 12L9 19')}</button></div>`;
    const J = E.firstElementChild, B = [...J.querySelectorAll('[data-jeton]')], ou = J.querySelector('.ou');
    let p = BASE, cible = BASE, anim = 0, prise = null, lache = -1e9, au = BASE, veille = 0, salue = false, roue = 0;
    const tour = v => (v % N + N) % N, calme = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

    function rendre() {
      for (let i = 0; i < N; i++) {
        const d = ((i - p) % N + N * 1.5) % N - N / 2, a = abs(d), b = B[i]; if (a >= 3) { b.hidden = true; continue; }
        const k = min(2, a | 0), q = PLACES[k].map((v, j) => v + (PLACES[k + 1][j] - v) * (a - k));
        b.hidden = false; b.style.cssText = `transform:translate(${(sign(d) * q[0] / 1.04).toFixed(2)}%,${(q[1] / 1.04).toFixed(2)}%) scale(${(q[2] / 52).toFixed(4)});opacity:${q[3].toFixed(3)};z-index:${20 - round(a * 4)}`;
      }
      const m = tour(round(p)); if (m === au) return; au = m; nommer(); if (!ou.hidden) bruit(330 * 2 ** ([0, 2, 4, 7, 9][m % 5] / 12), .16, .04);
    }
    /* le nom du monde qui est au milieu, dès qu'on a commencé à tourner */
    const nommer = () => { ou.innerHTML = `${ouvert(au) ? '' : cadenas()}<span>${au === N - 1 ? '' : au + 1 + ' · '}${U[au].titre}</span>`; }, montrer = () => { if (ou.hidden) { ou.hidden = false; nommer(); } appris(true); };
    const libre = () => { cancelAnimationFrame(anim); anim = 0; E.classList.remove('bouge'); };
    function viser(v, puis) {
      libre(); cible = v; const a = p, t0 = performance.now(), duree = 240 + 90 * min(4, abs(v - a)), fin = () => { p = cible = tour(v); libre(); rendre(); if (puis) puis(); }; if (calme() || abs(v - a) < .002) return fin(); E.classList.add('bouge');
      const pas = t => { const k = min(1, max(0, t - t0) / duree); if (k === 1) return fin(); p = a + (v - a) * (1 - (1 - k) ** 3); rendre(); anim = requestAnimationFrame(pas); }; anim = requestAnimationFrame(pas);
    }
    /* un petit balancement, une seule fois, tant que le joueur n'a jamais tourné les jetons : on voit que ça glisse */
    function saluer() {
      if (document.getElementById('intro') || document.querySelector('dialog[open]')) { veille = setTimeout(saluer, 900); return; } if (salue || prise || anim || appris() || calme() || !E.offsetParent) return; salue = true; E.classList.add('bouge');
      const t0 = performance.now(), pas = t => { const k = min(1, max(0, t - t0) / 1500); p = BASE + .46 * sin(k * 2 * PI) * (1 - k * .4); if (k === 1) { p = BASE; libre(); } rendre(); if (k < 1) anim = requestAnimationFrame(pas); }; anim = requestAnimationFrame(pas);
    }
    const base = () => { libre(); clearTimeout(veille); prise = null; E.classList.remove('tire'); p = cible = BASE; ou.hidden = true; rendre(); for (const [m, b] of B.entries()) b.setAttribute('aria-label', `${m === N - 1 ? 'Le dernier monde' : 'Monde ' + (m + 1)}, ${U[m].titre}${ouvert(m) ? '' : ', verrouillé'}`); if (!salue && !appris()) veille = setTimeout(saluer, 1500); };

    /* le doigt ou la souris : le jeton du milieu suit, puis le plus proche se recentre */
    E.addEventListener('pointerdown', e => { if (e.button || !e.isPrimary || e.target.closest('.tour')) return; clearTimeout(veille); prise = { id: e.pointerId, x: e.clientX, p, t: e.timeStamp, v: 0, bouge: !!anim }; if (anim) libre(); });
    E.addEventListener('pointermove', e => {
      if (!prise || e.pointerId !== prise.id) return; const large = J.clientWidth * PLACES[1][0] / 330;
      if (!E.classList.contains('tire')) { if (abs(e.clientX - prise.x) < 7) return; prise.x = e.clientX; prise.bouge = true; E.setPointerCapture(e.pointerId); E.classList.add('tire', 'bouge'); montrer(); return; }
      const v = prise.p - (e.clientX - prise.x) / large, dt = max(1, e.timeStamp - prise.t); prise.v = prise.v * .5 + (v - p) / dt * .5; prise.t = e.timeStamp; p = v; rendre();
    });
    const poser = e => { if (!prise || e.pointerId !== prise.id) return; const q = prise, tire = E.classList.contains('tire'); prise = null; E.classList.remove('tire'); if (tire) { lache = performance.now(); const elan = e.timeStamp - q.t > 90 ? 0 : max(-2.400, min(2.400, q.v * 170)); viser(round(p + elan)); } else if (q.bouge) viser(round(p)); };
    for (const k of ['pointerup', 'pointercancel']) E.addEventListener(k, poser);
    E.addEventListener('click', e => {
      e.stopPropagation(); if (performance.now() - lache < 120) return; const t = e.target.closest('[data-tour]'), b = e.target.closest('[data-jeton]');
      if (t) { montrer(); return viser(round(cible) + +t.dataset.tour); } if (!b) return; clearTimeout(veille); const m = +b.dataset.jeton; bruit(523, .2, .07); bruit(784, .35, .06, .07);
      if (calme()) return aller(m); b.style.zIndex = 30; b.animate([{ scale: 1 }, { scale: 1.16 }], { duration: 170, easing: 'ease-out' }); setTimeout(() => { if (E.offsetParent) aller(m); }, 150);
    });
    E.addEventListener('keydown', e => { const s = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!s) return; e.preventDefault(); e.stopPropagation(); montrer(); viser(round(cible) + s, () => B[au].focus()); });
    E.addEventListener('wheel', e => { const d = abs(e.deltaX) > abs(e.deltaY) ? e.deltaX : e.deltaY; if (!d || e.ctrlKey) return; e.preventDefault(); roue = sign(d) === sign(roue) ? roue + d : d; if (abs(roue) < 30) return; montrer(); viser(round(cible) + sign(roue)); roue = 0; }, { passive: false });
    return { base, get milieu() { return au; } };
  };
})(window.PT = window.PT || {});
