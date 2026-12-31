/* ---------- app: configurazione, schermata principale, città, stile, aggiornamenti ---------- */
'use strict';
const SETTIMANA = [{id: 'colonne', n: 'In colonne'}, {id: 'lista', n: 'In lista, con le ore'}];
const FONTI = [{id: 'consenso', n: 'Consenso di 7 modelli'}, {id: 'italia', n: 'Modello italiano ICON-2I'}, {id: 'auto', n: 'Automatica'}];
const STILI = [{id: 'animato', n: 'Cielo animato (tema scuro)'}, {id: 'dettagli', n: 'Più dettagli'}, {id: 'grande', n: 'Caratteri grandi'}, {id: 'iconeanim', n: 'Icone animate'}];
const TEMI = [{id: 'sistema', n: 'Come il telefono'}, {id: 'chiaro', n: 'Chiaro scandinavo'}, {id: 'scuro', n: 'Scuro cinematografico'}];
const UNITA_T = [{id: 'C', n: '°C'}, {id: 'F', n: '°F'}];
const UNITA_V = [{id: 'kmh', n: 'km/h'}, {id: 'ms', n: 'm/s'}, {id: 'mph', n: 'mph'}];
const CFG_BASE = () => ({v: 6, modello: 'consenso', lista: false, tema: 'sistema', unita: {t: 'C', v: 'kmh'}, stili: ['animato', 'iconeanim'],
  schede: ORDINE_BASE.map(id => ({id, on: ACCESE_BASE.includes(id)})), gps: false});

let cfg = Store.get('cfg', null) || CFG_BASE();
let citta = Store.get('citta', []);
let gpsPos = Store.get('gps', null);   // ultima posizione nota {lat, lon, nome}
let pagCorr = 0;
const pagIniziale = () => { const id = Store.get('pagina-id', null), k = pagine().findIndex(p => p.id === id); return k < 0 ? 0 : k; };

/* versione 0.2: grafica nuova, accendo le schede nuove una volta sola */
if(!cfg.v){
  const prima = cfg.schede.filter(s => s.on).map(s => s.id);
  cfg.schede = ORDINE_BASE.map(id => ({id, on: ACCESE_BASE.includes(id) || prima.includes(id)}));
  if(!cfg.stili.includes('colori')) cfg.stili.push('colori');
  cfg.v = 2; Store.set('cfg', cfg);
}
/* versione 0.3: due temi, unità, ore a schedine */
if(cfg.v < 3){
  if(!cfg.schede.some(s => s.id === 'oreschede')){
    const k = cfg.schede.findIndex(s => s.id === 'orario');
    cfg.schede.splice(k < 0 ? cfg.schede.length : k, 0, {id: 'oreschede', on: true});
  }
  cfg.tema = cfg.stili.includes('scuro') ? 'scuro' : 'sistema';
  cfg.unita = {t: 'C', v: 'kmh'};
  cfg.stili = cfg.stili.filter(x => STILI.some(s => s.id === x));
  if(!cfg.stili.includes('iconeanim')) cfg.stili.push('iconeanim');   // 0.7.3: icone animate accese di partenza
  cfg.v = 3; Store.set('cfg', cfg);
}
/* versione 0.4: valori rapidi e Domani accanto alle schede che li completano */
if(cfg.v < 4){
  const metti = (id, dopo) => { if(cfg.schede.some(s => s.id === id)) return; const k = cfg.schede.findIndex(s => s.id === dopo); cfg.schede.splice(k + 1, 0, {id, on: true}); };
  metti('rapidi', 'attuale'); metti('domani', 'oreschede');
  ['orario', 'umidita', 'pressione'].forEach(id => { const x = cfg.schede.find(s => s.id === id); if(x) x.on = false; });
  cfg.v = 4; Store.set('cfg', cfg);
}
/* versione 0.5: modello italiano e lista della settimana */
if(cfg.v < 5){ cfg.modello = 'italia'; cfg.lista = false; cfg.v = 5; Store.set('cfg', cfg); Object.keys(localStorage).filter(k => k.startsWith('meteo-dati-')).forEach(k => localStorage.removeItem(k)); }
/* versione 0.6: consenso tra modelli e scheda "Voto dei modelli" */
if(cfg.v < 6){
  cfg.modello = 'consenso';
  if(!cfg.schede.some(s => s.id === 'modelli')){ const k = cfg.schede.findIndex(s => s.id === 'giorni'); cfg.schede.splice(k + 1, 0, {id: 'modelli', on: true}); }
  cfg.v = 6; Store.set('cfg', cfg);
  Object.keys(localStorage).filter(k => k.startsWith('meteo-dati-')).forEach(k => localStorage.removeItem(k));
}
/* le schede nuove aggiunte in versioni future entrano in fondo, spente */
ORDINE_BASE.forEach(id => { if(!cfg.schede.some(s => s.id === id)) cfg.schede.push({id, on: false}); });
cfg.schede = cfg.schede.filter(s => SCHEDE[s.id]);

