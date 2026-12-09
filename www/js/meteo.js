/* ---------- motore meteo: Open-Meteo, cache sul telefono, città, posizione ---------- */
'use strict';
const WMO = {
  0:['Sereno','sole'], 1:['Poco nuvoloso','sole'], 2:['Parzialmente nuvoloso','parz'], 3:['Coperto','nube'],
  45:['Nebbia','nebbia'], 48:['Nebbia con brina','nebbia'],
  51:['Pioviggine debole','pioggia'], 53:['Pioviggine','pioggia'], 55:['Pioviggine intensa','pioggia'],
  56:['Pioviggine gelata','pioggia'], 57:['Pioviggine gelata','pioggia'],
  61:['Pioggia debole','pioggia'], 63:['Pioggia','pioggia'], 65:['Pioggia forte','pioggia'],
  66:['Pioggia gelata','pioggia'], 67:['Pioggia gelata forte','pioggia'],
  71:['Neve debole','neve'], 73:['Neve','neve'], 75:['Neve forte','neve'], 77:['Nevischio','neve'],
  80:['Rovesci deboli','pioggia'], 81:['Rovesci','pioggia'], 82:['Rovesci violenti','pioggia'],
  85:['Rovesci di neve','neve'], 86:['Forti rovesci di neve','neve'],
  95:['Temporale','temporale'], 96:['Temporale con grandine','temporale'], 99:['Temporale con grandine forte','temporale']
};
/* se nel quarto d'ora attuale cade pioggia o neve, il "tempo di adesso" non può essere solo nuvoloso */
function correggiAdesso(out, f){
  try{
    const m = (f && f.minutely_15) || out.minutely_15, c = out.current; if(!m || !c || c.weather_code >= 51) return;
    const t = c.time.slice(0, 16); let k = m.time.findIndex(x => x >= t); if(k < 0) return;
    if(k > 0 && m.time[k] > t) k--;
    const mm = Math.max(m.precipitation[k] || 0, m.precipitation[k + 1] || 0);
    if(mm < .1) return;
    const neve = c.temperature_2m != null && c.temperature_2m <= 1;
    c.weather_code = neve ? (mm >= 1 ? 73 : 71) : (mm >= 1.5 ? 65 : mm >= .5 ? 63 : 61);
  }catch(e){}
}
const wmo = c => (WMO[c] || ['—', 'nube']).concat(c);   // [descrizione, categoria, codice]

