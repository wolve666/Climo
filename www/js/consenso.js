/* ---------- consenso tra modelli: più previsioni messe a confronto, vince la più probabile ----------
   - 7 modelli (fisici e di intelligenza artificiale): mediana pesata per i numeri, voto pesato per il cielo
   - scenari multipli (ECMWF ENS 51 + Google WeatherNext 2 64): probabilità di pioggia = scenari che la vedono
   - allerte sul caso peggiore: bastano 2 modelli che vedono un temporale */
'use strict';
const Consenso = (() => {
  const MODELLI = [
    {id: 'italia_meteo_arpae_icon_2i', n: 'ItaliaMeteo ICON-2I', p: 3},
    {id: 'ecmwf_ifs025', n: 'ECMWF IFS', p: 2.5},
    {id: 'ecmwf_aifs025_single', n: 'ECMWF AIFS', p: 2, ia: true},
    {id: 'icon_seamless', n: 'DWD ICON', p: 2},
    {id: 'meteofrance_seamless', n: 'Météo-France', p: 1.5},
    {id: 'ukmo_seamless', n: 'UK Met Office', p: 1.5},
    {id: 'gfs_seamless', n: 'NOAA GFS', p: 1}
  ];
  const SCENARI = ['ecmwf_ifs025', 'google_weathernext2_ensemble'];
  const ORE = ['temperature_2m', 'apparent_temperature', 'relative_humidity_2m', 'precipitation', 'weather_code', 'wind_speed_10m', 'wind_gusts_10m'];
  const GIORNI = ['weather_code', 'temperature_2m_max', 'temperature_2m_min', 'precipitation_sum'];
  const ELENCO = MODELLI.map(m => m.id).join(',');

  const url = q => `https://api.open-meteo.com/v1/forecast?${q}&models=${ELENCO}&hourly=${ORE.join(',')}&daily=${GIORNI.join(',')}&forecast_days=14&wind_speed_unit=kmh`;
  const urlScenari = q => `https://ensemble-api.open-meteo.com/v1/ensemble?${q}&models=${SCENARI.join(',')}&hourly=precipitation&forecast_days=10`;

  /* famiglie di cielo su cui si vota */
  const famiglia = c => c == null ? null : c >= 95 ? 'temporale' : (c >= 71 && c <= 77) || c === 85 || c === 86 ? 'neve'
    : (c >= 51 && c <= 67) || (c >= 80 && c <= 82) ? 'pioggia' : c === 45 || c === 48 ? 'nebbia' : c >= 2 ? 'nuvole' : 'sereno';

  function mediana(lista){
    if(!lista.length) return null;
    lista.sort((a, b) => a.v - b.v);
    const tot = lista.reduce((s, x) => s + x.w, 0); let acc = 0;
    for(const x of lista){ acc += x.w; if(acc >= tot / 2) return x.v; }
    return lista[lista.length - 1].v;
  }
  /* voto pesato: vince la famiglia di cielo con più peso; il codice è il più votato dentro la famiglia */
  function voto(lista){
    if(!lista.length) return null;
    const fam = {}, tot = lista.reduce((s, x) => s + x.w, 0);
    lista.forEach(x => { const f = famiglia(x.v); (fam[f] = fam[f] || {w: 0, n: 0, cod: {}}); fam[f].w += x.w; fam[f].n++; fam[f].cod[x.v] = (fam[f].cod[x.v] || 0) + x.w; });
    const [, vin] = Object.entries(fam).sort((a, b) => b[1].w - a[1].w)[0];
    const codice = +Object.entries(vin.cod).sort((a, b) => b[1] - a[1])[0][0];
    return {codice, accordo: vin.w / tot, si: vin.n, su: lista.length};
  }
  const secondoPiuAlto = a => { const s = a.filter(v => v != null).sort((x, y) => y - x); return s.length > 1 ? s[1] : s[0] ?? null; };

  /* applica il consenso ai dati base (che restano per UV, pressione, sole, pioggia a 15 minuti...) */
  function applica(base, m, e){
    if(!m || !m.hourly) return base;
    const h = base.hourly, d = base.daily, mh = m.hourly, md = m.daily;
    const usati = MODELLI.filter(x => mh['temperature_2m_' + x.id] && mh['temperature_2m_' + x.id].some(v => v != null));
    if(usati.length < 3) return base;
    const pos = {}; mh.time.forEach((t, k) => { pos[t] = k; });
    h.peggio_raffiche = []; h.peggio_pioggia = []; h.temporali = [];
    h.time.forEach((t, j) => {
      const k = pos[t]; if(k == null) return;
      ORE.forEach(v => {
        if(!h[v]) return;
        const lista = [];
        usati.forEach(x => { const val = (mh[v + '_' + x.id] || [])[k]; if(val != null) lista.push({v: val, w: x.p}); });
        if(!lista.length) return;
        if(v === 'weather_code'){ const r = voto(lista); h[v][j] = r.codice; }
        else h[v][j] = mediana(lista);
      });
      const val = v => usati.map(x => (mh[v + '_' + x.id] || [])[k]);
      h.peggio_raffiche[j] = secondoPiuAlto(val('wind_gusts_10m'));
      h.peggio_pioggia[j] = secondoPiuAlto(val('precipitation'));
      h.temporali[j] = val('weather_code').filter(c => c >= 95).length;
    });
    /* giorni: voto e mediane, con l'elenco di cosa dice ogni modello */
    if(md){
      const pg = {}; md.time.forEach((t, k) => { pg[t] = k; });
      d.accordo = [];
      d.time.forEach((t, j) => {
        const k = pg[t]; if(k == null) return;
        const lista = [], dettaglio = [];
        usati.forEach(x => {
          const c = md['weather_code_' + x.id][k]; if(c == null) return;
          lista.push({v: c, w: x.p});
          dettaglio.push({n: x.n, ia: !!x.ia, c, max: md['temperature_2m_max_' + x.id][k], min: md['temperature_2m_min_' + x.id][k]});
        });
        if(lista.length < 2) return;
        const r = voto(lista);
        d.weather_code[j] = r.codice;
        ['temperature_2m_max', 'temperature_2m_min', 'precipitation_sum'].forEach(v => {
          const l = []; usati.forEach(x => { const val = md[v + '_' + x.id][k]; if(val != null) l.push({v: val, w: x.p}); });
          const med = mediana(l); if(med != null) d[v][j] = med;
        });
        d.accordo[j] = {a: r.accordo, si: r.si, su: r.su, modelli: dettaglio};
      });
    }
    /* scenari: probabilità di pioggia reale */
    let nScenari = 0;
    if(e && e.hourly){
      const eh = e.hourly, chiavi = Object.keys(eh).filter(c => c.startsWith('precipitation'));
      nScenari = chiavi.length;
      const pe = {}; eh.time.forEach((t, k) => { pe[t] = k; });
      const giorni = {};
      h.time.forEach((t, j) => {
        const k = pe[t]; if(k == null) return;
        let si = 0, n = 0;
        chiavi.forEach(c => { const v = eh[c][k]; if(v == null) return; n++; if(v >= .1) si++; });
        if(n) h.precipitation_probability[j] = Math.round(si / n * 100);
      });
      chiavi.forEach(c => eh.time.forEach((t, k) => {
        const g = t.slice(0, 10), v = eh[c][k]; if(v == null) return;
        ((giorni[g] = giorni[g] || {})[c] = (giorni[g][c] || 0) + v);
      }));
      d.time.forEach((g, j) => {
        const s = giorni[g]; if(!s) return;
        const vals = Object.values(s); d.precipitation_probability_max[j] = Math.round(vals.filter(v => v >= .5).length / vals.length * 100);
      });
    }
    /* il cielo di adesso segue il consenso dell'ora corrente */
    const io = h.time.findIndex(t => t.slice(0, 13) >= base.current.time.slice(0, 13));
    if(io >= 0 && h.weather_code[io] != null) base.current.weather_code = h.weather_code[io];
    base.fonte = `Consenso di ${usati.length} modelli` + (nScenari ? ` e ${nScenari} scenari` : '');
    base.consenso = true;
    return base;
  }

  return {url, urlScenari, applica};
})();
