/* ---------- icone meteo: set "morbido", 20 situazioni, giorno e notte ----------
   Colori dal tema (variabili CSS), sfumature condivise, animazioni leggere solo sulle icone grandi. */
'use strict';
/* situazione dell'icona dal codice meteo (e dalle raffiche, per il vento forte) */
function chiaveIcona(code, notte, raffica){
  if(raffica >= 50 && code < 51 && code !== 45 && code !== 48) return 'vento';
  const n = notte ? 'N' : '';
  switch(code){
    case 0: return 'sereno' + n;
    case 1: return 'ponu' + n;
    case 2: return 'nuvol' + n;
    case 3: return 'coperto';
    case 45: case 48: return 'nebbia';
    case 51: case 53: case 55: return 'piovig';
    case 56: case 57: case 66: case 67: case 77: return 'misto';
    case 61: return 'pdeb';
    case 63: return 'pioggia';
    case 65: case 82: return 'pforte';
    case 80: case 81: return 'rovesci' + n;
    case 71: case 85: return 'ndeb';
    case 73: case 75: case 86: return 'neve';
    case 95: return 'temporale';
    case 96: case 99: return 'grandine';
  }
  return 'coperto';
}
const IC = (() => {
  const st = (v, o) => `style="stop-color:var(${v})${o != null ? ';stop-opacity:' + o : ''}"`;
  /* sfumature definite una volta sola nella pagina */
  document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <radialGradient id="gSole" cx=".38" cy=".35" r=".75"><stop offset="0" stop-color="#FFF1B8"/><stop offset=".45" stop-color="#FFD36B"/><stop offset="1" stop-color="#FFB13D"/></radialGradient>
    <radialGradient id="gAlone"><stop offset=".55" stop-color="#FFD36B" stop-opacity=".45"/><stop offset="1" stop-color="#FFD36B" stop-opacity="0"/></radialGradient>
    <radialGradient id="gLuna" cx=".35" cy=".35" r=".8"><stop offset="0" stop-color="#F2F4F8"/><stop offset="1" stop-color="#C4CAD4"/></radialGradient>
    <radialGradient id="gAloneL"><stop offset=".6" stop-color="#DFE3EA" stop-opacity=".28"/><stop offset="1" stop-color="#DFE3EA" stop-opacity="0"/></radialGradient>
    <linearGradient id="gNF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" ${st('--nf1')}/><stop offset="1" ${st('--nf2')}/></linearGradient>
    <linearGradient id="gNB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" ${st('--nb1')}/><stop offset="1" ${st('--nb2')}/></linearGradient>
    <linearGradient id="gTF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" ${st('--tf1')}/><stop offset="1" ${st('--tf2')}/></linearGradient>
    <linearGradient id="gTB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" ${st('--tb1')}/><stop offset="1" ${st('--tb2')}/></linearGradient>
    <linearGradient id="gGoc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BFE3FF"/><stop offset="1" stop-color="#4FA3FF"/></linearGradient>
    <linearGradient id="gLam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE58A"/><stop offset="1" stop-color="#FFB13D"/></linearGradient>
  </defs></svg>`);

  const CL = 'M17 46h31a10 10 0 0 0 1-20a14 14 0 0 0-27-4a12 12 0 0 0-5 24z';
  const sole = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><circle class="a-alone" r="29" fill="url(#gAlone)"/>
    <circle r="19" fill="url(#gSole)"/><ellipse cx="-6" cy="-7" rx="6" ry="4" fill="#fff" opacity=".35" transform="rotate(-30 -6 -7)"/></g>`;
  let mk = 0;
  const luna = (x, y, k) => { const id = 'lm' + (mk++); return `<g transform="translate(${x} ${y}) scale(${k})"><defs><mask id="${id}"><rect x="-40" y="-40" width="80" height="80" fill="#fff"/><circle cx="10" cy="-8" r="15" fill="#000"/></mask></defs>
    <circle class="a-alone" r="24" fill="url(#gAloneL)"/><g mask="url(#${id})"><circle r="18" fill="url(#gLuna)"/>
    <circle cx="-7" cy="6" r="3.6" fill="#A9B1BD"/><circle cx="-6.4" cy="6.6" r="2.6" fill="#BCC3CE"/>
    <circle cx="-10" cy="-5" r="2.2" fill="#A9B1BD"/><circle cx="-1" cy="12" r="1.8" fill="#A9B1BD"/><circle cx="2" cy="3" r="1.3" fill="#B3BAC5"/></g></g>`; };
  const nube = (dx, dy, k, t) => `<g class="a-nube"><g transform="translate(${dx} ${dy}) scale(${k})">
    <path d="${CL}" fill="url(#g${t || 'N'}B)" transform="translate(-4 -4)"/><path d="${CL}" fill="url(#g${t || 'N'}F)"/>
    <path d="M24 25a12 12 0 0 1 16-5" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".55"/></g></g>`;
  const alta = t => nube(2, -8, .95, t);
  const riga = (x1, y1, x2, y2, w, d, o) => `<path class="a-goccia" style="animation-delay:${d}s" d="M${x1} ${y1}L${x2} ${y2}" stroke="url(#gGoc)" stroke-width="${w}" stroke-linecap="round"${o ? ` opacity="${o}"` : ''}/>`;
  const scrosci = () => riga(20, 47, 15, 60, 4, 0) + riga(31, 48, 28, 55, 3.4, .45, .8) + riga(41, 47, 35, 62, 4, .2) + riga(51, 47, 48, 55, 3.4, .7, .8);
  const goccia = (x, y, d) => `<path class="a-goccia" style="animation-delay:${d}s" transform="translate(${x} ${y})" d="M0 0c3 5 4.5 7.5 4.5 9.5a4.5 4.5 0 0 1-9 0c0-2 1.5-4.5 4.5-9.5z" fill="url(#gGoc)"/>`;
  const fiocco = (x, y, s, d) => `<g class="a-fiocco" style="animation-delay:${d}s"><g transform="translate(${x} ${y}) scale(${s})" stroke="var(--fiocco)" stroke-width="2.2" stroke-linecap="round">
    <path d="M0-5v10M-4.3-2.5l8.6 5M-4.3 2.5l8.6-5"/></g></g>`;
  const lampo = '<path class="a-lampo" d="M35 40l-9 13h7l-3 10 11-15h-7l4-8z" fill="url(#gLam)" stroke="#E89A1E" stroke-width=".8" stroke-linejoin="round"/>';
  const D = {
    sereno: () => sole(32, 32, 1), serenoN: () => luna(32, 32, 1),
    ponu: () => sole(28, 26, .95) + nube(18, 14, .62), ponuN: () => luna(28, 26, .95) + nube(18, 14, .62),
    nuvol: () => sole(22, 22, .75) + nube(4, 6, .92), nuvolN: () => luna(23, 22, .72) + nube(4, 6, .92),
    coperto: () => nube(10, -8, .8, 'T') + nube(-2, 4, .95),
    nebbia: () => nube(4, -10, .85) + '<g class="a-nube" stroke="var(--nebbia)" stroke-width="4" stroke-linecap="round"><path d="M14 50h32M22 58h30"/></g>',
    piovig: () => alta() + [[20, 52, 0], [30, 58, .3], [38, 51, .6], [47, 57, .15]].map(p => `<circle class="a-goccia" style="animation-delay:${p[2]}s" cx="${p[0]}" cy="${p[1]}" r="2.1" fill="#8EC9FF"/>`).join(''),
    pdeb: () => alta() + goccia(18, 46, 0) + goccia(38, 52, .5) + riga(29, 47, 27, 52, 3, .25, .55) + riga(49, 47, 47, 53, 3, .75, .55),
    pioggia: () => alta() + scrosci(),
    pforte: () => nube(4, -10, .95, 'T') + [16, 27, 38, 49].map((x, k) => riga(x, 46, x - 7, 62, 4, k * .22)).join('') +
      '<g stroke="var(--fiocco)" stroke-width="2" stroke-linecap="round" opacity=".7"><path d="M6 63h6M17 63h6M28 63h6"/></g>',
    rovesci: () => sole(20, 18, .7) + nube(6, -4, .88) + `<g transform="translate(2 -2)">${scrosci()}</g>`,
    rovesciN: () => luna(20, 17, .66) + nube(6, -4, .88) + `<g transform="translate(2 -2)">${scrosci()}</g>`,
    ndeb: () => alta() + fiocco(21, 54, 1, 0) + fiocco(42, 56, 1, 1.4),
    neve: () => alta('T') + fiocco(17, 52, .9, 0) + fiocco(31, 58, 1, .8) + fiocco(45, 52, .9, 1.6) + fiocco(24, 63, .7, 2.2) + fiocco(40, 64, .7, 1.1),
    misto: () => alta() + riga(22, 47, 17, 60, 4, 0) + riga(44, 47, 39, 60, 4, .5) + fiocco(33, 56, 1, .9),
    temporale: () => alta('T') + lampo,
    grandine: () => alta('T') + lampo + '<g fill="var(--fiocco)"><circle class="a-goccia" cx="16" cy="54" r="3.4"/><circle class="a-goccia" style="animation-delay:.4s" cx="50" cy="52" r="3.4"/><circle class="a-goccia" style="animation-delay:.8s" cx="46" cy="62" r="2.6"/></g>',
    vento: () => '<g fill="none" stroke="var(--nebbia)" stroke-width="4" stroke-linecap="round"><path class="a-vento" d="M8 24h30a7 7 0 1 0-7-7"/><path class="a-vento" style="animation-delay:.4s" d="M8 36h44a7 7 0 1 1-7 7"/><path class="a-vento" style="animation-delay:.8s" d="M8 48h22a6 6 0 1 1-6 6" opacity=".75"/></g>'
  };
  /* tipo: codice meteo (numero) oppure una delle vecchie categorie ('sole', 'nube', ...) */
  const VECCHIE = {sole: 0, parz: 2, nube: 3, nebbia: 45, pioggia: 63, neve: 73, temporale: 95};
  return (tipo, notte, raffica) => {
    const code = typeof tipo === 'number' ? tipo : (VECCHIE[tipo] != null ? VECCHIE[tipo] : 3);
    const k = chiaveIcona(code, notte, raffica || 0);
    return `<svg class="ic k-${k}" viewBox="-2 -2 68 68" aria-hidden="true">${(D[k] || D.coperto)()}</svg>`;
  };
})();
