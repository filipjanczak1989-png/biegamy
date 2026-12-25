import {kluczDaty} from './dzien.mjs'
import {aktywnosci,logi,wymagaj} from './reguly.mjs'
import {celTygodnia} from '../cele.mjs'
import {rozlicz,kamienie} from '../akcje.mjs'
import {WYZWANIA} from '../../supabase/functions/_shared/wyzwania.mjs'
import {isRunType} from '../../supabase/functions/_shared/reguly-treningow.mjs'
import '../../js/miasto.mjs'
import {wyzwania} from '../odznaki.mjs'

// Oba okresy mogą zaczynać się w innej kolejności. postep zakłada już odfiltrowany miesiąc.
export function postep(zmiany,teraz,cele={}){
  wymagaj(Intl.DateTimeFormat().resolvedOptions().timeZone==='Europe/Warsaw')
  const wpisy=aktywnosci(zmiany,teraz)
  const data=new Date(teraz)
  const aktywne=WYZWANIA.aktywne(data)
  const tydzien=wpisy.filter(z=>z.utc>=aktywne.wS)
  const miesiac=wpisy.filter(z=>z.utc>=aktywne.mS)
  function karty(okres,lista,prefiks){
    const mapa=WYZWANIA.postep(logi(lista),data)
    return aktywne[okres].map(ch=>{
      const wynik=mapa[prefiks+ch.id]
      return {...ch,wynik,procent:WYZWANIA.pct(ch,wynik)}
    })
  }
  const biegi=tydzien.filter(z=>isRunType(z.typ))
  const dni=new Set(biegi.map(z=>kluczDaty(new Date(z.utc)))).size
  const suma=biegi.some(z=>z.sekundy===null)?null:biegi.reduce((s,z)=>s+z.sekundy,0)
  const miara=(wynik,cel)=>Number.isSafeInteger(wynik)&&Number.isSafeInteger(cel)&&cel>0?
    {wynik,cel,osiagnieto:wynik>=cel}:null
  return {tydzien:karty('tydzien',tydzien,''),miesiac:karty('miesiac',miesiac,'m_'),
    dystans:celTygodnia({cel:cele.metry,metry:biegi.map(z=>z.metry)}),
    czas:miara(suma,cele.sekundy),regularnosc:miara(dni,cele.dni),
    archiwum:wyzwania.map(w=>({...w,metry:wpisy.reduce((m,z)=>{
      const d=kluczDaty(new Date(z.utc))
      return m+(isRunType(z.typ)&&d>=w.od&&d<=w.koniec?z.metry:0)
    },0)}))}
}
export function wynik(typ,zmiany,start,koniec,teraz){
  wymagaj(['km','count','pace_5k'].includes(typ)&&Number.isSafeInteger(start)&&Number.isSafeInteger(koniec)&&start<=koniec)
  const biegi=aktywnosci(zmiany,teraz).filter(z=>z.utc>=start&&z.utc<=koniec&&isRunType(z.typ)&&z.metry>0)
  if(typ==='count')return biegi.length
  if(typ==='km')return biegi.reduce((s,z)=>s+z.metry,0)/1000
  return biegi.reduce((best,z)=>{
    if(z.metry<5000||!z.sekundy)return best
    const tempo=Math.round(z.sekundy*1000/z.metry)
    return tempo&&(!best||tempo<best)?tempo:best
  },0)
}
export function zwyciezca(typ,a,b){
  if(a===b)return null
  return (typ==='pace_5k'&&a&&b?a<b:a>b)?'autor':'adresat'
}

// Wyłącznie obliczenia kontrolne. Nigdy nie wystawiamy wpłat ani nie zmieniamy stanu wydarzenia.
export function licznik(okno,uczestnicy,teraz,historia=[],podzial=null){
  wymagaj(uczestnicy instanceof Map&&typeof okno.zamknieta==='boolean')
  const stan=rozlicz(okno,[],teraz).stan
  if(stan!=='otwarte')return {stan,metry:null,progi:historia}
  let metry=0
  for(const [konto,zmiany] of uczestnicy){
    const wynik=rozlicz(okno,zmiany,teraz)
    podzial?.set(konto,wynik.metry)
    metry+=wynik.metry
    wymagaj(Number.isSafeInteger(metry))
  }
  return {stan,metry,progi:kamienie(okno.celM,metry,historia)}
}
export function miasto(ulice){
  const ids=new Set()
  for(const u of ulice){
    wymagaj(typeof u.id==='string'&&u.id&& !ids.has(u.id))
    ids.add(u.id)
    if(u.prawdziwa&&!u.przyklad&&['trwa','zakonczona'].includes(u.status)){
      wymagaj(Number.isFinite(u.suma_km)&&u.suma_km>=0)
    }
  }
  const m=globalThis.BM_MIASTO
  return {...m.sumaMiasta(ulice),poziomy:ulice.map(m.poziomUlicy)}
}

// Progi pochodzą od zawodnika. Brak czasu choćby jednego biegu unieważnia sumę czasową.
export function okresy(zmiany,teraz,cele={}){
  const wpisy=aktywnosci(zmiany,teraz).filter(z=>isRunType(z.typ))
  const dzien=t=>kluczDaty(new Date(t))
  const data=dzien(teraz)
  const pon=new Date(data+'T12:00Z')
  pon.setUTCDate(pon.getUTCDate()-(pon.getUTCDay()+6)%7)
  const od={tydzien:dzien(pon),miesiac:data.slice(0,7)+'-01',rok:data.slice(0,4)+'-01-01'}
  return Object.entries(od).map(([okres,start])=>{
    const lista=wpisy.filter(z=>dzien(z.utc)>=start)
    const suma=k=>lista.reduce((s,z)=>s===null||z[k]===null||!Number.isSafeInteger(s+z[k])?null:s+z[k],0)
    const wartosci={metry:suma('metry'),sekundy:suma('sekundy'),dni:new Set(lista.map(z=>dzien(z.utc))).size,
      starty:lista.filter(z=>['start','wyścig'].includes(z.typ.trim().toLowerCase())).length}
    const osiagniete=Object.keys(wartosci).filter(k=>{
      const cel=cele[okres]?.[k]
      return Number.isSafeInteger(cel)&&cel>0&&wartosci[k]!==null&&wartosci[k]>=cel
    })
    return {okres,start,...wartosci,osiagniete}
  })
}
