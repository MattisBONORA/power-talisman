/* Power Talisman — écran de chargement : les facettes du dragon volent et s'assemblent. Un toucher ou une touche le passe. */
(function (PT) {
  const boite = document.getElementById('intro'), svg = boite.firstElementChild, debut = performance.now(), DUREE = matchMedia('(prefers-reduced-motion:reduce)').matches ? 500 : 1900;
  document.getElementById('symboles').innerHTML = PT.symboles();
  const petales = [...Array(12)].map((_, k) => `<path d="M0 -118C15 -126 15 -138 0 -146C-15 -138 -15 -126 0 -118Z" transform="rotate(${k * 30})"/>`).join('');
  svg.innerHTML = `<g class="petales">${petales}</g><circle class="rail" r="112"/><circle class="anneau" r="112" pathLength="100" transform="rotate(-90)"/><circle class="onde" r="100"/><g transform="scale(2)">${PT.pion('dragon')}</g>`;
  /* on repère le socle (les cercles) et les facettes (les polygones dorés), pour les animer séparément */
  const jeton = svg.lastElementChild, socle = document.createElementNS('http://www.w3.org/2000/svg', 'g'), eclats = jeton.querySelector('g > g + polygon').parentNode; let h = 7;
  const hasard = () => (h = h * 16807 % 2147483647) / 2147483647;
  socle.setAttribute('class', 'socle'); [...jeton.children].filter(e => e.tagName === 'circle').forEach(e => socle.append(e)); jeton.prepend(socle);
  eclats.setAttribute('class', 'eclats');
  const yeux = [];
  for (const p of eclats.children) {
    if (p.tagName !== 'polygon') { p.style.cssText = '--x:0;--y:0;--r:0deg;--d:1s'; continue; }   // l'ombre arrive en dernier
    const pts = p.getAttribute('points').split(' ').map(q => q.split(',').map(Number)), x = pts.reduce((s, q) => s + q[0], 0) / pts.length, y = pts.reduce((s, q) => s + q[1], 0) / pts.length, L = Math.hypot(x, y) || 1, f = 55 + hasard() * 60;
    p.style.cssText = `--x:${(x / L * f).toFixed(1)}px;--y:${(y / L * f).toFixed(1)}px;--r:${(hasard() * 320 - 160).toFixed(0)}deg;--d:${(.18 + hasard() * .5).toFixed(2)}s`;
    if (p.getAttribute('fill') === '#1c1206' && y > -14 && y < 8) { const o = p.cloneNode(); o.removeAttribute('style'); o.removeAttribute('fill'); o.setAttribute('class', 'oeil'); yeux.push(o); }
  }
  const regard = eclats.cloneNode(); regard.removeAttribute('class'); regard.append(...yeux); eclats.after(regard);
  let fini = false;
  const partir = () => { if (fini) return; fini = true; boite.classList.add('fin'); setTimeout(() => boite.remove(), 380); removeEventListener('keydown', partir, true); };
  boite.onclick = partir; addEventListener('keydown', partir, true);
  /* on attend la fin de l'animation, puis les polices si elles traînent (une seconde de plus au maximum) */
  const reste = ms => setTimeout(partir, Math.max(0, ms - (performance.now() - debut)));
  addEventListener('load', () => { Promise.race([document.fonts ? document.fonts.ready : 0, new Promise(r => setTimeout(r, DUREE + 1000))]).then(() => reste(DUREE)); });
})(window.PT = window.PT || {});
