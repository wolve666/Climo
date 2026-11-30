/* ---------- app: configurazione, schermata principale, città, stile, aggiornamenti ---------- */
'use strict';
const STILI = [
  {id: 'scuro', n: 'Tema scuro'}, {id: 'colori', n: 'Colori del tempo'}, {id: 'animato', n: 'Sfondo animato'},
  {id: 'grande', n: 'Caratteri grandi'}, {id: 'dettagli', n: 'Più dettagli'}
];
const CFG_BASE = () => ({stili: ['colori', 'animato'], schede: ORDINE_BASE.map(id => ({id, on: ACCESE_BASE.includes(id)})), gps: false});

let cfg = Store.get('cfg', null) || CFG_BASE();
let citta = Store.get('citta', []);
let gpsPos = Store.get('gps', null);   // ultima posizione nota {lat, lon, nome}
let pagCorr = 0;

/* le schede nuove aggiunte in versioni future entrano in fondo, spente */
ORDINE_BASE.forEach(id => { if(!cfg.schede.some(s => s.id === id)) cfg.schede.push({id, on: false}); });
cfg.schede = cfg.schede.filter(s => SCHEDE[s.id]);

const salvaCfg = () => Store.set('cfg', cfg);
const salvaCitta = () => Store.set('citta', citta);
const ha = s => cfg.stili.includes(s);
const conAria = () => cfg.schede.some(s => s.on && SCHEDE[s.id].aria);
const pagine = () => (cfg.gps ? [{id: 'gps', gps: true, nome: (gpsPos && gpsPos.nome) || 'Posizione attuale', lat: gpsPos && gpsPos.lat, lon: gpsPos && gpsPos.lon}] : []).concat(citta);

/* ---------- stile ---------- */
function applicaStile(){
  document.documentElement.dataset.theme = ha('scuro') ? 'dark' : 'light';
  document.documentElement.classList.toggle('grande', ha('grande'));
  document.body.classList.toggle('colori', ha('colori'));
  document.body.classList.toggle('animato', ha('animato'));
  $('meta[name=theme-color]').content = ha('scuro') ? '#0E151E' : '#EEF3F8';
}
function chips(box, voci, scelte, cambia){
  box.innerHTML = voci.map(v => `<button class="chip${scelte.includes(v.id) ? ' on' : ''}" data-id="${v.id}">${esc(v.n)}</button>`).join('');
  box.onclick = e => {
    const b = e.target.closest('.chip'); if(!b) return;
    b.classList.toggle('on'); cambia(b.dataset.id, b.classList.contains('on'));
  };
}

/* ---------- schermata principale ---------- */
function disegnaPagina(p){
  const el = $(`.pagina[data-id="${p.id}"]`); if(!el) return;
  const d = Meteo.cache(p.id);
  if(!d || !d.fc){ el.innerHTML = `<p class="vuota">${p.gps && !p.lat ? 'Cerco la tua posizione…' : 'Carico le previsioni…'}</p>`; return; }
  const accese = cfg.schede.filter(s => s.on);
  if(!accese.length){ el.innerHTML = '<p class="vuota">Nessuna scheda accesa. Toccando la matita scegli cosa mostrare.</p>'; return; }
  const ctx = {fc: d.fc, aq: d.aq, i: Meteo.oraAttuale(d.fc), det: ha('dettagli'),
               agg: new Date(d.t).toLocaleTimeString('it-IT', {hour: '2-digit', minute: '2-digit'})};
  el.innerHTML = accese.map(s => {
    try{ return SCHEDE[s.id].disegna(ctx); }catch(e){ return ''; }
  }).join('') + '<p class="fonte">Dati: Open-Meteo.com</p>';
  if(pagine()[pagCorr] && pagine()[pagCorr].id === p.id) cielo();
}

function disegnaHome(){
  const ps = pagine();
  $('#punti').innerHTML = ps.map((p, k) => `<button data-k="${k}"${k === pagCorr ? ' class="on"' : ''}>${p.gps ? ui('gps') : ''}${esc(p.nome)}</button>`).join('');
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
  const b = document.body;
  b.className = b.className.replace(/\bm-\w+|\bnotte\b/g, '').trim();
  if(d && d.fc){ b.classList.add('m-' + wmo(d.fc.current.weather_code)[1]); if(!d.fc.current.is_day) b.classList.add('notte'); }
}

$('#pagine').addEventListener('scroll', () => {
  const w = $('#pagine').clientWidth; if(!w) return;
  const k = Math.round($('#pagine').scrollLeft / w);
  if(k !== pagCorr){
    pagCorr = k;
    $$('#punti button').forEach(b => b.classList.toggle('on', +b.dataset.k === k));
    const att = $(`#punti button[data-k="${k}"]`); if(att) att.scrollIntoView({inline: 'nearest', block: 'nearest'});
    cielo();
  }
}, {passive: true});
$('#punti').addEventListener('click', e => {
  const b = e.target.closest('button'); if(!b) return;
  $('#pagine').scrollTo({left: +b.dataset.k * $('#pagine').clientWidth, behavior: 'smooth'});
});

