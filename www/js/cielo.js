/* ---------- cielo vivo: colori dell'ora reale, nuvole, sole, luna, stelle, pioggia, neve, lampi ----------
   Cielo.imposta(tipo, fase)  tipo: sole|parz|nube|nebbia|pioggia|neve|temporale   fase: alba|giorno|tramonto|notte
   Cielo.anima(true/false)    false = immagine ferma (risparmio batteria) */
'use strict';
const Cielo = (() => {
  const cv = $('#cielo-cv'), c = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1, tipo = 'sole', fase = 'giorno', vivo = true, raf = 0, t = 0, ultimo = 0;
  let acceso = true, grad = null, gradDa = null, mix = 1, nuvole = [], parti = [], lampo = 0;
  const sprite = {};

  /* colori del cielo (alto, metà, basso) */
  const SERENO = {giorno: ['#12235e', '#2a4c9c', '#5f86c8'], alba: ['#2c3e7a', '#b46f8f', '#f2b38a'],
                  tramonto: ['#232a5c', '#7a4b7e', '#e08a6b'], notte: ['#05070f', '#0b1230', '#1a2352']};
  const COPERTO = {giorno: ['#1f2a44', '#3c4c6a', '#6b7a93'], alba: ['#2f364c', '#6a6377', '#a58f8e'],
                   tramonto: ['#262b45', '#5b5068', '#9a7c7a'], notte: ['#0a0e18', '#161e2e', '#262f42']};
  const SCURO = {giorno: ['#222b3a', '#3a4658', '#59667a'], alba: ['#1d2232', '#3d3d52', '#6a5f66'],
                 tramonto: ['#181c2c', '#363448', '#5d5058'], notte: ['#06080f', '#10151f', '#1c2230']};
  const NEVE = {giorno: ['#3a4766', '#6d7d99', '#a5b2c6'], alba: ['#4a5270', '#9a93a8', '#d9c6c4'],
                tramonto: ['#3b4060', '#857c96', '#c9b0aa'], notte: ['#0c1222', '#1c2740', '#34415e']};
  function colori(){
    const tab = tipo === 'sole' || tipo === 'parz' ? SERENO : tipo === 'neve' ? NEVE
              : tipo === 'pioggia' || tipo === 'temporale' ? SCURO : COPERTO;
    let col = tab[fase].slice();
    if(tipo === 'parz' && fase === 'giorno') col = ['#172a62', '#33539a', '#6688bd'];
    return col.map(h => [1, 3, 5].map(k => parseInt(h.substr(k, 2), 16)));
  }

  /* nuvola sfumata disegnata una volta sola su un foglio a parte */
  function foglioNuvola(seme, rgb){
    const s = document.createElement('canvas'), w = 480, h = 260; s.width = w; s.height = h;   // margine largo: la sfumatura non viene tagliata
    const x = s.getContext('2d'); x.filter = 'blur(14px)'; x.fillStyle = `rgb(${rgb})`; x.beginPath();
    for(let j = 0; j < 7; j++){
      const dx = 160 + j * 30, dy = 142 + Math.sin(j * 1.7 + seme) * 14, r = 30 + ((j * 37 + seme * 11) % 20);
      x.moveTo(dx + r, dy); x.arc(dx, dy, r, 0, 7);
    }
    x.fill(); return s;
  }
  function fogli(){
    const rgb = tintaNuvole().join(',');
    for(let k = 0; k < 4; k++) if(!sprite[rgb + k]) sprite[rgb + k] = foglioNuvola(k, rgb);
    return rgb;
  }

  function tintaNuvole(){
    const notte = fase === 'notte';
    if(tipo === 'temporale') return notte ? [30, 34, 48] : [52, 58, 80];
    if(tipo === 'pioggia') return notte ? [40, 46, 60] : [120, 132, 148];
    if(fase === 'tramonto' || fase === 'alba') return [245, 190, 170];
    return notte ? [50, 62, 96] : [255, 255, 255];
  }

  let tinta = '';
  function prepara(){
    tinta = fogli();
    const n = {sole: 2, parz: 5, nube: 10, nebbia: 6, pioggia: 10, neve: 8, temporale: 11}[tipo];
    nuvole = [];
    for(let k = 0; k < n; k++) nuvole.push({x: Math.random() * (W + 300) - 300, y: -30 + Math.random() * H * .42,
      s: .55 + Math.random() * 1.2, v: .06 + Math.random() * .16, f: k % 4, a: .5 + Math.random() * .4});
    parti = [];
    const p = tipo === 'pioggia' ? 220 : tipo === 'temporale' ? 260 : tipo === 'neve' ? 120 : 0;
    const stelle = fase === 'notte' && (tipo === 'sole' || tipo === 'parz') ? 120 : 0;
    for(let k = 0; k < p + stelle; k++) parti.push({x: Math.random() * W, y: Math.random() * H, z: .35 + Math.random() * .9, p: Math.random() * 6, st: k >= p});
  }

  function sfondo(){
    if(mix < 1) mix = Math.min(1, mix + .025);
    const col = grad.map((v, k) => v.map((x, j) => Math.round(gradDa[k][j] + (x - gradDa[k][j]) * mix)));
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, `rgb(${col[0]})`); g.addColorStop(.5, `rgb(${col[1]})`); g.addColorStop(1, `rgb(${col[2]})`);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  function alone(x, y, r, rgb, a){
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(.12, `rgba(${rgb},${a * .45})`); g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }

  function disegna(){
    sfondo();
    const sereno = tipo === 'sole' || tipo === 'parz';
    if(fase === 'giorno' && sereno) alone(W * .78, H * .1, W * .65, '255,246,215', tipo === 'sole' ? .95 : .7);
    if(fase === 'alba' || fase === 'tramonto') alone(W * (fase === 'alba' ? .25 : .7), H * .95, W * 1.1, '255,200,140', sereno ? .7 : .35);
    if(fase === 'notte' && sereno){
      parti.forEach(s => { if(!s.st) return;
        c.fillStyle = `rgba(255,255,255,${(.2 + .6 * Math.abs(Math.sin(t / 80 + s.p))) * s.z})`;
        c.beginPath(); c.arc(s.x, s.y * .6, s.z * .9, 0, 7); c.fill(); });
      alone(W * .78, H * .12, W * .3, '225,232,255', .95);
      const mx = W * .8, my = H * .1, mr = Math.max(14, W * .065);
      const g = c.createRadialGradient(mx - mr * .35, my - mr * .35, mr * .1, mx, my, mr);
      g.addColorStop(0, '#fbfaf4'); g.addColorStop(1, '#c9d0de');
      c.fillStyle = g; c.beginPath(); c.arc(mx, my, mr, 0, 7); c.fill();
      c.fillStyle = 'rgba(140,150,172,.28)';
      [[-.3, -.1, .22], [.25, .2, .16], [.05, .45, .12], [.35, -.35, .1]].forEach(([dx, dy, r]) => { c.beginPath(); c.arc(mx + dx * mr, my + dy * mr, r * mr, 0, 7); c.fill(); });
    }
    nuvole.forEach(n => {
      if(vivo) n.x += n.v; if(n.x > W + 40) n.x = -320 * n.s;
      c.globalAlpha = n.a * (tipo === 'nebbia' ? .6 : 1);
      c.drawImage(sprite[tinta + n.f], n.x - 60 * n.s, n.y - 30 * n.s, 360 * n.s, 195 * n.s);
    });
    c.globalAlpha = 1;
    if(tipo === 'nebbia'){
      for(let k = 0; k < 4; k++){ const y = H * (.25 + k * .17) + Math.sin(t / 200 + k) * 10;
        const g = c.createLinearGradient(0, y - 40, 0, y + 40); g.addColorStop(0, 'rgba(230,235,240,0)'); g.addColorStop(.5, 'rgba(230,235,240,.22)'); g.addColorStop(1, 'rgba(230,235,240,0)');
        c.fillStyle = g; c.fillRect(0, y - 40, W, 80); }
    }
    if(tipo === 'pioggia' || tipo === 'temporale'){
      parti.forEach(d => { if(d.st) return;
        c.strokeStyle = `rgba(210,225,245,${.12 + .33 * d.z})`; c.lineWidth = d.z;
        c.beginPath(); c.moveTo(d.x, d.y); c.lineTo(d.x - 1.5 * d.z, d.y + 15 * d.z); c.stroke();
        if(vivo){ d.y += 12 * d.z; d.x -= .8 * d.z; if(d.y > H){ d.y = -20; d.x = Math.random() * W + 20; } } });
    }
    if(tipo === 'neve'){
      parti.forEach(f => { if(f.st) return;
        c.fillStyle = `rgba(255,255,255,${.35 + .55 * f.z})`;
        c.beginPath(); c.arc(f.x + Math.sin(t / 60 + f.p) * 10 * f.z, f.y, 1.7 * f.z, 0, 7); c.fill();
        if(vivo){ f.y += .7 * f.z; if(f.y > H){ f.y = -5; f.x = Math.random() * W; } } });
    }
    if(tipo === 'temporale' && vivo){
      if(Math.random() < .004) lampo = 14;
      if(lampo > 0){ c.fillStyle = `rgba(200,210,255,${lampo % 5 < 2 ? .28 : .06})`; c.fillRect(0, 0, W, H); lampo--; }
    }
    /* velo scuro in basso per leggere bene le schede */
    const v = c.createLinearGradient(0, H * .45, 0, H); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.18)');
    c.fillStyle = v; c.fillRect(0, H * .45, W, H * .55);
  }

  function giro(ora){
    raf = 0;
    if(!vivo && mix >= 1) return;
    if(ora - ultimo >= 32){ ultimo = ora; t++; c.setTransform(dpr, 0, 0, dpr, 0, 0); disegna(); }
    raf = requestAnimationFrame(giro);
  }
  function avvia(){ if(acceso && !raf && !document.hidden && !Nav.stack.length) raf = requestAnimationFrame(giro); }
  function ferma(){ if(raf){ cancelAnimationFrame(raf); raf = 0; } }

  function misura(){
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    prepara(); c.setTransform(dpr, 0, 0, dpr, 0, 0); if(grad) disegna();
  }

  grad = colori(); gradDa = grad;
  addEventListener('resize', misura);
  document.addEventListener('visibilitychange', () => document.hidden ? ferma() : avvia());
  misura();

  return {
    imposta(nt, nf){
      if(nt === tipo && nf === fase) return;
      const cambio = nt !== tipo || nf !== fase;
      tipo = nt; fase = nf;
      gradDa = grad; grad = colori(); mix = vivo ? 0 : 1;
      if(cambio) prepara();
      c.setTransform(dpr, 0, 0, dpr, 0, 0); disegna(); avvia();
    },
    alto(){ const v = grad[0]; return '#' + v.map(x => x.toString(16).padStart(2, '0')).join(''); },
    attivo(on){ acceso = on; if(on) avvia(); else ferma(); },
    anima(on){ vivo = on; if(on) avvia(); else { mix = 1; c.setTransform(dpr, 0, 0, dpr, 0, 0); disegna(); } },
    pausa: ferma, riprendi: avvia
  };
})();
