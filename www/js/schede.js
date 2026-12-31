/* ---------- schede: ogni blocco della schermata è un modulo indipendente ----------
   Per aggiungerne una: una voce in SCHEDE {nome, desc, disegna(ctx)} e il suo id in ORDINE_BASE.
   disegna restituisce l'HTML della scheda, oppure '' per non mostrarla in quel momento.
   ctx = {fc, aq, i: indice dell'ora attuale, det: più dettagli, agg: ora aggiornamento, nome: città} */
'use strict';
const r0 = n => Math.round(n);
const ora = t => t.slice(11, 16);
const minuti = t => +t.slice(11, 13) * 60 + +t.slice(14, 16);
const giornoNome = (d, k) => {
  if(k === 0) return 'Oggi';
  if(k === 1) return 'Domani';
  const [y, m, g] = d.split('-').map(Number);
  const s = new Date(y, m - 1, g).toLocaleDateString('it-IT', {weekday: 'short'});
  return s.charAt(0).toUpperCase() + s.slice(1, 3);
};
const PUNTI = ['N','NE','E','SE','S','SO','O','NO'];
const puntoCard = g => PUNTI[Math.round(g / 45) % 8];
/* unità di misura scelte nelle impostazioni (i dati arrivano sempre in °C e km/h) */
const UNITA = {t: 'C', v: 'kmh'};
const gr = v => r0(UNITA.t === 'F' ? v * 9 / 5 + 32 : v) + '°';
const vv = v => UNITA.v === 'ms' ? (v / 3.6).toFixed(1) : UNITA.v === 'mph' ? r0(v / 1.609) : r0(v);
const vu = () => ({kmh: 'km/h', ms: 'm/s', mph: 'mph'})[UNITA.v];
const oraLocale = off => new Date(Date.now() + off * 1000).toISOString().slice(11, 16);
const fraseCielo = (t, notte) => ({sole: notte ? 'Cielo sereno e stellato,' : 'Cielo limpido e soleggiato,', parz: 'Nuvole sparse con schiarite,',
  nube: 'Cielo coperto,', nebbia: 'Nebbia e visibilità ridotta,', pioggia: 'Pioggia in corso,', neve: 'Nevicata in corso,', temporale: 'Tuoni e fulmini in corso,'})[t] || '';
const affid = a => !a ? '' : `<span class="aff aff${a.a >= .75 ? 3 : a.a >= .5 ? 2 : 1}" title="Modelli d'accordo">${a.si}/${a.su}</span>`;
const parolaAff = a => a.a >= .75 ? 'previsione affidabile' : a.a >= .5 ? 'previsione abbastanza affidabile' : 'previsione incerta';
const durata = m => Math.floor(m / 60) + ' h ' + String(Math.round(m % 60)).padStart(2, '0') + ' min';

/* icone a linea delle etichette */
const LAB = {
  breve: '<path d="M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/>', goccia: '<path d="M12 3c3 4 5 7 5 10a5 5 0 0 1-10 0c0-3 2-6 5-10z"/>',
  orologio: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  avviso: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.01"/>', sole: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2"/>',
  vento: '<path d="M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h7"/>', term: '<path d="M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0z"/>',
  bar: '<circle cx="12" cy="12" r="9"/><path d="M12 12l4-4"/>', foglia: '<path d="M5 19c0-8 6-14 14-14 0 8-6 14-14 14z"/><path d="M5 19l7-7"/>',
  occhio: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  fulmine: '<path d="M13 2L5 14h6l-1 8 8-12h-6z"/>',
  luna: '<path d="M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z"/>', fiore: '<circle cx="12" cy="12" r="2.5"/><path d="M12 3a3 3 0 0 1 0 6 3 3 0 0 1 0-6zM12 15a3 3 0 0 1 0 6 3 3 0 0 1 0-6zM3 12a3 3 0 0 1 6 0 3 3 0 0 1-6 0zM15 12a3 3 0 0 1 6 0 3 3 0 0 1-6 0z"/>'
};
const scheda = (tit, ic, corpo, largo) =>
  `<div class="card${largo ? ' largo' : ''}"><div class="lab"><svg viewBox="0 0 24 24">${LAB[ic]}</svg>${tit}</div>${corpo}</div>`;
/* colore della temperatura: blu sotto zero, azzurro, bianco caldo, giallo, arancio, rosso (senza passare dal verde) */
const SCALA_T = [[-5, [127, 168, 255]], [0, [142, 197, 255]], [10, [134, 208, 240]], [14, [227, 232, 236]], [18, [255, 224, 122]], [26, [255, 178, 89]], [34, [255, 122, 89]]];
const colTemp = t => {
  const S = SCALA_T; if(t <= S[0][0]) return `rgb(${S[0][1]})`;
  for(let k = 1; k < S.length; k++) if(t <= S[k][0]){ const a = S[k - 1], b = S[k], f = (t - a[0]) / (b[0] - a[0]); return `rgb(${a[1].map((v, j) => Math.round(v + (b[1][j] - v) * f))})`; }
  return `rgb(${S[S.length - 1][1]})`;
};