const salvaCfg = () => Store.set('cfg', cfg);
const salvaCitta = () => Store.set('citta', citta);
const ha = s => cfg.stili.includes(s);
const conAria = () => cfg.schede.some(s => s.on && SCHEDE[s.id].aria);
const pagine = () => (cfg.gps ? [{id: 'gps', gps: true, nome: (gpsPos && gpsPos.nome) || 'Posizione attuale', lat: gpsPos && gpsPos.lat, lon: gpsPos && gpsPos.lon}] : []).concat(citta);

/* ---------- stile ---------- */
/* tema: chiaro, scuro o come il telefono */
let sistemaScuro = matchMedia('(prefers-color-scheme: dark)').matches;
const scuro = () => cfg.tema === 'scuro' || (cfg.tema === 'sistema' && sistemaScuro);
function leggiTemaSistema(){
  if(!NAT || !NAT.temaSistema) return;
  NAT.temaSistema().then(r => { if(r.scuro !== sistemaScuro){ sistemaScuro = r.scuro; applicaStile(); } }).catch(() => {});
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => { sistemaScuro = e.matches; applicaStile(); });
function barre(){
  if(!NAT || !NAT.barre) return;
  const s = scuro();
  NAT.barre({alto: s ? (Nav.stack.length ? '#0F1115' : Cielo.alto()) : '#F8F9FA', basso: s ? '#0F1115' : '#F8F9FA', chiaro: !s}).catch(() => {});
}
function applicaStile(){
  const s = scuro();
  document.documentElement.dataset.theme = s ? 'dark' : 'light';
  document.documentElement.classList.toggle('grande', ha('grande'));
  document.documentElement.classList.toggle('icone-ferme', !ha('iconeanim'));
  UNITA.t = cfg.unita.t; UNITA.v = cfg.unita.v;
  Cielo.attivo(s);
  Cielo.anima(ha('animato'));
  barre();
}
function scelta(box, voci, valore, cambia){
  box.innerHTML = voci.map(v => `<button class="chip${v.id === valore ? ' on' : ''}" data-id="${v.id}">${esc(v.n)}</button>`).join('');
  box.onclick = e => {
    const b = e.target.closest('.chip'); if(!b) return;
    $$('.chip', box).forEach(x => x.classList.toggle('on', x === b)); cambia(b.dataset.id);
  };
}
function chips(box, voci, scelte, cambia){
  box.innerHTML = voci.map(v => `<button class="chip${scelte.includes(v.id) ? ' on' : ''}" data-id="${v.id}">${esc(v.n)}</button>`).join('');
  box.onclick = e => {
    const b = e.target.closest('.chip'); if(!b) return;
    b.classList.toggle('on'); cambia(b.dataset.id, b.classList.contains('on'));
  };
}

/* ---------- schermata principale ---------- */
const testata = p => `<div class="testata"><button class="tb" data-azione="imp" aria-label="Impostazioni">${ui('menu')}</button>
  <button class="pill" data-azione="citta">${ui('pin')}<span>${esc(p.nome)}</span>${ui('giu')}</button>
  <button class="tb" data-azione="agg" aria-label="Aggiorna">${ui('aggiorna')}</button></div>`;
const verHtml = () => `<button class="ver${UPD.v ? ' nuova' : ''}" data-azione="ver">${NOME_APP} v${APP_VERSION}${UPD.v ? ' · aggiorna' : ''}</button>`;
function disegnaPagina(p){
  const el = $(`.pagina[data-id="${p.id}"]`); if(!el) return;
  const corpo = disegnaCorpo(p, el);
  el.innerHTML = testata(p) + corpo;
  if(pagine()[pagCorr] && pagine()[pagCorr].id === p.id) cielo();
}
function disegnaCorpo(p, el){
  const d = Meteo.cache(p.id);
  if(!d || !d.fc){
    return guasti[p.id]
      ? `<div class="errore"><svg viewBox="0 0 24 24"><path d="M7 18h10a4 4 0 0 0 .6-7.96A6 6 0 0 0 6.5 10.7 3.7 3.7 0 0 0 7 18z"/><path d="M4 4l16 16"/></svg>
         <b>Previsioni non disponibili</b><p>${esc(guasti[p.id])}</p><button data-riprova>Riprova</button></div>`
      : '<div class="griglia"><div class="sagoma largo" style="height:230px"></div><div class="sagoma largo" style="height:84px"></div><div class="sagoma largo" style="height:150px"></div><div class="sagoma" style="height:130px"></div><div class="sagoma" style="height:130px"></div><div class="sagoma largo" style="height:200px"></div></div>';
  }
  const accese = cfg.schede.filter(s => s.on);
  if(!accese.length) return '<p class="vuota">Nessuna scheda accesa: scegline qualcuna in Impostazioni → Schede.</p>';
  const agg = new Date(d.t).toLocaleTimeString('it-IT', {hour: '2-digit', minute: '2-digit'});
  const ctx = {fc: d.fc, aq: d.aq, i: Meteo.oraAttuale(d.fc), det: ha('dettagli'), agg, nome: p.nome, gps: p.gps, lista: cfg.lista};
  const entra = !el.dataset.pronta; el.dataset.pronta = 1;   // animazione d'ingresso solo la prima volta
  let n = 0;
  return '<div class="griglia">' + accese.map(s => {
    let h = '';
    try{ h = SCHEDE[s.id].disegna(ctx); }catch(e){ console.warn('Scheda', s.id, e); h = '<div class="card"><p class="vuota">Questa scheda non è disponibile con i dati di ora.</p></div>'; }
    if(!h) return '';
    const largo = /^<div class="[^"]*\blargo\b/.test(h);
    return `<div class="mod${largo ? ' largo' : ''}${entra ? ' entra' : ''}" data-scheda="${s.id}"${entra ? ` style="animation-delay:${(n++ * .06).toFixed(2)}s"` : ''}>${h}</div>`;
  }).join('') + `<p class="fonte">${ui('scintilla')}Dati aggiornati alle ${agg} · ${esc(d.fc.fonte || 'Open-Meteo')}<br>${verHtml()}</p></div>`;
}

