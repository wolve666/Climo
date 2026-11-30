/* ---------- icone meteo a linea sottile (stroke 1.5), colore dal tema ---------- */
'use strict';
const IC = (() => {
  const NUBE = 'M7 18.5h10.5a4 4 0 0 0 .6-7.96A6 6 0 0 0 6.5 11.2 3.7 3.7 0 0 0 7 18.5z';
  const NUBE_ALTA = 'M7 15.5h10.5a4 4 0 0 0 .6-7.96A6 6 0 0 0 6.5 8.2 3.7 3.7 0 0 0 7 15.5z';
  const SOLE = '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>';
  const LUNA = '<path d="M19.5 14.5A8 8 0 1 1 9.5 4.5a6.2 6.2 0 0 0 10 10z"/>';
  const D = {
    sole: n => n ? LUNA : SOLE,
    parz: n => (n ? '<path d="M14.2 3.6a4.6 4.6 0 0 0 5.9 5.9 5 5 0 0 1-5.9-5.9z"/>'
                  : '<circle cx="15.5" cy="7.5" r="2.8"/><path d="M15.5 2v1.2M20.9 7.5h1.2M19.4 3.6l-.8.8"/>') +
               '<path d="M6.5 20h9a3.5 3.5 0 0 0 .4-6.98 5 5 0 0 0-9.6 1.18A2.9 2.9 0 0 0 6.5 20z"/>',
    nube: () => `<path d="${NUBE}"/>`,
    nebbia: () => '<path d="M4 9h16M3 13h14M6 17h14"/>',
    pioggia: () => `<path d="${NUBE_ALTA}"/><path d="M9 18.5l-1 2M13 18.5l-1 2M17 18.5l-1 2"/>`,
    neve: () => `<path d="${NUBE_ALTA}"/><path d="M8.5 19.5h.01M12 21h.01M15.5 19.5h.01"/>`,
    temporale: () => `<path d="${NUBE_ALTA}"/><path d="M12.5 15.5l-2 3.5h3l-2 3"/>`
  };
  /* versione piena per il tema scuro (stile delle icone di sistema) */
  const NP = 'M18 50h28a11 11 0 0 0 1.5-21.9A15 15 0 0 0 19 26.5 12 12 0 0 0 18 50z';
  const nubeP = (dy = 0, scura) => `<g transform="translate(0 ${dy})"><path d="${NP}" transform="translate(4 -3)" fill="${scura ? '#5d6678' : '#AEB8C8'}"/><path d="${NP}" fill="${scura ? '#8a93a5' : '#F1F4F8'}"/></g>`;
  const soleP = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r * 1.55}" fill="#FFC94D" opacity=".22"/><circle cx="${x}" cy="${y}" r="${r}" fill="#FFC94D"/>`;
  const lunaP = (x, y, r) => `<path d="M${x + r * .3} ${y - r}A${r} ${r} 0 0 0 ${x + r * .3} ${y + r}A${r * 1.3} ${r * 1.3} 0 0 1 ${x + r * .3} ${y - r}z" fill="#F3F1E4"/>`;
  const P = {
    sole: n => n ? lunaP(30, 32, 18) : soleP(32, 32, 17),
    parz: n => (n ? lunaP(44, 20, 11) : soleP(44, 21, 10)) + `<g transform="translate(-5 4) scale(.95)">${nubeP()}</g>`,
    nube: () => nubeP(-4),
    nebbia: () => '<g fill="#C9D1DD"><rect x="10" y="24" width="44" height="5" rx="2.5"/><rect x="6" y="34" width="40" height="5" rx="2.5"/><rect x="16" y="44" width="42" height="5" rx="2.5"/></g>',
    pioggia: () => nubeP(-9) + '<g stroke="#6FB6FF" stroke-width="3.4" stroke-linecap="round"><path d="M23 51l-2 6M33 51l-2 6M43 51l-2 6"/></g>',
    neve: () => nubeP(-9) + '<g fill="#fff"><circle cx="23" cy="54" r="2.6"/><circle cx="33" cy="58" r="2.6"/><circle cx="43" cy="54" r="2.6"/></g>',
    temporale: () => nubeP(-9, true) + '<path d="M34 44l-7 10h6l-3 8 10-12h-6l4-6z" fill="#FFC94D"/>'
  };
  return (tipo, notte) =>
    `<svg class="ic lin t-${tipo}${notte ? ' notte' : ''}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${(D[tipo] || D.nube)(notte)}</svg>` +
    `<svg class="ic pie" viewBox="0 0 64 64" aria-hidden="true">${(P[tipo] || P.nube)(notte)}</svg>`;
})();