/* ---------- allerte calcolate dalle previsioni delle prossime 48 ore ---------- */
function calcolaAllerte(fc, i){
  const h = fc.hourly, d = fc.daily, out = [];
  const fine = Math.min(i + 48, h.time.length);
  const quando = k => {
    const g = h.time[k].slice(0, 10), n = d.time.indexOf(g);
    return (n === 0 ? 'oggi' : n === 1 ? 'domani' : giornoNome(g, 2).toLowerCase()) + ' alle ' + ora(h.time[k]);
  };
  const primo = f => { for(let k = i; k < fine; k++) if(f(k)) return k; return -1; };
  /* con il consenso le allerte guardano il caso peggiore: bastano 2 modelli */
  const pioggia = h.peggio_pioggia || h.precipitation, raffiche = h.peggio_raffiche || h.wind_gusts_10m;
  let k = primo(x => h.weather_code[x] >= 95 || (h.temporali && h.temporali[x] >= 2));
  if(k >= 0) out.push({l: 'd', t: 'Temporale', s: 'Possibile da ' + quando(k) + (h.temporali ? ` · lo vedono ${Math.max(...h.temporali.slice(k, fine).filter(v => v != null))} modelli` : '')});
  k = primo(x => pioggia[x] >= 4 || [65, 67, 82].includes(h.weather_code[x]));
  if(k >= 0) out.push({l: 'w', t: 'Pioggia forte', s: 'Da ' + quando(k) + ' · fino a ' + Math.max(...pioggia.slice(k, fine).filter(v => v != null)).toFixed(1) + ' mm/h'});
  k = primo(x => [71, 73, 75, 77, 85, 86].includes(h.weather_code[x]));
  if(k >= 0) out.push({l: 'w', t: 'Neve', s: 'Da ' + quando(k)});
  k = primo(x => raffiche[x] >= 60);
  if(k >= 0) out.push({l: raffiche[k] >= 80 ? 'd' : 'w', t: 'Vento forte', s: 'Raffiche fino a ' + vv(Math.max(...raffiche.slice(k, fine).filter(v => v != null))) + ' ' + vu() + ' da ' + quando(k)});
  [0, 1].forEach(g => {
    if(d.temperature_2m_min[g] <= 0) out.push({l: 'w', t: 'Gelo ' + (g ? 'domani' : 'oggi'), s: 'Minima ' + gr(d.temperature_2m_min[g])});
    if(d.temperature_2m_max[g] >= 35) out.push({l: 'd', t: 'Caldo intenso ' + (g ? 'domani' : 'oggi'), s: 'Massima ' + gr(d.temperature_2m_max[g])});
  });
  if(d.uv_index_max[0] >= 8) out.push({l: 'w', t: 'UV molto alto oggi', s: 'Indice ' + r0(d.uv_index_max[0]) + ': proteggiti nelle ore centrali'});
  return out;
}

/* pioggia a intervalli di 15 minuti dall'ora attuale */
function quarti(fc){
  const m = fc.minutely_15; if(!m || !m.time) return null;
  const now = fc.current.time;
  let s = m.time.findIndex(t => t > now); s = s < 1 ? 0 : s - 1;
  return {t: m.time.slice(s, s + 8), p: m.precipitation.slice(s, s + 8)};
}
const piove = mm => mm >= 0.1;