function disegnaHome(){
  const ps = pagine();
  $('#punti').innerHTML = ps.length > 1 ? ps.map((p, k) => `<button data-k="${k}"${k === pagCorr ? ' class="on"' : ''} aria-label="${esc(p.nome)}"></button>`).join('') : '';
  $('#pagine').innerHTML = ps.length ? ps.map(p => `<section class="pagina" data-id="${esc(p.id)}"></section>`).join('')
    : '<section class="pagina"><p class="vuota">Nessuna città. Aggiungine una dalle impostazioni.</p></section>';
  ps.forEach(disegnaPagina);
  if(pagCorr >= ps.length) pagCorr = 0;
  $('#pagine').scrollLeft = pagCorr * $('#pagine').clientWidth;
  cielo();
}

/* colore e animazione dello sfondo secondo il tempo della città visibile */
function cielo(){
  const p = pagine()[pagCorr], d = p && Meteo.cache(p.id);
  if(!d || !d.fc) return;
  const fc = d.fc, now = minuti(fc.current.time), a = minuti(fc.daily.sunrise[0]), b = minuti(fc.daily.sunset[0]);
  const fase = now < a - 40 || now > b + 35 ? 'notte' : now < a + 45 ? 'alba' : now > b - 50 ? 'tramonto' : 'giorno';
  Cielo.imposta(wmo(fc.current.weather_code)[1], fase);
  barre();
}

$('#pagine').addEventListener('scroll', () => {
  const w = $('#pagine').clientWidth; if(!w) return;
  const k = Math.round($('#pagine').scrollLeft / w);
  if(k !== pagCorr){
    pagCorr = k;
    if(pagine()[k]) Store.set('pagina-id', pagine()[k].id);
    $$('#punti button').forEach(b => b.classList.toggle('on', +b.dataset.k === k));
    cielo();
  }
}, {passive: true});
/* la voce accesa in basso segue la parte di pagina che si sta guardando */
function segnaSezione(){
  const pag = $$('.pagina')[pagCorr], g = pag && $('#settimana', pag); if(!pag) return;
  const r = g && g.getBoundingClientRect(), su = pag.getBoundingClientRect().top;
  const sett = !!r && r.top - su < 120 && r.bottom - su > 120;
  $$('#tabbar button').forEach(b => b.classList.toggle('on', b.dataset.azione === (sett ? 'settimana' : 'oggi')));
}
$('#pagine').addEventListener('scroll', segnaSezione, {passive: true, capture: true});
$('#punti').addEventListener('click', e => {
  const b = e.target.closest('button'); if(!b) return;
  $('#pagine').scrollTo({left: +b.dataset.k * $('#pagine').clientWidth, behavior: 'smooth'});
});

/* scarica i dati delle città (solo quelli vecchi, o tutti se forza) */
let inCorso = false;
const guasti = {};   // città che non si sono potute scaricare e non hanno dati salvati
async function aggiorna(forza){
  if(inCorso) return; inCorso = true;
  document.body.classList.add('carica');
  const aria = conAria(), errori = [];
  if(cfg.gps){
    try{
      const pos = await Meteo.posizione();
      const lontano = !gpsPos || Math.abs(pos.lat - gpsPos.lat) + Math.abs(pos.lon - gpsPos.lon) > 0.01;
      const nome = lontano ? await Meteo.nomeLuogo(pos.lat, pos.lon) : gpsPos.nome;
      gpsPos = {lat: pos.lat, lon: pos.lon, nome: nome || 'Posizione attuale'};
      Store.set('gps', gpsPos);
      if(lontano){ Store.del('dati-gps'); forza = true; disegnaHome(); }
      else{ const t = $('.pagina[data-id="gps"] .pill span'); if(t) t.textContent = gpsPos.nome; }
    }catch(e){
      errori.push(e.message === 'permesso' ? 'Posizione non consentita' : 'Posizione non disponibile');
      if(!gpsPos){ errori_gps(e); }
    }
  }
  await Promise.all(pagine().map(async p => {
    if(p.lat == null) return;
    const vecchi = Meteo.cache(p.id);
    if(!forza && !Meteo.vecchio(vecchi) && (!aria || vecchi.aq)) return;
    try{ Meteo.salva(p.id, await Meteo.scarica(p.lat, p.lon, aria, cfg.modello)); delete guasti[p.id]; disegnaPagina(p); }
    catch(e){ errori.push(p.nome); if(!Meteo.cache(p.id)){ guasti[p.id] = 'Controlla la connessione e riprova.'; disegnaPagina(p); } }
  }));
  document.body.classList.remove('carica');
  inCorso = false;
  sincronizzaWidget();
  if(errori.length) toast('Non aggiornato: ' + errori.join(', ') + '. Riprovo più tardi.');
  else if(forza) toast('Previsioni aggiornate');
}

