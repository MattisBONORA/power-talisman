/* Power Talisman — les treize univers : leurs couleurs de laque, ce qu'ils apportent. Leurs paysages sont dans pays.js, leurs musiques dans son.js. */
(function (PT) {
  /* laque : [fond, plateau clair, plateau sombre, creux] */
  PT.UNIVERS = [
    { animal: 'rat', titre: 'Le grenier', dit: 'Le triangle, le jeton noir et le blanc', neuf: { 9: 'noir', 17: 'blanc', 25: 'monstre' }, laque: ['#1c0d04', '#8a5322', '#54300f', '#2a1505'] },
    { animal: 'mouton', titre: 'Les collines', dit: 'La roue de secours et le pont', neuf: { 8: 'rds', 18: 'pont' }, laque: ['#04201a', '#1f8068', '#0f5446', '#083029'] },
    { animal: 'cochon', titre: 'Le verger', dit: 'L\'enclos, le trait rouge et l\'échange', neuf: { 3: 'enclos', 12: 'rouge', 22: 'echange' }, laque: ['#25091a', '#9c3758', '#5f1d38', '#320d1f'] },
    { animal: 'lapin', titre: 'La lune', dit: 'Le saut et les portails', neuf: { 7: 'saut', 17: 'portail' }, laque: ['#0e0930', '#5a45b8', '#33267a', '#1a1244'] },
    { animal: 'chien', titre: 'La citadelle', dit: 'La clé, les portes, la clé à ramasser', neuf: { 2: 'verrou', 11: 'porte', 21: 'trouvee' }, laque: ['#170f04', '#8c6a26', '#553e12', '#2b1f08'] },
    { animal: 'coq', titre: 'L\'aurore', dit: 'Le jeton à deux faces et le passage', neuf: { 6: 'faces', 17: 'passage' }, laque: ['#280a06', '#b44a26', '#702512', '#3a1108'] },
    { animal: 'cheval', titre: 'La steppe', dit: 'Les rouages, les sens uniques, la flèche', neuf: { 2: 'roue', 12: 'sens', 22: 'fleche' }, laque: ['#0d0f30', '#4a54b4', '#2a3078', '#161a44'] },
    { animal: 'boeuf', titre: 'Les rizières', dit: 'Le bœuf pousse, chacun sa plaque', neuf: { 7: 'pousse', 18: 'plaque' }, laque: ['#031a24', '#1f7c98', '#0f4c62', '#082c3a'] },
    { animal: 'singe', titre: 'La jungle', dit: 'Le cordon, les jumeaux et la photo', neuf: { 3: 'cordon', 14: 'jumeaux', 22: 'photo' }, laque: ['#061a0a', '#348a3c', '#1a5424', '#0d3014'] },
    { animal: 'serpent', titre: 'Le désert', dit: 'Les rivaux et les plateaux en 3D', neuf: { 2: 'rivaux', 12: 'volume' }, laque: ['#241404', '#a8701f', '#663f0e', '#341f06'] },
    { animal: 'tigre', titre: 'Le sommet', dit: 'Les pas du tigre et la glace', neuf: { 2: 'traces', 12: 'glace' }, laque: ['#03182a', '#2a86b4', '#14527a', '#0a2f48'] },
    { animal: 'dragon', titre: 'Le palais céleste', dit: 'Le vol du dragon', neuf: { 2: 'vol' }, laque: ['#24060a', '#a82830', '#64131c', '#340a10'] },
    /* au-dessus des nuages : il ne s'ouvre que lorsque les douze autres sont entièrement en cristal, et n'apprend rien de nouveau */
    { animal: 'chimere', titre: 'Le paradis', dit: 'Que des niveaux extrêmement durs', neuf: {}, laque: ['#0e1c44', '#5c86d4', '#345aa4', '#182f62'], sol: ['#3a62a4', '#e2c08a', '#a98bb4'] }
  ];
  PT.GRANDS = 12;                                  // les mondes de la route ; le treizième est à part
})(window.PT = window.PT || {});