/* ---------- frase "In breve" composta dalle previsioni ---------- */
function riassunto(fc, i){
  const h = fc.hourly, d = fc.daily, c = fc.current, fr = [];
  const q = quarti(fc), oraPiove = piove(c.precipitation) || [61, 63, 65, 80, 81, 82, 51, 53, 55].includes(c.weather_code);
  const k3 = (() => { for(let k = i; k < i + 6 && k < h.time.length; k++) if(h.precipitation_probability[k] >= 60 || h.precipitation[k] >= .3) return k; return -1; })();
  if(oraPiove){
    let fine = i; while(fine < i + 24 && (h.precipitation[fine] >= .1)) fine++;
    const mm = h.precipitation.slice(i, fine).reduce((a, b) => a + b, 0);
    fr.push(`<b>Piove adesso</b>` + (fine > i ? `, smette verso le ${ora(h.time[fine])}` : '') + (mm >= 1 ? ` (${mm.toFixed(0)} mm)` : '') + '.');
  } else if(q && q.p.some(piove)){
    const j = q.p.findIndex(piove), min = Math.max(0, Math.round((new Date(q.t[j]) - new Date(c.time)) / 60000));
    fr.push(`<b>Pioggia ${min <= 5 ? 'a momenti' : 'tra ' + min + ' minuti'}</b>.`);
  } else if(k3 >= 0){
    fr.push(`<b>Pioggia probabile verso le ${ora(h.time[k3])}</b>: porta l'ombrello.`);
  } else {
    const w = wmo(d.weather_code[0])[1], mx = d.temperature_2m_max[0];
    const cielo = {sole: 'limpida', parz: 'variabile', nube: 'grigia', nebbia: 'nebbiosa'}[w] || 'instabile';
    const clima = mx < 5 ? 'fredda' : mx < 13 ? 'fresca' : mx < 24 ? 'mite' : mx < 31 ? 'calda' : 'molto calda';
    fr.push(`Giornata ${cielo} e ${clima}.`);
  }
  const prossime = h.temperature_2m.slice(i, i + 12), mn = Math.min(...prossime);
  const sera = +c.time.slice(11, 13) < 17;
  if(mn <= 1) fr.push(`Nelle prossime ore scende a ${gr(mn)}: possibile ghiaccio sui vetri dell'auto.`);
  else if(mn <= 10 && c.temperature_2m - mn >= 3) fr.push(`${sera ? 'Stasera' : 'Più tardi'} scende a ${gr(mn)}, serve una giacca.`);
  if(d.uv_index_max[0] >= 6 && +c.time.slice(11, 13) < 15) fr.push('Sole forte nelle ore centrali: crema protettiva.');
  if(d.wind_gusts_10m_max[0] >= 50) fr.push(`Vento forte, raffiche fino a ${vv(d.wind_gusts_10m_max[0])} ${vu()}.`);
  const g = [1, 2, 3].find(k => d.precipitation_probability_max[k] >= 60);
  const lungo = t => { const [y, m, gg] = t.split('-').map(Number); return new Date(y, m - 1, gg).toLocaleDateString('it-IT', {weekday: 'long'}); };
  fr.push(g ? `Pioggia in arrivo ${g === 1 ? 'domani' : lungo(d.time[g])}.` : 'Prossimi giorni asciutti.');
  return fr.join(' ');
}

/* fase lunare calcolata dalla data (nessun servizio esterno) */
function luna(){
  const P = 29.530588, eta = ((Date.now() / 864e5 - 10962.76) % P + P) % P;
  const ill = (1 - Math.cos(2 * Math.PI * eta / P)) / 2;
  const nomi = [[1.84, 'Luna nuova'], [5.53, 'Falce crescente'], [9.22, 'Primo quarto'], [12.91, 'Gibbosa crescente'],
                [16.61, 'Luna piena'], [20.30, 'Gibbosa calante'], [23.99, 'Ultimo quarto'], [27.68, 'Falce calante'], [99, 'Luna nuova']];
  return {eta, ill, nome: nomi.find(n => eta < n[0])[1], piena: ((14.765 - eta) % P + P) % P, nuova: P - eta};
}
function disegnoLuna(L, r = 22){
  const cx = r + 2, cy = r + 2, cr = Math.cos(2 * Math.PI * L.eta / 29.530588), rx = Math.abs(cr) * r, cresce = L.eta < 14.765;
  const lato = cresce ? 1 : 0, ter = cresce ? (L.ill < .5 ? 0 : 1) : (L.ill < .5 ? 1 : 0);
  return `<svg viewBox="0 0 ${2 * r + 4} ${2 * r + 4}" width="${2 * r + 4}" height="${2 * r + 4}"><circle cx="${cx}" cy="${cy}" r="${r}" style="fill:var(--traccia)"/>
    <path d="M${cx} ${cy - r}A${r} ${r} 0 0 ${lato} ${cx} ${cy + r}A${rx.toFixed(2)} ${r} 0 0 ${ter} ${cx} ${cy - r}z" style="fill:var(--luna)"/></svg>`;
}

