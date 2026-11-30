/* ---------- icone meteo disegnate a mano (SVG, funzionano offline) ---------- */
'use strict';
const IC = (() => {
  const NUBE = 'M18 48h28a11 11 0 0 0 1.5-21.9A15 15 0 0 0 19 24.5 12 12 0 0 0 18 48z';
  const sole = (cx, cy, r) => {
    let raggi = '';
    for(let i = 0; i < 8; i++){
      const a = i * Math.PI / 4, x1 = cx + Math.cos(a) * (r + 5), y1 = cy + Math.sin(a) * (r + 5),
            x2 = cx + Math.cos(a) * (r + 10), y2 = cy + Math.sin(a) * (r + 10);
      raggi += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
    }
    return `<g stroke="#F5A623" stroke-width="3.5" stroke-linecap="round">${raggi}</g><circle cx="${cx}" cy="${cy}" r="${r}" fill="#FFC53D"/>`;
  };
  const luna = (cx, cy, r) =>
    `<path d="M${cx + r * .3} ${cy - r}A${r} ${r} 0 0 0 ${cx + r * .3} ${cy + r}A${r * 1.3} ${r * 1.3} 0 0 1 ${cx + r * .3} ${cy - r}z" fill="#E4EAF5" stroke="#AEBBD3" stroke-width="1.5" stroke-linejoin="round"/>`;
  const nube = (col = '#C5CED9', bordo = '#9AA6B4') => `<path d="${NUBE}" fill="${col}" stroke="${bordo}" stroke-width="2" stroke-linejoin="round"/>`;
  const gocce = n => {
    let s = '<g stroke="#3E8EE8" stroke-width="3.2" stroke-linecap="round">';
    const xs = n >= 3 ? [22, 32, 42] : [26, 38];
    xs.forEach(x => { s += `<line x1="${x}" y1="52" x2="${x - 3}" y2="60"/>`; });
    return s + '</g>';
  };
  const fiocchi = () => '<g fill="#7FB2E5">' + [22, 32, 42].map((x, i) => `<circle cx="${x}" cy="${i % 2 ? 58 : 54}" r="2.6"/>`).join('') + '</g>';
  const fulmine = () => '<path d="M33 46l-7 10h6l-3 8 10-12h-6l4-6z" fill="#FFC53D" stroke="#E09B12" stroke-width="1.2" stroke-linejoin="round"/>';
  const nebbia = () => '<g stroke="#9AA6B4" stroke-width="3.5" stroke-linecap="round"><line x1="12" y1="28" x2="52" y2="28"/><line x1="8" y1="38" x2="46" y2="38"/><line x1="16" y1="48" x2="56" y2="48"/></g>';

  return function(tipo, notte){
    let s;
    switch(tipo){
      case 'sole': s = notte ? luna(32, 32, 16) : sole(32, 32, 12); break;
      case 'parz': s = (notte ? luna(42, 20, 10) : sole(42, 20, 8)) + '<g transform="translate(-4 6) scale(.92)">' + nube('#E3E8EE', '#AEB7C2') + '</g>'; break;
      case 'nube': s = '<g transform="translate(0 -4)">' + nube() + '</g>'; break;
      case 'pioggia': s = '<g transform="translate(0 -8)">' + nube('#AEB8C6', '#8794A6') + '</g>' + gocce(3); break;
      case 'neve': s = '<g transform="translate(0 -8)">' + nube('#D9E1EA', '#A6B2C0') + '</g>' + fiocchi(); break;
      case 'temporale': s = '<g transform="translate(0 -8)">' + nube('#8E98A8', '#6C7787') + '</g>' + fulmine(); break;
      case 'nebbia': s = nebbia(); break;
      default: s = nube();
    }
    return '<svg class="ic" viewBox="0 0 64 64" aria-hidden="true">' + s + '</svg>';
  };
})();
