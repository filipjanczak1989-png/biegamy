import { randomBytes,randomInt } from 'node:crypto';
import { sesja,oddech,widoki,nazwa } from '../body/sesja.mjs';

export const role=['Reception','Mirror','Control','Robot','OBS'];
const token=()=>randomBytes(32).toString('hex');
const klucze=(o,k)=>o && Object.getPrototypeOf(o)===Object.prototype &&
  Object.keys(o).length===k.length && k.every(x=>Object.hasOwn(o,x));
const odmowa=()=>{throw new Error('Odmowa');};

// Bez danych osób. Ewentualna integracja kont wymaga osobnego adaptera po audycie.
export const konta=Object.freeze({dostep:()=>false,uczestnik:()=>null});

export function centrala(zegar=()=>performance.now(),metryki=()=>({})) {
  const kody=new Map();
  const urzadzenia=new Map();
  let sesjaId=0,rev=0,rodzaj='wolne',silnik=null,stan=null;
  function reset() {
    if(silnik) {
      if(rodzaj==='Body') silnik.krok('stop');
      else silnik.stop();
    }
    sesjaId++;
    silnik=stan=null;
    rodzaj='wolne';
    rev++;
  }
  function kod(rola) {
    if(!role.includes(rola)) odmowa();
    if(urzadzenia.delete(rola) && ['Control','Mirror'].includes(rola)) reset();
    const pin=String(randomInt(1000000000,10000000000));
    kody.set(rola,{pin,do:zegar()+300000,proby:0});
    return pin;
  }
  function polacz(o,lan=false) {
    if(!klucze(o,['rola','pin']) || (lan && o.rola!=='Control')) odmowa();
    const k=kody.get(o.rola);
    if(!k || k.do<=zegar() || ++k.proby>5 || o.pin!==k.pin) odmowa();
    kody.delete(o.rola);
    const klucz=token();
    urzadzenia.set(o.rola,{klucz,t:zegar(),nr:0});
    return {klucz};
  }
  function obecny(rola) {
    const d=urzadzenia.get(rola);
    return !!d && zegar()-d.t<4000;
  }
  function kontrola() {
    if(silnik && (!obecny('Mirror')||!obecny('Control'))) reset();
    if(silnik) {
      stan=silnik.krok();
      if(stan.stan==='koniec'||stan.faza==='koniec') reset();
    }
  }
  function polecenie(rola,akcja) {
    if(!['Control','Mirror'].includes(rola)) odmowa();
    if(akcja==='stop') return reset();
    if(!obecny('Mirror')||!obecny('Control')) odmowa();
    if(!silnik) {
      if(rola!=='Control') odmowa();
      if(akcja==='oddech') {
        silnik=oddech('spokojny',zegar);
        rodzaj='Breath';
        stan=silnik.start();
      } else {
        if(!Object.hasOwn(widoki,akcja)) odmowa();
        silnik=sesja({zestaw:[akcja],powtorzenia:5,sekundy:30,kamera:false},zegar);
        rodzaj='Body';
        stan=silnik.krok();
      }
    } else {
      const pauza=stan.pauza||stan.stan==='pauza';
      if(akcja==='dodaj' && rodzaj==='Body' && !stan.etap.czas && stan.faza==='praca' && !pauza) {
        stan=silnik.krok('dodaj');
      } else if(akcja===(pauza?'wznow':'pauza')) {
        stan=rodzaj==='Body'?silnik.krok(akcja):silnik[akcja]();
      } else odmowa();
    }
    rev++;
    kontrola();
  }
  function widok(rola) {
    if(rola==='OBS') return {rola,publiczne:null};
    if(rola==='Robot') return {rola,symulacja:true};
    const baza={rola,rev,sesjaId,rodzaj,glos:rola==='Mirror'};
    if(rola==='Reception') return {rola,zajete:!!silnik};
    if(rola==='Control') Object.assign(baza,{ekrany:role.filter(obecny),zasoby:metryki()});
    if(!stan) return baza;
    if(rodzaj==='Breath') return {...baza,faza:stan.faza,pauza:stan.stan==='pauza',
      sekundy:stan.pozostalo,cykl:stan.cykl,skala:stan.skala};
    const e=stan.etap;
    return {...baza,id:e.id,nazwa:nazwa(e.id),faza:stan.faza,pauza:stan.pauza,
      wartosc:Math.floor(stan.wartosc),cel:e.cel,czas:e.czas,sekundy:stan.pozostalo};
  }
  function odbierz(klucz,o,lan=false) {
    if(!klucze(o,['nr','rev','akcja','sesjaId'])||typeof o.akcja!=='string'||!Number.isSafeInteger(o.nr)||
       !Number.isSafeInteger(o.rev)||!Number.isSafeInteger(o.sesjaId)) odmowa();
    const rola=role.find(r=>urzadzenia.get(r)?.klucz===klucz && !!klucz);
    if(!rola || (lan && rola!=='Control')) odmowa();
    const d=urzadzenia.get(rola);
    if(o.nr<=d.nr || zegar()-d.t>1800000) odmowa();
    kontrola();
    d.nr=o.nr;
    d.t=zegar();
    if(o.akcja!=='stan') {
      if(o.sesjaId!==sesjaId || (o.rev!==rev && o.akcja!=='stop')) return {...widok(rola),odrzucono:true};
      if(!['Control','Mirror'].includes(rola)) odmowa();
      try {polecenie(rola,o.akcja);}
      catch {return {...widok(rola),odrzucono:true};}
    }
    return widok(rola);
  }
  return {kod,polacz,odbierz,kontrola,reset};
}