const SCHEDE = {
  attuale: {
    nome: 'Adesso', desc: 'Temperatura grande, città, cielo e illustrazione',
    disegna({fc, det, nome}){
      const c = fc.current, d = fc.daily, w = wmo(c.weather_code), notte = !c.is_day;
      return `<div class="hero largo h-${notte ? 'notte' : w[1]}">
        <div class="hero-testo"><div class="temp">${gr(c.temperature_2m).slice(0, -1)}<span class="gradi">°</span></div>
        <div class="citta">${esc(nome)}</div>
        <div class="desc">${w[0]}</div>
        <div class="frase-cielo">${fraseCielo(w[1], notte)} ${gr(d.temperature_2m_min[0])} / ${gr(d.temperature_2m_max[0])}</div>
        ${d.accordo && d.accordo[0] ? `<div class="frase-cielo">${affid(d.accordo[0])} modelli d'accordo · ${parolaAff(d.accordo[0])}</div>` : ''}
        ${det ? `<div class="frase-cielo">Percepita ${gr(c.apparent_temperature)} · nuvole ${c.cloud_cover}%</div>` : ''}</div>
        <div class="hero-ic">${IC(w[2], notte, c.wind_gusts_10m)}</div></div>`;
    }
  },
  rapidi: {
    nome: 'Valori rapidi', desc: 'Umidità, vento, pressione e visibilità in una riga',
    disegna({fc}){
      const c = fc.current, vis = c.visibility == null ? '—' : c.visibility >= 10000 ? r0(c.visibility / 1000) + ' km' : (c.visibility / 1000).toFixed(1) + ' km';
      const v = (ic, val, n) => `<div><svg viewBox="0 0 24 24">${LAB[ic]}</svg><b>${val}</b><span>${n}</span></div>`;
      return `<div class="card largo rapidi">${v('goccia', c.relative_humidity_2m + '%', 'Umidità')}${v('vento', vv(c.wind_speed_10m) + ' ' + vu(), 'Vento')}${v('bar', r0(c.pressure_msl) + ' hPa', 'Pressione')}${v('occhio', vis, 'Visibilità')}</div>`;
    }
  },
  oreschede: {
    nome: 'Ora per ora', desc: 'Le prossime 24 ore in colonne: icona, temperatura, pioggia',
    disegna({fc, i}){
      const h = fc.hourly, T = h.temperature_2m.slice(i, i + 24); let x = '';
      for(let k = i; k < Math.min(i + 24, h.time.length); k++){
        const p = h.precipitation_probability[k] || 0;
        x += `<div class="ora${k === i ? ' ora-ora' : ''}"><span>${k === i ? 'Ora' : ora(h.time[k])}</span>${IC(h.weather_code[k], !h.is_day[k])}<b>${gr(h.temperature_2m[k])}</b><small><svg viewBox="0 0 24 24">${LAB.goccia}</svg>${p}%</small></div>`;
      }
      return `<div class="card largo ore-card"><div class="testa"><span><svg viewBox="0 0 24 24">${LAB.orologio}</svg>Prossime 24 ore</span><span>${gr(Math.min(...T))} / ${gr(Math.max(...T))}</span></div><div class="ore">${x}</div></div>`;
    }
  },
  domani: {
    nome: 'Domani', desc: 'Il tempo di domani in breve',
    disegna({fc}){
      const d = fc.daily, w = wmo(d.weather_code[1]), p = d.precipitation_probability_max[1];
      return `<div class="card largo domani"><div><div class="lab"><svg viewBox="0 0 24 24">${LAB.cal}</svg>Domani</div><div class="desc-s">${w[0]}</div>
        <div class="mm2">${gr(d.temperature_2m_min[1])} / ${gr(d.temperature_2m_max[1])}${p >= 20 ? ` · pioggia ${p}%` : ''}</div></div>${IC(w[2], false)}</div>`;
    }
  },
  breve: {
    nome: 'In breve', desc: 'Una frase con la giornata e i consigli pratici',
    disegna: ({fc, i}) => scheda('In breve', 'breve', `<div class="frase">${riassunto(fc, i)}</div>`, true)
  },
  prossimora: {
    nome: 'Pioggia a breve', desc: 'Pioggia nelle prossime 2 ore (appare solo se serve)',
    disegna({fc}){
      const q = quarti(fc);
      if(!q || !q.p.some(piove)) return '';
      const mx = Math.max(1, ...q.p);
      const barre = q.p.map((v, k) => { const h = 4 + v / mx * 40;
        return `<rect x="${k * 40 + 4}" y="${48 - h}" width="32" height="${h}" rx="4" style="fill:${piove(v) ? 'var(--pioggia)' : 'var(--traccia)'}"/>`; }).join('');
      const j = q.p.findIndex(piove), f = q.p.findIndex((v, k) => k > j && !piove(v));
      const testo = j > 0 ? `Inizia verso le ${ora(q.t[j])}` : 'Sta piovendo';
      return scheda('Pioggia nelle prossime 2 ore', 'goccia', `<div class="sm forte">${testo}${f > 0 ? ', smette verso le ' + ora(q.t[f]) : ''}</div>
        <svg viewBox="0 0 320 50" width="100%" height="50">${barre}</svg>
        <div class="assi"><span>Ora</span><span>+30</span><span>+60</span><span>+90</span><span>+120 min</span></div>`, true);
    }
  },
  allerte: {
    nome: 'Allerte', desc: 'Temporali, pioggia forte, neve, vento, gelo, caldo (appare solo se serve)',
    disegna({fc, i}){
      const a = calcolaAllerte(fc, i);
      if(!a.length) return '';
      return a.map(x => `<div class="card largo allerta ${x.l}"><div class="al-ic"><svg viewBox="0 0 24 24">${LAB[x.t.startsWith('Temporale') ? 'fulmine' : 'avviso']}</svg></div>
        <div><b>${esc(x.t)}</b><span>${esc(x.s)}</span></div></div>`).join('');
    }
  },
  orario: {
    nome: 'Curva 24 ore', desc: 'Curva della temperatura e pioggia ora per ora',
    disegna({fc, i}){
      const h = fc.hourly, n = Math.min(24, h.time.length - i);
      const T = h.temperature_2m.slice(i, i + n), P = h.precipitation_probability.slice(i, i + n);
      const mn = Math.min(...T) - 1, mx = Math.max(...T) + 1;
      const x = k => 12 + k * (296 / (n - 1)), y = v => 88 - (v - mn) / (mx - mn) * 50;
      let p = `M${x(0)} ${y(T[0])}`;
      for(let k = 1; k < n; k++){ const cx = (x(k - 1) + x(k)) / 2; p += ` C${cx} ${y(T[k - 1])},${cx} ${y(T[k])},${x(k)} ${y(T[k])}`; }
      let s = `<defs><linearGradient id="tg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" style="stop-color:var(--fg)" stop-opacity=".16"/><stop offset="1" style="stop-color:var(--fg)" stop-opacity="0"/></linearGradient>
        <linearGradient id="tl" x1="0" x2="1">${T.map((v, k) => `<stop offset="${(k / (n - 1)).toFixed(3)}" stop-color="${colTemp(v)}"/>`).join('')}</linearGradient></defs>`;
      P.forEach((v, k) => { if(v >= 10) s += `<rect x="${x(k) - 3}" y="${128 - v * .28}" width="6" height="${v * .28}" rx="2" style="fill:var(--pioggia)" opacity="${.35 + v / 160}"/>`; });
      s += `<path d="${p} L${x(n - 1)} 128 L${x(0)} 128z" fill="url(#tg)"/><path d="${p}" fill="none" stroke="url(#tl)" stroke-width="2.4" stroke-linecap="round"/>`;
      let icone = '';
      for(let k = 0; k < n; k += 3){
        s += `<text x="${x(k)}" y="${y(T[k]) - 8}" class="tv">${gr(T[k])}</text><text x="${x(k)}" y="142" class="th">${k ? ora(h.time[i + k]).slice(0, 2) : 'Ora'}</text>`;
        if(P[k] >= 20) s += `<text x="${x(k)}" y="${126 - P[k] * .28}" class="tp">${P[k]}%</text>`;
        icone += `<span style="left:${(x(k) / 320 * 100).toFixed(2)}%">${IC(h.weather_code[i + k], !h.is_day[i + k])}</span>`;
      }
      s += `<circle cx="${x(0)}" cy="${y(T[0])}" r="3.5" style="fill:var(--fg)"/>`;
      return scheda('Prossime 24 ore', 'orologio', `<div class="icone-ore">${icone}</div><svg viewBox="0 0 320 148" width="100%" class="curva">${s}</svg>`, true);
    }
  },
  giorni: {
    nome: 'Prossimi giorni', desc: '7 giorni (14 con più dettagli), in colonne o in lista con le ore',
    disegna({fc, det, lista}){
      const d = fc.daily, n = det ? d.time.length : Math.min(7, d.time.length);
      let x = '';
      for(let k = 0; k < n; k++){
        const p = d.precipitation_probability_max[k] || 0, w = wmo(d.weather_code[k]);
        x += lista
          ? `<div class="griga" data-giorno="${k}"><span class="gn">${k ? giornoNome(d.time[k], 2) : 'Oggi'}</span>${IC(w[2], false)}<span class="gd">${w[0]}${d.accordo ? ' ' + affid(d.accordo[k]) : ''}</span>
              <span class="gp">${p >= 20 ? `<svg viewBox="0 0 24 24">${LAB.goccia}</svg>${p}%` : ''}</span><span class="gt">${gr(d.temperature_2m_min[k])} / <b>${gr(d.temperature_2m_max[k])}</b></span><svg class="freccina" viewBox="0 0 24 24">${UI.avanti}</svg></div>`
          : `<div class="gcol" data-giorno="${k}"><span>${k ? giornoNome(d.time[k], 2) : 'Oggi'}</span>${IC(w[2], false)}
              <b>${gr(d.temperature_2m_max[k])}</b><i>${gr(d.temperature_2m_min[k])}</i><small><svg viewBox="0 0 24 24">${LAB.goccia}</svg>${p}%</small>${d.accordo ? affid(d.accordo[k]) : ''}</div>`;
      }
      return `<div class="card largo giorni-card${lista ? ' in-lista' : ''}" id="settimana"><div class="testa"><span><svg viewBox="0 0 24 24">${LAB.cal}</svg>Previsione ${n} giorni</span><span class="tocca" style="white-space:nowrap">${fc.passato ? '<u class="passati" data-giorno="-1">‹ Ieri</u>' : 'Tocca un giorno'}</span></div>${lista ? x : `<div class="ore">${x}</div>`}</div>`;
    }
  },
  modelli: {
    nome: 'Voto dei modelli', desc: 'Cosa prevede ogni modello per oggi e domani, e quanto sono d\'accordo',
    disegna({fc}){
      const d = fc.daily; if(!d.accordo) return '';
      const blocco = k => { const a = d.accordo[k]; if(!a) return '';
        return `<div class="voto"><div class="voto-t"><b>${k ? 'Domani' : 'Oggi'}: ${wmo(d.weather_code[k])[0].toLowerCase()}</b>${affid(a)}</div>
          <div class="barra-acc"><i style="width:${Math.round(a.a * 100)}%"></i></div><div class="sm">${a.si} modelli su ${a.su} · ${parolaAff(a)}</div>
          <details class="mdett"><summary>Cosa dice ogni modello<svg viewBox="0 0 24 24">${UI.giu}</svg></summary>${a.modelli.map(m => `<div class="mriga"><span>${esc(m.n)}${m.ia ? ' <em class="ia">IA</em>' : ''}</span>${IC(m.c, false)}<span class="mt">${m.min != null ? gr(m.min) : '–'} / ${m.max != null ? gr(m.max) : '–'}</span></div>`).join('')}</details></div>`; };
      return `<div class="card largo modelli-card"><div class="testa"><span><svg viewBox="0 0 24 24">${LAB.breve}</svg>Voto dei modelli</span></div>${blocco(0)}${blocco(1)}</div>`;
    }
  },
  uv: {
    nome: 'Indice UV', desc: 'Lancetta UV e ore in cui proteggersi',
    disegna({fc, i}){
      const h = fc.hourly, u = Math.round(h.uv_index[i] || 0), oggi = fc.daily.time[0];
      const lv = u < 3 ? 'Basso' : u < 6 ? 'Moderato' : u < 8 ? 'Alto' : u < 11 ? 'Molto alto' : 'Estremo';
      const ore = h.time.map((t, k) => t.startsWith(oggi) && h.uv_index[k] >= 3 ? k : -1).filter(k => k >= 0);
      const off = (151 - Math.min(1, u / 11) * 151).toFixed(1);
      return scheda('Indice UV', 'sole', `<svg viewBox="0 0 120 68" width="100%" class="gauge"><defs><linearGradient id="uvg"><stop offset="0" stop-color="#7fe0a0"/><stop offset=".5" stop-color="#ffd166"/><stop offset="1" stop-color="#ff6b6b"/></linearGradient></defs>
        <path d="M12 62a48 48 0 0 1 96 0" fill="none" style="stroke:var(--traccia)" stroke-width="8" stroke-linecap="round"/>
        <path d="M12 62a48 48 0 0 1 96 0" fill="none" stroke="url(#uvg)" stroke-width="8" stroke-linecap="round" stroke-dasharray="151" stroke-dashoffset="${off}"/>
        <text x="60" y="58" class="gv">${r0(u)}</text></svg>
        <div class="sm"><b>${lv}</b>. ${ore.length ? `Protezione dalle ${ora(h.time[ore[0]])} alle ${ora(h.time[ore[ore.length - 1] + 1] || h.time[ore[ore.length - 1]])}.` : 'Oggi nessuna protezione necessaria.'}</div>`);
    }
  },
  vento: {
    nome: 'Vento', desc: 'Bussola, velocità, raffiche e forza',
    disegna({fc}){
      const c = fc.current, g = c.wind_direction_10m, v = c.wind_speed_10m;
      const forza = v < 2 ? 'Calma' : v < 12 ? 'Brezza leggera' : v < 29 ? 'Brezza' : v < 39 ? 'Vento teso' : v < 62 ? 'Vento forte' : 'Burrasca';
      /* tacche ogni 15 gradi, le lettere stanno fuori dall'anello */
      let tacche = '';
      for(let k = 0; k < 24; k++) tacche += `<path d="M60 14v${k % 6 ? 3 : 5}" transform="rotate(${k * 15} 60 44)"${k % 6 ? '' : ' class="forte"'}/>`;
      return scheda('Vento', 'vento', `<svg viewBox="0 0 120 88" width="100%" class="bussola"><g class="tacche">${tacche}</g>
        <g class="punti"><text x="60" y="7" class="nord">N</text><text x="98" y="44">E</text><text x="60" y="81">S</text><text x="22" y="44">O</text></g>
        <g transform="rotate(${g + 180} 60 44)" class="ago"><path d="M60 13l4.6 10.5L60 21.6l-4.6 1.9z"/><circle cx="60" cy="71" r="2.2"/></g>
        <text x="60" y="42" class="vv">${vv(v)}</text><text x="60" y="54" class="vu">${vu()}</text></svg>
        <div class="sm"><b>${forza}</b> da ${puntoCard(g)}, raffiche fino a ${vv(c.wind_gusts_10m)} ${vu()}.</div>`);
    }
  },
  sole: {
    nome: 'Sole', desc: 'Arco del sole, alba, tramonto e luce rimasta',
    disegna({fc}){
      const d = fc.daily, a = minuti(d.sunrise[0]), b = minuti(d.sunset[0]), now = minuti(fc.current.time);
      const f = Math.max(0, Math.min(1, (now - a) / (b - a)));
      const px = 10 + f * 280, py = 70 - 180 * f * (1 - f);
      let testo;
      if(now < a) testo = `Alba tra ${durata(a - now)}`;
      else if(now < b) testo = `Ancora ${durata(b - now)} di luce`;
      else testo = `Domani alba alle ${ora(d.sunrise[1])}`;
      return scheda('Sole', 'sole', `<svg viewBox="0 0 300 84" width="100%"><path d="M10 70 Q150 -20 290 70" fill="none" style="stroke:var(--traccia2)" stroke-dasharray="3 4"/>
        ${now > a ? `<path d="M10 70 Q150 -20 290 70" fill="none" stroke="#ffd166" stroke-width="2" pathLength="100" stroke-dasharray="${(f * 100).toFixed(1)} 100"/>` : ''}
        ${now >= a && now <= b ? `<circle cx="${px}" cy="${py}" r="14" fill="#ffd166" opacity=".25"/><circle cx="${px}" cy="${py}" r="7" fill="#ffd166"/>` : ''}
        <line x1="0" y1="70" x2="300" y2="70" style="stroke:var(--traccia)"/>
        <text x="6" y="83" class="ts">Alba ${ora(d.sunrise[0])}</text><text x="294" y="83" class="ts" text-anchor="end">Tramonto ${ora(d.sunset[0])}</text></svg>
        <div class="sm">${testo} · giornata di ${durata(d.daylight_duration[0] / 60)}</div>`, true);
    }
  },
  umidita: {
    nome: 'Umidità', desc: 'Umidità e punto di rugiada',
    disegna({fc}){
      const c = fc.current, r = c.dew_point_2m;
      const nota = r == null ? '' : r < 10 ? 'Aria asciutta e fresca.' : r < 16 ? 'Aria confortevole.' : r < 20 ? 'Un po\' afoso.' : 'Afoso.';
      return scheda('Umidità', 'goccia', `<div class="big">${c.relative_humidity_2m}%</div><div class="sm">${r != null ? 'Punto di rugiada ' + gr(r) + '. ' : ''}${nota}</div>`);
    }
  },
  pressione: {
    nome: 'Pressione', desc: 'Pressione e tendenza delle ultime 3 ore',
    disegna({fc, i}){
      const h = fc.hourly, p = fc.current.pressure_msl, prima = h.pressure_msl && h.pressure_msl[Math.max(0, i - 3)];
      const dt = prima ? p - prima : 0;
      const nota = dt > 1 ? 'In salita: tempo in miglioramento.' : dt < -2 ? 'In calo veloce: tempo in peggioramento.' : dt < -.7 ? 'In leggero calo.' : 'Stabile.';
      return scheda('Pressione', 'bar', `<div class="big">${r0(p)}</div><div class="sm">hPa <span class="chip">${dt >= 0 ? '↑' : '↓'} ${Math.abs(dt).toFixed(1)}</span><br>${nota}</div>`);
    }
  },
  aria: {
    nome: 'Qualità dell\'aria', desc: 'Indice europeo e polveri sottili', aria: true,
    disegna({aq}){
      if(!aq || !aq.current || aq.current.european_aqi == null) return '';
      const c = aq.current, v = c.european_aqi;
      const lv = v <= 20 ? 'Buona' : v <= 40 ? 'Discreta' : v <= 60 ? 'Moderata' : v <= 80 ? 'Scarsa' : 'Pessima';
      return scheda('Qualità aria', 'foglia', `<div class="big">${r0(v)}</div><div class="barra scala"><i></i><span class="dot" style="left:calc(${Math.min(100, v)}% - 4px)"></span></div>
        <div class="sm"><b>${lv}</b> · PM2.5 ${r0(c.pm2_5)} · PM10 ${r0(c.pm10)}</div>`);
    }
  },
  luna: {
    nome: 'Luna', desc: 'Fase lunare e prossima luna piena',
    disegna(){
      const L = luna();
      const prossima = L.piena < 1 ? 'Piena oggi' : L.piena < L.nuova ? `Piena tra ${r0(L.piena)} giorni` : `Nuova tra ${r0(L.nuova)} giorni`;
      return scheda('Luna', 'luna', `<div class="lunarow">${disegnoLuna(L)}<div class="sm"><b>${L.nome}</b><br>Illuminata al ${r0(L.ill * 100)}%<br>${prossima}</div></div>`);
    }
  },
  pollini: {
    nome: 'Pollini', desc: 'Graminacee, betulla, olivo e altri (solo Europa)', aria: true,
    disegna({aq}){
      const c = aq && aq.current;
      const voci = [['grass_pollen','Graminacee'],['birch_pollen','Betulla'],['olive_pollen','Olivo'],['alder_pollen','Ontano'],['mugwort_pollen','Artemisia'],['ragweed_pollen','Ambrosia']];
      if(!c || voci.every(v => c[v[0]] == null)) return '';
      const lv = v => v < 1 ? 'assenti' : v < 20 ? 'bassi' : v < 100 ? 'medi' : 'alti';
      return scheda('Pollini', 'fiore', `<div class="pollini">${voci.map(([k, n]) => `<span>${n} <span class="chip">${lv(c[k] || 0)}</span></span>`).join('')}</div>`, true);
    }
  }
};
/* dettaglio ora per ora di un giorno (finestra che si apre toccando un giorno) */
function dettaglioGiorno(fc, k){
  const h = fc.hourly, g = fc.daily.time[k], ora0 = fc.current.time.slice(0, 13);
  let x = '';
  h.time.forEach((t, j) => {
    if(!t.startsWith(g)) return;
    const p = h.precipitation_probability[j] || 0, mm = h.precipitation ? h.precipitation[j] || 0 : 0;
    const stato = t.slice(0, 13) < ora0 ? ' passata' : t.slice(0, 13) === ora0 ? ' adesso' : '';
    const perc = h.apparent_temperature ? h.apparent_temperature[j] : null;
    const raff = h.wind_gusts_10m ? h.wind_gusts_10m[j] : null;
    x += `<div class="origa${stato}"><span class="oo">${stato === ' adesso' ? 'Ora' : ora(t)}</span>${IC(h.weather_code[j], !h.is_day[j])}
      <span class="ot"><b>${gr(h.temperature_2m[j])}</b>${perc != null ? `<small>perc. ${gr(perc)}</small>` : ''}</span>
      <span class="op">${p || mm >= .1 ? `<span><svg viewBox="0 0 24 24">${LAB.goccia}</svg>${p}%</span>${mm >= .1 ? `<small>${mm.toFixed(1)} mm</small>` : ''}` : ''}</span>
      <span class="ov">${vv(h.wind_speed_10m[j])} ${vu()}${raff != null && raff - h.wind_speed_10m[j] >= 10 ? `<small>raffiche ${vv(raff)}</small>` : ''}</span></div>`;
  });
  return x || '<p class="sm">Nessun dato orario per questo giorno.</p>';
}
/* testata della finestra: data, cielo, minime e massime, pioggia, vento, sole */
function sintesiGiorno(fc, k){
  const d = fc.daily, w = wmo(d.weather_code[k]), p = d.precipitation_probability_max[k] || 0, mm = d.precipitation_sum ? d.precipitation_sum[k] || 0 : 0;
  const v = [];
  v.push(`<span><svg viewBox="0 0 24 24">${LAB.goccia}</svg>${p}%${mm >= .1 ? ' · ' + mm.toFixed(1) + ' mm' : ''}</span>`);
  if(d.wind_speed_10m_max) v.push(`<span><svg viewBox="0 0 24 24">${LAB.vento}</svg>${vv(d.wind_speed_10m_max[k])} ${vu()}${d.wind_direction_10m_dominant ? ' ' + puntoCard(d.wind_direction_10m_dominant[k]) : ''}</span>`);
  if(d.sunrise && d.sunrise[k]) v.push(`<span><svg viewBox="0 0 24 24">${LAB.sole}</svg>${ora(d.sunrise[k])} – ${ora(d.sunset[k])}</span>`);
  return `<div class="ore-sint">${IC(w[2], false)}<div><div class="desc-s">${w[0]}${d.accordo ? ' ' + affid(d.accordo[k]) : ''}</div>
    <div class="mm2">${gr(d.temperature_2m_min[k])} / <b>${gr(d.temperature_2m_max[k])}</b></div></div></div><div class="ore-val">${v.join('')}</div>`;
}
const ORDINE_BASE = ['attuale', 'rapidi', 'breve', 'prossimora', 'allerte', 'oreschede', 'domani', 'orario', 'giorni', 'modelli', 'uv', 'vento', 'sole', 'umidita', 'pressione', 'aria', 'luna', 'pollini'];
const ACCESE_BASE = ['attuale', 'rapidi', 'breve', 'prossimora', 'allerte', 'oreschede', 'domani', 'giorni', 'modelli', 'uv', 'vento', 'sole', 'aria', 'luna'];
