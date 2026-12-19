import { ruchy,zestawy,gotowy as zestawCzasowy } from './biblioteka.mjs';
import '../../js/cwiczenia-nazwy.mjs';
import '../../js/czeslaw-trening.mjs';
import '../vision/js/czeslaw-kamera.mjs';
import '../vision/poza.js';
import './oddech641.js';

const nazwy = globalThis.BM_CWICZENIA_NAZWY;
const trener = globalThis.BM_CZESLAW_TRENING;
const vision = globalThis.BM_NEXT_POZA;
const czasowe = new Set(['deska','plankBok','jaskolka']);
export const widoki = vision.widoki;
const idPozy = k => k === 'plank' ? 'deska' : k;
const lista = {
  mobilnosc:['wykrokRotacja','mostek'],
  schlodzenie:['mostek','jaskolka'],
  obwod:Object.keys(widoki),
};
export const programy = { ...nazwy.programy, ...Object.fromEntries(Object.entries(zestawy).map(([k,v])=>[k,v.length+' minut · na czas'])), mobilnosc:'Mobilność', schlodzenie:'Schłodzenie', obwod:'11 ćwiczeń Vision' };
export const nazwa = k => widoki[k]?.[0] ?? nazwy.cwiczenia[k] ?? ruchy[k]?.nazwa;

function liczba(x,min,max) {
  if (!Number.isInteger(x) || x < min || x > max) throw RangeError('Sprawdź dawkę ćwiczeń.');
  return x;
}
export function plan({ program, zestaw, grupa=false, kamera=false, serie=1, rundy=1,
  sekundy=30, powtorzenia=8, przerwa=10, strony=false }) {
  if (grupa && kamera) throw Error('Grupę prowadzi zegar.');
  if(Object.hasOwn(zestawy,program)) {
    if(kamera || zestaw!=null) throw Error('Tylko gotowy zestaw bez kamery.');
    return zestawCzasowy(program);
  }
  const gotowy = trener.plan(nazwy,program);
  const ids = zestaw ?? gotowy?.cwiczenia.map(c => c.id) ?? lista[program];
  if (!Array.isArray(ids) || !ids.length || ids.length>32) throw RangeError('Sprawdź zestaw.');
  const etapy = [];
  liczba(serie,1,6);
  liczba(rundy,1,8);
  liczba(przerwa,0,300);
  for (let runda=1;runda<=rundy;runda++) {
    for (const k of ids) {
      const id = idPozy(k);
      if (typeof k !== 'string' || (!Object.hasOwn(widoki,id) &&
          (kamera || (!Object.hasOwn(nazwy.cwiczenia,id) && !Object.hasOwn(ruchy,id))))) throw RangeError('Brak ćwiczenia w tym trybie.');
      const czas = grupa || czasowe.has(id) || Boolean(ruchy[id]?.nazwa);
      const cel = czas ? liczba(sekundy,1,600) : liczba(powtorzenia,1,99);
      const obie = strony && ['wykrok','plankBok','jaskolka','birdDog','deadBug','wspinaczka'].includes(id);
      for (let seria=1;seria<=serie;seria++) {
        for (const strona of obie ? ['lewa','prawa'] : ['']) {
          etapy.push(Object.freeze({ id, cel, strona, czas, runda, seria, przerwa }));
        }
      }
    }
  }
  return Object.freeze(etapy);
}

