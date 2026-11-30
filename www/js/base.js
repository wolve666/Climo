/* ---------- basi comuni: costanti, memoria, navigazione, avvisi ---------- */
'use strict';
const NOME_APP = 'Climo';
const REPO = 'wolve666/climo';      // repository GitHub delle release
const APP_VERSION = APPV;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const CAP = window.Capacitor && Capacitor.Plugins ? Capacitor.Plugins : {};
const NAT = CAP.Meteo || null;

function esc(s){
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

/* memoria sul telefono */
const Store = {
  get(k, d){ try{ const v = localStorage.getItem('meteo-' + k); return v == null ? d : JSON.parse(v); }catch(e){ return d; } },
  set(k, v){ try{ localStorage.setItem('meteo-' + k, JSON.stringify(v)); }catch(e){} },
  del(k){ try{ localStorage.removeItem('meteo-' + k); }catch(e){} }
};

/* avviso breve in basso */
let toastT;
function toast(msg){
  const t = $('#toast');
  t.textContent = msg; t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600);
}

/* navigazione tra schermate: ogni schermata aperta entra nella cronologia,
   così il tasto indietro del telefono chiude sempre quella in cima */
const Nav = {
  stack: [], onOpen: {}, onClose: {},
  open(id){
    if(this.stack[this.stack.length - 1] === id) return;
    this.stack.push(id);
    $('#' + id).classList.add('on');
    history.pushState({s: id}, '');
    if(this.onOpen[id]) this.onOpen[id]();
  },
  back(){ if(this.stack.length) history.back(); },
  top(){ return this.stack[this.stack.length - 1]; },
  _pop(){
    const id = this.stack.pop();
    if(!id) return;
    $('#' + id).classList.remove('on');
    if(this.onClose[id]) this.onClose[id]();
  }
};
window.addEventListener('popstate', () => Nav._pop());

/* icone di interfaccia (linee) */
const UI = {
  indietro: '<path d="M15 5l-7 7 7 7"/>',
  aggiorna: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 5v6h-6"/>',
  modifica: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>',
  impost: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  su: '<path d="M6 15l6-6 6 6"/>',
  giu: '<path d="M6 9l6 6 6-6"/>',
  via: '<path d="M6 6l12 12M18 6L6 18"/>',
  piu: '<path d="M12 5v14M5 12h14"/>',
  gps: '<path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="1.5"/>',
  avviso: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.01"/>',
  ok: '<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>'
};
const ui = n => '<svg viewBox="0 0 24 24" aria-hidden="true">' + UI[n] + '</svg>';
