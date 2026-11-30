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
  return (tipo, notte) =>
    `<svg class="ic t-${tipo}${notte ? ' notte' : ''}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${(D[tipo] || D.nube)(notte)}</svg>`;
})();
