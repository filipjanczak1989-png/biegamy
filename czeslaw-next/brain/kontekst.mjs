import { rdzen } from '../core/rdzen.mjs';
import { katalog, priorytet } from '../core/reguly.mjs';

// Zamknięty zbiór komunikatów. Model proponuje tylko identyfikator publicznej odpowiedzi.
export const wersja = '1.0';
export const wiedza = Object.freeze({
  ...Object.fromEntries(Object.entries(katalog).map(([k,v])=>[k,v.tekst])),
  tempo:'Tempo mówi, ile czasu zajmuje kilometr.',
  klub:'W BiegaMy możesz ćwiczyć samodzielnie albo z grupą.',
  kamera:'Pokaż całą sylwetkę. Jeśli stracę cię z oczu, wstrzymam liczenie.',
  zart1:'Wolny bieg też się liczy. Nawet stoper czasem chce odpocząć.',
  zart2:'Najtrudniejszy odcinek? Czasem od kanapy do butów.',
  dopytaj:'Chodzi o trening czy o jego podsumowanie?',
  nieWiem:'Tego nie wiem. Zapytajmy trenera.',
  cisza:'', gotowy:'Kiedy będziesz gotowy, zaczynamy.',
  cel:'Cel osiągnięty. Dobra robota!',
  rano:'Dzień dobry! Sprawdźmy plan na dziś.',
  wdech:'Wdech.', wydech:'Wydech.', wstrzymaj:'Wstrzymaj.',
  pokaz:'Najpierw pokażę ruch.', praca:'Zaczynamy. Spokojnie, w swoim rytmie.',
  trzy:'Trzy.', dwa:'Dwa.', jeden:'Jeden.', zmiana:'Zmieniamy stronę.',
  startBiegu:'Ruszamy.', zaSzybko:'Trochę za szybko względem planu.',
  brakPulsu:'Straciłem sygnał pulsometru. Nie będę zgadywał tętna.',
  gps:'Nie mam sygnału GPS.', gratulacje:'Dobra robota, teraz spokojnie.',
});
const polecenia = new Map([
  ['pauza','pauza'],['wstrzymaj','pauza'],['stop','stop'],['zakończ','stop'],
  ['wznów','wznow'],['dalej','wznow'],['cisza','przerwij'],['przerwij mowę','przerwij'],
]);
const pytania = new Map([
  ['co to tempo','tempo'],['co to jest tempo','tempo'],['co to biegamy','klub'],
  ['jak ustawić kamerę','kamera'],['żart','zart'],['rozśmiesz mnie','zart'],
  ['trening','dopytaj'],['cześć','witaj'],['dzień dobry','rano'],
]);
export function zamiar(tekst) {
  if (typeof tekst!=='string' || tekst.length>200) return 'nieWiem';
  const t=tekst.normalize('NFKC').toLowerCase().trim().replace(/[.!?]+$/,'');
  if (/\b(boli|ból|boli mnie|zasłabnięcie)\b/u.test(t)) return 'bol';
  return polecenia.get(t) ?? pytania.get(t) ?? 'nieWiem';
}

export function asystent(wykonaj=()=>{}, zegar=()=>performance.now()) {
  const core=rdzen(wykonaj);
  let wersjaSesji=1;
  let aktywny=true, zgoda=false, numer=0, zart=0, ostatnio=-Infinity;
  let kontekst=null;
  const historia=[];
  function wyczysc() {
    zgoda=false;
    kontekst=null;
    historia.length=0;
    numer++;
    wersjaSesji++;
    zart=0;
    ostatnio=-Infinity;
  }
  function zapamietaj(klucz) {
    if (zgoda) {
      historia.push(klucz);
      if (historia.length>8) historia.shift();
    }
  }
  function polecenie(typ) {
    if (!aktywny || priorytet('panel',{typ})===null || typ==='oddech') return false;
    core.panel({typ});
    return true;
  }
  function odpowiedz(tekst) {
    if (!aktywny) return 'cisza';
    numer++;
    const rodzaj=zamiar(tekst);
    if (['bol','pauza','wznow','stop','przerwij'].includes(rodzaj)) {
      polecenie(rodzaj);
      return rodzaj;
    }
    const s=core.stan();
    if (s.tryb==='alarm' || s.tryb==='trening' && !s.pauza) return 'cisza';
    if (rodzaj==='zart') {
      if (zegar()-ostatnio < 30000) return 'cisza';
      ostatnio=zegar();
      return ++zart%2 ? 'zart1' : 'zart2';
    }
    zapamietaj(rodzaj);
    return rodzaj;
  }
  async function model(dostawca) {
    if (!aktywny || core.stan().tryb!=='rozmowa') return 'cisza';
    const sesja=core.stan().sesja;
    const token=++numer;
    const aktualny=()=>aktywny && token===numer && core.stan().sesja===sesja &&
      core.stan().tryb==='rozmowa';
    try {
      // Bez rozmów, historii, uprawnień, parametrów i planu.
      const wynik=await dostawca(Object.freeze({wersja,temat:'rozmowa'}));
      if (!aktualny()) return 'cisza';
      if (wynik!=='razem') return 'nieWiem';
      core.model({typ:'odpowiedz',klucz:'razem',sesja});
      return 'razem';
    } catch {
      return aktualny()?'nieWiem':'cisza';
    }
  }
  function zakoncz() {
    aktywny=false;
    wyczysc();
    core.panel({typ:'zamknij'});
  }
  return {
    odpowiedz, model, polecenie, zakoncz, stan:core.stan, audio:core.audio,
    cofnij:wyczysc,
    preferencje(o) {
      if (!aktywny || o?.zgoda!==true || o.zatwierdzony!==true ||
          !['spokojny','tempo','start'].includes(o.cel) || typeof o.napisy!=='boolean') return false;
      zgoda=true;
      kontekst={cel:o.cel,napisy:o.napisy};
      return true;
    },
    pamiec:()=>({wersjaSesji,zgoda,kontekst:kontekst && {...kontekst},historia:historia.slice()}),
  };
}
export const symulatorModelu=async()=> 'razem';
