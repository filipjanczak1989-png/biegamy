import { regulator } from './jakosc.mjs';
import { kamera } from '../studio/kamera.mjs';
import { statystyki } from '../profil/profil.mjs';
import { wiedza as publiczne } from '../brain/kontekst.mjs';
import { kwestieStudia } from './repertuar.mjs';
const wiedza=Object.freeze({...publiczne,...kwestieStudia});

export function funkcje(w) {
  const lokalnie=w.location.protocol==='file:';
  return Object.freeze({
    lokalnie,
    kamera:!lokalnie && new URL(w.location.href).searchParams.get('wagi')==='lokalne' && w.isSecureContext && !!(w.navigator.mediaDevices?.getUserMedia &&
      w.Worker && w.createImageBitmap && w.OffscreenCanvas),
    mowa:!!w.speechSynthesis,
    wibracje:!!w.navigator.vibrate,
    dzwiek:!!w.AudioContext,
    pelny:!!w.document.fullscreenEnabled,
    ruch:!w.matchMedia('(prefers-reduced-motion: reduce)').matches,
  });
}
export function polskie(w) {
  return w.speechSynthesis?.getVoices().filter(v=>v.localService && /^pl(-|$)/i.test(v.lang)) ?? [];
}

// Jedyny fizyczny kanał w aplikacji. Bez wysyłania tekstu do usług zewnętrznych.
export function kanal(w,opcje,napisz,poza,granica,aktywnosc) {
  let nr=0, timer, mowi=false;
  const czasy=[];
  let anulowane,akcent;
  function przerwij() {
    nr++;
    akcent?.cancel();
    akcent=null;
    w.clearTimeout(timer);
    if (mowi) {
      w.speechSynthesis.cancel();
      poza('gotowy');
    }
    aktywnosc?.(false);
    mowi=false;
    const fn=anulowane;
    anulowane=null;
    fn?.();
  }
  function powiedz(klucz,zakoncz) {
    if (!Object.hasOwn(wiedza,klucz)||!wiedza[klucz]) return false;
    przerwij();
    const id=nr;
    const tekst=wiedza[klucz];
    napisz(tekst);
    const glos=polskie(w)[opcje.glos];
    if (!opcje.mowa || !glos) {
      zakoncz?.();
      return true;
    }
    const start=w.performance.now();
    const u=new w.SpeechSynthesisUtterance(tekst);
    u.voice=glos;
    u.lang='pl-PL';
    u.rate=opcje.tempo;
    u.volume=opcje.glosnosc;
    u.pitch=opcje.ton;
    u.onstart=()=>{
      if (id!==nr) return;
      czasy.push(w.performance.now()-start);
      if (czasy.length>100) czasy.shift();
      poza('mowi');
    };
    u.onboundary=e=>{
      if(id!==nr||!mowi||e.name!=='word') return;
      akcent?.cancel();
      akcent=granica?.(e,u.rate);
    };
    anulowane=zakoncz;
    u.onend=u.onerror=()=>{
      if (id!==nr) return;
      mowi=false;
      poza('gotowy');
      przerwij();
    };
    mowi=true;
    aktywnosc?.(true);
    timer=w.setTimeout(()=>{if (id===nr) przerwij();},10000);
    try { w.speechSynthesis.speak(u); }
    catch { u.onerror(); }
    return true;
  }
  return {powiedz,przerwij,zajety:()=>mowi,statystyki(){
    const a=czasy.slice().sort((x,y)=>x-y);
    return [.5,.95].map(q=>a[Math.ceil(a.length*q)-1]??null);
  }};
}

export function podglad(wideo,nakladka,awaria,pokaz,lekki) {
  let liczby=statystyki();
  let pominiete=0;
  let t, zamkniety=false;
  class Detektor extends Worker {
    constructor() {
      super('./czeslaw-next/profil/szybki.js');
      liczby=statystyki();
      this.addEventListener('message',({data})=>{
        if (zamkniety) return;
        if (data.pomiar) {
          const teraz=performance.now();
          liczby.dodaj(data.pomiar.inferencja,teraz-t,teraz);
        }
      });
    }
    postMessage(d,lista) {
      if (d.klatka) return super.postMessage({...d,wyslano:performance.timeOrigin+performance.now()},lista);
      const szer=lekki && d.backend!=='webgl'?160:640;
      const baza=new URL('/wagi/',location.origin);
      const skrypty=d.skrypty.map(url=>new URL(new URL(url).pathname.split('/').pop(),baza).href);
      super.postMessage({backend:d.backend,skrypty,wasm:baza.href,
        modelUrl:new URL('model.json',baza).href,profil:{szer,watki:lekki?1:0}});
    }
  }
  const system={
    Worker:Detektor,odstep:regulator(),performance,navigator,location,
    setTimeout:window.setTimeout.bind(window),clearTimeout:window.clearTimeout.bind(window),
    createImageBitmap(v) {
      t=performance.now();
      return createImageBitmap(v);
    },
  };
  const k=kamera({
    system,wideo,awaria,blad:()=>{},wyslij:()=>true,
    odswiez:()=>pokaz(k.diagnostyka(),{...liczby.odczyt(),pominiete}),
    adapterVision(wyslij) {
      return {
        probka(osoby,t,ms) {
          if (zamkniety) return;
          const widoczny=nakladka(osoby,ms);
          if(!widoczny) pominiete++;
          wyslij({typ:widoczny?'sylwetka':'utrata',faza:'podglad'});
        },
        pauza(){},
        stop(){zamkniety=true;},
      };
    },
  });
  return k;
}