function errori_gps(e){
  guasti.gps = e.message === 'permesso' ? 'Serve il permesso di posizione: puoi darlo dalle impostazioni di Android, oppure spegni la posizione in Città.' : 'Posizione non disponibile: controlla che il GPS sia acceso.';
  const p = pagine().find(x => x.gps); if(p) disegnaPagina(p);
}
$('#pagine').addEventListener('click', e => { if(e.target.closest('[data-riprova]')){ Object.keys(guasti).forEach(k => delete guasti[k]); pagine().forEach(disegnaPagina); aggiorna(true); } });
setInterval(() => $$('.orologio').forEach(o => { o.textContent = oraLocale(+o.dataset.off); }), 20000);

/* ---------- ricerca città (usata in configurazione e in Città) ---------- */
function ricerca(input, lista, scegli){
  let t, n = 0;
  input.addEventListener('input', () => {
    clearTimeout(t);
    const q = input.value.trim();
    if(q.length < 2){ lista.innerHTML = ''; return; }
    t = setTimeout(async () => {
      const mio = ++n;
      lista.innerHTML = '<li><span class="n hint">Cerco…</span></li>';
      try{
        const r = await Meteo.cerca(q);
        if(mio !== n) return;
        lista.innerHTML = r.length ? r.map((c, k) => `<li class="ris" data-k="${k}"><span class="n">${esc(c.nome)}<small>${esc(c.zona)}</small></span><span class="mini">${ui('piu')}</span></li>`).join('')
          : '<li><span class="n hint">Nessun risultato</span></li>';
        lista.onclick = e => {
          const li = e.target.closest('li.ris'); if(!li) return;
          scegli(r[+li.dataset.k]); input.value = ''; lista.innerHTML = '';
        };
      }catch(e){ if(mio === n) lista.innerHTML = '<li><span class="n hint">Ricerca non riuscita: controlla la connessione</span></li>'; }
    }, 350);
  });
}

function listaCitta(ul, elenco, cambia){
  ul.innerHTML = elenco.map((c, k) => `<li><span class="n">${esc(c.nome)}<small>${esc(c.zona || '')}</small></span>
    <button class="mini" data-a="su" data-k="${k}" aria-label="Sposta su"${k ? '' : ' disabled'}>${ui('su')}</button>
    <button class="mini" data-a="giu" data-k="${k}" aria-label="Sposta giù"${k < elenco.length - 1 ? '' : ' disabled'}>${ui('giu')}</button>
    <button class="mini" data-a="via" data-k="${k}" aria-label="Elimina">${ui('via')}</button></li>`).join('');
  ul.onclick = e => {
    const b = e.target.closest('button.mini'); if(!b) return;
    const k = +b.dataset.k;
    if(b.dataset.a === 'via'){ Store.del('dati-' + elenco[k].id); elenco.splice(k, 1); }
    else{ const j = b.dataset.a === 'su' ? k - 1 : k + 1; [elenco[k], elenco[j]] = [elenco[j], elenco[k]]; }
    listaCitta(ul, elenco, cambia); cambia();
  };
}
const aggiungi = (elenco, c) => { if(!elenco.some(x => x.id === c.id)) elenco.push(c); else toast(c.nome + ' è già nell\'elenco'); };

/* chiede la posizione quando si attiva il GPS, per dare subito un riscontro */
async function provaGps(){
  try{ await Meteo.posizione(); return true; }
  catch(e){ toast(e.message === 'permesso' ? 'Per usare la posizione serve il permesso: puoi darlo dalle impostazioni di Android' : 'Posizione non disponibile: controlla che il GPS sia acceso'); return false; }
}

