/* ---------- schede: ogni blocco della schermata è un modulo indipendente ----------
   Per aggiungere una scheda nuova basta un elemento in SCHEDE con nome, descrizione e disegna(ctx).
   ctx = {fc: previsioni, aq: aria (può mancare), i: indice dell'ora attuale, det: più dettagli, agg: ora aggiornamento} */
'use strict';
const r0 = n => Math.round(n);
const ora = t => t.slice(11, 16);
const giornoNome = (d, k) => {
  if(k === 0) return 'Oggi';
  if(k === 1) return 'Domani';
  const [y, m, g] = d.split('-').map(Number);
  const s = new Date(y, m - 1, g).toLocaleDateString('it-IT', {weekday: 'short'});
  return s.charAt(0).toUpperCase() + s.slice(1, 3) + ' ' + g;
};
const PUNTI = ['N','NE','E','SE','S','SO','O','NO'];
const puntoCard = g => PUNTI[Math.round(g / 45) % 8];

/* allerte calcolate dalle previsioni delle prossime 48 ore */
function calcolaAllerte(fc, i){
  const h = fc.hourly, d = fc.daily, out = [];
  const fine = Math.min(i + 48, h.time.length);
  const quando = k => {
    const g = h.time[k].slice(0, 10), n = d.time.indexOf(g);
    return (n === 0 ? 'oggi' : n === 1 ? 'domani' : giornoNome(g, 2).toLowerCase()) + ' alle ' + ora(h.time[k]);
  };
  const primo = f => { for(let k = i; k < fine; k++) if(f(k)) return k; return -1; };

  let k = primo(x => h.weather_code[x] >= 95);
  if(k >= 0) out.push({l: 'd', t: wmo(h.weather_code[k])[0], s: 'Da ' + quando(k)});
  k = primo(x => h.precipitation[x] >= 4 || [65, 67, 82].includes(h.weather_code[x]));
  if(k >= 0) out.push({l: 'w', t: 'Pioggia forte', s: 'Da ' + quando(k) + ' · fino a ' + Math.max(...h.precipitation.slice(k, fine)).toFixed(1) + ' mm/h'});
  else if(fc.current.precipitation < 0.1){
    k = primo(x => x < i + 6 && h.precipitation_probability[x] >= 60);
    if(k >= 0) out.push({l: 'w', t: 'Pioggia in arrivo', s: 'Probabile ' + quando(k) + ' (' + h.precipitation_probability[k] + '%)'});
  }
  k = primo(x => [71, 73, 75, 77, 85, 86].includes(h.weather_code[x]));
  if(k >= 0) out.push({l: 'w', t: 'Neve', s: 'Da ' + quando(k)});
  k = primo(x => h.wind_gusts_10m[x] >= 60);
  if(k >= 0) out.push({l: h.wind_gusts_10m[k] >= 80 ? 'd' : 'w', t: 'Vento forte', s: 'Raffiche fino a ' + r0(Math.max(...h.wind_gusts_10m.slice(k, fine))) + ' km/h da ' + quando(k)});
  [0, 1].forEach(g => {
    if(d.temperature_2m_min[g] <= 0) out.push({l: 'w', t: 'Gelo ' + (g ? 'domani' : 'oggi'), s: 'Minima ' + r0(d.temperature_2m_min[g]) + '°'});
    if(d.temperature_2m_max[g] >= 35) out.push({l: 'd', t: 'Caldo intenso ' + (g ? 'domani' : 'oggi'), s: 'Massima ' + r0(d.temperature_2m_max[g]) + '°'});
  });
  if(d.uv_index_max[0] >= 8) out.push({l: 'w', t: 'UV molto alto oggi', s: 'Indice ' + r0(d.uv_index_max[0]) + ': proteggiti nelle ore centrali'});
  return out;
}

