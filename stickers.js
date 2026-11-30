/* Mira: una ventana con cara. Un sticker por cada desenlace (dibujos propios, sin emojis). */
(() => {
  'use strict';
  const PET = '#002C38', ORO = '#EAAA00', AZ = '#002C71', MAG = '#910048', CL = '#CBD5E8', CIELO = '#E6EBF4';
  const trazo = (d, c = PET, w = 4) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const ventana = (cara, extra = '') => `<svg viewBox="0 0 160 160" aria-hidden="true">
    <rect x="30" y="30" width="100" height="100" rx="12" fill="${CIELO}" stroke="${PET}" stroke-width="10"/>
    <circle cx="108" cy="54" r="11" fill="${ORO}"/><path d="M36 112q22-22 44-6t44-6v22H36z" fill="${CL}"/>
    <path d="M80 35v90M35 80h90" stroke="#fff" stroke-width="6"/>
    <rect x="22" y="128" width="116" height="12" rx="6" fill="${AZ}"/>${cara}${extra}</svg>`;
  const ojos = `<circle cx="64" cy="74" r="6" fill="${PET}"/><circle cx="96" cy="74" r="6" fill="${PET}"/>`;
  const cruz = (x, y) => trazo(`M${x - 6} ${y - 6}l12 12M${x + 6} ${y - 6}l-12 12`);
  const estrella = (x, y, r, c) => `<path d="M${x} ${y - r}L${x + r * .3} ${y - r * .3}L${x + r} ${y}L${x + r * .3} ${y + r * .3}L${x} ${y + r}L${x - r * .3} ${y + r * .3}L${x - r} ${y}L${x - r * .3} ${y - r * .3}Z" fill="${c}"/>`;
  window.STICKERS = {
    bien: ventana(ojos + trazo('M62 90q18 16 36 0', PET, 5), estrella(16, 22, 13, ORO) + estrella(146, 24, 10, AZ) + estrella(148, 142, 12, ORO)),
    error: ventana(cruz(64, 74) + cruz(96, 74) + trazo('M62 98q9-8 18 0t18 0', PET, 5),
      trazo('M46 40l16 20-10 8 14 16', MAG, 5) + trazo('M124 120l14 10M128 106l16 2', MAG, 5)),
    perdida: ventana(trazo('M56 72q8-7 16 0M88 72q8-7 16 0', PET, 5) + trazo('M66 100q14-12 28 0', PET, 5),
      `<path d="M100 82c7 10 7 17 0 17s-7-7 0-17z" fill="${AZ}" stroke="#fff" stroke-width="2"/>` + [[132, 14, 13], [148, 32, 9], [118, 4, 8]].map(([x, y, l]) => `<rect x="${x - l / 2}" y="${y}" width="${l}" height="${l}" rx="2" fill="${MAG}" transform="rotate(14 ${x} ${y})"/>`).join('')),
    calidad: ventana(`<circle cx="64" cy="75" r="6" fill="${PET}"/>` + trazo('M56 62q8-7 16-2', PET, 5) + trazo('M68 98h24', PET, 5),
      `<circle cx="100" cy="76" r="17" fill="#fff" fill-opacity=".7" stroke="${AZ}" stroke-width="6"/><circle cx="100" cy="76" r="6" fill="${PET}"/>` + trazo('M112 89l22 24', AZ, 9)),
    incidente: ventana(`<circle cx="64" cy="74" r="7" fill="#fff" stroke="${PET}" stroke-width="3"/><circle cx="96" cy="74" r="7" fill="#fff" stroke="${PET}" stroke-width="3"/><circle cx="64" cy="74" r="3" fill="${PET}"/><circle cx="96" cy="74" r="3" fill="${PET}"/><ellipse cx="80" cy="100" rx="8" ry="9" fill="${PET}"/>`,
      `<path d="M64 20a16 16 0 0 1 32 0v4H64z" fill="${MAG}" stroke="${PET}" stroke-width="4"/><rect x="58" y="22" width="44" height="9" rx="3" fill="${PET}"/>` + trazo('M44 12l-12-8M40 24H26M116 12l12-8M120 24h14', ORO, 6)),
  };
  window.LLAVE = `<svg viewBox="0 0 64 40" aria-hidden="true"><rect x="8" y="4" width="48" height="32" rx="5" fill="${CIELO}" stroke="${PET}" stroke-width="4"/><path d="M32 6v28M10 20h44" stroke="${AZ}" stroke-width="3"/><circle cx="46" cy="12" r="4" fill="${ORO}"/></svg>`;
})();