/* ---------- configurazione iniziale ---------- */
let bozza = null;
function apriSetup(primaVolta){
  bozza = {tema: cfg.tema, stili: cfg.stili.slice(), schede: cfg.schede.map(s => ({...s})), gps: cfg.gps, citta: citta.slice()};
  scelta($('#setup-tema'), TEMI, bozza.tema, id => { bozza.tema = id; cfg.tema = id; applicaStile(); });
  chips($('#setup-stili'), STILI, bozza.stili, (id, on) => { bozza.stili = on ? bozza.stili.concat(id) : bozza.stili.filter(x => x !== id); });
  chips($('#setup-schede'), ORDINE_BASE.map(id => ({id, n: SCHEDE[id].nome})), bozza.schede.filter(s => s.on).map(s => s.id),
    (id, on) => { bozza.schede.find(s => s.id === id).on = on; });
  const gpsTesto = () => { $('#setup-gps').textContent = bozza.gps ? 'Posizione attuale: sì' : 'Usa anche la mia posizione'; $('#setup-gps').classList.toggle('primario', bozza.gps); };
  gpsTesto();
  $('#setup-gps').onclick = async () => { if(!bozza.gps && !(await provaGps())) return; bozza.gps = !bozza.gps; gpsTesto(); };
  const disegna = () => listaCitta($('#setup-citta'), bozza.citta, () => {});
  disegna();
  $('#setup-err').textContent = '';
  $('#s-setup .indietro').hidden = primaVolta;
  if(primaVolta) $('#s-setup').classList.add('on'); else Nav.open('s-setup');
  bozza.disegna = disegna;
}
ricerca($('#setup-q'), $('#setup-ris'), c => { aggiungi(bozza.citta, c); bozza.disegna(); });
$('#setup-ok').onclick = () => {
  if(!bozza.gps && !bozza.citta.length){ $('#setup-err').textContent = 'Aggiungi almeno una città o usa la tua posizione.'; return; }
  if(!bozza.schede.some(s => s.on)){ $('#setup-err').textContent = 'Scegli almeno una cosa da mostrare.'; return; }
  cfg = {...cfg, tema: bozza.tema, stili: bozza.stili, schede: bozza.schede, gps: bozza.gps};
  citta = bozza.citta;
  salvaCfg(); salvaCitta(); Store.set('pronto', true);
  applicaStile();
  pagCorr = 0;
  if(Nav.top() === 's-setup') Nav.back(); else $('#s-setup').classList.remove('on');
  disegnaHome(); aggiorna(false);
};

/* ---------- impostazioni ---------- */
$$('[data-apri]').forEach(b => b.onclick = () => Nav.open(b.dataset.apri));
$('#b-rifai').onclick = () => apriSetup(false);
$$('.indietro').forEach(b => b.onclick = () => Nav.back());

Nav.onOpen['s-citta'] = () => {
  $('#gps-on').checked = cfg.gps;
  listaCitta($('#citta-lista'), citta, () => { salvaCitta(); disegnaHome(); });
};
Nav.onClose['s-citta'] = () => aggiorna(false);
ricerca($('#citta-q'), $('#citta-ris'), c => {
  aggiungi(citta, c); salvaCitta();
  listaCitta($('#citta-lista'), citta, () => { salvaCitta(); disegnaHome(); });
  disegnaHome();
});
$('#gps-on').onchange = async e => {
  if(e.target.checked && !(await provaGps())){ e.target.checked = false; return; }
  cfg.gps = e.target.checked; salvaCfg(); pagCorr = 0; disegnaHome();
};

Nav.onOpen['s-schede'] = function disegna(){
  const l = cfg.schede;
  $('#schede-lista').innerHTML = l.map((s, k) => `<li><span class="n">${esc(SCHEDE[s.id].nome)}<small>${esc(SCHEDE[s.id].desc)}</small></span>
    <button class="mini" data-a="su" data-k="${k}" aria-label="Sposta su"${k ? '' : ' disabled'}>${ui('su')}</button>
    <button class="mini" data-a="giu" data-k="${k}" aria-label="Sposta giù"${k < l.length - 1 ? '' : ' disabled'}>${ui('giu')}</button>
    <input type="checkbox" data-k="${k}" aria-label="Mostra"${s.on ? ' checked' : ''}></li>`).join('');
  $('#schede-lista').onclick = e => {
    const b = e.target.closest('button.mini'); if(!b) return;
    const k = +b.dataset.k, j = b.dataset.a === 'su' ? k - 1 : k + 1;
    [l[k], l[j]] = [l[j], l[k]]; salvaCfg(); disegna(); pagine().forEach(disegnaPagina);
  };
  $('#schede-lista').onchange = e => {
    l[+e.target.dataset.k].on = e.target.checked; salvaCfg(); pagine().forEach(disegnaPagina);
  };
};
Nav.onClose['s-schede'] = () => aggiorna(false);   // se è stata accesa una scheda dell'aria, scarica i dati mancanti

Nav.onOpen['s-stile'] = () => {
  const cambia = () => { salvaCfg(); applicaStile(); pagine().forEach(disegnaPagina); };
  scelta($('#stile-tema'), TEMI, cfg.tema, id => { cfg.tema = id; cambia(); });
  chips($('#stile-chips'), STILI, cfg.stili, (id, on) => { cfg.stili = on ? cfg.stili.concat(id) : cfg.stili.filter(x => x !== id); cambia(); });
  scelta($('#stile-sett'), SETTIMANA, cfg.lista ? 'lista' : 'colonne', id => { cfg.lista = id === 'lista'; cambia(); });
  scelta($('#stile-fonte'), FONTI, cfg.modello, id => { cfg.modello = id; salvaCfg(); aggiorna(true); });
  scelta($('#stile-ut'), UNITA_T, cfg.unita.t, id => { cfg.unita.t = id; cambia(); });
  scelta($('#stile-uv'), UNITA_V, cfg.unita.v, id => { cfg.unita.v = id; cambia(); });
};