const SCHEDE = {
  attuale: {
    nome: 'Adesso', desc: 'Temperatura, cielo, massime e minime',
    disegna({fc, i, det, agg}){
      const c = fc.current, w = wmo(c.weather_code), d = fc.daily;
      let x = `<div class="scheda attuale">${IC(w[1], !c.is_day)}
        <div class="t">${r0(c.temperature_2m)}°</div><div class="d">${w[0]}</div>
        <div class="mm">Max ${r0(d.temperature_2m_max[0])}° · Min ${r0(d.temperature_2m_min[0])}° · Percepita ${r0(c.apparent_temperature)}°</div>`;
      if(det) x += `<div class="griglia">
        <div>Umidità<b>${c.relative_humidity_2m}%</b></div><div>Pressione<b>${r0(c.pressure_msl)} hPa</b></div>
        <div>Nuvole<b>${c.cloud_cover}%</b></div><div>Pioggia oggi<b>${d.precipitation_sum[0].toFixed(1)} mm</b></div></div>`;
      return x + `<div class="agg">Aggiornato alle ${agg}</div></div>`;
    }
  },
  allerte: {
    nome: 'Allerte', desc: 'Pioggia in arrivo, temporali, vento, gelo, caldo',
    disegna({fc, i}){
      const a = calcolaAllerte(fc, i);
      const body = a.length
        ? a.map(x => `<div class="allerta ${x.l}">${ui('avviso')}<div>${esc(x.t)}<small>${esc(x.s)}</small></div></div>`).join('')
        : `<div class="allerta o">${ui('ok')}<div>Nessuna allerta nelle prossime 48 ore</div></div>`;
      return `<div class="scheda"><h4>Allerte</h4>${body}</div>`;
    }
  },
  orario: {
    nome: 'Ora per ora', desc: 'Le prossime 48 ore',
    disegna({fc, i}){
      const h = fc.hourly; let x = '';
      for(let k = i; k < Math.min(i + 48, h.time.length); k++){
        const w = wmo(h.weather_code[k]), p = h.precipitation_probability[k];
        const mezzanotte = k > i && h.time[k].endsWith('T00:00');
        x += `<div class="ora${mezzanotte ? ' sep' : ''}">${k === i ? 'Ora' : ora(h.time[k])}${IC(w[1], !h.is_day[k])}<b>${r0(h.temperature_2m[k])}°</b><span class="p">${p >= 20 ? p + '%' : ''}</span></div>`;
      }
      return `<div class="scheda"><h4>Ora per ora</h4><div class="ore">${x}</div></div>`;
    }
  },
  giorni: {
    nome: 'Prossimi giorni', desc: 'Previsioni a 14 giorni',
    disegna({fc}){
      const d = fc.daily, mn = Math.min(...d.temperature_2m_min), mx = Math.max(...d.temperature_2m_max), sp = Math.max(1, mx - mn);
      let x = '';
      d.time.forEach((t, k) => {
        const w = wmo(d.weather_code[k]), p = d.precipitation_probability_max[k];
        const a = (d.temperature_2m_min[k] - mn) / sp * 100, b = (d.temperature_2m_max[k] - mn) / sp * 100;
        x += `<div class="giorno"><span>${giornoNome(t, k)}</span>${IC(w[1], false)}<span class="p">${p >= 20 ? p + '%' : ''}</span>
          <span class="mn">${r0(d.temperature_2m_min[k])}°</span><div class="range"><i style="left:${a}%;right:${100 - b}%"></i></div><span class="mx">${r0(d.temperature_2m_max[k])}°</span></div>`;
      });
      return `<div class="scheda"><h4>Prossimi 14 giorni</h4>${x}</div>`;
    }
  },
  vento: {
    nome: 'Vento', desc: 'Velocità, raffiche e direzione',
    disegna({fc}){
      const c = fc.current, g = c.wind_direction_10m;
      const freccia = `<svg class="freccia" viewBox="0 0 48 48"><circle cx="24" cy="24" r="21" fill="none" stroke="currentColor" stroke-opacity=".2" stroke-width="2"/>
        <g transform="rotate(${g + 180} 24 24)"><path d="M24 8l7 18h-14z" fill="#3E8EE8"/><path d="M24 40V26" stroke="#3E8EE8" stroke-width="3" stroke-linecap="round"/></g></svg>`;
      return `<div class="scheda"><h4>Vento</h4><div class="duo">${freccia}<div><div class="grande">${r0(c.wind_speed_10m)} <small>km/h</small></div>
        <div class="sotto">Da ${puntoCard(g)} · raffiche ${r0(c.wind_gusts_10m)} km/h · max oggi ${r0(fc.daily.wind_gusts_10m_max[0])} km/h</div></div></div></div>`;
    }
  },
  uv: {
    nome: 'Indice UV', desc: 'Raggi UV adesso e massimo di oggi',
    disegna({fc, i}){
      const u = fc.hourly.uv_index[i] || 0, m = fc.daily.uv_index_max[0] || 0;
      const lv = v => v < 3 ? ['Basso', 0] : v < 6 ? ['Moderato', 1] : v < 8 ? ['Alto', 2] : ['Molto alto', 3];
      const [t, l] = lv(u);
      return `<div class="scheda"><h4>Indice UV</h4><div class="duo"><div class="grande">${r0(u)}</div>
        <div><span class="livello lv${l}">${t}</span><div class="sotto">Massimo oggi ${r0(m)} (${lv(m)[0].toLowerCase()})</div></div></div></div>`;
    }
  },
  sole: {
    nome: 'Alba e tramonto', desc: 'Orari del sole e durata del giorno',
    disegna({fc}){
      const d = fc.daily, s = d.daylight_duration[0], hh = Math.floor(s / 3600), mm = r0(s % 3600 / 60);
      return `<div class="scheda"><h4>Alba e tramonto</h4><div class="griglia" style="margin:0">
        <div>Alba<b>${ora(d.sunrise[0])}</b></div><div>Tramonto<b>${ora(d.sunset[0])}</b></div>
        <div>Durata del giorno<b>${hh} h ${mm} min</b></div><div>Domani alba<b>${ora(d.sunrise[1])}</b></div></div></div>`;
    }
  },
  aria: {
    nome: 'Qualità dell\'aria', desc: 'Indice europeo e polveri sottili', aria: true,
    disegna({aq}){
      if(!aq || !aq.current) return `<div class="scheda"><h4>Qualità dell'aria</h4><p class="hint">Dati non disponibili per questa zona.</p></div>`;
      const c = aq.current, v = c.european_aqi;
      const lv = v <= 20 ? ['Buona', 0] : v <= 40 ? ['Discreta', 1] : v <= 60 ? ['Moderata', 2] : ['Scarsa', 3];
      return `<div class="scheda"><h4>Qualità dell'aria</h4><div class="duo"><div class="grande">${r0(v)}</div>
        <div><span class="livello lv${lv[1]}">${lv[0]}</span><div class="sotto">PM10 ${r0(c.pm10)} · PM2.5 ${r0(c.pm2_5)} µg/m³</div></div></div></div>`;
    }
  },
  pollini: {
    nome: 'Pollini', desc: 'Graminacee, betulla, olivo e altri (Europa)', aria: true,
    disegna({aq}){
      const c = aq && aq.current;
      const voci = [['grass_pollen','Graminacee'],['birch_pollen','Betulla'],['olive_pollen','Olivo'],['alder_pollen','Ontano'],['mugwort_pollen','Artemisia'],['ragweed_pollen','Ambrosia']];
      if(!c || voci.every(v => c[v[0]] == null)) return `<div class="scheda"><h4>Pollini</h4><p class="hint">Dati non disponibili per questa zona.</p></div>`;
      const lv = v => v < 1 ? ['Assenti', 0] : v < 20 ? ['Bassi', 1] : v < 100 ? ['Medi', 2] : ['Alti', 3];
      return `<div class="scheda"><h4>Pollini</h4>` + voci.map(([k, n]) => {
        const [t, l] = lv(c[k] || 0);
        return `<div class="polline"><span>${n}</span><span class="livello lv${l}">${t}</span></div>`;
      }).join('') + '</div>';
    }
  }
};
const ORDINE_BASE = ['attuale', 'allerte', 'orario', 'giorni', 'vento', 'uv', 'sole', 'aria', 'pollini'];
const ACCESE_BASE = ['attuale', 'allerte', 'orario', 'giorni'];