export function sesja(opcje, zegar) {
  const etapy = plan(opcje);
  const kamera = opcje.kamera === true;
  const grupa = opcje.grupa === true;
  const raport = [];
  let poprzedniObraz=-Infinity;
  let stanPomiaru='brak';
  let i=0, wartosc=0, faza='pokaz', pauza=false, pomiar;
  let ostatni=zegar(), uplynelo=0, czasPozy=0, widok='';
  function przejdz(nowa) {
    faza=nowa;
    uplynelo=0;
    widok='';
    stanPomiaru='brak';
    if (faza==='praca') {
      wartosc=czasPozy=0;
      poprzedniObraz=-Infinity;
      if (kamera) pomiar=vision.utworz(etapy[i].id);
    } else pomiar=null;
  }
  function zapisz() {
    raport.push({ ...etapy[i], wynik:wartosc, zrodlo:grupa?'zegar grupy':kamera?'kamera':'własne' });
  }
  function krok(akcja='tik', osoby, wiek) {
    const teraz=zegar();
    if (faza==='koniec') return stan();
    if (akcja==='stop') {
      if (faza==='praca') zapisz();
      przejdz('koniec');
      return stan();
    }
    if (!Number.isFinite(teraz) || teraz<ostatni) throw RangeError('Zegar.');
    if (!pauza) uplynelo+=teraz-ostatni;
    ostatni=teraz;
    if (akcja==='pauza' || akcja==='wznow') {
      pauza=akcja==='pauza';
      pomiar?.krok([],teraz);
      return stan();
    }
    if (pauza) return stan();
    const e=etapy[i];
    if (faza==='przerwa' && uplynelo>=etapy[i-1].przerwa*1000) przejdz('pokaz');
    else if (faza==='pokaz' && uplynelo>=5000) przejdz('praca');
    else if (faza==='praca') {
      if (kamera && akcja==='obraz') {
        const osoba=Array.isArray(osoby) && osoby.length===1 ? osoby[0] : null;
        const dobra=Number.isFinite(wiek) && wiek>=0 && wiek<=250 && Number.isFinite(osoba?.score) &&
          osoba.score>=0.35 && osoba.score<=1 && Array.isArray(osoba.keypoints) && osoba.keypoints.length===17;
        if (teraz<=poprzedniObraz) return stan();
        if (teraz-poprzedniObraz>250) pomiar.krok([],teraz);
        poprzedniObraz=teraz;
        const punkty=dobra ? osoba.keypoints.map(p=>p?.score<=1?p:null) : [];
        const w=pomiar.krok(punkty,teraz);
        stanPomiaru=dobra && w.obecny ? w.stan : 'brak';
        widok=osoby?.length>1 ? 'W kadrze może zostać jedna osoba.' :
          !dobra ? 'Nie widzę cię pewnie. Wstrzymuję liczenie.' : w.wskazowka;
        if (dobra && w.obecny && (!e.strona || w.strona===e.strona)) {
          if (e.czas) wartosc+=Math.max(0,w.czas-czasPozy)/1000;
          else if (w.powtorzenie) wartosc++;
        }
        czasPozy=w.czas;
      } else if (!kamera && e.czas) wartosc=Math.min(e.cel,uplynelo/1000);
      else if (!kamera && akcja==='dodaj') wartosc++;
      if (wartosc>=e.cel) {
        wartosc=e.cel;
        zapisz();
        i++;
        przejdz(i===etapy.length?'koniec':e.przerwa?'przerwa':'pokaz');
      }
    }
    return stan();
  }
  function stan() {
    return { faza, pauza, widok, stanPomiaru, etap:etapy[i], kolejny:etapy[i+1], wartosc,
      pozostalo:Math.max(0,Math.ceil((faza==='przerwa'?etapy[i-1].przerwa:5)-uplynelo/1000)),
      wykonane:raport.filter(x=>x.wynik>=x.cel).length, razem:etapy.length };
  }
  return { krok, stan, raport:()=>raport.map(x=>({...x})) };
}

// Rytmy własne są wartościami liczbowymi w zaufanej konfiguracji trenera.
// Bez wejścia dla nazwy techniki, tekstu z modelu ani dowolnej listy faz.
export function oddech(id, zegar, rytm) {
  if (id==='478' || id==='box') return globalThis.BM_CZESLAW_ODDECH.utworz(id,zegar);
  const rytmy = new Map([['spokojny',[4,4]],['przepona',[4,5]],['wydech',[4,6]]]);
  if (id==='wlasny' && rytm?.zatwierdzony===true) {
    rytmy.set(id,[liczba(rytm.wdech,3,6),liczba(rytm.wydech,4,8)]);
  }
  if (!rytmy.has(id)) throw RangeError('Nieznany rytm.');
  const [a,b]=rytmy.get(id);
  let stan='gotowy', t=0, czas=0, ostatnia='';
  const cykle=6;
  function krok() {
    const teraz=zegar();
    if (stan==='trwa') czas+=Math.max(0,teraz-t)/1000;
    t=Math.max(teraz,t);
    const ukonczone=Math.min(cykle,Math.floor(czas/(a+b)));
    if (ukonczone===cykle && stan!=='stop') stan='koniec';
    const u=czas%(a+b);
    const faza=u<a?'Wdech':'Wydech';
    const mowa=stan==='trwa' && faza!==ostatnia ? [faza+'.'] : [];
    ostatnia=faza;
    return { stan, ukonczone, cykle, cykl:Math.min(cykle,ukonczone+1), faza, mowa,
      pozostalo:Math.ceil((u<a?a:a+b)-u), skala:.55+.45*(u<a?u/a:1-(u-a)/b) };
  }
  return {
    krok,
    start() {
      if (stan==='gotowy') {
        t=zegar();
        stan='trwa';
      }
      return krok();
    },
    pauza() {
      krok();
      if (stan==='trwa') stan='pauza';
      return krok();
    },
    wznow() {
      krok();
      if (stan==='pauza') stan='trwa';
      return krok();
    },
    stop() {
      stan='stop';
      return krok();
    },
  };
}