/* pulsanti della schermata principale e barra in basso */
$('#home').addEventListener('click', e => {
  if(Trascina.appena()) return;
  const g = e.target.closest('[data-giorno]');
  if(g){ apriGiorno(g); return; }
  const b = e.target.closest('[data-azione]'); if(!b) return;
  const pag = $$('.pagina')[pagCorr];
  switch(b.dataset.azione){
    case 'imp': Nav.open('s-imp'); break;
    case 'citta': Nav.open('s-citta'); break;
    case 'agg': aggiorna(true); break;
    case 'ver': UPD.v ? apriAggiornamento() : verifica(true); break;
    case 'oggi': if(pag) pag.scrollTo({top: 0, behavior: 'smooth'}); break;
    case 'settimana': { const g = pag && $('#settimana', pag); if(g) pag.scrollTo({top: g.offsetTop - 70, behavior: 'smooth'}); else toast('Accendi la scheda Prossimi giorni in Schede'); break; }
  }
});
$('#b-aggiorna').onclick = () => { Nav.back(); aggiorna(true); };

/* ---------- prossimi giorni: tocca un giorno per la finestra ora per ora ---------- */
const OreGiorno = {pag: null, k: 0};
function apriGiorno(el){
  const pag = el.closest('.pagina'); if(!pag || !Meteo.cache(pag.dataset.id)) return;
  OreGiorno.pag = pag.dataset.id; OreGiorno.k = +el.dataset.giorno;
  disegnaOre(); Nav.open('s-ore');
}
function disegnaOre(){
  const d = Meteo.cache(OreGiorno.pag); if(!d) return;
  const fc = d.fc, n = fc.daily.time.length, min = fc.passato ? -2 : 0;
  const k = OreGiorno.k = Math.max(min, Math.min(n - 1, OreGiorno.k));
  /* i giorni passati hanno i loro dati: li presento come un piccolo elenco a sé */
  const v = k < 0 ? {hourly: fc.passato.hourly, daily: fc.passato.daily, current: fc.current} : fc, kk = k < 0 ? k + 2 : k;
  const g = v.daily.time[kk];
  const [y, m, gg] = g.split('-').map(Number), data = new Date(y, m - 1, gg);
  const lungo = data.toLocaleDateString('it-IT', {weekday: 'long', day: 'numeric', month: 'long'});
  $('#ore-tit').textContent = k === 0 ? 'Oggi' : k === 1 ? 'Domani' : k === -1 ? 'Ieri' : k === -2 ? "L'altro ieri" : lungo.charAt(0).toUpperCase() + lungo.slice(1);
  const c = pagine().find(x => x.id === OreGiorno.pag), nome = c ? c.nome : '';
  const corto = k < 2 && k > -3;
  $('#ore-sub').textContent = (corto ? lungo : '') + (corto && nome ? ' · ' : '') + nome;
  $('#ore-sintesi').innerHTML = sintesiGiorno(v, kk);
  const lista = $('#ore-lista'); lista.innerHTML = dettaglioGiorno(v, kk); lista.scrollTop = 0;
  const adesso = $('.adesso', lista); if(adesso) lista.scrollTop = adesso.offsetTop - lista.offsetTop - 8;
  $('#ore-prec').disabled = k <= min; $('#ore-succ').disabled = k === n - 1;
}
$('#ore-chiudi').innerHTML = ui('via'); $('#ore-prec').innerHTML = ui('indietro'); $('#ore-succ').innerHTML = ui('avanti');
$('#ore-chiudi').onclick = () => Nav.back();
$('#ore-prec').onclick = () => { OreGiorno.k--; disegnaOre(); };
$('#ore-succ').onclick = () => { OreGiorno.k++; disegnaOre(); };
$('#s-ore').addEventListener('click', e => { if(e.target.id === 's-ore') Nav.back(); });
/* scorri col dito a destra o sinistra per cambiare giorno */
(() => {
  let x0 = null, y0 = 0;
  const f = $('#s-ore .finestra');
  f.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, {passive: true});
  f.addEventListener('touchend', e => {
    if(x0 == null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
    if(Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5){ const b = dx < 0 ? $('#ore-succ') : $('#ore-prec'); if(!b.disabled) b.click(); }
  });
})();