const Meteo = (() => {
  const VECCHIO = 20 * 60 * 1000;   // dopo 20 minuti i dati si riscaricano

  async function json(url, ms = 15000){
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms);
    try{
      const r = await fetch(url, {signal: ac.signal, cache: 'no-store'});
      if(!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    }finally{ clearTimeout(t); }
  }

  const P_ORE = 'temperature_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,wind_speed_10m,wind_gusts_10m,uv_index,is_day,pressure_msl';
  const P_ATT = 'temperature_2m,apparent_temperature,relative_humidity_2m,dew_point_2m,is_day,precipitation,weather_code,cloud_cover,visibility,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m';
  const P_GG  = 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,sunrise,sunset,daylight_duration,uv_index_max,wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant';
  const P_ARIA = 'european_aqi,pm10,pm2_5,alder_pollen,birch_pollen,grass_pollen,mugwort_pollen,olive_pollen,ragweed_pollen';

  /* scarica le previsioni di un punto; l'aria solo se serve a qualche scheda accesa */
  /* modello italiano ICON-2I (ItaliaMeteo-ARPAE, griglia di 2 km, 3 giorni): sostituisce i valori
     dei primi giorni dove disponibili; il resto resta dalla scelta automatica di Open-Meteo */
  function unisci(base, it){
    if(!it) return base;
    if(it.current) Object.keys(it.current).forEach(k => { if(k !== 'time' && k !== 'interval' && it.current[k] != null) base.current[k] = it.current[k]; });
    ['hourly', 'daily'].forEach(sez => {
      const b = base[sez], x = it[sez]; if(!b || !x) return;
      const pos = {}; b.time.forEach((t, k) => { pos[t] = k; });
      Object.keys(x).forEach(v => {
        if(v === 'time' || !b[v]) return;
        x[v].forEach((val, k) => { const j = pos[x.time[k]]; if(val != null && j != null) b[v][j] = val; });
      });
    });
    base.fonte = 'ItaliaMeteo ICON-2I e Open-Meteo';
    return base;
  }

  async function scarica(lat, lon, conAria, modello){
    const q = `latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&timezone=auto`;
    const fc = json(`https://api.open-meteo.com/v1/forecast?${q}&current=${P_ATT}&hourly=${P_ORE}&daily=${P_GG}&minutely_15=precipitation&forecast_minutely_15=8&forecast_days=14&wind_speed_unit=kmh`);
    const it = modello === 'italia'
      ? json(`https://api.open-meteo.com/v1/forecast?${q}&models=italia_meteo_arpae_icon_2i&current=${P_ATT}&hourly=${P_ORE}&daily=${P_GG}&forecast_days=3&wind_speed_unit=kmh`).catch(() => null)
      : Promise.resolve(null);
    const aq = conAria ? json(`https://air-quality-api.open-meteo.com/v1/air-quality?${q}&current=${P_ARIA}`).catch(() => null) : Promise.resolve(null);
    const cons = modello === 'consenso';
    const mm = cons ? json(Consenso.url(q), 25000).catch(() => null) : Promise.resolve(null);
    const sc = cons ? json(Consenso.urlScenari(q), 25000).catch(() => null) : Promise.resolve(null);
    const ps = json(`https://api.open-meteo.com/v1/forecast?${q}&hourly=${P_ORE}&daily=${P_GG}&past_days=2&forecast_days=1&wind_speed_unit=kmh`).catch(() => null);
    const [f, i, a, m, e, p] = await Promise.all([fc, it, aq, mm, sc, ps]);
    const out = cons ? Consenso.applica(f, m, e) : unisci(f, i);
    if(p && p.hourly && p.daily && p.daily.time.length >= 3){
      /* solo i due giorni prima di oggi: ieri e l'altro ieri */
      const ritaglia = (o, n) => { const r = {}; Object.keys(o).forEach(k => { r[k] = Array.isArray(o[k]) ? o[k].slice(0, n) : o[k]; }); return r; };
      out.passato = {daily: ritaglia(p.daily, 2), hourly: ritaglia(p.hourly, 48)};
    }
    correggiAdesso(out, f);
    return {t: Date.now(), fc: out, aq: a};
  }

  function cache(id){ return Store.get('dati-' + id, null); }
  function salva(id, d){ Store.set('dati-' + id, d); }
  function vecchio(d){ return !d || Date.now() - d.t > VECCHIO; }

  /* posizione nell'elenco orario dell'ora attuale (orari locali della città) */
  function oraAttuale(fc){
    const now = fc.current.time.slice(0, 13);
    const i = fc.hourly.time.findIndex(t => t.slice(0, 13) >= now);
    return i < 0 ? 0 : i;
  }

  /* ricerca città per nome */
  async function cerca(nome){
    const j = await json(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(nome)}&count=8&language=it&format=json`);
    return (j.results || []).map(r => ({
      id: 'c' + r.id, nome: r.name, zona: [r.admin1, r.country].filter(Boolean).join(', '),
      lat: r.latitude, lon: r.longitude
    }));
  }

  /* posizione GPS (solo se attivata): torna {lat, lon} o lancia errore */
  async function posizione(){
    const G = CAP.Geolocation;
    if(G){
      const p = await G.checkPermissions().catch(() => ({}));
      if(p.location !== 'granted' && p.coarseLocation !== 'granted'){
        const r = await G.requestPermissions({permissions: ['location', 'coarseLocation']});
        if(r.location !== 'granted' && r.coarseLocation !== 'granted') throw new Error('permesso');
      }
      const pos = await G.getCurrentPosition({enableHighAccuracy: false, timeout: 15000, maximumAge: 10 * 60 * 1000});
      return {lat: pos.coords.latitude, lon: pos.coords.longitude};
    }
    return new Promise((ok, ko) => {
      if(!navigator.geolocation) return ko(new Error('non disponibile'));
      navigator.geolocation.getCurrentPosition(p => ok({lat: p.coords.latitude, lon: p.coords.longitude}),
        e => ko(new Error(e.code === 1 ? 'permesso' : 'non disponibile')), {timeout: 15000, maximumAge: 600000});
    });
  }

  /* nome del luogo dalla posizione (servizio gratuito, senza chiave) */
  async function nomeLuogo(lat, lon){
    try{
      const j = await json(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=it`, 8000);
      return j.city || j.locality || j.principalSubdivision || '';
    }catch(e){ return ''; }
  }

  return {scarica, cache, salva, vecchio, oraAttuale, cerca, posizione, nomeLuogo};
})();