/* scarica i dati delle città (solo quelli vecchi, o tutti se forza) */
let inCorso = false;
async function aggiorna(forza){
  if(inCorso) return; inCorso = true;
  $('#b-agg').classList.add('gira');
  const aria = conAria(), errori = [];
  if(cfg.gps){
    try{
      const pos = await Meteo.posizione();
      const lontano = !gpsPos || Math.abs(pos.lat - gpsPos.lat) + Math.abs(pos.lon - gpsPos.lon) > 0.01;
      const nome = lontano ? await Meteo.nomeLuogo(pos.lat, pos.lon) : gpsPos.nome;
      gpsPos = {lat: pos.lat, lon: pos.lon, nome: nome || 'Posizione attuale'};
      Store.set('gps', gpsPos);
      if(lontano){ Store.del('dati-gps'); forza = true; disegnaHome(); }
      else{ const b0 = $('#punti button[data-k="0"]'); if(b0 && b0.lastChild) b0.lastChild.textContent = gpsPos.nome; }
    }catch(e){
      errori.push(e.message === 'permesso' ? 'Posizione non consentita' : 'Posizione non disponibile');
    }
  }
  await Promise.all(pagine().map(async p => {
    if(p.lat == null) return;
    const vecchi = Meteo.cache(p.id);
    if(!forza && !Meteo.vecchio(vecchi) && (!aria || vecchi.aq)) return;
    try{ Meteo.salva(p.id, await Meteo.scarica(p.lat, p.lon, aria)); disegnaPagina(p); }
    catch(e){ errori.push(p.nome); }
  }));
  $('#b-agg').classList.remove('gira');
  inCorso = false;
  if(errori.length) toast('Non aggiornato: ' + errori.join(', ') + '. Riprovo più tardi.');
  else if(forza) toast('Previsioni aggiornate');
}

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
  bozza = {stili: cfg.stili.slice(), schede: cfg.schede.map(s => ({...s})), gps: cfg.gps, citta: citta.slice()};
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
  cfg = {stili: bozza.stili, schede: bozza.schede, gps: bozza.gps};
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

Nav.onOpen['s-stile'] = () => chips($('#stile-chips'), STILI, cfg.stili, (id, on) => {
  cfg.stili = on ? cfg.stili.concat(id) : cfg.stili.filter(x => x !== id);
  salvaCfg(); applicaStile(); pagine().forEach(disegnaPagina);
});

$('#b-agg').onclick = () => aggiorna(true);
$('#b-mod').onclick = () => Nav.open('s-schede');
$('#b-imp').onclick = () => Nav.open('s-imp');

/* ---------- versione e aggiornamenti ---------- */
const UPD = {v: null, apk: null, note: ''};
const newer = (a, b) => { a = a.split('.'); b = b.split('.'); for(let i = 0; i < 3; i++){ if((+a[i] || 0) !== (+b[i] || 0)) return (+a[i] || 0) > (+b[i] || 0); } return false; };
function mostraVersione(){
  const v = $('#ver');
  v.textContent = 'v' + APP_VERSION + (UPD.v ? ' · aggiorna' : '');
  v.classList.toggle('nuova', !!UPD.v);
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
$('#ver').onclick = () => UPD.v ? apriAggiornamento() : verifica(true);
$('#b-verifica').onclick = () => UPD.v ? apriAggiornamento() : verifica(true);
$('#b-scarica').onclick = () => {
  const url = 'https://github.com/' + REPO + '/releases/latest';
  if(NAT) NAT.apriLink({url}); else window.open(url, '_blank');
};

/* ---------- tasto indietro del telefono ---------- */
if(CAP.App) CAP.App.addListener('backButton', () => { if(Nav.stack.length) history.back(); else CAP.App.exitApp(); });

/* ---------- avvio ---------- */
$('#nome-app').textContent = NOME_APP;
document.title = NOME_APP;
$('#b-agg').innerHTML = ui('aggiorna'); $('#b-mod').innerHTML = ui('modifica'); $('#b-imp').innerHTML = ui('impost');
$$('.indietro').forEach(b => b.innerHTML = ui('indietro'));
mostraVersione();
applicaStile();
if(Store.get('pronto', false)){ disegnaHome(); aggiorna(false); }
else apriSetup(true);
setTimeout(() => verifica(false), 2500);
let ultimoControllo = Date.now();
document.addEventListener('visibilitychange', () => {
  if(document.visibilityState !== 'visible') return;
  if(Store.get('pronto', false)) aggiorna(false);
  if(Date.now() - ultimoControllo > 6 * 3600 * 1000){ ultimoControllo = Date.now(); verifica(false); }
});
window.addEventListener('resize', () => { $('#pagine').scrollLeft = pagCorr * $('#pagine').clientWidth; });