/* ---------- tieni premuto una scheda per spostarla ---------- */
const Trascina = (() => {
  const zona = $('#pagine');
  let timer = 0, mod = null, x0 = 0, y0 = 0, attivo = false, fine = 0, scorri = 0;
  const pulisci = () => { clearTimeout(timer); timer = 0; };
  zona.addEventListener('touchstart', e => {
    const m = e.target.closest('.mod'); if(!m || e.touches.length > 1) return;
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; mod = m;
    timer = setTimeout(() => {
      attivo = true; mod.classList.add('sollevata'); document.body.classList.add('sposto');
      if(navigator.vibrate) navigator.vibrate(25);
      toast('Trascina per spostare la scheda');
    }, 450);
  }, {passive: true});
  zona.addEventListener('touchmove', e => {
    const t = e.touches[0];
    if(!attivo){ if(timer && Math.hypot(t.clientX - x0, t.clientY - y0) > 8) pulisci(); return; }
    e.preventDefault();
    const pag = mod.closest('.pagina'), r = pag.getBoundingClientRect();
    scorri = t.clientY < r.top + 70 ? -8 : t.clientY > r.bottom - 110 ? 8 : 0;
    if(scorri) pag.scrollTop += scorri;
    mod.style.visibility = 'hidden';
    const sotto = document.elementFromPoint(t.clientX, t.clientY);
    mod.style.visibility = '';
    const altra = sotto && sotto.closest('.mod');
    if(!altra || altra === mod || altra.parentNode !== mod.parentNode) return;
    const b = altra.getBoundingClientRect();
    const dopo = t.clientY > b.top + b.height / 2;
    altra.parentNode.insertBefore(mod, dopo ? altra.nextSibling : altra);
  }, {passive: false});
  const stop = () => {
    pulisci();
    if(!attivo) return;
    attivo = false; fine = Date.now();
    mod.classList.remove('sollevata'); document.body.classList.remove('sposto');
    const nuovo = $$('.mod', mod.parentNode).map(m => m.dataset.scheda), vecchie = cfg.schede;
    let k = 0;
    cfg.schede = vecchie.map(s => { if(!nuovo.includes(s.id)) return s; const id = nuovo[k++]; return vecchie.find(x => x.id === id); });
    salvaCfg();
    pagine().forEach(p => { if(p.id !== mod.closest('.pagina').dataset.id) disegnaPagina(p); });
  };
  zona.addEventListener('touchend', stop);
  zona.addEventListener('touchcancel', stop);
  zona.addEventListener('contextmenu', e => { if(e.target.closest('.mod')) e.preventDefault(); });
  return {appena: () => Date.now() - fine < 400};
})();

/* ---------- versione e aggiornamenti ---------- */
const UPD = {v: null, apk: null, note: ''};
const newer = (a, b) => { a = a.split('.'); b = b.split('.'); for(let i = 0; i < 3; i++){ if((+a[i] || 0) !== (+b[i] || 0)) return (+a[i] || 0) > (+b[i] || 0); } return false; };
function mostraVersione(){
  $$('.ver').forEach(v => { v.outerHTML = verHtml(); });
  $('#imp-ver').textContent = 'Versione ' + APP_VERSION + (UPD.v ? ' · disponibile la ' + UPD.v : '');
  $('#info-ver').textContent = 'v' + APP_VERSION;
}
async function verifica(manuale){
  if(manuale) toast('Verifico gli aggiornamenti…');
  try{
    const r = await fetch('https://api.github.com/repos/' + REPO + '/releases/latest', {cache: 'no-store'});
    if(!r.ok) throw new Error(r.status);
    const j = await r.json(), v = (j.tag_name || '').replace(/^v/, ''), apk = (j.assets || []).find(a => /\.apk$/i.test(a.name));
    if(v && apk && newer(v, APP_VERSION)){
      UPD.v = v; UPD.apk = apk.browser_download_url; UPD.note = (j.body || '').trim().slice(0, 600);
      mostraVersione();
      if(manuale || Store.get('upd-visto') !== v){ Store.set('upd-visto', v); apriAggiornamento(); }
    } else if(manuale) toast('Hai già l\'ultima versione');
  }catch(e){ if(manuale) toast('Verifica non riuscita: controlla la connessione'); }
}
function apriAggiornamento(){
  $('#upd-tit').textContent = 'Nuova versione ' + UPD.v;
  $('#upd-note').textContent = UPD.note || 'È disponibile una versione nuova dell\'app.';
  $('#upd-barra').hidden = true; $('#upd-stato').textContent = '';
  $('#upd-vai').disabled = false; $('#upd-vai').textContent = 'Aggiorna';
  $('#upd-vai').onclick = scaricaAggiornamento;
  Nav.open('s-upd');
}
async function installa(){
  try{ await NAT.installaApk(); }
  catch(e){
    $('#upd-stato').textContent = (e.message || '').includes('permesso')
      ? 'Consenti a questa app di installare aggiornamenti, poi torna qui e tocca Installa.' : 'Installazione non avviata: ' + e.message;
  }
}
async function scaricaAggiornamento(){
  if(!NAT){ location.href = UPD.apk; return; }   // fuori dall'APK (prove nel browser)
  const vai = $('#upd-vai');
  vai.disabled = true; vai.textContent = 'Scarico…';
  $('#upd-barra').hidden = false; $('#upd-pieno').style.width = '0';
  $('#upd-stato').textContent = '';
  const asc = await NAT.addListener('progresso', e => {
    if(e.p >= 0){ $('#upd-pieno').style.width = e.p + '%'; $('#upd-stato').textContent = e.p + '%'; }
  });
  try{
    await NAT.scaricaApk({url: UPD.apk});
    $('#upd-pieno').style.width = '100%'; $('#upd-stato').textContent = 'Scaricato';
    vai.disabled = false; vai.textContent = 'Installa'; vai.onclick = installa;
    installa();
  }catch(e){
    $('#upd-stato').textContent = 'Download non riuscito. Controlla la connessione e riprova.';
    vai.disabled = false; vai.textContent = 'Riprova';
  }finally{ asc.remove(); }
}
$('#upd-dopo').onclick = () => Nav.back();
$('#b-verifica').onclick = () => UPD.v ? apriAggiornamento() : verifica(true);
$('#b-scarica').onclick = () => {
  const url = 'https://github.com/' + REPO + '/releases/latest';
  if(NAT) NAT.apriLink({url}); else window.open(url, '_blank');
};

/* il cielo si ferma quando è coperto da una schermata, per non consumare batteria */
const _apri = Nav.open.bind(Nav);
Nav.open = id => { _apri(id); Cielo.pausa(); barre(); };
window.addEventListener('popstate', () => { if(!Nav.stack.length){ Cielo.riprendi(); barre(); } });

/* ---------- tasto indietro del telefono ---------- */
if(CAP.App) CAP.App.addListener('backButton', () => { if(Nav.stack.length) history.back(); else CAP.App.exitApp(); });

/* ---------- widget: l'app passa l'elenco delle città e riceve il tocco sul widget ---------- */
function sincronizzaWidget(){
  if(!NAT || !NAT.salvaCitta) return;
  const l = pagine().filter(p => p.lat != null).map(p => ({id: p.id, nome: p.nome, lat: p.lat, lon: p.lon}));
  NAT.salvaCitta({citta: JSON.stringify(l), modello: cfg.modello}).then(() => NAT.aggiornaWidget()).catch(() => {});
}
function vaiA(k){
  pagCorr = k; const pg = $('#pagine');
  pg.style.scrollBehavior = 'auto'; pg.scrollLeft = k * pg.clientWidth;
  $$('#punti button').forEach(b => b.classList.toggle('on', +b.dataset.k === k));
  if(pagine()[k]) Store.set('pagina-id', pagine()[k].id);
  cielo();
}
function apriDaWidget(){
  if(!NAT || !NAT.apertura) return;
  NAT.apertura().then(r => {
    if(!r || !r.citta) return;
    const k = pagine().findIndex(p => p.id === r.citta);
    if(k >= 0 && k !== pagCorr){ while(Nav.stack.length) Nav.back(); vaiA(k); }
  }).catch(() => {});
}
if(CAP.App) CAP.App.addListener('appStateChange', e => { if(e.isActive) apriDaWidget(); });

/* stato dei widget nelle impostazioni: se Samsung blocca l'app, i widget restano fermi */
function statoWidget(){
  if(!NAT || !NAT.statoWidget) return;
  NAT.statoWidget().then(r => {
    if(!r.ultimo) return;
    const b = $('#b-widget'); b.hidden = false;
    const ore = new Date(r.ultimo).toLocaleTimeString('it-IT', {hour: '2-digit', minute: '2-digit'});
    $('#imp-widget').textContent = r.libero ? `Aggiornati alle ${ore} · aggiornamento automatico attivo`
      : `Aggiornati alle ${ore} · il risparmio batteria li blocca: tocca e scegli Batteria → Senza restrizioni`;
    b.classList.toggle('avviso', !r.libero);
  }).catch(() => {});
}
$('#b-widget').onclick = () => { if(NAT && NAT.apriBatteria) NAT.apriBatteria(); };
Nav.onOpen['s-imp'] = statoWidget;

/* ---------- avvio ---------- */
document.title = NOME_APP;
$$('[data-ui]').forEach(x => { x.innerHTML = ui(x.dataset.ui); });
$$('.indietro').forEach(b => b.innerHTML = ui('indietro'));
mostraVersione();
applicaStile();
leggiTemaSistema();
if(Store.get('pronto', false)){
  pagCorr = pagIniziale();
  const parti = () => { disegnaHome(); aggiorna(false); };
  if(NAT && NAT.apertura) Promise.race([NAT.apertura(), new Promise(r => setTimeout(() => r(null), 400))])
    .then(r => { const k = r && r.citta ? pagine().findIndex(p => p.id === r.citta) : -1; if(k >= 0){ pagCorr = k; Store.set('pagina-id', r.citta); } parti(); })
    .catch(parti);
  else parti();
}
else apriSetup(true);
sincronizzaWidget();
setTimeout(() => verifica(false), 2500);
let ultimoControllo = Date.now();
document.addEventListener('visibilitychange', () => {
  if(document.visibilityState !== 'visible') return;
  leggiTemaSistema();
  if(Store.get('pronto', false)) aggiorna(false);
  if(Date.now() - ultimoControllo > 6 * 3600 * 1000){ ultimoControllo = Date.now(); verifica(false); }
});
window.addEventListener('resize', () => { $('#pagine').scrollLeft = pagCorr * $('#pagine').clientWidth; });
